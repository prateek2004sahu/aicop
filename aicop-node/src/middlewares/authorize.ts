import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/apiError';

export function requireRole(...allowedSlugs: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (req.user.roleSlug === 'super-admin' || allowedSlugs.includes(req.user.roleSlug)) {
      return next();
    }
    return next(new ApiError(403, 'Insufficient role privileges', 'FORBIDDEN'));
  };
}

export function requirePermission(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (req.user.roleSlug === 'super-admin') {
      return next();
    }
    const hasAll = requiredPermissions.every((perm) => req.user!.permissions.includes(perm));
    if (!hasAll) {
      return next(
        new ApiError(
          403,
          `Missing required permission: ${requiredPermissions.join(', ')}`,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
