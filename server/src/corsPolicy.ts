// corsPolicy.ts — which other web origins a browser may let call this API.
//
// The PWA is served by this same server, so it is same-origin and needs no CORS at all.
// The old default was `cors()` with no options, i.e. `Access-Control-Allow-Origin: *`.
// With no auth on the API, that let any website opened in a browser that can reach the
// server read every endpoint (weight, food log, cycle, photos) and send the preflighted
// JSON POST that /api/dev/reset accepts. Now: exactly CORS_ORIGIN when it is set,
// otherwise only loopback dev servers (Expo web on another port during development).

import type { CorsOptions } from 'cors';

const LOOPBACK = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** True when a browser request from `origin` may read the response. */
export function isAllowedOrigin(origin: string | undefined, pinned: string | undefined = process.env.CORS_ORIGIN): boolean {
  if (!origin) return false; // same-origin and non-browser requests carry no Origin to answer
  if (pinned) return origin === pinned;
  return LOOPBACK.test(origin);
}

export function corsOptions(pinned: string | undefined = process.env.CORS_ORIGIN): CorsOptions {
  return { origin: (origin, cb) => cb(null, isAllowedOrigin(origin, pinned)) };
}
