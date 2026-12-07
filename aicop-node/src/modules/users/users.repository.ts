import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows } from '../../config/database';
import { AuthUser } from '../../types/domain';
import { buildJurisdictionWhere } from '../../utils/jurisdiction';

export interface UserListRow extends RowDataPacket {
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
  last_login_at: string | null;
  created_at: string;
}

export const usersRepository = {
  async list(
    actor: AuthUser,
    filters: { search?: string; roleId?: number; isActive?: string }
  ): Promise<UserListRow[]> {
    const scope = buildJurisdictionWhere(actor, 'u');
    const clauses = [...scope.clauses];
    const params = [...scope.params];

    if (filters.search) {
      clauses.push('(u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ? OR u.user_code LIKE ?)');
      const like = `%${filters.search}%`;
      params.push(like, like, like, like);
    }
    if (filters.roleId) {
      clauses.push('u.role_id = ?');
      params.push(filters.roleId);
    }
    if (filters.isActive === 'true' || filters.isActive === 'false') {
      clauses.push('u.is_active = ?');
      params.push(filters.isActive === 'true' ? 1 : 0);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return queryRows<UserListRow>(
      `SELECT u.id, u.user_code, u.username, u.email, u.full_name, u.mobile,
              u.role_id, r.name AS role_name, r.slug AS role_slug,
              u.rank_title, u.badge_pis, u.department, u.supervisor_name, u.joining_date, u.photo_url,
              u.jurisdiction_level, u.district_id, u.division_id, u.sub_division_id, u.circle_id, u.police_station_id,
              d.name AS district_name, dv.name AS division_name, sd.name AS sub_division_name,
              c.name AS circle_name, ps.name AS police_station_name,
              u.is_active, u.last_login_at, u.created_at
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       ${whereSql}
       ORDER BY u.id DESC`,
      params
    );
  },

  async findById(id: number): Promise<UserListRow | null> {
    return queryOne<UserListRow>(
      `SELECT u.id, u.user_code, u.username, u.email, u.full_name, u.mobile,
              u.role_id, r.name AS role_name, r.slug AS role_slug,
              u.rank_title, u.badge_pis, u.department, u.supervisor_name, u.joining_date, u.photo_url,
              u.jurisdiction_level, u.district_id, u.division_id, u.sub_division_id, u.circle_id, u.police_station_id,
              d.name AS district_name, dv.name AS division_name, sd.name AS sub_division_name,
              c.name AS circle_name, ps.name AS police_station_name,
              u.is_active, u.last_login_at, u.created_at
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       WHERE u.id = ?`,
      [id]
    );
  },

  async getNextUserCode(): Promise<string> {
    const row = await queryOne<RowDataPacket & { max_id: number }>('SELECT COALESCE(MAX(id), 0) AS max_id FROM users');
    return `USR-${String((row?.max_id || 0) + 1).padStart(3, '0')}`;
  },

  async create(data: {
    userCode: string;
    username: string;
    email: string;
    passwordHash: string;
    fullName: string;
    mobile: string;
    roleId: number;
    rankTitle: string | null;
    badgePis: string | null;
    department: string | null;
    supervisorName: string | null;
    joiningDate: string | null;
    photoUrl: string | null;
    jurisdictionLevel: string;
    districtId: number | null;
    divisionId: number | null;
    subDivisionId: number | null;
    circleId: number | null;
    policeStationId: number | null;
    isActive: boolean;
  }): Promise<number> {
    const res = await executeSql(
      `INSERT INTO users (
        user_code, username, email, password_hash, full_name, mobile, role_id,
        rank_title, badge_pis, department, supervisor_name, joining_date, photo_url,
        jurisdiction_level, district_id, division_id, sub_division_id, circle_id, police_station_id, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.userCode,
        data.username,
        data.email,
        data.passwordHash,
        data.fullName,
        data.mobile,
        data.roleId,
        data.rankTitle,
        data.badgePis,
        data.department,
        data.supervisorName,
        data.joiningDate,
        data.photoUrl,
        data.jurisdictionLevel,
        data.districtId,
        data.divisionId,
        data.subDivisionId,
        data.circleId,
        data.policeStationId,
        data.isActive ? 1 : 0,
      ]
    );
    return res.insertId;
  },

  async update(id: number, fields: Record<string, unknown>): Promise<void> {
    const columnMap: Record<string, string> = {
      username: 'username',
      email: 'email',
      fullName: 'full_name',
      mobile: 'mobile',
      roleId: 'role_id',
      rankTitle: 'rank_title',
      badgePis: 'badge_pis',
      department: 'department',
      supervisorName: 'supervisor_name',
      joiningDate: 'joining_date',
      photoUrl: 'photo_url',
      jurisdictionLevel: 'jurisdiction_level',
      districtId: 'district_id',
      divisionId: 'division_id',
      subDivisionId: 'sub_division_id',
      circleId: 'circle_id',
      policeStationId: 'police_station_id',
    };

    const sets: string[] = [];
    const params: unknown[] = [];

    for (const [key, col] of Object.entries(columnMap)) {
      if (fields[key] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(fields[key]);
      }
    }
    if (fields.isActive !== undefined) {
      sets.push('is_active = ?');
      params.push(fields.isActive ? 1 : 0);
    }

    if (sets.length === 0) return;
    params.push(id);
    await executeSql(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
  },

  async setActiveStatus(id: number, isActive: boolean): Promise<void> {
    await executeSql('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
    if (!isActive) {
      await executeSql('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [id]);
    }
  },

  async resetPassword(id: number, passwordHash: string): Promise<void> {
    await executeSql('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
    await executeSql('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [id]);
  },

  async delete(id: number): Promise<void> {
    await executeSql('DELETE FROM users WHERE id = ?', [id]);
  },

  async getHierarchyUnderUser(user: UserListRow) {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (user.police_station_id) {
      clauses.push('ps.id = ?');
      params.push(user.police_station_id);
    } else if (user.circle_id) {
      clauses.push('c.id = ?');
      params.push(user.circle_id);
    } else if (user.sub_division_id) {
      clauses.push('sd.id = ?');
      params.push(user.sub_division_id);
    } else if (user.division_id) {
      clauses.push('dv.id = ?');
      params.push(user.division_id);
    } else if (user.district_id) {
      clauses.push('d.id = ?');
      params.push(user.district_id);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return queryRows<RowDataPacket>(
      `SELECT d.id AS district_id, d.name AS district_name,
              dv.id AS division_id, dv.name AS division_name,
              sd.id AS sub_division_id, sd.name AS sub_division_name,
              c.id AS circle_id, c.name AS circle_name,
              ps.id AS police_station_id, ps.name AS police_station_name
       FROM districts d
       LEFT JOIN divisions dv ON dv.district_id = d.id
       LEFT JOIN sub_divisions sd ON sd.division_id = dv.id
       LEFT JOIN circles c ON c.sub_division_id = sd.id
       LEFT JOIN police_stations ps ON ps.circle_id = c.id
       ${whereSql}
       ORDER BY d.name, dv.name, sd.name, c.name, ps.name`,
      params
    );
  },
};
