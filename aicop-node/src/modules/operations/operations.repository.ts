import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows, withTransaction } from '../../config/database';
import { AuthUser } from '../../types/domain';
import { buildJurisdictionWhere, JurisdictionQueryFilters } from '../../utils/jurisdiction';

export interface OperationRow extends RowDataPacket {
  id: number;
  operation_code: string;
  name: string;
  operation_type: string;
  description: string;
  objective: string;
  status: string;
  operation_date: string;
  start_time: string;
  end_time: string;
  expected_duration: string;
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
  exact_location: string;
  map_coordinates: string | null;
  required_agents: number;
  registration_deadline: string;
  eligibility: string;
  agent_instructions: string;
  emergency_contact: string;
  special_notes: string | null;
  registration_published: number;
  rejection_comment: string | null;
  created_by_user_id: number;
  created_by_name: string;
  approved_by_name: string | null;
  accepted_count: number;
  confirmed_count: number;
  present_count: number;
  created_at: string;
}

export const operationsRepository = {
  async list(
    actor: AuthUser,
    filters: JurisdictionQueryFilters & {
      search?: string;
      status?: string;
      operationType?: string;
      year?: number;
      page: number;
      limit: number;
    }
  ) {
    const scope = buildJurisdictionWhere(actor, 'o', filters);
    const clauses = [...scope.clauses];
    const params = [...scope.params];

    if (filters.search) {
      clauses.push('(o.operation_code LIKE ? OR o.name LIKE ? OR o.exact_location LIKE ?)');
      const like = `%${filters.search}%`;
      params.push(like, like, like);
    }
    if (filters.status && filters.status !== 'ALL') {
      clauses.push('o.status = ?');
      params.push(filters.status);
    }
    if (filters.operationType && filters.operationType !== 'ALL') {
      clauses.push('o.operation_type = ?');
      params.push(filters.operationType);
    }
    if (filters.year) {
      clauses.push('YEAR(o.operation_date) = ?');
      params.push(filters.year);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const offset = (filters.page - 1) * filters.limit;

    const baseScope = buildJurisdictionWhere(actor, 'o');
    const baseWhere = baseScope.clauses.length ? `WHERE ${baseScope.clauses.join(' AND ')}` : '';

    const [statsRow, countRow, rows] = await Promise.all([
      queryOne<RowDataPacket>(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN o.status = 'Pending Approval' THEN 1 ELSE 0 END) AS pendingApproval,
          SUM(CASE WHEN o.status IN ('Approved', 'Ongoing') THEN 1 ELSE 0 END) AS activeOngoing,
          SUM(CASE WHEN o.status = 'Completed' THEN 1 ELSE 0 END) AS completed
         FROM operations o ${baseWhere}`,
        baseScope.params
      ),
      queryOne<RowDataPacket & { total: number }>(
        `SELECT COUNT(*) AS total FROM operations o ${whereSql}`,
        params
      ),
      queryRows<OperationRow>(
        `SELECT o.*,
                d.name AS district_name, dv.name AS division_name,
                sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name,
                cu.full_name AS created_by_name, au.full_name AS approved_by_name,
                (SELECT COUNT(*) FROM operation_agents oa WHERE oa.operation_id = o.id AND oa.registration_status = 'Accepted') AS accepted_count,
                (SELECT COUNT(*) FROM operation_agents oa WHERE oa.operation_id = o.id AND oa.confirmed = 1) AS confirmed_count,
                (SELECT COUNT(*) FROM operation_agents oa WHERE oa.operation_id = o.id AND oa.attendance_status = 'Present') AS present_count
         FROM operations o
         INNER JOIN districts d ON d.id = o.district_id
         INNER JOIN divisions dv ON dv.id = o.division_id
         INNER JOIN sub_divisions sd ON sd.id = o.sub_division_id
         INNER JOIN circles c ON c.id = o.circle_id
         INNER JOIN police_stations ps ON ps.id = o.police_station_id
         INNER JOIN users cu ON cu.id = o.created_by_user_id
         LEFT JOIN users au ON au.id = o.approved_by_user_id
         ${whereSql}
         ORDER BY o.id DESC
         LIMIT ? OFFSET ?`,
        [...params, filters.limit, offset]
      ),
    ]);

    return {
      items: rows,
      total: countRow?.total || 0,
      page: filters.page,
      limit: filters.limit,
      stats: {
        total: Number(statsRow?.total || 0),
        pendingApproval: Number(statsRow?.pendingApproval || 0),
        activeOngoing: Number(statsRow?.activeOngoing || 0),
        completed: Number(statsRow?.completed || 0),
      },
    };
  },

  async findById(id: number) {
    const operation = await queryOne<OperationRow>(
      `SELECT o.*,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name,
              cu.full_name AS created_by_name, au.full_name AS approved_by_name
       FROM operations o
       INNER JOIN districts d ON d.id = o.district_id
       INNER JOIN divisions dv ON dv.id = o.division_id
       INNER JOIN sub_divisions sd ON sd.id = o.sub_division_id
       INNER JOIN circles c ON c.id = o.circle_id
       INNER JOIN police_stations ps ON ps.id = o.police_station_id
       INNER JOIN users cu ON cu.id = o.created_by_user_id
       LEFT JOIN users au ON au.id = o.approved_by_user_id
       WHERE o.id = ?`,
      [id]
    );
    if (!operation) return null;

    const [agents, messages, approvalHistory, report, documents] = await Promise.all([
      queryRows<RowDataPacket>(
        `SELECT oa.*, ag.agent_code, ag.full_name, ag.mobile, ps.name AS police_station_name
         FROM operation_agents oa
         INNER JOIN agents ag ON ag.id = oa.agent_id
         INNER JOIN police_stations ps ON ps.id = ag.police_station_id
         WHERE oa.operation_id = ?
         ORDER BY oa.id ASC`,
        [id]
      ),
      queryRows<RowDataPacket>(
        'SELECT * FROM operation_messages WHERE operation_id = ? ORDER BY id DESC',
        [id]
      ),
      queryRows<RowDataPacket>(
        'SELECT * FROM operation_approval_history WHERE operation_id = ? ORDER BY id DESC',
        [id]
      ),
      queryOne<RowDataPacket>(
        `SELECT r.*, u.full_name AS submitted_by_name
         FROM operation_reports r
         INNER JOIN users u ON u.id = r.submitted_by_user_id
         WHERE r.operation_id = ?`,
        [id]
      ),
      queryRows<RowDataPacket>(
        'SELECT * FROM operation_documents WHERE operation_id = ? ORDER BY id ASC',
        [id]
      ),
    ]);

    return { ...operation, agents, messages, approvalHistory, report, documents };
  },

  async getNextOperationCode(): Promise<string> {
    const row = await queryOne<RowDataPacket & { max_id: number }>('SELECT COALESCE(MAX(id), 0) AS max_id FROM operations');
    return `OP-${301 + (row?.max_id || 0)}`;
  },

  async create(
    actor: AuthUser,
    data: Record<string, unknown>,
    docs: Array<{ fileName: string; filePath: string; mimeType: string; fileSize: number }>
  ): Promise<number> {
    const operationCode = await this.getNextOperationCode();
    const status = data.status === 'Pending Approval' ? 'Pending Approval' : 'Draft';

    return withTransaction(async (conn) => {
      const [res] = await conn.execute(
        `INSERT INTO operations (
          operation_code, name, operation_type, description, objective, status,
          operation_date, start_time, end_time, expected_duration,
          district_id, division_id, sub_division_id, circle_id, police_station_id,
          exact_location, map_coordinates, required_agents, registration_deadline,
          eligibility, agent_instructions, emergency_contact, special_notes,
          registration_published, created_by_user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          operationCode,
          data.name,
          data.operationType,
          data.description,
          data.objective,
          status,
          data.operationDate,
          data.startTime,
          data.endTime,
          data.expectedDuration,
          data.districtId,
          data.divisionId,
          data.subDivisionId,
          data.circleId,
          data.policeStationId,
          data.exactLocation,
          data.mapCoordinates || null,
          Number(data.requiredAgents || 10),
          data.registrationDeadline,
          data.eligibility,
          data.agentInstructions,
          data.emergencyContact,
          data.specialNotes || null,
          actor.id,
        ] as never
      );
      const opId = (res as { insertId: number }).insertId;

      await conn.execute(
        'INSERT INTO operation_approval_history (operation_id, actor_user_id, actor_name, action) VALUES (?, ?, ?, ?)',
        [opId, actor.id, actor.fullName, status === 'Pending Approval' ? 'Submitted for approval' : 'Saved as draft']
      );

      // Link active agents in same police station for registration notifications
      await conn.execute(
        `INSERT INTO operation_agents (operation_id, agent_id, registration_status, confirmed, attendance_status)
         SELECT ?, id, 'No Response', 0, 'Absent'
         FROM agents
         WHERE police_station_id = ? AND status = 'Active'
         LIMIT 25`,
        [opId, Number(data.policeStationId)]
      );

      for (const doc of docs) {
        await conn.execute(
          'INSERT INTO operation_documents (operation_id, file_name, file_path, mime_type, file_size) VALUES (?, ?, ?, ?, ?)',
          [opId, doc.fileName, doc.filePath, doc.mimeType, doc.fileSize]
        );
      }

      return opId;
    });
  },

  async update(id: number, data: Record<string, unknown>): Promise<void> {
    await executeSql(
      `UPDATE operations SET
        name = COALESCE(?, name),
        operation_type = COALESCE(?, operation_type),
        description = COALESCE(?, description),
        objective = COALESCE(?, objective),
        operation_date = COALESCE(?, operation_date),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        expected_duration = COALESCE(?, expected_duration),
        district_id = COALESCE(?, district_id),
        division_id = COALESCE(?, division_id),
        sub_division_id = COALESCE(?, sub_division_id),
        circle_id = COALESCE(?, circle_id),
        police_station_id = COALESCE(?, police_station_id),
        exact_location = COALESCE(?, exact_location),
        map_coordinates = COALESCE(?, map_coordinates),
        required_agents = COALESCE(?, required_agents),
        registration_deadline = COALESCE(?, registration_deadline),
        eligibility = COALESCE(?, eligibility),
        agent_instructions = COALESCE(?, agent_instructions),
        emergency_contact = COALESCE(?, emergency_contact),
        special_notes = COALESCE(?, special_notes)
       WHERE id = ?`,
      [
        data.name ?? null,
        data.operationType ?? null,
        data.description ?? null,
        data.objective ?? null,
        data.operationDate ?? null,
        data.startTime ?? null,
        data.endTime ?? null,
        data.expectedDuration ?? null,
        data.districtId ?? null,
        data.divisionId ?? null,
        data.subDivisionId ?? null,
        data.circleId ?? null,
        data.policeStationId ?? null,
        data.exactLocation ?? null,
        data.mapCoordinates ?? null,
        data.requiredAgents ?? null,
        data.registrationDeadline ?? null,
        data.eligibility ?? null,
        data.agentInstructions ?? null,
        data.emergencyContact ?? null,
        data.specialNotes ?? null,
        id,
      ] as never
    );
  },

  async changeStatus(
    id: number,
    actor: AuthUser,
    nextStatus: string,
    comment: string | null
  ): Promise<void> {
    await withTransaction(async (conn) => {
      const approvedBy = nextStatus === 'Approved' ? actor.id : null;
      const publishReg = nextStatus === 'Approved' ? 1 : null;
      const rejection = nextStatus === 'Rejected' ? comment : null;

      await conn.execute(
        `UPDATE operations
         SET status = ?,
             approved_by_user_id = COALESCE(?, approved_by_user_id),
             registration_published = COALESCE(?, registration_published),
             rejection_comment = COALESCE(?, rejection_comment)
         WHERE id = ?`,
        [nextStatus, approvedBy, publishReg, rejection, id]
      );

      await conn.execute(
        'INSERT INTO operation_approval_history (operation_id, actor_user_id, actor_name, action, comment) VALUES (?, ?, ?, ?, ?)',
        [id, actor.id, actor.fullName, `Status updated to ${nextStatus}`, comment]
      );
    });
  },

  async updateAgentParticipation(
    operationId: number,
    agentId: number,
    fields: { confirmed?: boolean; registrationStatus?: string; attendanceStatus?: string; remarks?: string | null }
  ): Promise<void> {
    await executeSql(
      `UPDATE operation_agents
       SET confirmed = COALESCE(?, confirmed),
           registration_status = COALESCE(?, registration_status),
           attendance_status = COALESCE(?, attendance_status),
           remarks = COALESCE(?, remarks)
       WHERE operation_id = ? AND agent_id = ?`,
      [
        fields.confirmed !== undefined ? (fields.confirmed ? 1 : 0) : null,
        fields.registrationStatus ?? null,
        fields.attendanceStatus ?? null,
        fields.remarks ?? null,
        operationId,
        agentId,
      ]
    );
  },

  async addMessage(operationId: number, actor: AuthUser, text: string): Promise<void> {
    await executeSql(
      'INSERT INTO operation_messages (operation_id, sender_user_id, sender_name, message_text) VALUES (?, ?, ?, ?)',
      [operationId, actor.id, actor.fullName, text]
    );
  },

  async upsertReport(
    operationId: number,
    actor: AuthUser,
    data: { summary: string; outcomes?: string | null; challenges?: string | null }
  ): Promise<void> {
    const counts = await queryOne<RowDataPacket>(
      `SELECT
        SUM(CASE WHEN registration_status = 'Accepted' THEN 1 ELSE 0 END) AS total_registered,
        SUM(CASE WHEN attendance_status = 'Present' THEN 1 ELSE 0 END) AS total_attended
       FROM operation_agents WHERE operation_id = ?`,
      [operationId]
    );
    const totalReg = Number(counts?.total_registered || 0);
    const totalAtt = Number(counts?.total_attended || 0);

    await executeSql(
      `INSERT INTO operation_reports
        (operation_id, submitted_by_user_id, summary, outcomes, challenges, total_registered, total_attended)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         summary = VALUES(summary),
         outcomes = VALUES(outcomes),
         challenges = VALUES(challenges),
         total_registered = VALUES(total_registered),
         total_attended = VALUES(total_attended),
         submitted_at = CURRENT_TIMESTAMP`,
      [operationId, actor.id, data.summary, data.outcomes ?? null, data.challenges ?? null, totalReg, totalAtt]
    );
  },

  async delete(id: number): Promise<void> {
    await executeSql('DELETE FROM operations WHERE id = ?', [id]);
  },
};
