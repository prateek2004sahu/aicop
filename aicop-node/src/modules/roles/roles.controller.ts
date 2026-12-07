import { Request, Response } from 'express';
import { rolesService } from './roles.service';

export const rolesController = {
  async listRoles(_req: Request, res: Response) {
    const data = await rolesService.listRoles();
    res.json({ success: true, data });
  },

  async getRole(req: Request, res: Response) {
    const data = await rolesService.getRoleDetails(Number(req.params.id));
    res.json({ success: true, data });
  },

  async createRole(req: Request, res: Response) {
    const data = await rolesService.createRole(req.body, req);
    res.status(201).json({ success: true, data });
  },

  async updateRole(req: Request, res: Response) {
    const data = await rolesService.updateRole(Number(req.params.id), req.body, req);
    res.json({ success: true, data });
  },

  async deleteRole(req: Request, res: Response) {
    await rolesService.deleteRole(Number(req.params.id), req);
    res.json({ success: true, message: 'Role deleted successfully' });
  },

  async listPermissions(_req: Request, res: Response) {
    const data = await rolesService.listPermissions();
    res.json({ success: true, data });
  },

  async createPermission(req: Request, res: Response) {
    const data = await rolesService.createPermission(req.body, req);
    res.status(201).json({ success: true, data });
  },
};
