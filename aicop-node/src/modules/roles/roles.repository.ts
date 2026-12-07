import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows, withTransaction } from '../../config/database';

export interface RoleRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_system: number;
  created_at: string;
  updated_at: string;
  user_count: number;
  permission_count: number;
}

export interface PermissionRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  module: string;
  description: string;
  created_at: string;
}

export const rolesRepository = {
  async findAllRoles(): Promise<RoleRow[]> {
    return queryRows<RoleRow>(
      `SELECT r.*,
              (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count,
              (SELECT COUNT(*) FROM role_permissions rp WHERE rp.role_id = r.id) AS permission_count
       FROM roles r
       ORDER BY r.id ASC`
    );
  },

  async findRoleById(id: number): Promise<RoleRow | null> {
    return queryOne<RoleRow>(
      `SELECT r.*,
              (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count,
              (SELECT COUNT(*) FROM role_permissions rp WHERE rp.role_id = r.id) AS permission_count
       FROM roles r
       WHERE r.id = ?`,
      [id]
    );
  },

  async findRolePermissions(roleId: number): Promise<PermissionRow[]> {
    return queryRows<PermissionRow>(
      `SELECT p.*
       FROM permissions p
       INNER JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = ?
       ORDER BY p.module, p.id`,
      [roleId]
    );
  },

  async createRole(name: string, slug: string, description: string | null, permissionIds: number[]): Promise<number> {
    return withTransaction(async (conn) => {
      const [res] = await conn.execute(
        'INSERT INTO roles (name, slug, description, is_system) VALUES (?, ?, ?, 0)',
        [name, slug, description]
      );
      const roleId = (res as { insertId: number }).insertId;
      for (const permId of permissionIds) {
        await conn.execute('INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [
          roleId,
          permId,
        ]);
      }
      return roleId;
    });
  },

  async updateRole(
    id: number,
    fields: { name?: string; slug?: string; description?: string | null; permissionIds?: number[] }
  ): Promise<void> {
    await withTransaction(async (conn) => {
      if (fields.name !== undefined || fields.description !== undefined) {
        await conn.execute(
          `UPDATE roles
           SET name = COALESCE(?, name),
               slug = COALESCE(?, slug),
               description = COALESCE(?, description)
           WHERE id = ?`,
          [fields.name ?? null, fields.slug ?? null, fields.description ?? null, id]
        );
      }
      if (fields.permissionIds !== undefined) {
        await conn.execute('DELETE FROM role_permissions WHERE role_id = ?', [id]);
        for (const permId of fields.permissionIds) {
          await conn.execute('INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [
            id,
            permId,
          ]);
        }
      }
    });
  },

  async deleteRole(id: number): Promise<void> {
    await executeSql('DELETE FROM roles WHERE id = ?', [id]);
  },

  async findAllPermissions(): Promise<PermissionRow[]> {
    return queryRows<PermissionRow>('SELECT * FROM permissions ORDER BY module ASC, id ASC');
  },

  async createPermission(data: { code: string; name: string; module: string; description: string }): Promise<number> {
    const res = await executeSql(
      'INSERT INTO permissions (code, name, module, description) VALUES (?, ?, ?, ?)',
      [data.code, data.name, data.module, data.description]
    );
    return res.insertId;
  },
};
