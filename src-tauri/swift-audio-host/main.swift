// Guitar Studio — Native macOS Audio Host
// CoreAudio device routing (Focusrite Ch 1 / Ch 2), Direct Line monitoring,
// Audio Unit guitar rig hosting (Neural DSP Archetype etc.), chromatic tuner,
// sample-accurate metronome + drone, bar-quantized looper, and PDF page rendering.
//
// Protocol: newline-delimited JSON over stdin (commands) / stdout (events).
//   in : {"id": 7, "cmd": "set_io", ...}
//   out: {"type":"response","id":7,"ok":true,"result":{...}}
//        {"type":"status", ...}  {"type":"tuner", ...}  {"type":"log", ...}

import AVFoundation
import AppKit
import AudioToolbox
import CoreAudio
import CoreAudioKit
import Foundation
import PDFKit

signal(SIGPIPE, SIG_IGN)

// MARK: - Output

let rpcOutFd: Int32 = {
  let fd = Darwin.dup(STDOUT_FILENO)
  Darwin.dup2(STDERR_FILENO, STDOUT_FILENO)
  return fd >= 0 ? fd : STDOUT_FILENO
}()
let outQueue = DispatchQueue(label: "guitarstudio.stdout")

func emit(_ obj: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: obj, options: []),
    var line = String(data: data, encoding: .utf8)
  else { return }
  line += "\n"
  outQueue.async {
    let bytes = Array(line.utf8)
    var offset = 0
    while offset < bytes.count {
      let n = bytes[offset...].withUnsafeBufferPointer { ptr in
        Darwin.write(rpcOutFd, ptr.baseAddress, ptr.count)
      }
      if n <= 0 { break }
      offset += n
    }
  }
}

func log(_ msg: String) { emit(["type": "log", "message": msg]) }

func fourCC(_ s: String) -> UInt32 {
  var r: UInt32 = 0
  for c in s.utf8.prefix(4) { r = (r << 8) | UInt32(c) }
  return r
}

// MARK: - Shared Real-Time State

final class RT {
  var sampleRate: Double = 48000
  var lastSampleTime: Double = 0

  // Input
  var inputChannel: Int = 0  // 0 = Ch1, 1 = Ch2, -1 = stereo sum
  var inputGain: Float = 1
  var monitorOn = true
  var inPeak: Float = 0
  var outPeak: Float = 0

  // Tuner ring (input-rate, post-gain mono)
  let ringSize = 8192
  let ring: UnsafeMutablePointer<Float>
  var ringWrite = 0
  var inputRate: Double = 48000

  // Metronome
  var metEnabled = false
  var bpm: Double = 92
  var beatsPerBar = 4
  var sound = 0  // 0 wood 1 steel 2 rim 3 digital
  var metVolume: Float = 0.65
  var gridOrigin: Double = 0
  var lastBeatIdx: Int = Int.min
  var clickN = 1_000_000
  var clickAccent = 0  // 0 normal, 1 accent, 2 secondary
  var noise: UInt32 = 22222

  // Drone
  var droneEnabled = false
  var droneFreq: Double = 110
  var droneGain: Float = 0
  var dronePhase: Double = 0
  var droneSubPhase: Double = 0
  var droneFifthPhase: Double = 0

  // Looper
  let loopCap: Int
  let loopL: UnsafeMutablePointer<Float>
  let loopR: UnsafeMutablePointer<Float>
  var loopArmed = false  // a loop is defined (counting in, recording, or recorded)
  var loopC: Double = 0  // count-in start
  var loopS: Double = 0  // record start (beat 1)
  var loopE: Double = 0  // loop end (0 = open / free)
  var loopBar: Double = 0  // samples per bar at arm time
  var latency: Double = 0  // round-trip compensation in samples
  var playEnabled = true
  var loopGain: Float = 0.9

  init(maxSeconds: Double = 120, maxRate: Double = 96000) {
    ring = .allocate(capacity: ringSize)
    ring.initialize(repeating: 0, count: ringSize)
    loopCap = Int(maxSeconds * maxRate)
    loopL = .allocate(capacity: loopCap)
    loopR = .allocate(capacity: loopCap)
    loopL.initialize(repeating: 0, count: loopCap)
    loopR.initialize(repeating: 0, count: loopCap)
  }

  var beatLen: Double { sampleRate * 60.0 / bpm }
  var loopLen: Double { loopE > loopS ? loopE - loopS : 0 }
}

let rt = RT()

// MARK: - Generic Processor Audio Unit (pre-amp channel select + recorder tap)

typealias ProcessFn = (
  _ input: UnsafeMutableAudioBufferListPointer,
  _ output: UnsafeMutableAudioBufferListPointer,
  _ frames: Int,
  _ sampleTime: Double
) -> Void

final class ProcessorAU: AUAudioUnit {
  private var inBus: AUAudioUnitBus!
  private var outBus: AUAudioUnitBus!
  private var _inputBusses: AUAudioUnitBusArray!
  private var _outputBusses: AUAudioUnitBusArray!
  private var pullBuffer: AVAudioPCMBuffer?
  private var outBuffer: AVAudioPCMBuffer?
  var process: ProcessFn?

  override init(
    componentDescription: AudioComponentDescription,
    options: AudioComponentInstantiationOptions = []
  ) throws {
    try super.init(componentDescription: componentDescription, options: options)
    let fmt = AVAudioFormat(standardFormatWithSampleRate: 48000, channels: 2)!
    inBus = try AUAudioUnitBus(format: fmt)
    inBus.maximumChannelCount = 64
    outBus = try AUAudioUnitBus(format: fmt)
    outBus.maximumChannelCount = 2
    _inputBusses = AUAudioUnitBusArray(audioUnit: self, busType: .input, busses: [inBus])
    _outputBusses = AUAudioUnitBusArray(audioUnit: self, busType: .output, busses: [outBus])
    maximumFramesToRender = 4096
  }

  override var inputBusses: AUAudioUnitBusArray { _inputBusses }
  override var outputBusses: AUAudioUnitBusArray { _outputBusses }

  override func allocateRenderResources() throws {
    try super.allocateRenderResources()
    pullBuffer = AVAudioPCMBuffer(pcmFormat: inBus.format, frameCapacity: maximumFramesToRender)
    outBuffer = AVAudioPCMBuffer(pcmFormat: outBus.format, frameCapacity: maximumFramesToRender)
  }

  override func deallocateRenderResources() {
    pullBuffer = nil
    outBuffer = nil
    super.deallocateRenderResources()
  }

  override var internalRenderBlock: AUInternalRenderBlock {
    return { [unowned self] _, timestamp, frameCount, _, outputData, _, pullInput in
      guard let pull = pullInput, let inBuf = self.pullBuffer, let scratch = self.outBuffer,
        frameCount <= inBuf.frameCapacity
      else { return kAudioUnitErr_NoConnection }

      inBuf.frameLength = frameCount
      let inABL = UnsafeMutableAudioBufferListPointer(inBuf.mutableAudioBufferList)
      for i in 0..<inABL.count { inABL[i].mDataByteSize = frameCount * 4 }
      var pullFlags = AudioUnitRenderActionFlags(rawValue: 0)
      let status = pull(&pullFlags, timestamp, frameCount, 0, inBuf.mutableAudioBufferList)
      if status != noErr { return status }

      let outABL = UnsafeMutableAudioBufferListPointer(outputData)
      let scratchABL = UnsafeMutableAudioBufferListPointer(scratch.mutableAudioBufferList)
      for i in 0..<outABL.count where outABL[i].mData == nil && i < scratchABL.count {
        outABL[i].mData = scratchABL[i].mData
      }
      for i in 0..<outABL.count { outABL[i].mDataByteSize = frameCount * 4 }

      if let fn = self.process {
        fn(inABL, outABL, Int(frameCount), timestamp.pointee.mSampleTime)
      } else {
        for ch in 0..<outABL.count {
          guard let dst = outABL[ch].mData else { continue }
          let src = inABL[min(ch, inABL.count - 1)].mData
          if let src = src { memcpy(dst, src, Int(frameCount) * 4) }
        }
      }
      return noErr
    }
  }
}

let preDesc = AudioComponentDescription(
  componentType: kAudioUnitType_Effect, componentSubType: fourCC("gspr"),
  componentManufacturer: fourCC("GStu"), componentFlags: 0, componentFlagsMask: 0)
let recDesc = AudioComponentDescription(
  componentType: kAudioUnitType_Effect, componentSubType: fourCC("gsrc"),
  componentManufacturer: fourCC("GStu"), componentFlags: 0, componentFlagsMask: 0)

AUAudioUnit.registerSubclass(ProcessorAU.self, as: preDesc, name: "GStu: PreAmp", version: 1)
AUAudioUnit.registerSubclass(ProcessorAU.self, as: recDesc, name: "GStu: Recorder", version: 1)

func instantiateSync(_ desc: AudioComponentDescription) -> AVAudioUnit? {
  var result: AVAudioUnit?
  let sem = DispatchSemaphore(value: 0)
  AVAudioUnit.instantiate(with: desc, options: []) { unit, _ in
    result = unit
    sem.signal()
  }
  _ = sem.wait(timeout: .now() + 3)
  return result
}

// MARK: - DSP Process Functions

let preProcess: ProcessFn = { input, output, frames, _ in
  let chCount = input.count
  let sel = rt.inputChannel
  let gain = rt.inputGain
  var peak = rt.inPeak
  var w = rt.ringWrite
  let ringSize = rt.ringSize
  let ring = rt.ring
  guard output.count > 0, let outL = output[0].mData?.assumingMemoryBound(to: Float.self) else {
    return
  }
  let outR = output.count > 1 ? output[1].mData?.assumingMemoryBound(to: Float.self) : nil
  let a = input[min(max(sel, 0), chCount - 1)].mData?.assumingMemoryBound(to: Float.self)
  let b = chCount > 1 ? input[1].mData?.assumingMemoryBound(to: Float.self) : nil
  for i in 0..<frames {
    var s: Float = 0
    if sel < 0, let a0 = input[0].mData?.assumingMemoryBound(to: Float.self) {
      s = (a0[i] + (b?[i] ?? a0[i])) * 0.5
    } else if let a = a {
      s = a[i]
    }
    s *= gain
    let mag = abs(s)
    if mag > peak { peak = mag }
    ring[w] = s
    w += 1
    if w >= ringSize { w = 0 }
    outL[i] = s
    outR?[i] = s
  }
  rt.inPeak = peak
  rt.ringWrite = w
}

let recProcess: ProcessFn = { input, output, frames, sampleTime in
  let inL = input[0].mData?.assumingMemoryBound(to: Float.self)
  let inR = input.count > 1 ? input[1].mData?.assumingMemoryBound(to: Float.self) : inL
  let outL = output[0].mData?.assumingMemoryBound(to: Float.self)
  let outR = output.count > 1 ? output[1].mData?.assumingMemoryBound(to: Float.self) : nil
  let mon: Float = rt.monitorOn ? 1 : 0

  let armed = rt.loopArmed
  let start = rt.loopS + rt.latency
  var end = rt.loopE > 0 ? rt.loopE + rt.latency : Double.greatestFiniteMagnitude
  let cap = rt.loopCap

  var outPk = rt.outPeak
  for i in 0..<frames {
    let l = inL?[i] ?? 0
    let r = inR?[i] ?? l
    if armed {
      let t = sampleTime + Double(i)
      if t >= start && t < end {
        let idx = Int(t - start)
        if idx < cap {
          rt.loopL[idx] = l
          rt.loopR[idx] = r
        } else if rt.loopE == 0 {
          // Capacity reached in Free mode: close on the last complete bar.
          let bars = max(1.0, floor(Double(cap) / max(rt.loopBar, 1)))
          rt.loopE = rt.loopS + bars * rt.loopBar
          end = rt.loopE + rt.latency
        }
      }
    }
    let ml = l * mon
    let mr = r * mon
    outL?[i] = ml
    outR?[i] = mr
    let mag = max(abs(ml), abs(mr))
    if mag > outPk { outPk = mag }
  }
  rt.outPeak = outPk
}

@inline(__always) func clickSample(_ n: Int, accent: Int, sound: Int, sr: Double) -> Float {
  let t = Double(n) / sr
  let up: Double = accent == 1 ? 1.5 : (accent == 2 ? 1.22 : 1.0)
  switch sound {
  case 1:  // steel
    let f = 2000.0 * up
    let env = exp(-t / 0.03)
    return Float(
      (sin(2 * .pi * f * t) + 0.6 * sin(2 * .pi * f * 1.48 * t) + 0.4 * sin(2 * .pi * f * 2.31 * t))
        * 0.32 * env)
  case 2:  // rim
    rt.noise = rt.noise &* 1_664_525 &+ 1_013_904_223
    let nz = Double(Int32(bitPattern: rt.noise)) / Double(Int32.max)
    let f = 1700.0 * up
    return Float(nz * 0.55 * exp(-t / 0.003) + sin(2 * .pi * f * t) * 0.55 * exp(-t / 0.007))
  case 3:  // digital
    let f = 1000.0 * up
    let sq: Double = sin(2 * .pi * f * t) >= 0 ? 1 : -1
    let env: Double = t < 0.002 ? t / 0.002 : (t < 0.028 ? 1 : 0)
    return Float(sq * 0.22 * env)
  default:  // wood
    let f = 1100.0 * up
    return Float(
      sin(2 * .pi * f * t) * exp(-t / 0.012) * 0.8 + sin(2 * .pi * f * 2.7 * t) * exp(-t / 0.004)
        * 0.25)
  }
}

func makeClockNode(format: AVAudioFormat) -> AVAudioSourceNode {
  return AVAudioSourceNode(format: format) { _, timestamp, frameCount, abl -> OSStatus in
    let buffers = UnsafeMutableAudioBufferListPointer(abl)
    guard let outL = buffers[0].mData?.assumingMemoryBound(to: Float.self) else { return noErr }
    let outR = buffers.count > 1 ? buffers[1].mData?.assumingMemoryBound(to: Float.self) : nil
    let t0 = timestamp.pointee.mSampleTime
    let sr = rt.sampleRate
    let beat = rt.beatLen
    let bpb = max(1, rt.beatsPerBar)
    let clickLen = Int(sr * 0.06)
    let vol = rt.metVolume
    let loopLen = rt.loopLen
    let tracksPeak = rt.outPeak
    var peak = tracksPeak

    for i in 0..<Int(frameCount) {
      let t = t0 + Double(i)
      var l: Float = 0
      var r: Float = 0

      // Metronome / count-in
      let inCountOrRec = rt.loopArmed && t >= rt.loopC && (rt.loopE == 0 || t < rt.loopE)
      let clickOn = rt.metEnabled || inCountOrRec
      if t >= rt.gridOrigin {
        let idx = Int(floor((t - rt.gridOrigin) / beat))
        if idx != rt.lastBeatIdx {
          rt.lastBeatIdx = idx
          if clickOn {
            let pos = idx % bpb
            rt.clickN = 0
            rt.clickAccent = pos == 0 ? 1 : ((bpb == 6 && pos == 3) ? 2 : 0)
          }
        }
      }
      if rt.clickN < clickLen {
        let level: Float = rt.clickAccent == 1 ? 1 : (rt.clickAccent == 2 ? 0.82 : 0.66)
        let s = clickSample(rt.clickN, accent: rt.clickAccent, sound: rt.sound, sr: sr) * vol * level
        l += s
        r += s
        rt.clickN += 1
      }

      // Drone (root + sub-octave + soft fifth, band-limited harmonic stack)
      let target: Float = rt.droneEnabled ? 0.16 : 0
      rt.droneGain += (target - rt.droneGain) * 0.0004
      if rt.droneGain > 0.0001 {
        let f = rt.droneFreq
        rt.dronePhase += f / sr
        if rt.dronePhase >= 1 { rt.dronePhase -= 1 }
        rt.droneSubPhase += (f * 0.5) / sr
        if rt.droneSubPhase >= 1 { rt.droneSubPhase -= 1 }
        rt.droneFifthPhase += (f * 1.5) / sr
        if rt.droneFifthPhase >= 1 { rt.droneFifthPhase -= 1 }
        let p = rt.dronePhase * 2 * .pi
        var saw = 0.0
        for k in 1...6 { saw += sin(p * Double(k)) / Double(k) }
        let s =
          Float(saw * 0.55 + sin(rt.droneSubPhase * 2 * .pi) * 0.6
            + sin(rt.droneFifthPhase * 2 * .pi) * 0.22) * rt.droneGain
        l += s
        r += s
      }

      // Loop playback — bar-locked to the record origin
      if loopLen > 0 && rt.playEnabled && t >= rt.loopE {
        let idx = Int((t - rt.loopS).truncatingRemainder(dividingBy: loopLen))
        if idx >= 0 && idx < rt.loopCap {
          l += rt.loopL[idx] * rt.loopGain
          r += rt.loopR[idx] * rt.loopGain
        }
      }

      outL[i] = l
      outR?[i] = r
      let m = max(abs(l), abs(r))
      if m > peak { peak = m }
    }
    rt.lastSampleTime = t0 + Double(frameCount)
    rt.outPeak = max(rt.outPeak, peak)
    return noErr
  }
}

// MARK: - CoreAudio Devices

struct AudioDevice {
  let id: AudioDeviceID
  let uid: String
  let name: String
  let inputs: Int
  let outputs: Int
}

func cfStringProperty(_ dev: AudioObjectID, _ selector: AudioObjectPropertySelector) -> String {
  var addr = AudioObjectPropertyAddress(
    mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain)
  var value: Unmanaged<CFString>?
  var size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
  let st = AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, &value)
  guard st == noErr, let v = value else { return "" }
  return v.takeRetainedValue() as String
}

func channelCount(_ dev: AudioDeviceID, input: Bool) -> Int {
  var addr = AudioObjectPropertyAddress(
    mSelector: kAudioDevicePropertyStreamConfiguration,
    mScope: input ? kAudioDevicePropertyScopeInput : kAudioDevicePropertyScopeOutput,
    mElement: kAudioObjectPropertyElementMain)
  var size: UInt32 = 0
  guard AudioObjectGetPropertyDataSize(dev, &addr, 0, nil, &size) == noErr, size > 0 else {
    return 0
  }
  let ptr = UnsafeMutableRawPointer.allocate(
    byteCount: Int(size), alignment: MemoryLayout<AudioBufferList>.alignment)
  defer { ptr.deallocate() }
  guard AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, ptr) == noErr else { return 0 }
  let abl = UnsafeMutableAudioBufferListPointer(ptr.assumingMemoryBound(to: AudioBufferList.self))
  return abl.reduce(0) { $0 + Int($1.mNumberChannels) }
}

func listDevices() -> [AudioDevice] {
  var addr = AudioObjectPropertyAddress(
    mSelector: kAudioHardwarePropertyDevices, mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain)
  var size: UInt32 = 0
  AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size)
  var ids = [AudioDeviceID](repeating: 0, count: Int(size) / MemoryLayout<AudioDeviceID>.size)
  AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &ids)
  return ids.map {
    AudioDevice(
      id: $0, uid: cfStringProperty($0, kAudioDevicePropertyDeviceUID),
      name: cfStringProperty($0, kAudioObjectPropertyName),
      inputs: channelCount($0, input: true), outputs: channelCount($0, input: false))
  }
}

func defaultDevice(input: Bool) -> AudioDeviceID {
  var addr = AudioObjectPropertyAddress(
    mSelector: input
      ? kAudioHardwarePropertyDefaultInputDevice : kAudioHardwarePropertyDefaultOutputDevice,
    mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
  var id = AudioDeviceID(0)
  var size = UInt32(MemoryLayout<AudioDeviceID>.size)
  AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &id)
  return id
}

func setDevice(_ unit: AudioUnit, _ id: AudioDeviceID) -> OSStatus {
  var dev = id
  return AudioUnitSetProperty(
    unit, kAudioOutputUnitProperty_CurrentDevice, kAudioUnitScope_Global, 0, &dev,
    UInt32(MemoryLayout<AudioDeviceID>.size))
}

func devicesJSON() -> [String: Any] {
  let devs = listDevices()
  let defIn = defaultDevice(input: true)
  let defOut = defaultDevice(input: false)
  return [
    "inputs": devs.filter { $0.inputs > 0 }.map {
      ["uid": $0.uid, "name": $0.name, "channels": $0.inputs, "isDefault": $0.id == defIn]
    },
    "outputs": devs.filter { $0.outputs > 0 }.map {
      ["uid": $0.uid, "name": $0.name, "channels": $0.outputs, "isDefault": $0.id == defOut]
    },
  ]
}

// MARK: - Guitar Rig Discovery

let guitarKeywords = [
  "archetype", "guitar rig", "tonex", "amplitube", "neuralampmodeler", "showtime", "gtr amp",
  "voltage amps guitar", "cla guitars", "jjp-guitars", "soldano", "fortin", "parallax",
  "morgan amps", "mantra",
]

func rigId(_ d: AudioComponentDescription) -> String {
  "\(d.componentType)-\(d.componentSubType)-\(d.componentManufacturer)"
}

func listRigs() -> [AVAudioUnitComponent] {
  let any = AudioComponentDescription(
    componentType: 0, componentSubType: 0, componentManufacturer: 0, componentFlags: 0,
    componentFlagsMask: 0)
  return AVAudioUnitComponentManager.shared().components(matching: any).filter { c in
    let t = c.audioComponentDescription.componentType
    guard t == kAudioUnitType_Effect || t == kAudioUnitType_MusicEffect else { return false }
    let hay = "\(c.manufacturerName) \(c.name)".lowercased()
    if c.manufacturerName == "Neural DSP" { return true }
    return guitarKeywords.contains { hay.contains($0) }
  }.sorted { a, b in
    let aNeural = a.manufacturerName == "Neural DSP" ? 0 : 1
    let bNeural = b.manufacturerName == "Neural DSP" ? 0 : 1
    if aNeural != bNeural { return aNeural < bNeural }
    if a.manufacturerName != b.manufacturerName { return a.manufacturerName < b.manufacturerName }
    return a.name < b.name
  }
}

func rigsJSON() -> [[String: Any]] {
  listRigs().map {
    ["id": rigId($0.audioComponentDescription), "name": $0.name, "manufacturer": $0.manufacturerName]
  }
}

// MARK: - Rig Window (hide on close; unload only via "None")

final class RigWindowController: NSObject, NSWindowDelegate {
  var panel: NSPanel?

  func present(_ vc: NSViewController, title: String) {
    close()
    var size = vc.preferredContentSize
    if size.width < 100 || size.height < 100 { size = vc.view.frame.size }
    if size.width < 100 || size.height < 100 { size = NSSize(width: 960, height: 640) }
    let p = NSPanel(
      contentRect: NSRect(origin: .zero, size: size),
      styleMask: [.titled, .closable, .miniaturizable], backing: .buffered, defer: false)
    p.title = "\(title) — Guitar Studio Rig"
    p.contentViewController = vc
    p.setContentSize(size)
    p.level = .floating
    p.hidesOnDeactivate = false
    p.isReleasedWhenClosed = false
    p.delegate = self
    p.center()
    panel = p
    show()
  }

  func show() {
    guard let p = panel else { return }
    NSApp.activate(ignoringOtherApps: true)
    p.makeKeyAndOrderFront(nil)
    emit(["type": "rig_window", "visible": true])
  }

  func hide() {
    panel?.orderOut(nil)
    emit(["type": "rig_window", "visible": false])
  }

  func close() {
    panel?.delegate = nil
    panel?.orderOut(nil)
    panel?.contentViewController = nil
    panel = nil
  }

  func windowShouldClose(_ sender: NSWindow) -> Bool {
    hide()  // closing only hides — audio keeps flowing through the rig
    return false
  }
}

// MARK: - Studio Engine

final class StudioEngine {
  var engine = AVAudioEngine()
  var preNode: AVAudioUnit?
  var recNode: AVAudioUnit?
  var clockNode: AVAudioSourceNode?
  let guitarBus = AVAudioMixerNode()
  var rigNode: AVAudioUnit?
  var rigName = ""
  var rigIdLoaded = "none"
  let rigWindow = RigWindowController()

  var inputUID = "default"
  var outputUID = "default"
  var running = false
  var hasInput = false
  var lastError: String?
  var tunerEnabled = false

  let supportDir: URL = {
    let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("GuitarStudio", isDirectory: true)
    try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
    return u
  }()

  func resolve(_ uid: String, input: Bool) -> AudioDeviceID? {
    let devs = listDevices().filter { input ? $0.inputs > 0 : $0.outputs > 0 }
    if uid != "default", let d = devs.first(where: { $0.uid == uid }) { return d.id }
    if uid == "default" {
      // Prefer a connected Focusrite / Scarlett interface when on "default"
      if let f = devs.first(where: {
        let n = $0.name.lowercased()
        return n.contains("scarlett") || n.contains("focusrite")
      }) {
        return f.id
      }
      return defaultDevice(input: input)
    }
    return nil
  }

  func rebuild() {
    let wasLoopArmed = rt.loopArmed
    if running { engine.stop() }
    if let rig = rigNode { engine.detach(rig) }
    engine = AVAudioEngine()
    running = false
    lastError = nil

    let e = engine
    e.attach(guitarBus)

    // Output device
    if let outID = resolve(outputUID, input: false), let ou = e.outputNode.audioUnit {
      let st = setDevice(ou, outID)
      if st != noErr { log("Output device select failed: \(st)") }
    }
    let outFmt = e.outputNode.outputFormat(forBus: 0)
    let sr = outFmt.sampleRate > 0 ? outFmt.sampleRate : 48000
    rt.sampleRate = sr
    let stereo = AVAudioFormat(standardFormatWithSampleRate: sr, channels: 2)!

    // Input device + channel select pre-amp
    hasInput = false
    if let inID = resolve(inputUID, input: true), channelCount(inID, input: true) > 0 {
      let inNode = e.inputNode
      if let iu = inNode.audioUnit {
        let st = setDevice(iu, inID)
        if st != noErr { log("Input device select failed: \(st)") }
      }
      let hw = inNode.outputFormat(forBus: 0)
      if hw.channelCount > 0 && hw.sampleRate > 0, let pre = instantiateSync(preDesc) {
        (pre.auAudioUnit as? ProcessorAU)?.process = preProcess
        rt.inputRate = hw.sampleRate
        let preStereo = AVAudioFormat(standardFormatWithSampleRate: hw.sampleRate, channels: 2)!
        e.attach(pre)
        e.connect(inNode, to: pre, format: hw)
        if let rig = rigNode {
          e.attach(rig)
          e.connect(pre, to: rig, format: preStereo)
          e.connect(rig, to: guitarBus, format: preStereo)
        } else {
          e.connect(pre, to: guitarBus, format: preStereo)
        }
        preNode = pre
        hasInput = true
      }
    }

    // Recorder tap (post-rig) → main mix
    if let rec = instantiateSync(recDesc) {
      (rec.auAudioUnit as? ProcessorAU)?.process = recProcess
      e.attach(rec)
      e.connect(guitarBus, to: rec, format: stereo)
      e.connect(rec, to: e.mainMixerNode, format: stereo)
      recNode = rec
    } else {
      e.connect(guitarBus, to: e.mainMixerNode, format: stereo)
    }

    // Master clock: metronome, drone, loop playback
    let clock = makeClockNode(format: stereo)
    e.attach(clock)
    e.connect(clock, to: e.mainMixerNode, format: stereo)
    clockNode = clock

    e.prepare()
    do {
      try e.start()
      running = true
    } catch {
      lastError = "Audio engine failed to start: \(error.localizedDescription)"
      log(lastError!)
    }

    updateLatency()
    // The engine timeline restarts; re-anchor grid and any loop.
    let now = rt.lastSampleTime
    rt.lastSampleTime = 0
    rt.gridOrigin = 0
    rt.lastBeatIdx = Int.min
    if wasLoopArmed && rt.loopLen > 0 {
      let len = rt.loopLen
      rt.loopS = 0
      rt.loopC = -rt.loopBar
      rt.loopE = len
    } else {
      rt.loopArmed = false
      rt.loopE = 0
    }
    _ = now
  }

  func updateLatency() {
    var lat = 0.0
    if hasInput { lat += engine.inputNode.presentationLatency }
    lat += engine.outputNode.presentationLatency
    if let rig = rigNode { lat += rig.auAudioUnit.latency }
    // Add one hardware IO buffer each way (~typical 256 frames) as a safety estimate.
    rt.latency = max(0, lat * rt.sampleRate + 2 * 256)
  }

  func reconnectInputChain() {
    guard let pre = preNode, hasInput else { return }
    let fmt = AVAudioFormat(standardFormatWithSampleRate: rt.inputRate, channels: 2)!
    engine.disconnectNodeOutput(pre)
    if let rig = rigNode {
      if rig.engine == nil { engine.attach(rig) }
      engine.disconnectNodeOutput(rig)
      engine.connect(pre, to: rig, format: fmt)
      engine.connect(rig, to: guitarBus, format: fmt)
    } else {
      engine.connect(pre, to: guitarBus, format: fmt)
    }
    if !engine.isRunning {
      try? engine.start()
    }
    updateLatency()
  }

  // MARK: Rig

  func statePath(_ id: String) -> URL {
    let dir = supportDir.appendingPathComponent("rigs", isDirectory: true)
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    return dir.appendingPathComponent("\(id).plist")
  }

  func saveRigState() {
    guard let rig = rigNode, let st = rig.auAudioUnit.fullState,
      let data = try? PropertyListSerialization.data(
        fromPropertyList: st, format: .binary, options: 0)
    else { return }
    try? data.write(to: statePath(rigIdLoaded))
  }

  func loadRig(_ id: String, reply: @escaping (Bool, String?) -> Void) {
    if id == "none" {
      unloadRig()
      reply(true, nil)
      return
    }
    guard let comp = listRigs().first(where: { rigId($0.audioComponentDescription) == id }) else {
      reply(false, "Rig not found")
      return
    }
    unloadRig()
    AVAudioUnit.instantiate(with: comp.audioComponentDescription, options: [.loadOutOfProcess]) {
      unit, err in
      DispatchQueue.main.async {
        guard let unit = unit else {
          reply(false, err?.localizedDescription ?? "Failed to load \(comp.name)")
          return
        }
        if let data = try? Data(contentsOf: self.statePath(id)),
          let st = try? PropertyListSerialization.propertyList(from: data, format: nil)
            as? [String: Any]
        {
          unit.auAudioUnit.fullState = st
        }
        self.rigNode = unit
        self.rigName = comp.name
        self.rigIdLoaded = id
        self.engine.attach(unit)
        self.reconnectInputChain()
        unit.auAudioUnit.requestViewController { vc in
          DispatchQueue.main.async {
            if let vc = vc {
              self.rigWindow.present(vc, title: comp.name)
            } else {
              log("\(comp.name) has no custom view")
            }
          }
        }
        reply(true, nil)
      }
    }
  }

  func unloadRig() {
    guard let rig = rigNode else { return }
    saveRigState()
    rigWindow.close()
    rigNode = nil
    rigName = ""
    rigIdLoaded = "none"
    engine.disconnectNodeOutput(rig)
    engine.disconnectNodeInput(rig)
    engine.detach(rig)
    reconnectInputChain()
  }

  // MARK: Looper

  func barLen() -> Double { rt.beatLen * Double(max(1, rt.beatsPerBar)) }

  func nextBarBoundary(after t: Double) -> Double {
    let bar = barLen()
    let k = ceil((t - rt.gridOrigin) / bar)
    return rt.gridOrigin + max(0, k) * bar
  }

  func record(turns: Int) {
    let now = rt.lastSampleTime
    let bar = barLen()
    var c: Double
    if rt.metEnabled {
      c = nextBarBoundary(after: now + rt.sampleRate * 0.04)
    } else {
      c = now + rt.sampleRate * 0.08
      rt.gridOrigin = c
      rt.lastBeatIdx = Int.min
    }
    rt.loopArmed = false
    rt.loopBar = bar
    rt.loopC = c
    rt.loopS = c + bar
    rt.loopE = turns > 0 ? rt.loopS + Double(turns) * bar : 0
    rt.playEnabled = true
    rt.loopArmed = true
  }

  func space() {
    let now = rt.lastSampleTime
    guard rt.loopArmed else { return }
    if now < rt.loopS {
      // Still counting in → cancel
      rt.loopArmed = false
      rt.loopE = 0
      return
    }
    if rt.loopE == 0 || now < rt.loopE {
      // Recording → snap to nearest bar boundary (minimum one bar)
      let elapsed = now - rt.loopS
      let bars = max(1.0, (elapsed / rt.loopBar).rounded())
      rt.loopE = rt.loopS + bars * rt.loopBar
      return
    }
    rt.playEnabled.toggle()
  }

  func clearLoop() {
    rt.loopArmed = false
    rt.loopE = 0
    rt.loopS = 0
  }

  func phase() -> String {
    let t = rt.lastSampleTime
    if !rt.loopArmed { return "idle" }
    if t < rt.loopC { return "armed" }
    if t < rt.loopS { return "countin" }
    if rt.loopE == 0 || t < rt.loopE { return "recording" }
    return rt.playEnabled ? "playing" : "stopped"
  }

  func exportLoop() -> String? {
    let len = Int(rt.loopLen)
    guard len > 0 else { return nil }
    let fade = min(Int(rt.sampleRate * 0.003), len / 4)
    let dir = FileManager.default.urls(for: .musicDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("Guitar Studio/Takes", isDirectory: true)
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    let df = DateFormatter()
    df.dateFormat = "yyyy-MM-dd_HH-mm-ss"
    let url = dir.appendingPathComponent("take-\(df.string(from: Date())).wav")
    guard
      let fmt = AVAudioFormat(
        commonFormat: .pcmFormatFloat32, sampleRate: rt.sampleRate, channels: 2, interleaved: false),
      let buf = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: AVAudioFrameCount(len))
    else { return nil }
    buf.frameLength = AVAudioFrameCount(len)
    let l = buf.floatChannelData![0]
    let r = buf.floatChannelData![1]
    for i in 0..<len {
      var g: Float = 1
      if i < fade { g = Float(i) / Float(fade) } else if i > len - fade {
        g = Float(len - i) / Float(fade)
      }
      l[i] = rt.loopL[i] * g
      r[i] = rt.loopR[i] * g
    }
    let settings: [String: Any] = [
      AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rt.sampleRate,
      AVNumberOfChannelsKey: 2, AVLinearPCMBitDepthKey: 24, AVLinearPCMIsFloatKey: false,
      AVLinearPCMIsBigEndianKey: false,
    ]
    do {
      let file = try AVAudioFile(
        forWriting: url, settings: settings, commonFormat: .pcmFormatFloat32, interleaved: false)
      try file.write(from: buf)
      return url.path
    } catch {
      log("WAV export failed: \(error.localizedDescription)")
      return nil
    }
  }

  func shutdown() {
    saveRigState()
    engine.stop()
  }
}

let studio = StudioEngine()

// MARK: - Tuner (YIN on decimated input)

func detectPitch() -> [String: Any]? {
  let n = 2048
  var x = [Float](repeating: 0, count: n / 2)
  var w = rt.ringWrite - n
  if w < 0 { w += rt.ringSize }
  var rms: Float = 0
  for i in 0..<(n / 2) {
    let a = rt.ring[(w + 2 * i) % rt.ringSize]
    let b = rt.ring[(w + 2 * i + 1) % rt.ringSize]
    let v = (a + b) * 0.5
    x[i] = v
    rms += v * v
  }
  rms = sqrt(rms / Float(n / 2))
  if rms < 0.004 { return nil }

  let sr = rt.inputRate / 2
  let size = x.count
  let half = size / 2
  var d = [Float](repeating: 0, count: half)
  for tau in 1..<half {
    var s: Float = 0
    for i in 0..<half {
      let diff = x[i] - x[i + tau]
      s += diff * diff
    }
    d[tau] = s
  }
  var cm = [Float](repeating: 1, count: half)
  var running: Float = 0
  for tau in 1..<half {
    running += d[tau]
    cm[tau] = running > 0 ? d[tau] * Float(tau) / running : 1
  }
  let minTau = max(2, Int(sr / 1200))
  var est = -1
  var tau = minTau
  while tau < half {
    if cm[tau] < 0.15 {
      while tau + 1 < half && cm[tau + 1] < cm[tau] { tau += 1 }
      est = tau
      break
    }
    tau += 1
  }
  if est < 1 { return nil }
  var better = Double(est)
  if est > 1 && est < half - 1 {
    let s0 = cm[est - 1]
    let s1 = cm[est]
    let s2 = cm[est + 1]
    let denom = s0 + s2 - 2 * s1
    if abs(denom) > 1e-9 { better += Double((s0 - s2) / (2 * denom)) }
  }
  let freq = sr / better
  guard freq > 40 && freq < 1400 else { return nil }
  let midiF = 69 + 12 * log2(freq / 440)
  let midi = Int(midiF.rounded())
  let cents = (midiF - Double(midi)) * 100
  let names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
  return [
    "type": "tuner", "freq": freq, "midi": midi, "note": names[((midi % 12) + 12) % 12],
    "octave": midi / 12 - 1, "cents": cents, "clarity": Double(1 - cm[est]),
  ]
}

// MARK: - PDF & EPUB

var pdfCache: [String: PDFDocument] = [:]
let cacheDir: URL = {
  let u = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
    .appendingPathComponent("GuitarStudio/pdf", isDirectory: true)
  try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
  return u
}()

func pdfDoc(_ path: String) -> PDFDocument? {
  if let d = pdfCache[path] { return d }
  guard let d = PDFDocument(url: URL(fileURLWithPath: path)) else { return nil }
  pdfCache[path] = d
  return d
}

func renderPdf(path: String, page: Int, width: Double, crop: [Double]?) -> [String: Any]? {
  guard let doc = pdfDoc(path) else { return nil }
  let idx = min(max(page, 1), doc.pageCount) - 1
  guard let pg = doc.page(at: idx) else { return nil }
  let cropTag = crop.map { c in c.map { String(format: "%.2f", $0) }.joined(separator: "_") } ?? "full"
  let key = "\(abs(path.hashValue))-p\(idx + 1)-w\(Int(width))-\(cropTag).jpg"
  let url = cacheDir.appendingPathComponent(key)
  let bounds = pg.bounds(for: .mediaBox)
  let rotated = pg.rotation % 180 != 0
  let pw = rotated ? bounds.height : bounds.width
  let ph = rotated ? bounds.width : bounds.height
  let scale = width / max(pw, 1)
  let fullW = Int(max(1, pw * scale))
  let fullH = Int(max(1, ph * scale))

  var jpgData: Data? = try? Data(contentsOf: url)
  var outW = Double(fullW)
  var outH = Double(fullH)

  if jpgData == nil {
    guard let cs = CGColorSpace(name: CGColorSpace.sRGB),
      let ctx = CGContext(
        data: nil, width: fullW, height: fullH, bitsPerComponent: 8, bytesPerRow: 0,
        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
    else { return nil }
    ctx.setFillColor(NSColor.white.cgColor)
    ctx.fill(CGRect(x: 0, y: 0, width: fullW, height: fullH))
    ctx.saveGState()
    ctx.scaleBy(x: scale, y: scale)
    pg.draw(with: .mediaBox, to: ctx)
    ctx.restoreGState()
    guard var cgImg = ctx.makeImage() else { return nil }

    if let c = crop, c.count == 4 {
      let cx = max(0, min(1, c[0])) * Double(fullW)
      let cy = max(0, min(1, c[1])) * Double(fullH)
      let cw = max(32, min(Double(fullW) - cx, c[2] * Double(fullW)))
      let ch = max(32, min(Double(fullH) - cy, c[3] * Double(fullH)))
      if let cropped = cgImg.cropping(to: CGRect(x: cx, y: cy, width: cw, height: ch)) {
        cgImg = cropped
        outW = cw
        outH = ch
      }
    }

    let rep = NSBitmapImageRep(cgImage: cgImg)
    guard let encoded = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.84])
    else { return nil }
    try? encoded.write(to: url)
    jpgData = encoded
  } else if let c = crop, c.count == 4 {
    outW = c[2] * Double(fullW)
    outH = c[3] * Double(fullH)
  }

  guard let finalData = jpgData else { return nil }
  return [
    "path": url.path,
    "dataUrl": "data:image/jpeg;base64,\(finalData.base64EncodedString())",
    "page": idx + 1,
    "pageCount": doc.pageCount,
    "label": pg.label ?? "",
    "width": outW,
    "height": outH,
  ]
}

func runProcess(_ exe: String, _ args: [String]) -> Data {
  let p = Process()
  p.executableURL = URL(fileURLWithPath: exe)
  p.arguments = args
  let pipe = Pipe()
  p.standardOutput = pipe
  p.standardError = FileHandle.nullDevice
  do { try p.run() } catch { return Data() }
  let data = pipe.fileHandleForReading.readDataToEndOfFile()
  p.waitUntilExit()
  return data
}

func epubChapters(_ path: String) -> [String] {
  let listing = String(data: runProcess("/usr/bin/unzip", ["-Z1", path]), encoding: .utf8) ?? ""
  return listing.split(separator: "\n").map(String.init)
    .filter { $0.hasSuffix(".xhtml") || $0.hasSuffix(".html") || $0.hasSuffix(".htm") }
    .sorted { $0.localizedStandardCompare($1) == .orderedAscending }
}

func epubText(_ path: String, entry: String) -> String {
  let raw = String(data: runProcess("/usr/bin/unzip", ["-p", path, entry]), encoding: .utf8) ?? ""
  var s = raw
  if let r = s.range(of: "<body", options: .caseInsensitive) { s = String(s[r.lowerBound...]) }
  for tag in ["</p>", "<br", "</h1>", "</h2>", "</h3>", "</li>", "</div>"] {
    s = s.replacingOccurrences(of: tag, with: "\n\(tag)", options: .caseInsensitive)
  }
  s = s.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
  for (k, v) in [("&nbsp;", " "), ("&amp;", "&"), ("&lt;", "<"), ("&gt;", ">"), ("&#8217;", "’"),
    ("&rsquo;", "’"), ("&lsquo;", "‘"), ("&ldquo;", "“"), ("&rdquo;", "”"), ("&quot;", "\"")]
  {
    s = s.replacingOccurrences(of: k, with: v)
  }
  s = s.replacingOccurrences(of: "\n[ \t]*\n+", with: "\n\n", options: .regularExpression)
  return s.trimmingCharacters(in: .whitespacesAndNewlines)
}

// MARK: - Command Handling

func stateJSON() -> [String: Any] {
  [
    "running": studio.running, "hasInput": studio.hasInput, "sampleRate": rt.sampleRate,
    "inputUID": studio.inputUID, "outputUID": studio.outputUID, "rigId": studio.rigIdLoaded,
    "rigName": studio.rigName, "error": studio.lastError ?? NSNull(),
    "latencyMs": rt.latency / rt.sampleRate * 1000,
  ]
}

func handle(_ line: String) {
  guard let data = line.data(using: .utf8),
    let msg = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
    let cmd = msg["cmd"] as? String
  else { return }
  let id = msg["id"] ?? NSNull()

  func reply(_ result: Any = [String: Any](), ok: Bool = true, error: String? = nil) {
    var r: [String: Any] = ["type": "response", "id": id, "ok": ok, "result": result]
    if let e = error { r["error"] = e }
    emit(r)
  }

  switch cmd {
  case "hello":
    reply(["devices": devicesJSON(), "rigs": rigsJSON(), "state": stateJSON()])
  case "list_devices":
    reply(devicesJSON())
  case "list_rigs":
    reply(rigsJSON())
  case "set_io":
    if let v = msg["inputUID"] as? String { studio.inputUID = v }
    if let v = msg["outputUID"] as? String { studio.outputUID = v }
    if let ch = msg["channel"] as? String { rt.inputChannel = ch == "ch2" ? 1 : (ch == "stereo" ? -1 : 0) }
    if let g = msg["gainDb"] as? Double { rt.inputGain = Float(pow(10, g / 20)) }
    if let m = msg["monitor"] as? Bool { rt.monitorOn = m }
    studio.rebuild()
    reply(stateJSON())
  case "set_channel":
    if let ch = msg["channel"] as? String { rt.inputChannel = ch == "ch2" ? 1 : (ch == "stereo" ? -1 : 0) }
    reply()
  case "set_gain":
    if let g = msg["gainDb"] as? Double { rt.inputGain = Float(pow(10, g / 20)) }
    reply()
  case "set_monitor":
    if let m = msg["monitor"] as? Bool { rt.monitorOn = m }
    reply()
  case "load_rig":
    let rid = (msg["rigId"] as? String) ?? "none"
    studio.loadRig(rid) { ok, err in
      reply(stateJSON(), ok: ok, error: err)
    }
  case "show_rig":
    studio.rigWindow.show()
    reply()
  case "hide_rig":
    studio.rigWindow.hide()
    reply()
  case "metronome":
    if let v = msg["bpm"] as? Double { rt.bpm = min(260, max(30, v)) }
    if let v = msg["beatsPerBar"] as? Int { rt.beatsPerBar = max(1, v) }
    if let v = msg["volume"] as? Double { rt.metVolume = Float(v) }
    if let v = msg["sound"] as? String {
      rt.sound = ["wood": 0, "steel": 1, "rim": 2, "digital": 3][v] ?? 0
    }
    if let v = msg["enabled"] as? Bool, v != rt.metEnabled {
      if v {
        if rt.loopArmed && rt.loopLen > 0 {
          rt.gridOrigin = rt.loopS
        } else if !rt.loopArmed {
          rt.gridOrigin = rt.lastSampleTime + rt.sampleRate * 0.03
        }
        rt.lastBeatIdx = Int.min
      }
      rt.metEnabled = v
    }
    reply()
  case "drone":
    if let m = msg["midi"] as? Double { rt.droneFreq = 440 * pow(2, (m - 69) / 12) }
    if let e = msg["enabled"] as? Bool { rt.droneEnabled = e }
    reply()
  case "looper_record":
    studio.record(turns: (msg["turns"] as? Int) ?? 0)
    reply()
  case "looper_space":
    studio.space()
    reply()
  case "looper_clear":
    studio.clearLoop()
    reply()
  case "looper_export":
    if let p = studio.exportLoop(), let d = try? Data(contentsOf: URL(fileURLWithPath: p)) {
      reply(["path": p, "dataUrl": "data:audio/wav;base64,\(d.base64EncodedString())"])
    } else {
      reply(ok: false, error: "No loop recorded")
    }
  case "tuner":
    studio.tunerEnabled = (msg["enabled"] as? Bool) ?? false
    reply()
  case "render_pdf":
    let path = (msg["path"] as? String) ?? ""
    let page = (msg["page"] as? Int) ?? 1
    let width = (msg["width"] as? Double) ?? 1300
    let crop = msg["cropBox"] as? [Double]
    if let r = renderPdf(path: path, page: page, width: width, crop: crop) { reply(r) } else {
      reply(ok: false, error: "Could not render \(path)")
    }
  case "epub_chapters":
    reply(epubChapters((msg["path"] as? String) ?? ""))
  case "epub_read":
    reply(["text": epubText((msg["path"] as? String) ?? "", entry: (msg["entry"] as? String) ?? "")])
  case "quit":
    studio.shutdown()
    exit(0)
  default:
    reply(ok: false, error: "Unknown command \(cmd)")
  }
}

// MARK: - Main

let app = NSApplication.shared
app.setActivationPolicy(.accessory)

Thread {
  while let line = readLine(strippingNewline: true) {
    DispatchQueue.main.async { handle(line) }
  }
  DispatchQueue.main.async {
    studio.shutdown()
    exit(0)
  }
}.start()

func dbfs(_ v: Float) -> Double { v <= 0.00001 ? -100 : Double(20 * log10(v)) }

// Status telemetry at ~30 Hz
Timer.scheduledTimer(withTimeInterval: 1.0 / 30.0, repeats: true) { _ in
  let inPk = rt.inPeak
  let outPk = rt.outPeak
  rt.inPeak = 0
  rt.outPeak = 0
  let t = rt.lastSampleTime
  let beat = rt.beatLen
  let bpb = max(1, rt.beatsPerBar)
  var beatInBar = -1
  if t >= rt.gridOrigin && (rt.metEnabled || rt.loopArmed) {
    beatInBar = Int(floor((t - rt.gridOrigin) / beat)) % bpb
  }
  var pos = 0.0
  var countInBeat = -1
  let ph = studio.phase()
  if ph == "countin" { countInBeat = Int(floor((t - rt.loopC) / beat)) }
  if ph == "recording" { pos = (t - rt.loopS) / rt.loopBar }
  if (ph == "playing" || ph == "stopped") && rt.loopLen > 0 {
    pos = (t - rt.loopS).truncatingRemainder(dividingBy: rt.loopLen) / rt.loopLen
  }
  emit([
    "type": "status", "inDb": dbfs(inPk), "outDb": dbfs(outPk), "phase": ph,
    "beat": beatInBar, "countInBeat": countInBeat, "position": pos,
    "loopBars": rt.loopBar > 0 ? rt.loopLen / rt.loopBar : 0,
    "targetBars": rt.loopE > 0 && rt.loopBar > 0 ? (rt.loopE - rt.loopS) / rt.loopBar : 0,
    "metronome": rt.metEnabled, "running": studio.running,
  ])
}

Timer.scheduledTimer(withTimeInterval: 1.0 / 12.0, repeats: true) { _ in
  guard studio.tunerEnabled, studio.hasInput else { return }
  if let r = detectPitch() { emit(r) } else { emit(["type": "tuner", "freq": 0]) }
}

// Request microphone access (attributed to Guitar Studio.app) then start the engine.
switch AVCaptureDevice.authorizationStatus(for: .audio) {
case .authorized:
  studio.rebuild()
  emit(["type": "ready", "state": stateJSON()])
default:
  AVCaptureDevice.requestAccess(for: .audio) { granted in
    DispatchQueue.main.async {
      if !granted { log("Microphone access denied — enable it in System Settings › Privacy › Microphone") }
      studio.rebuild()
      emit(["type": "ready", "state": stateJSON()])
    }
  }
}

app.run()
