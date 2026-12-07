import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows } from '../../config/database';
import { AuthUser } from '../../types/domain';
import { buildJurisdictionWhere, JurisdictionQueryFilters } from '../../utils/jurisdiction';

export interface AgentRow extends RowDataPacket {
  id: number;
  agent_code: string;
  full_name: string;
  mobile: string;
  email: string | null;
  gender: string;
  dob: string | null;
  address: string;
  district_id: number;
  division_id: number;
  sub_division_id: number;
  circle_id: number;
  police_station_id: number;
  district_name: string;
  division_name: string;
  sub_division_name: string;
  circle_name: string;
  police_station_name: string;
  status: string;
  nomination_status: string;
  nominated_by_user_id: number | null;
  nominated_by_name: string | null;
  reviewed_by_user_id: number | null;
  reviewed_by_name: string | null;
  nomination_notes: string | null;
  registered_at: string;
  created_at: string;
}

export const agentsRepository = {
  async list(
    actor: AuthUser,
    filters: JurisdictionQueryFilters & {
      search?: string;
      status?: string;
      nominationStatus?: string;
      nominationsOnly?: boolean;
      year?: number;
    }
  ): Promise<AgentRow[]> {
    const scope = buildJurisdictionWhere(actor, 'a', filters);
    const clauses = [...scope.clauses];
    const params = [...scope.params];

    if (filters.search) {
      clauses.push('(a.full_name LIKE ? OR a.agent_code LIKE ? OR a.mobile LIKE ?)');
      const like = `%${filters.search}%`;
      params.push(like, like, like);
    }
    if (filters.status && filters.status !== 'ALL') {
      clauses.push('a.status = ?');
      params.push(filters.status);
    }
    if (filters.nominationsOnly) {
      clauses.push("a.nomination_status <> 'Direct'");
    }
    if (filters.nominationStatus && filters.nominationStatus !== 'ALL') {
      clauses.push('a.nomination_status = ?');
      params.push(filters.nominationStatus);
    }
    if (filters.year) {
      clauses.push('YEAR(a.registered_at) = ?');
      params.push(filters.year);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return queryRows<AgentRow>(
      `SELECT a.*,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name,
              nu.full_name AS nominated_by_name, ru.full_name AS reviewed_by_name
       FROM agents a
       INNER JOIN districts d ON d.id = a.district_id
       INNER JOIN divisions dv ON dv.id = a.division_id
       INNER JOIN sub_divisions sd ON sd.id = a.sub_division_id
       INNER JOIN circles c ON c.id = a.circle_id
       INNER JOIN police_stations ps ON ps.id = a.police_station_id
       LEFT JOIN users nu ON nu.id = a.nominated_by_user_id
       LEFT JOIN users ru ON ru.id = a.reviewed_by_user_id
       ${whereSql}
       ORDER BY a.id DESC`,
      params
    );
  },

  async findById(id: number): Promise<AgentRow | null> {
    return queryOne<AgentRow>(
      `SELECT a.*,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name,
              nu.full_name AS nominated_by_name, ru.full_name AS reviewed_by_name
       FROM agents a
       INNER JOIN districts d ON d.id = a.district_id
       INNER JOIN divisions dv ON dv.id = a.division_id
       INNER JOIN sub_divisions sd ON sd.id = a.sub_division_id
       INNER JOIN circles c ON c.id = a.circle_id
       INNER JOIN police_stations ps ON ps.id = a.police_station_id
       LEFT JOIN users nu ON nu.id = a.nominated_by_user_id
       LEFT JOIN users ru ON ru.id = a.reviewed_by_user_id
       WHERE a.id = ?`,
      [id]
    );
  },

  async getNextAgentCode(): Promise<string> {
    const row = await queryOne<RowDataPacket & { max_id: number }>('SELECT COALESCE(MAX(id), 0) AS max_id FROM agents');
    return `AG-${201 + (row?.max_id || 0)}`;
  },

  async create(data: {
    agentCode: string;
    fullName: string;
    mobile: string;
    email: string | null;
    gender: string;
    dob: string | null;
    address: string;
    districtId: number;
    divisionId: number;
    subDivisionId: number;
    circleId: number;
    policeStationId: number;
    status: string;
    nominationStatus: string;
    nominatedByUserId: number | null;
    nominationNotes: string | null;
  }): Promise<number> {
    const res = await executeSql(
      `INSERT INTO agents (
        agent_code, full_name, mobile, email, gender, dob, address,
        district_id, division_id, sub_division_id, circle_id, police_station_id,
        status, nomination_status, nominated_by_user_id, nomination_notes, registered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
      [
        data.agentCode,
        data.fullName,
        data.mobile,
        data.email,
        data.gender,
        data.dob,
        data.address,
        data.districtId,
        data.divisionId,
        data.subDivisionId,
        data.circleId,
        data.policeStationId,
        data.status,
        data.nominationStatus,
        data.nominatedByUserId,
        data.nominationNotes,
      ]
    );
    return res.insertId;
  },

  async update(id: number, fields: Record<string, unknown>): Promise<void> {
    const columnMap: Record<string, string> = {
      fullName: 'full_name',
      mobile: 'mobile',
      email: 'email',
      gender: 'gender',
      dob: 'dob',
      address: 'address',
      districtId: 'district_id',
      divisionId: 'division_id',
      subDivisionId: 'sub_division_id',
      circleId: 'circle_id',
      policeStationId: 'police_station_id',
      status: 'status',
      nominationNotes: 'nomination_notes',
    };
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [k, col] of Object.entries(columnMap)) {
      if (fields[k] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(fields[k] === '' ? null : fields[k]);
      }
    }
    if (sets.length === 0) return;
    params.push(id);
    await executeSql(`UPDATE agents SET ${sets.join(', ')} WHERE id = ?`, params);
  },

  async reviewNomination(
    id: number,
    decision: 'Approved' | 'Rejected',
    reviewerId: number,
    notes: string | null
  ): Promise<void> {
    const nextStatus = decision === 'Approved' ? 'Active' : 'Inactive';
    await executeSql(
      `UPDATE agents
       SET nomination_status = ?, status = ?, reviewed_by_user_id = ?,
           nomination_notes = COALESCE(?, nomination_notes)
       WHERE id = ?`,
      [decision, nextStatus, reviewerId, notes, id]
    );
  },

  async delete(id: number): Promise<void> {
    await executeSql('DELETE FROM agents WHERE id = ?', [id]);
  },
};
