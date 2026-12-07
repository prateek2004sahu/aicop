import { Request, Response, Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';
import { masterRepository } from './master.repository';
import {
  categorySchema,
  circleSchema,
  districtSchema,
  divisionSchema,
  policeStationSchema,
  subDivisionSchema,
} from './master.schema';

const router = Router();
router.use(authenticate);

// Combined lookup tree for cascading dropdowns & filters (available to all authenticated web users)
router.get(
  '/hierarchy',
  asyncHandler(async (_req: Request, res: Response) => {
    const [categories, districts, divisions, subDivisions, circles, policeStations] = await Promise.all([
      masterRepository.listCategories(),
      masterRepository.listDistricts(),
      masterRepository.listDivisions(),
      masterRepository.listSubDivisions(),
      masterRepository.listCircles(),
      masterRepository.listStations(),
    ]);
    res.json({
      success: true,
      data: { categories, districts, divisions, subDivisions, circles, policeStations },
    });
  })
);

// Categories
router.get('/categories', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listCategories() });
}));
router.post('/categories', requirePermission('master.manage'), validate(categorySchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createCategory({ ...req.body, description: req.body.description ?? null });
  await recordAuditLog({ action: 'CREATE', entityType: 'IncidentCategory', entityId: result.insertId, description: `Created category '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/categories/:id', requirePermission('master.manage'), validate(categorySchema), asyncHandler(async (req, res) => {
  await masterRepository.updateCategory(Number(req.params.id), { ...req.body, description: req.body.description ?? null });
  await recordAuditLog({ action: 'UPDATE', entityType: 'IncidentCategory', entityId: String(req.params.id), description: `Updated category '${req.body.name}'.`, req });
  res.json({ success: true, message: 'Category updated' });
}));
router.delete('/categories/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteCategory(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'IncidentCategory', entityId: String(req.params.id), description: `Deleted category #${req.params.id}.`, req });
  res.json({ success: true, message: 'Category deleted' });
}));

// Districts
router.get('/districts', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listDistricts() });
}));
router.post('/districts', requirePermission('master.manage'), validate(districtSchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createDistrict(req.body);
  await recordAuditLog({ action: 'CREATE', entityType: 'District', entityId: result.insertId, description: `Created district '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/districts/:id', requirePermission('master.manage'), validate(districtSchema), asyncHandler(async (req, res) => {
  await masterRepository.updateDistrict(Number(req.params.id), req.body);
  await recordAuditLog({ action: 'UPDATE', entityType: 'District', entityId: String(req.params.id), description: `Updated district '${req.body.name}'.`, req });
  res.json({ success: true, message: 'District updated' });
}));
router.delete('/districts/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteDistrict(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'District', entityId: String(req.params.id), description: `Deleted district #${req.params.id}.`, req });
  res.json({ success: true, message: 'District deleted' });
}));

// Divisions
router.get('/divisions', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listDivisions() });
}));
router.post('/divisions', requirePermission('master.manage'), validate(divisionSchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createDivision(req.body);
  await recordAuditLog({ action: 'CREATE', entityType: 'Division', entityId: result.insertId, description: `Created division '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/divisions/:id', requirePermission('master.manage'), validate(divisionSchema), asyncHandler(async (req, res) => {
  await masterRepository.updateDivision(Number(req.params.id), req.body);
  await recordAuditLog({ action: 'UPDATE', entityType: 'Division', entityId: String(req.params.id), description: `Updated division '${req.body.name}'.`, req });
  res.json({ success: true, message: 'Division updated' });
}));
router.delete('/divisions/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteDivision(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'Division', entityId: String(req.params.id), description: `Deleted division #${req.params.id}.`, req });
  res.json({ success: true, message: 'Division deleted' });
}));

// Sub-Divisions
router.get('/sub-divisions', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listSubDivisions() });
}));
router.post('/sub-divisions', requirePermission('master.manage'), validate(subDivisionSchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createSubDivision(req.body);
  await recordAuditLog({ action: 'CREATE', entityType: 'SubDivision', entityId: result.insertId, description: `Created sub-division '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/sub-divisions/:id', requirePermission('master.manage'), validate(subDivisionSchema), asyncHandler(async (req, res) => {
  await masterRepository.updateSubDivision(Number(req.params.id), req.body);
  await recordAuditLog({ action: 'UPDATE', entityType: 'SubDivision', entityId: String(req.params.id), description: `Updated sub-division '${req.body.name}'.`, req });
  res.json({ success: true, message: 'Sub-division updated' });
}));
router.delete('/sub-divisions/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteSubDivision(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'SubDivision', entityId: String(req.params.id), description: `Deleted sub-division #${req.params.id}.`, req });
  res.json({ success: true, message: 'Sub-division deleted' });
}));

// Circles
router.get('/circles', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listCircles() });
}));
router.post('/circles', requirePermission('master.manage'), validate(circleSchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createCircle(req.body);
  await recordAuditLog({ action: 'CREATE', entityType: 'Circle', entityId: result.insertId, description: `Created circle '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/circles/:id', requirePermission('master.manage'), validate(circleSchema), asyncHandler(async (req, res) => {
  await masterRepository.updateCircle(Number(req.params.id), req.body);
  await recordAuditLog({ action: 'UPDATE', entityType: 'Circle', entityId: String(req.params.id), description: `Updated circle '${req.body.name}'.`, req });
  res.json({ success: true, message: 'Circle updated' });
}));
router.delete('/circles/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteCircle(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'Circle', entityId: String(req.params.id), description: `Deleted circle #${req.params.id}.`, req });
  res.json({ success: true, message: 'Circle deleted' });
}));

// Police Stations
router.get('/police-stations', asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await masterRepository.listStations() });
}));
router.post('/police-stations', requirePermission('master.manage'), validate(policeStationSchema), asyncHandler(async (req, res) => {
  const result = await masterRepository.createStation({
    ...req.body,
    address: req.body.address ?? null,
    phone: req.body.phone ?? null,
    latitude: req.body.latitude ?? null,
    longitude: req.body.longitude ?? null,
  });
  await recordAuditLog({ action: 'CREATE', entityType: 'PoliceStation', entityId: result.insertId, description: `Created police station '${req.body.name}'.`, req });
  res.status(201).json({ success: true, data: { id: result.insertId, ...req.body } });
}));
router.put('/police-stations/:id', requirePermission('master.manage'), validate(policeStationSchema), asyncHandler(async (req, res) => {
  await masterRepository.updateStation(Number(req.params.id), {
    ...req.body,
    address: req.body.address ?? null,
    phone: req.body.phone ?? null,
    latitude: req.body.latitude ?? null,
    longitude: req.body.longitude ?? null,
  });
  await recordAuditLog({ action: 'UPDATE', entityType: 'PoliceStation', entityId: String(req.params.id), description: `Updated police station '${req.body.name}'.`, req });
  res.json({ success: true, message: 'Police station updated' });
}));
router.delete('/police-stations/:id', requirePermission('master.manage'), asyncHandler(async (req, res) => {
  await masterRepository.deleteStation(Number(req.params.id));
  await recordAuditLog({ action: 'DELETE', entityType: 'PoliceStation', entityId: String(req.params.id), description: `Deleted police station #${req.params.id}.`, req });
  res.json({ success: true, message: 'Police station deleted' });
}));

export default router;
