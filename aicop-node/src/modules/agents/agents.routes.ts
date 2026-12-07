import { Request, Response, Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';
import { agentsRepository } from './agents.repository';
import { createAgentSchema, reviewNominationSchema, updateAgentSchema } from './agents.schema';

const router = Router();
router.use(authenticate);

function parseFilters(req: Request) {
  return {
    search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    nominationStatus:
      typeof req.query.nominationStatus === 'string' ? req.query.nominationStatus : undefined,
    districtId: req.query.districtId ? Number(req.query.districtId) : undefined,
    divisionId: req.query.divisionId ? Number(req.query.divisionId) : undefined,
    subDivisionId: req.query.subDivisionId ? Number(req.query.subDivisionId) : undefined,
    circleId: req.query.circleId ? Number(req.query.circleId) : undefined,
    policeStationId: req.query.policeStationId ? Number(req.query.policeStationId) : undefined,
    year: req.query.year && req.query.year !== 'ALL' ? Number(req.query.year) : undefined,
  };
}

router.get(
  '/',
  requirePermission('agents.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await agentsRepository.list(req.user!, parseFilters(req));
    res.json({ success: true, data });
  })
);

router.get(
  '/nominations',
  requirePermission('agents.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await agentsRepository.list(req.user!, {
      ...parseFilters(req),
      nominationsOnly: true,
    });
    res.json({ success: true, data });
  })
);

router.get(
  '/:id',
  requirePermission('agents.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const agent = await agentsRepository.findById(Number(req.params.id));
    if (!agent) {
      throw new ApiError(404, 'Agent not found', 'NOT_FOUND');
    }
    res.json({ success: true, data: agent });
  })
);

router.post(
  '/',
  requirePermission('agents.manage'),
  validate(createAgentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const agentCode = await agentsRepository.getNextAgentCode();
    const isNomination = Boolean(req.body.isNomination);
    const id = await agentsRepository.create({
      agentCode,
      fullName: req.body.fullName,
      mobile: req.body.mobile,
      email: req.body.email || null,
      gender: req.body.gender,
      dob: req.body.dob || null,
      address: req.body.address,
      districtId: req.body.districtId,
      divisionId: req.body.divisionId,
      subDivisionId: req.body.subDivisionId,
      circleId: req.body.circleId,
      policeStationId: req.body.policeStationId,
      status: isNomination ? 'Pending' : req.body.status,
      nominationStatus: isNomination ? 'Nominated' : 'Direct',
      nominatedByUserId: isNomination ? req.user!.id : null,
      nominationNotes: req.body.nominationNotes ?? null,
    });

    await recordAuditLog({
      action: 'CREATE',
      entityType: isNomination ? 'AgentNomination' : 'Agent',
      entityId: agentCode,
      description: `${isNomination ? 'Nominated' : 'Added'} agent '${req.body.fullName}'.`,
      req,
    });

    const created = await agentsRepository.findById(id);
    res.status(201).json({ success: true, data: created });
  })
);

router.put(
  '/:id',
  requirePermission('agents.manage'),
  validate(updateAgentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await agentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Agent not found', 'NOT_FOUND');
    }
    await agentsRepository.update(existing.id, req.body);
    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'Agent',
      entityId: existing.agent_code,
      description: `Updated agent '${existing.full_name}'.`,
      req,
    });
    res.json({ success: true, data: await agentsRepository.findById(existing.id) });
  })
);

router.patch(
  '/:id/nomination',
  requirePermission('agents.nominate'),
  validate(reviewNominationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await agentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Agent not found', 'NOT_FOUND');
    }
    await agentsRepository.reviewNomination(
      existing.id,
      req.body.decision,
      req.user!.id,
      req.body.notes ?? null
    );
    await recordAuditLog({
      action: req.body.decision === 'Approved' ? 'APPROVE' : 'REJECT',
      entityType: 'AgentNomination',
      entityId: existing.agent_code,
      description: `${req.body.decision} nomination for agent '${existing.full_name}'.`,
      req,
    });
    res.json({ success: true, data: await agentsRepository.findById(existing.id) });
  })
);

router.delete(
  '/:id',
  requirePermission('agents.manage'),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await agentsRepository.findById(Number(req.params.id));
    if (!existing) {
      throw new ApiError(404, 'Agent not found', 'NOT_FOUND');
    }
    await agentsRepository.delete(existing.id);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'Agent',
      entityId: existing.agent_code,
      description: `Deleted agent '${existing.full_name}'.`,
      req,
    });
    res.json({ success: true, message: 'Agent deleted successfully' });
  })
);

export default router;
