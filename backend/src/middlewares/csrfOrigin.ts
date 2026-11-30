import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { isTrustedOrigin } from '../utils/origins';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Require same-origin browser requests for state changes authenticated by cookies. */
export function verifyCookieRequestOrigin(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();

  const hasCookieSession = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if (!hasCookieSession) return next();

  const origin = req.get('origin');
  if (!origin) return next(ApiError.forbidden('Origin header required for cookie-authenticated requests'));

  try {
    if (!isTrustedOrigin(new URL(origin).origin)) {
      return next(ApiError.forbidden('Cross-origin request rejected'));
    }
  } catch {
    return next(ApiError.forbidden('Invalid request origin'));
  }

  next();
}
