import { RowDataPacket } from 'mysql2/promise';
import { queryOne, queryRows } from '../../config/database';

export interface AuditRow extends RowDataPacket {
  id: number;
  user_id: number | null;
  username: string | null;
  role_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  description: string;
  metadata_json: unknown;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  full_name: string | null;
}

export const auditRepository = {
  async list(filters: {
    search?: string;
    action?: string;
    entityType?: string;
    page: number;
    limit: number;
  }) {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters.search) {
      clauses.push('(a.username LIKE ? OR a.description LIKE ? OR a.entity_id LIKE ?)');
      const like = `%${filters.search}%`;
      params.push(like, like, like);
    }
    if (filters.action && filters.action !== 'ALL') {
      clauses.push('a.action = ?');
      params.push(filters.action);
    }
    if (filters.entityType && filters.entityType !== 'ALL') {
      clauses.push('a.entity_type = ?');
      params.push(filters.entityType);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const offset = (filters.page - 1) * filters.limit;

    const countRow = await queryOne<RowDataPacket & { total: number }>(
      `SELECT COUNT(*) AS total FROM audit_logs a ${whereSql}`,
      params
    );

    const rows = await queryRows<AuditRow>(
      `SELECT a.*, u.full_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}
       ORDER BY a.id DESC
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

  async findById(id: number): Promise<AuditRow | null> {
    return queryOne<AuditRow>(
      `SELECT a.*, u.full_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.id = ?`,
      [id]
    );
  },
};
