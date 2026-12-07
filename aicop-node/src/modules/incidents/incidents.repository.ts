import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows, withTransaction } from '../../config/database';
import { AuthUser } from '../../types/domain';
import { buildJurisdictionWhere, JurisdictionQueryFilters } from '../../utils/jurisdiction';

export interface IncidentRow extends RowDataPacket {
  id: number;
  incident_code: string;
  title: string;
  category_id: number;
  category_name: string;
  description: string;
  priority: string;
  status: string;
  incident_date: string;
  incident_time: string;
  reported_at: string;
  reporter_type: string;
  reporter_name: string;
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
  latitude: number | null;
  longitude: number | null;
  support_note: string | null;
  assigned_type: string;
  assigned_department: string | null;
  assigned_summary: string | null;
}

export const incidentsRepository = {
  async list(
    actor: AuthUser,
    filters: JurisdictionQueryFilters & {
      search?: string;
      priority?: string;
      status?: string;
      year?: number;
      sortBy?: string;
      page: number;
      limit: number;
    }
  ) {
    const scope = buildJurisdictionWhere(actor, 'i', filters);
    const clauses = [...scope.clauses];
    const params = [...scope.params];

    if (filters.search) {
      clauses.push(
        '(i.incident_code LIKE ? OR i.title LIKE ? OR i.reporter_name LIKE ? OR i.assigned_department LIKE ?)'
      );
      const like = `%${filters.search}%`;
      params.push(like, like, like, like);
    }
    if (filters.priority && filters.priority !== 'ALL') {
      clauses.push('i.priority = ?');
      params.push(filters.priority);
    }
    if (filters.status && filters.status !== 'ALL') {
      if (filters.status.toLowerCase() === 'unassigned') {
        clauses.push("i.assigned_type = 'None'");
      } else {
        clauses.push('i.status = ?');
        params.push(filters.status);
      }
    }
    if (filters.year) {
      clauses.push('YEAR(i.incident_date) = ?');
      params.push(filters.year);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const orderMap: Record<string, string> = {
      'reportedDate-desc': 'i.reported_at DESC, i.id DESC',
      'priority-desc': "FIELD(i.priority, 'Critical', 'High', 'Medium', 'Low') ASC, i.id DESC",
      'id-asc': 'i.incident_code ASC',
      'status-asc': 'i.status ASC, i.id DESC',
    };
    const orderBy = orderMap[filters.sortBy || 'reportedDate-desc'] || 'i.reported_at DESC, i.id DESC';
    const offset = (filters.page - 1) * filters.limit;

    const countRow = await queryOne<RowDataPacket & { total: number }>(
      `SELECT COUNT(*) AS total FROM incidents i ${whereSql}`,
      params
    );

    const rows = await queryRows<IncidentRow>(
      `SELECT i.*, ic.name AS category_name,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name,
              (
                SELECT GROUP_CONCAT(
                  COALESCE(u.full_name, ag.full_name, ia.department_name)
                  SEPARATOR ', '
                )
                FROM incident_assignments ia
                LEFT JOIN users u ON u.id = ia.assignee_user_id
                LEFT JOIN agents ag ON ag.id = ia.assignee_agent_id
                WHERE ia.incident_id = i.id
              ) AS assigned_summary
       FROM incidents i
       INNER JOIN incident_categories ic ON ic.id = i.category_id
       INNER JOIN districts d ON d.id = i.district_id
       INNER JOIN divisions dv ON dv.id = i.division_id
       INNER JOIN sub_divisions sd ON sd.id = i.sub_division_id
       INNER JOIN circles c ON c.id = i.circle_id
       INNER JOIN police_stations ps ON ps.id = i.police_station_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, filters.limit, offset]
    );

    return {
      items: rows,
      total: countRow?.total || 0,
      page: filters.page,
      limit: filters.limit,
    };
  },

  async findById(id: number) {
    const incident = await queryOne<IncidentRow>(
      `SELECT i.*, ic.name AS category_name,
              d.name AS district_name, dv.name AS division_name,
              sd.name AS sub_division_name, c.name AS circle_name, ps.name AS police_station_name
       FROM incidents i
       INNER JOIN incident_categories ic ON ic.id = i.category_id
       INNER JOIN districts d ON d.id = i.district_id
       INNER JOIN divisions dv ON dv.id = i.division_id
       INNER JOIN sub_divisions sd ON sd.id = i.sub_division_id
       INNER JOIN circles c ON c.id = i.circle_id
       INNER JOIN police_stations ps ON ps.id = i.police_station_id
       WHERE i.id = ?`,
      [id]
    );
    if (!incident) return null;

    const [assignments, attachments, history] = await Promise.all([
      queryRows<RowDataPacket>(
        `SELECT ia.*, u.full_name AS officer_name, u.rank_title AS officer_rank,
                ag.full_name AS agent_name, ag.agent_code
         FROM incident_assignments ia
         LEFT JOIN users u ON u.id = ia.assignee_user_id
         LEFT JOIN agents ag ON ag.id = ia.assignee_agent_id
         WHERE ia.incident_id = ?`,
        [id]
      ),
      queryRows<RowDataPacket>('SELECT * FROM incident_attachments WHERE incident_id = ? ORDER BY id ASC', [id]),
      queryRows<RowDataPacket>('SELECT * FROM incident_history WHERE incident_id = ? ORDER BY id DESC', [id]),
    ]);

    return { ...incident, assignments, attachments, history };
  },

  async getNextIncidentCode(): Promise<string> {
    const row = await queryOne<RowDataPacket & { max_id: number }>('SELECT COALESCE(MAX(id), 0) AS max_id FROM incidents');
    return `INC-${1250 + (row?.max_id || 0)}`;
  },

  async create(
    actor: AuthUser,
    data: {
      incidentCode: string;
      title: string;
      categoryId: number;
      description: string;
      priority: string;
      incidentDate: string;
      incidentTime: string;
      districtId: number;
      divisionId: number;
      subDivisionId: number;
      circleId: number;
      policeStationId: number;
      exactLocation: string;
      latitude: number | null;
      longitude: number | null;
      supportNote: string | null;
      assignedType: 'None' | 'Police Officer' | 'Agent' | 'Department';
      officerIds: number[];
      agentIds: number[];
      departmentName: string | null;
      attachments: Array<{
        fileName: string;
        filePath: string;
        fileType: 'image' | 'video' | 'document';
        mimeType: string;
        fileSize: number;
      }>;
    }
  ): Promise<number> {
    const initialStatus = data.assignedType === 'None' ? 'Pending' : 'Assigned';
    const reporterType = actor.roleSlug === 'admin' ? 'Admin' : 'Police Officer';

    return withTransaction(async (conn) => {
      const [res] = await conn.execute(
        `INSERT INTO incidents (
          incident_code, title, category_id, description, priority, status,
          incident_date, incident_time, reporter_type, reporter_user_id, reporter_name,
          district_id, division_id, sub_division_id, circle_id, police_station_id,
          exact_location, latitude, longitude, support_note, assigned_type, assigned_department
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.incidentCode,
          data.title,
          data.categoryId,
          data.description,
          data.priority,
          initialStatus,
          data.incidentDate,
          data.incidentTime,
          reporterType,
          actor.id,
          actor.fullName,
          data.districtId,
          data.divisionId,
          data.subDivisionId,
          data.circleId,
          data.policeStationId,
          data.exactLocation,
          data.latitude,
          data.longitude,
          data.supportNote,
          data.assignedType,
          data.assignedType === 'Department' ? data.departmentName : null,
        ]
      );

      const incidentId = (res as { insertId: number }).insertId;

      await conn.execute(
        'INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action) VALUES (?, ?, ?, ?)',
        [incidentId, actor.id, actor.fullName, 'Reported incident']
      );

      if (data.assignedType === 'Police Officer') {
        for (const oid of data.officerIds) {
          await conn.execute(
            `INSERT INTO incident_assignments (incident_id, assignee_type, assignee_user_id, assigned_by_user_id)
             VALUES (?, 'Police Officer', ?, ?)`,
            [incidentId, oid, actor.id]
          );
        }
      } else if (data.assignedType === 'Agent') {
        for (const aid of data.agentIds) {
          await conn.execute(
            `INSERT INTO incident_assignments (incident_id, assignee_type, assignee_agent_id, assigned_by_user_id)
             VALUES (?, 'Agent', ?, ?)`,
            [incidentId, aid, actor.id]
          );
        }
      } else if (data.assignedType === 'Department' && data.departmentName) {
        await conn.execute(
          `INSERT INTO incident_assignments (incident_id, assignee_type, department_name, assigned_by_user_id)
           VALUES (?, 'Department', ?, ?)`,
          [incidentId, data.departmentName, actor.id]
        );
      }

      if (data.assignedType !== 'None') {
        await conn.execute(
          'INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action) VALUES (?, ?, ?, ?)',
          [incidentId, actor.id, actor.fullName, `Assigned to ${data.assignedType}`]
        );
      }

      for (const att of data.attachments) {
        await conn.execute(
          `INSERT INTO incident_attachments (incident_id, file_name, file_path, file_type, mime_type, file_size, uploaded_by_user_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [incidentId, att.fileName, att.filePath, att.fileType, att.mimeType, att.fileSize, actor.id]
        );
      }

      return incidentId;
    });
  },

  async update(
    id: number,
    actor: AuthUser,
    fields: Record<string, unknown>
  ): Promise<void> {
    await executeSql(
      `UPDATE incidents SET
        title = COALESCE(?, title),
        category_id = COALESCE(?, category_id),
        description = COALESCE(?, description),
        priority = COALESCE(?, priority),
        incident_date = COALESCE(?, incident_date),
        incident_time = COALESCE(?, incident_time),
        district_id = COALESCE(?, district_id),
        division_id = COALESCE(?, division_id),
        sub_division_id = COALESCE(?, sub_division_id),
        circle_id = COALESCE(?, circle_id),
        police_station_id = COALESCE(?, police_station_id),
        exact_location = COALESCE(?, exact_location),
        support_note = COALESCE(?, support_note)
       WHERE id = ?`,
      [
        fields.title ?? null,
        fields.categoryId ?? null,
        fields.description ?? null,
        fields.priority ?? null,
        fields.incidentDate ?? null,
        fields.incidentTime ?? null,
        fields.districtId ?? null,
        fields.divisionId ?? null,
        fields.subDivisionId ?? null,
        fields.circleId ?? null,
        fields.policeStationId ?? null,
        fields.exactLocation ?? null,
        fields.supportNote ?? null,
        id,
      ]
    );
    await executeSql(
      'INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action) VALUES (?, ?, ?, ?)',
      [id, actor.id, actor.fullName, 'Updated incident details']
    );
  },

  async updateStatus(id: number, actor: AuthUser, status: string, note: string | null): Promise<void> {
    await executeSql('UPDATE incidents SET status = ? WHERE id = ?', [status, id]);
    await executeSql(
      'INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action, details) VALUES (?, ?, ?, ?, ?)',
      [id, actor.id, actor.fullName, `Status changed to ${status}`, note]
    );
  },

  async assign(
    id: number,
    actor: AuthUser,
    input: {
      assignedType: 'None' | 'Police Officer' | 'Agent' | 'Department';
      officerIds: number[];
      agentIds: number[];
      departmentName?: string | null;
    }
  ): Promise<void> {
    await withTransaction(async (conn) => {
      await conn.execute('DELETE FROM incident_assignments WHERE incident_id = ?', [id]);
      const nextStatus = input.assignedType === 'None' ? 'Pending' : 'Assigned';

      await conn.execute(
        `UPDATE incidents
         SET assigned_type = ?, assigned_department = ?,
             status = CASE WHEN status IN ('Pending', 'Under Review') OR ? = 'None' THEN ? ELSE status END
         WHERE id = ?`,
        [
          input.assignedType,
          input.assignedType === 'Department' ? input.departmentName ?? null : null,
          input.assignedType,
          nextStatus,
          id,
        ]
      );

      if (input.assignedType === 'Police Officer') {
        for (const oid of input.officerIds) {
          await conn.execute(
            `INSERT INTO incident_assignments (incident_id, assignee_type, assignee_user_id, assigned_by_user_id)
             VALUES (?, 'Police Officer', ?, ?)`,
            [id, oid, actor.id]
          );
        }
      } else if (input.assignedType === 'Agent') {
        for (const aid of input.agentIds) {
          await conn.execute(
            `INSERT INTO incident_assignments (incident_id, assignee_type, assignee_agent_id, assigned_by_user_id)
             VALUES (?, 'Agent', ?, ?)`,
            [id, aid, actor.id]
          );
        }
      } else if (input.assignedType === 'Department' && input.departmentName) {
        await conn.execute(
          `INSERT INTO incident_assignments (incident_id, assignee_type, department_name, assigned_by_user_id)
           VALUES (?, 'Department', ?, ?)`,
          [id, input.departmentName, actor.id]
        );
      }

      await conn.execute(
        'INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action) VALUES (?, ?, ?, ?)',
        [
          id,
          actor.id,
          actor.fullName,
          input.assignedType === 'None' ? 'Cleared assignment' : `Assigned to ${input.assignedType}`,
        ]
      );
    });
  },

  async delete(id: number): Promise<void> {
    await executeSql('DELETE FROM incidents WHERE id = ?', [id]);
  },
};
