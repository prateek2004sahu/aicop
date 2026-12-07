import { Request, Response } from 'express';
import { usersService } from './users.service';

export const usersController = {
  async list(req: Request, res: Response) {
    const data = await usersService.list(req.user!, {
      search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
      roleId: req.query.roleId ? Number(req.query.roleId) : undefined,
      isActive: typeof req.query.isActive === 'string' ? req.query.isActive : undefined,
    });
    res.json({ success: true, data });
  },

  async getOne(req: Request, res: Response) {
    const data = await usersService.getDetails(Number(req.params.id));
    res.json({ success: true, data });
  },

  async create(req: Request, res: Response) {
    const data = await usersService.create(req.body, req);
    res.status(201).json({ success: true, data });
  },

  async update(req: Request, res: Response) {
    const data = await usersService.update(Number(req.params.id), req.body, req);
    res.json({ success: true, data });
  },

  async toggleStatus(req: Request, res: Response) {
    const data = await usersService.toggleStatus(Number(req.params.id), req.body.isActive, req);
    res.json({ success: true, data });
  },

  async resetPassword(req: Request, res: Response) {
    await usersService.resetPassword(Number(req.params.id), req.body.newPassword, req);
    res.json({ success: true, message: 'Password reset successfully' });
  },

  async remove(req: Request, res: Response) {
    await usersService.delete(Number(req.params.id), req);
    res.json({ success: true, message: 'User deleted successfully' });
  },
};
