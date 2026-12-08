import { InjectionToken } from '@angular/core';

/**
 * Runtime config, set by `config.js` (served next to `index.html`, loaded before the app).
 * Editing that file points a built app at another API without rebuilding.
 */
export interface ConduitConfig {
  apiUrl?: unknown;
}

declare global {
  interface Window {
    __CONDUIT_CONFIG__?: ConduitConfig;
  }
}

export const DEFAULT_API_URL = 'https://api.realworld.show/api';

/**
 * Returns the API base URL (including `/api`, no trailing slash).
 *
 * - Missing config, or `apiUrl` missing, null or blank → the public demo API.
 * - A string → trimmed, trailing slashes removed.
 * - Anything else throws: falling back would silently send logins to the demo API.
 */
export function resolveApiUrl(config: ConduitConfig | undefined): string {
  const apiUrl = config?.apiUrl;
  if (apiUrl === undefined || apiUrl === null) {
    return DEFAULT_API_URL;
  }
  if (typeof apiUrl !== 'string') {
    throw new Error(`window.__CONDUIT_CONFIG__.apiUrl must be a string, got ${typeof apiUrl}`);
  }
  const trimmed = apiUrl.trim().replace(/\/+$/, '');
  return trimmed || DEFAULT_API_URL;
}

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => resolveApiUrl(window.__CONDUIT_CONFIG__),
});
