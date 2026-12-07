import { Request, Response, Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditRepository } from './audit.repository';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermission('audit.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const data = await auditRepository.list({
      search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
      action: typeof req.query.action === 'string' ? req.query.action.trim() : undefined,
      entityType: typeof req.query.entityType === 'string' ? req.query.entityType.trim() : undefined,
      page,
      limit,
    });
    res.json({ success: true, data });
  })
);

router.get(
  '/:id',
  requirePermission('audit.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const item = await auditRepository.findById(Number(req.params.id));
    if (!item) {
      throw new ApiError(404, 'Audit log record not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: item });
  })
);

export default router;
