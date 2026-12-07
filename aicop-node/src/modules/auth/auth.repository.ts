import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows } from '../../config/database';

export interface UserLoginRow extends RowDataPacket {
  id: number;
  user_code: string;
  username: string;
  email: string;
  password_hash: string;
  full_name: string;
  mobile: string;
  role_id: number;
  role_name: string;
  role_slug: string;
  rank_title: string | null;
  badge_pis: string | null;
  department: string | null;
  supervisor_name: string | null;
  joining_date: string | null;
  photo_url: string | null;
  jurisdiction_level: string;
  district_id: number | null;
  division_id: number | null;
  sub_division_id: number | null;
  circle_id: number | null;
  police_station_id: number | null;
  district_name: string | null;
  division_name: string | null;
  sub_division_name: string | null;
  circle_name: string | null;
  police_station_name: string | null;
  is_active: number;
}

export interface RefreshTokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
}

export const authRepository = {
  async findUserByIdentifier(identifier: string): Promise<UserLoginRow | null> {
    return queryOne<UserLoginRow>(
      `SELECT u.*, r.name AS role_name, r.slug AS role_slug,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name,
              ps.name AS police_station_name
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       WHERE u.username = ? OR u.email = ?
       LIMIT 1`,
      [identifier, identifier]
    );
  },

  async findUserProfileById(userId: number): Promise<UserLoginRow | null> {
    return queryOne<UserLoginRow>(
      `SELECT u.*, r.name AS role_name, r.slug AS role_slug,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name,
              ps.name AS police_station_name
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       WHERE u.id = ?
       LIMIT 1`,
      [userId]
    );
  },

  async getRolePermissions(roleId: number): Promise<string[]> {
    const rows = await queryRows<RowDataPacket & { code: string }>(
      `SELECT p.code
       FROM permissions p
       INNER JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = ?`,
      [roleId]
    );
    return rows.map((r) => r.code);
  },

  async updateLastLogin(userId: number): Promise<void> {
    await executeSql('UPDATE users SET last_login_at = NOW() WHERE id = ?', [userId]);
  },

  async storeRefreshToken(
    userId: number,
    tokenHash: string,
    expiresAt: Date,
    userAgent: string | null,
    ipAddress: string | null
  ): Promise<void> {
    await executeSql(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, tokenHash, expiresAt, userAgent, ipAddress]
    );
  },

  async findRefreshToken(tokenHash: string): Promise<RefreshTokenRow | null> {
    return queryOne<RefreshTokenRow>(
      'SELECT * FROM refresh_tokens WHERE token_hash = ? LIMIT 1',
      [tokenHash]
    );
  },

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await executeSql(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL',
      [tokenHash]
    );
  },

  async revokeAllUserRefreshTokens(userId: number): Promise<void> {
    await executeSql(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [userId]
    );
  },

  async updatePasswordHash(userId: number, passwordHash: string): Promise<void> {
    await executeSql('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
  },
};
