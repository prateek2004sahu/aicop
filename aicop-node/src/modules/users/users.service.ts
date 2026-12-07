import { Request } from 'express';
import { AuthUser } from '../../types/domain';
import { ApiError } from '../../utils/apiError';
import { recordAuditLog } from '../../utils/audit';
import { hashPassword } from '../../utils/password';
import { usersRepository } from './users.repository';

export const usersService = {
  async list(actor: AuthUser, filters: { search?: string; roleId?: number; isActive?: string }) {
    return usersRepository.list(actor, filters);
  },

  async getDetails(id: number) {
    const user = await usersRepository.findById(id);
    if (!user) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    const hierarchy = await usersRepository.getHierarchyUnderUser(user);
    return { user, hierarchy };
  },

  async create(input: Record<string, unknown>, req: Request) {
    const userCode = await usersRepository.getNextUserCode();
    const passwordHash = await hashPassword(String(input.password));
    const id = await usersRepository.create({
      userCode,
      username: String(input.username),
      email: String(input.email),
      passwordHash,
      fullName: String(input.fullName),
      mobile: String(input.mobile),
      roleId: Number(input.roleId),
      rankTitle: (input.rankTitle as string) ?? null,
      badgePis: (input.badgePis as string) ?? null,
      department: (input.department as string) ?? 'Law & Order',
      supervisorName: (input.supervisorName as string) ?? null,
      joiningDate: (input.joiningDate as string) || null,
      photoUrl: (input.photoUrl as string) || null,
      jurisdictionLevel: String(input.jurisdictionLevel || 'STATION'),
      districtId: (input.districtId as number) ?? null,
      divisionId: (input.divisionId as number) ?? null,
      subDivisionId: (input.subDivisionId as number) ?? null,
      circleId: (input.circleId as number) ?? null,
      policeStationId: (input.policeStationId as number) ?? null,
      isActive: input.isActive !== false,
    });

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'User',
      entityId: userCode,
      description: `Created user '${input.fullName}' (${input.username}).`,
      req,
    });

    return usersRepository.findById(id);
  },

  async update(id: number, input: Record<string, unknown>, req: Request) {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    await usersRepository.update(id, input);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'User',
      entityId: existing.user_code,
      description: `Updated user '${existing.full_name}'.`,
      req,
    });
    return usersRepository.findById(id);
  },

  async toggleStatus(id: number, isActive: boolean, req: Request) {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    if (existing.id === req.user?.id && !isActive) {
      throw new ApiError(400, 'You cannot deactivate your own active account', 'SELF_DEACTIVATE');
    }
    await usersRepository.setActiveStatus(id, isActive);
    await recordAuditLog({
      action: 'STATUS_CHANGE',
      entityType: 'User',
      entityId: existing.user_code,
      description: `${isActive ? 'Activated' : 'Deactivated'} user '${existing.full_name}'.`,
      req,
    });
    return usersRepository.findById(id);
  },

  async resetPassword(id: number, newPassword: string, req: Request) {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    const passwordHash = await hashPassword(newPassword);
    await usersRepository.resetPassword(id, passwordHash);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'UserPassword',
      entityId: existing.user_code,
      description: `Reset password for user '${existing.full_name}'.`,
      req,
    });
  },

  async delete(id: number, req: Request) {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    if (existing.id === req.user?.id) {
      throw new ApiError(400, 'You cannot delete your own account', 'SELF_DELETE');
    }
    await usersRepository.delete(id);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'User',
      entityId: existing.user_code,
      description: `Deleted user '${existing.full_name}'.`,
      req,
    });
  },
};
