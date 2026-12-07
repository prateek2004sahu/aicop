import { Request, Response, Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { upload } from '../../middlewares/upload';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';
import { operationsRepository } from './operations.repository';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermission('operations.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await operationsRepository.list(req.user!, {
      search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      operationType: typeof req.query.operationType === 'string' ? req.query.operationType : undefined,
      districtId: req.query.districtId ? Number(req.query.districtId) : undefined,
      policeStationId: req.query.policeStationId ? Number(req.query.policeStationId) : undefined,
      year: req.query.year && req.query.year !== 'ALL' ? Number(req.query.year) : undefined,
      page: Math.max(1, Number(req.query.page || 1)),
      limit: Math.min(100, Math.max(1, Number(req.query.limit || 10))),
    });
    res.json({ success: true, data });
  })
);

router.get(
  '/:id',
  requirePermission('operations.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const op = await operationsRepository.findById(Number(req.params.id));
    if (!op) {
      throw new ApiError(404, 'Operation not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: op });
  })
);

router.post(
  '/',
  requirePermission('operations.create'),
  upload.array('files', 5),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    if (!body.name || !body.operationType || !body.districtId || !body.policeStationId) {
      throw new ApiError(400, 'Missing required operation fields', 'VALIDATION_ERROR');
    }

    const files = (req.files as Express.Multer.File[]) || [];
    const docs = files.map((f) => ({
      fileName: f.originalname,
      filePath: `/uploads/${f.filename}`,
      mimeType: f.mimetype,
      fileSize: f.size,
    }));

    const id = await operationsRepository.create(req.user!, body, docs);
    await recordAuditLog({
      action: 'CREATE',
      entityType: 'Operation',
      entityId: id,
      description: `Created operation '${body.name}' (${body.status || 'Draft'}).`,
      req,
    });
    res.status(201).json({ success: true, data: await operationsRepository.findById(id) });
  })
);

router.put(
  '/:id',
  requirePermission('operations.create'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await operationsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Operation not found', 'NOT_FOUND');
    }
    if (['Ongoing', 'Completed'].includes(existing.status)) {
      throw new ApiError(400, 'Ongoing or completed operations cannot be edited', 'OPERATION_LOCKED');
    }
    await operationsRepository.update(existing.id, req.body);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'Operation',
      entityId: existing.operation_code,
      description: `Updated operation '${existing.name}'.`,
      req,
    });
    res.json({ success: true, data: await operationsRepository.findById(existing.id) });
  })
);

router.patch(
  '/:id/status',
  requirePermission('operations.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await operationsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Operation not found', 'NOT_FOUND');
    }
    const { status, comment } = req.body as { status: string; comment?: string };
    const validStatuses = ['Draft', 'Pending Approval', 'Approved', 'Ongoing', 'Completed', 'Rejected'];
    if (!validStatuses.includes(status)) {
      throw new ApiError(400, 'Invalid operation status', 'VALIDATION_ERROR');
    }

    if (['Approved', 'Rejected'].includes(status)) {
      const canApprove =
        req.user!.roleSlug === 'super-admin' || req.user!.permissions.includes('operations.approve');
      if (!canApprove) {
        throw new ApiError(403, 'You do not have permission to approve or reject operations', 'FORBIDDEN');
      }
    }

    await operationsRepository.changeStatus(existing.id, req.user!, status, comment ?? null);
    await recordAuditLog({
      action: status === 'Approved' ? 'APPROVE' : status === 'Rejected' ? 'REJECT' : 'STATUS_CHANGE',
      entityType: 'Operation',
      entityId: existing.operation_code,
      description: `Changed operation ${existing.operation_code} status to ${status}.`,
      req,
    });
    res.json({ success: true, data: await operationsRepository.findById(existing.id) });
  })
);

router.patch(
  '/:id/agents/:agentId',
  requirePermission('operations.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const opId = Number(req.params.id);
    const agentId = Number(req.params.agentId);
    await operationsRepository.updateAgentParticipation(opId, agentId, req.body);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'OperationAgent',
      entityId: `${opId}:${agentId}`,
      description: `Updated agent #${agentId} participation in operation #${opId}.`,
      req,
    });
    res.json({ success: true, data: await operationsRepository.findById(opId) });
  })
);

router.post(
  '/:id/messages',
  requirePermission('notifications.send'),
  asyncHandler(async (req: Request, res: Response) => {
    const opId = Number(req.params.id);
    const text = String(req.body.messageText || '').trim();
    if (!text) {
      throw new ApiError(400, 'Message text is required', 'VALIDATION_ERROR');
    }
    await operationsRepository.addMessage(opId, req.user!, text);
    res.status(201).json({ success: true, data: await operationsRepository.findById(opId) });
  })
);

router.post(
  '/:id/report',
  requirePermission('operations.create'),
  asyncHandler(async (req: Request, res: Response) => {
    const opId = Number(req.params.id);
    const summary = String(req.body.summary || '').trim();
    if (!summary) {
      throw new ApiError(400, 'Report summary is required', 'VALIDATION_ERROR');
    }
    await operationsRepository.upsertReport(opId, req.user!, {
      summary,
      outcomes: req.body.outcomes ?? null,
      challenges: req.body.challenges ?? null,
    });
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'OperationReport',
      entityId: opId,
      description: `Submitted completion report for operation #${opId}.`,
      req,
    });
    res.json({ success: true, data: await operationsRepository.findById(opId) });
  })
);

router.delete(
  '/:id',
  requirePermission('operations.create'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await operationsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Operation not found', 'NOT_FOUND');
    }
    if (['Ongoing', 'Completed'].includes(existing.status)) {
      throw new ApiError(400, 'Ongoing or completed operations cannot be deleted', 'OPERATION_LOCKED');
    }
    await operationsRepository.delete(existing.id);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'Operation',
      entityId: existing.operation_code,
      description: `Deleted operation ${existing.operation_code}.`,
      req,
    });
    res.json({ success: true, message: 'Operation deleted successfully' });
  })
);

export default router;
