import { env } from '../config/env';

/**
 * Trusted browser origins for cookie-authenticated requests.
 *
 * Vercel serves the same app through several aliases and preview URLs. Keep
 * previews explicit in CLIENT_URLS instead of trusting every matching
 * `vercel.app` hostname.
 */
function splitOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function trustedOrigins(): string[] {
  return Array.from(
    new Set([
      ...splitOrigins(env.CLIENT_URL),
      ...splitOrigins(env.CLIENT_URLS),
      'http://localhost:3000',
    ])
  );
}

export function isTrustedOrigin(origin: string): boolean {
  const normalized = origin.trim().replace(/\/$/, '');
  return trustedOrigins().includes(normalized);
}

/** CORS callback that reflects only trusted browser origins. */
export function corsOrigin(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean | string) => void
) {
  // Non-browser clients (curl, server-to-server) send no Origin header.
  if (!origin) return callback(null, true);
  return callback(null, isTrustedOrigin(origin) ? origin : false);
}
