import { Request, Response, Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { upload } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';
import { incidentsRepository } from './incidents.repository';
import { assignIncidentSchema, updateIncidentStatusSchema } from './incidents.schema';

const router = Router();
router.use(authenticate);

function detectFileType(mime: string): 'image' | 'video' | 'document' {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  return 'document';
}

function parseJsonIdArray(val: unknown): number[] {
  if (Array.isArray(val)) return val.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(Number).filter((n) => Number.isFinite(n) && n > 0);
    } catch {
      return val
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
    }
  }
  return [];
}

router.get(
  '/',
  requirePermission('incidents.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await incidentsRepository.list(req.user!, {
      search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
      priority: typeof req.query.priority === 'string' ? req.query.priority : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      districtId: req.query.districtId ? Number(req.query.districtId) : undefined,
      divisionId: req.query.divisionId ? Number(req.query.divisionId) : undefined,
      subDivisionId: req.query.subDivisionId ? Number(req.query.subDivisionId) : undefined,
      circleId: req.query.circleId ? Number(req.query.circleId) : undefined,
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
  requirePermission('incidents.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const incident = await incidentsRepository.findById(Number(req.params.id));
    if (!incident) {
      throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: incident });
  })
);

router.post(
  '/',
  requirePermission('incidents.manage'),
  upload.array('files', 10),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    if (!body.title || !body.categoryId || !body.description || !body.districtId || !body.policeStationId) {
      throw new ApiError(400, 'Missing required incident fields', 'VALIDATION_ERROR');
    }

    const incidentCode = await incidentsRepository.getNextIncidentCode();
    const files = (req.files as Express.Multer.File[]) || [];
    const attachments = files.map((f) => ({
      fileName: f.originalname,
      filePath: `/uploads/${f.filename}`,
      fileType: detectFileType(f.mimetype),
      mimeType: f.mimetype,
      fileSize: f.size,
    }));

    const assignedType = (body.assignedType || 'None') as
      | 'None'
      | 'Police Officer'
      | 'Agent'
      | 'Department';

    const id = await incidentsRepository.create(req.user!, {
      incidentCode,
      title: String(body.title).trim(),
      categoryId: Number(body.categoryId),
      description: String(body.description).trim(),
      priority: body.priority || 'Medium',
      incidentDate: body.incidentDate || new Date().toISOString().slice(0, 10),
      incidentTime: body.incidentTime || '12:00:00',
      districtId: Number(body.districtId),
      divisionId: Number(body.divisionId),
      subDivisionId: Number(body.subDivisionId),
      circleId: Number(body.circleId),
      policeStationId: Number(body.policeStationId),
      exactLocation: String(body.exactLocation || '').trim(),
      latitude: body.latitude ? Number(body.latitude) : null,
      longitude: body.longitude ? Number(body.longitude) : null,
      supportNote: body.supportNote ? String(body.supportNote).trim() : null,
      assignedType,
      officerIds: parseJsonIdArray(body.officerIds),
      agentIds: parseJsonIdArray(body.agentIds),
      departmentName: body.departmentName ? String(body.departmentName).trim() : null,
      attachments,
    });

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'Incident',
      entityId: incidentCode,
      description: `Created incident '${body.title}' (${incidentCode}).`,
      req,
    });

    res.status(201).json({ success: true, data: await incidentsRepository.findById(id) });
  })
);

router.put(
  '/:id',
  requirePermission('incidents.manage'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await incidentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
    }
    await incidentsRepository.update(existing.id, req.user!, req.body);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'Incident',
      entityId: existing.incident_code,
      description: `Updated incident '${existing.title}'.`,
      req,
    });
    res.json({ success: true, data: await incidentsRepository.findById(existing.id) });
  })
);

router.patch(
  '/:id/status',
  requirePermission('incidents.manage'),
  validate(updateIncidentStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await incidentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
    }
    await incidentsRepository.updateStatus(existing.id, req.user!, req.body.status, req.body.note ?? null);
    await recordAuditLog({
      action: 'STATUS_CHANGE',
      entityType: 'Incident',
      entityId: existing.incident_code,
      description: `Changed incident ${existing.incident_code} status to ${req.body.status}.`,
      req,
    });
    res.json({ success: true, data: await incidentsRepository.findById(existing.id) });
  })
);

router.patch(
  '/:id/assign',
  requirePermission('incidents.assign'),
  validate(assignIncidentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await incidentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
    }
    await incidentsRepository.assign(existing.id, req.user!, req.body);
    await recordAuditLog({
      action: 'ASSIGN',
      entityType: 'Incident',
      entityId: existing.incident_code,
      description: `Assigned incident ${existing.incident_code} to ${req.body.assignedType}.`,
      req,
    });
    res.json({ success: true, data: await incidentsRepository.findById(existing.id) });
  })
);

router.delete(
  '/:id',
  requirePermission('incidents.manage'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await incidentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
    }
    await incidentsRepository.delete(existing.id);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'Incident',
      entityId: existing.incident_code,
      description: `Deleted incident ${existing.incident_code}.`,
      req,
    });
    res.json({ success: true, message: 'Incident deleted successfully' });
  })
);

export default router;
