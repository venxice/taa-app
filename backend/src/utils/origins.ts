import { env } from '../config/env';

/**
 * Trusted browser origins for cookie-authenticated requests.
 *
 * Vercel serves the same app through several aliases and per-deployment URLs,
 * so a single CLIENT_URL is not enough. Preview URLs are allowed only for the
 * known project names.
 */
const VERCEL_ORIGIN_PATTERNS = [
  /^https:\/\/taa-app(?:-[a-z0-9-]+)?\.vercel\.app$/,
  /^https:\/\/teremil-subdivision(?:-[a-z0-9-]+)?\.vercel\.app$/,
];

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
  return (
    trustedOrigins().includes(normalized) ||
    VERCEL_ORIGIN_PATTERNS.some((pattern) => pattern.test(normalized))
  );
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
