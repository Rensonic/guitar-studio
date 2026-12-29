/**
 * Local macOS paths linking the code repo (~/Dev/guitar-app)
 * to the iCloud Drive documentation & 18-book Bibliography folder.
 */
export const STUDIO_PATHS = {
  docsRoot:
    "/Users/renzoalvarez/Library/Mobile Documents/com~apple~CloudDocs/Gemini Drive/Guitar App",
  bibliographyDir:
    "/Users/renzoalvarez/Library/Mobile Documents/com~apple~CloudDocs/Gemini Drive/Guitar App/Bibliography",
  appIndexSource:
    "/Users/renzoalvarez/Library/Mobile Documents/com~apple~CloudDocs/Gemini Drive/Guitar App/app_index_v2.json",
} as const;

export const APP_CONSTRAINTS = {
  nonLinear: true,
  numbered: false,
  timedSessions: false,
  streakTracking: false,
} as const;
