import crypto from 'crypto';
import { Request } from 'express';
import { ApiError } from '../../utils/apiError';
import { recordAuditLog } from '../../utils/audit';
import {
  getRefreshExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { hashPassword, verifyPassword } from '../../utils/password';
import { authRepository, UserLoginRow } from './auth.repository';

function serializeProfile(row: UserLoginRow, permissions: string[]) {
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
    supervisorName: row.supervisor_name,
    joiningDate: row.joining_date,
    photoUrl: row.photo_url,
    permissions,
    jurisdiction: {
      level: row.jurisdiction_level,
      districtId: row.district_id,
      districtName: row.district_name,
      divisionId: row.division_id,
      divisionName: row.division_name,
      subDivisionId: row.sub_division_id,
      subDivisionName: row.sub_division_name,
      circleId: row.circle_id,
      circleName: row.circle_name,
      policeStationId: row.police_station_id,
      policeStationName: row.police_station_name,
    },
  };
}

export const authService = {
  async login(identifier: string, password: string, req: Request) {
    const userRow = await authRepository.findUserByIdentifier(identifier);
    if (!userRow) {
      throw new ApiError(401, 'Invalid username/email or password', 'INVALID_CREDENTIALS');
    }
    if (!userRow.is_active) {
      throw new ApiError(403, 'Your account has been deactivated. Contact Super Admin.', 'ACCOUNT_DISABLED');
    }
    if (userRow.role_slug === 'agent') {
      throw new ApiError(403, 'Agents must sign in through the AICOP mobile application.', 'MOBILE_ONLY_ROLE');
    }

    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      throw new ApiError(401, 'Invalid username/email or password', 'INVALID_CREDENTIALS');
    }

    const permissions = await authRepository.getRolePermissions(userRow.role_id);
    const accessToken = signAccessToken({
      sub: userRow.id,
      username: userRow.username,
      roleId: userRow.role_id,
      roleSlug: userRow.role_slug,
    });

    const tokenId = crypto.randomUUID();
    const refreshToken = signRefreshToken(userRow.id, tokenId);
    const expiresAt = getRefreshExpiryDate();

    await authRepository.storeRefreshToken(
      userRow.id,
      hashToken(refreshToken),
      expiresAt,
      req.get('user-agent')?.slice(0, 255) || null,
      req.ip || null
    );

    await authRepository.updateLastLogin(userRow.id);

    await recordAuditLog({
      userId: userRow.id,
      username: userRow.username,
      roleName: userRow.role_name,
      action: 'LOGIN',
      entityType: 'Session',
      entityId: userRow.user_code,
      description: `${userRow.full_name} (${userRow.role_name}) signed in.`,
      req,
    });

    return {
      accessToken,
      refreshToken,
      user: serializeProfile(userRow, permissions),
    };
  },

  async refresh(rawRefreshToken: string, req: Request) {
    if (!rawRefreshToken) {
      throw new ApiError(401, 'Refresh token is required', 'MISSING_REFRESH_TOKEN');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw new ApiError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    if (decoded.type !== 'refresh' || !decoded.sub) {
      throw new ApiError(401, 'Invalid refresh token type', 'INVALID_REFRESH_TOKEN');
    }

    const currentHash = hashToken(rawRefreshToken);
    const stored = await authRepository.findRefreshToken(currentHash);
    if (!stored || stored.revoked_at || new Date(stored.expires_at) <= new Date()) {
      throw new ApiError(401, 'Refresh token has been revoked or expired', 'REFRESH_TOKEN_REVOKED');
    }

    const userRow = await authRepository.findUserProfileById(decoded.sub);
    if (!userRow || !userRow.is_active) {
      throw new ApiError(401, 'User account is inactive or missing', 'USER_INACTIVE');
    }

    // Rotate refresh token
    await authRepository.revokeRefreshToken(currentHash);

    const permissions = await authRepository.getRolePermissions(userRow.role_id);
    const accessToken = signAccessToken({
      sub: userRow.id,
      username: userRow.username,
      roleId: userRow.role_id,
      roleSlug: userRow.role_slug,
    });

    const newRefreshToken = signRefreshToken(userRow.id, crypto.randomUUID());
    await authRepository.storeRefreshToken(
      userRow.id,
      hashToken(newRefreshToken),
      getRefreshExpiryDate(),
      req.get('user-agent')?.slice(0, 255) || null,
      req.ip || null
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: serializeProfile(userRow, permissions),
    };
  },

  async logout(rawRefreshToken: string | undefined, req: Request) {
    if (rawRefreshToken) {
      await authRepository.revokeRefreshToken(hashToken(rawRefreshToken));
    }
    if (req.user) {
      await recordAuditLog({
        action: 'LOGOUT',
        entityType: 'Session',
        entityId: req.user.userCode,
        description: `${req.user.fullName} signed out.`,
        req,
      });
    }
  },

  async getMe(userId: number) {
    const userRow = await authRepository.findUserProfileById(userId);
    if (!userRow || !userRow.is_active) {
      throw new ApiError(404, 'User profile not found', 'NOT_FOUND');
    }
    const permissions = await authRepository.getRolePermissions(userRow.role_id);
    return serializeProfile(userRow, permissions);
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string, req: Request) {
    const userRow = await authRepository.findUserProfileById(userId);
    if (!userRow) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    const valid = await verifyPassword(currentPassword, userRow.password_hash);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
    }

    const nextHash = await hashPassword(newPassword);
    await authRepository.updatePasswordHash(userId, nextHash);
    await authRepository.revokeAllUserRefreshTokens(userId);

    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'UserPassword',
      entityId: userRow.user_code,
      description: `${userRow.full_name} changed their account password.`,
      req,
    });
  },
};
