import { Request } from 'express';
import { executeSql } from '../config/database';

export interface AuditLogInput {
  userId?: number | null;
  username?: string | null;
  roleName?: string | null;
  action:
    | 'LOGIN'
    | 'LOGOUT'
    | 'CREATE'
    | 'UPDATE'
    | 'DELETE'
    | 'APPROVE'
    | 'REJECT'
    | 'ASSIGN'
    | 'STATUS_CHANGE';
  entityType: string;
  entityId?: string | number | null;
  description: string;
  metadata?: Record<string, unknown> | null;
  req?: Request;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const userId = input.userId ?? input.req?.user?.id ?? null;
    const username = input.username ?? input.req?.user?.username ?? null;
    const roleName = input.roleName ?? input.req?.user?.roleName ?? null;
    const ipAddress = input.req?.ip || input.req?.socket?.remoteAddress || null;
    const userAgent = input.req?.get('user-agent')?.slice(0, 255) || null;

    await executeSql(
      `INSERT INTO audit_logs
        (user_id, username, role_name, action, entity_type, entity_id, description, metadata_json, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        username,
        roleName,
        input.action,
        input.entityType,
        input.entityId != null ? String(input.entityId) : null,
        input.description,
        input.metadata ? JSON.stringify(input.metadata) : null,
        ipAddress,
        userAgent,
      ]
    );
  } catch (err) {
    // Audit failure must never crash primary business flow, but should log to stderr
    console.error('[AuditLog] Failed to insert audit record:', err);
  }
}
