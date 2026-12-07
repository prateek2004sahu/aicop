import { Request } from 'express';
import { ApiError } from '../../utils/apiError';
import { recordAuditLog } from '../../utils/audit';
import { rolesRepository } from './roles.repository';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export const rolesService = {
  async listRoles() {
    return rolesRepository.findAllRoles();
  },

  async getRoleDetails(id: number) {
    const role = await rolesRepository.findRoleById(id);
    if (!role) {
      throw new ApiError(404, 'Role not found', 'NOT_FOUND');
    }
    const permissions = await rolesRepository.findRolePermissions(id);
    return { ...role, permissions };
  },

  async createRole(
    input: { name: string; description?: string | null; permissionIds: number[] },
    req: Request
  ) {
    const slug = toSlug(input.name);
    const id = await rolesRepository.createRole(
      input.name,
      slug,
      input.description ?? null,
      input.permissionIds
    );
    await recordAuditLog({
      action: 'CREATE',
      entityType: 'Role',
      entityId: id,
      description: `Created role '${input.name}'.`,
      metadata: { permissionIds: input.permissionIds },
      req,
    });
    return this.getRoleDetails(id);
  },

  async updateRole(
    id: number,
    input: { name?: string; description?: string | null; permissionIds?: number[] },
    req: Request
  ) {
    const existing = await rolesRepository.findRoleById(id);
    if (!existing) {
      throw new ApiError(404, 'Role not found', 'NOT_FOUND');
    }

    const nextName = existing.is_system ? undefined : input.name;
    const nextSlug = nextName ? toSlug(nextName) : undefined;

    await rolesRepository.updateRole(id, {
      name: nextName,
      slug: nextSlug,
      description: input.description,
      permissionIds: input.permissionIds,
    });

    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'Role',
      entityId: id,
      description: `Updated role '${existing.name}'.`,
      metadata: { permissionCount: input.permissionIds?.length },
      req,
    });
    return this.getRoleDetails(id);
  },

  async deleteRole(id: number, req: Request) {
    const existing = await rolesRepository.findRoleById(id);
    if (!existing) {
      throw new ApiError(404, 'Role not found', 'NOT_FOUND');
    }
    if (existing.is_system) {
      throw new ApiError(400, 'System roles cannot be deleted', 'SYSTEM_ROLE_PROTECTED');
    }
    if (existing.user_count > 0) {
      throw new ApiError(400, 'Cannot delete a role currently assigned to users', 'ROLE_IN_USE');
    }
    await rolesRepository.deleteRole(id);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'Role',
      entityId: id,
      description: `Deleted role '${existing.name}'.`,
      req,
    });
  },

  async listPermissions() {
    return rolesRepository.findAllPermissions();
  },

  async createPermission(
    input: { code: string; name: string; module: string; description: string },
    req: Request
  ) {
    const id = await rolesRepository.createPermission(input);
    await recordAuditLog({
      action: 'CREATE',
      entityType: 'Permission',
      entityId: id,
      description: `Added permission '${input.code}' (${input.module}).`,
      req,
    });
    return { id, ...input };
  },
};
