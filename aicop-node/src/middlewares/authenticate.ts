import { NextFunction, Request, Response } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { queryOne, queryRows } from '../config/database';
import { AuthUser, JurisdictionLevel } from '../types/domain';
import { ApiError } from '../utils/apiError';
import { verifyAccessToken } from '../utils/jwt';

interface UserAuthRow extends RowDataPacket {
  id: number;
  user_code: string;
  username: string;
  email: string;
  full_name: string;
  mobile: string;
  role_id: number;
  role_name: string;
  role_slug: string;
  rank_title: string | null;
  badge_pis: string | null;
  department: string | null;
  photo_url: string | null;
  jurisdiction_level: JurisdictionLevel;
  district_id: number | null;
  division_id: number | null;
  sub_division_id: number | null;
  circle_id: number | null;
  police_station_id: number | null;
  is_active: number;
}

interface PermissionRow extends RowDataPacket {
  code: string;
}

export async function loadAuthUserById(userId: number): Promise<AuthUser | null> {
  const row = await queryOne<UserAuthRow>(
    `SELECT u.id, u.user_code, u.username, u.email, u.full_name, u.mobile,
            u.role_id, r.name AS role_name, r.slug AS role_slug,
            u.rank_title, u.badge_pis, u.department, u.photo_url,
            u.jurisdiction_level, u.district_id, u.division_id, u.sub_division_id,
            u.circle_id, u.police_station_id, u.is_active
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );

  if (!row || !row.is_active) {
    return null;
  }

  const permRows = await queryRows<PermissionRow>(
    `SELECT p.code
     FROM permissions p
     INNER JOIN role_permissions rp ON rp.permission_id = p.id
     WHERE rp.role_id = ?`,
    [row.role_id]
  );

  return {
    id: row.id,
    userCode: row.user_code,
    username: row.username,
    email: row.email,
    fullName: row.full_name,
    mobile: row.mobile,
    roleId: row.role_id,
    roleName: row.role_name,
    roleSlug: row.role_slug,
    rankTitle: row.rank_title,
    badgePis: row.badge_pis,
    department: row.department,
    photoUrl: row.photo_url,
    permissions: permRows.map((p) => p.code),
    jurisdiction: {
      level: row.jurisdiction_level,
      districtId: row.district_id,
      divisionId: row.division_id,
      subDivisionId: row.sub_division_id,
      circleId: row.circle_id,
      policeStationId: row.police_station_id,
    },
  };
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access' || !payload.sub) {
      throw new ApiError(401, 'Invalid access token', 'INVALID_TOKEN');
    }

    const user = await loadAuthUserById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'User account is inactive or no longer exists', 'USER_INACTIVE');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      next(err);
      return;
    }
    next(new ApiError(401, 'Invalid or expired access token', 'TOKEN_EXPIRED'));
  }
}
