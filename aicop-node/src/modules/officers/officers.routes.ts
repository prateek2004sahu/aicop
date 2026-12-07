import { Request, Response, Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryOne, queryRows } from '../../config/database';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';
import { buildJurisdictionWhere } from '../../utils/jurisdiction';
import { hashPassword } from '../../utils/password';
import { createOfficerSchema, updateOfficerSchema } from './officers.schema';

const router = Router();
router.use(authenticate);

interface OfficerRow extends RowDataPacket {
  id: number;
  user_code: string;
  username: string;
  email: string;
  full_name: string;
  mobile: string;
  role_id: number;
  role_slug: string;
  rank_title: string | null;
  badge_pis: string | null;
  department: string | null;
  supervisor_name: string | null;
  joining_date: string | null;
  photo_url: string | null;
  district_id: number | null;
  division_id: number | null;
  sub_division_id: number | null;
  circle_id: number | null;
  police_station_id: number | null;
  district_name: string | null;
  division_name: string | null;
  sub_division_name: string | null;
  circle_name: string | null;
  police_station_name: string | null;
  is_active: number;
  last_login_at: string | null;
  created_at: string;
}

router.get(
  '/',
  requirePermission('officers.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const scope = buildJurisdictionWhere(req.user!, 'u');
    const clauses = ["r.slug = 'police-officer'", ...scope.clauses];
    const params = [...scope.params];

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      clauses.push('(u.full_name LIKE ? OR u.user_code LIKE ? OR u.rank_title LIKE ? OR u.badge_pis LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const rows = await queryRows<OfficerRow>(
      `SELECT u.id, u.user_code, u.username, u.email, u.full_name, u.mobile,
              u.role_id, r.slug AS role_slug, u.rank_title, u.badge_pis, u.department,
              u.supervisor_name, u.joining_date, u.photo_url,
              u.district_id, u.division_id, u.sub_division_id, u.circle_id, u.police_station_id,
              d.name AS district_name, dv.name AS division_name, sd.name AS sub_division_name,
              c.name AS circle_name, ps.name AS police_station_name,
              u.is_active, u.last_login_at, u.created_at
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY u.id DESC`,
      params
    );
    res.json({ success: true, data: rows });
  })
);

router.get(
  '/:id',
  requirePermission('officers.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const officerId = Number(req.params.id);
    const officer = await queryOne<OfficerRow>(
      `SELECT u.id, u.user_code, u.username, u.email, u.full_name, u.mobile,
              u.role_id, r.slug AS role_slug, u.rank_title, u.badge_pis, u.department,
              u.supervisor_name, u.joining_date, u.photo_url,
              u.district_id, u.division_id, u.sub_division_id, u.circle_id, u.police_station_id,
              d.name AS district_name, dv.name AS division_name, sd.name AS sub_division_name,
              c.name AS circle_name, ps.name AS police_station_name,
              u.is_active, u.last_login_at, u.created_at
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN districts d ON d.id = u.district_id
       LEFT JOIN divisions dv ON dv.id = u.division_id
       LEFT JOIN sub_divisions sd ON sd.id = u.sub_division_id
       LEFT JOIN circles c ON c.id = u.circle_id
       LEFT JOIN police_stations ps ON ps.id = u.police_station_id
       WHERE u.id = ? AND r.slug = 'police-officer'`,
      [officerId]
    );

    if (!officer) {
      throw new ApiError(404, 'Police officer not found', 'NOT_FOUND');
    }

    const stats = await queryOne<RowDataPacket>(
      `SELECT
        (SELECT COUNT(*) FROM incidents i WHERE i.reporter_user_id = ?) AS incidentsSubmitted,
        (SELECT COUNT(*) FROM operations o WHERE o.created_by_user_id = ?) AS operationsCreated,
        (SELECT COUNT(*) FROM operations o WHERE o.created_by_user_id = ? AND o.status = 'Completed') AS completedOps,
        (SELECT COUNT(*) FROM operations o WHERE o.created_by_user_id = ? AND o.status IN ('Pending Approval', 'Approved', 'Ongoing')) AS pendingOps,
        (SELECT COUNT(*) FROM agents a WHERE a.police_station_id = ?) AS agentsManaged`,
      [officerId, officerId, officerId, officerId, officer.police_station_id || 0]
    );

    res.json({ success: true, data: { ...officer, stats } });
  })
);

router.post(
  '/',
  requirePermission('officers.manage'),
  validate(createOfficerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const roleRow = await queryOne<RowDataPacket & { id: number }>(
      "SELECT id FROM roles WHERE slug = 'police-officer' LIMIT 1"
    );
    if (!roleRow) {
      throw new ApiError(500, 'Police Officer role is not configured', 'ROLE_MISSING');
    }

    const countRow = await queryOne<RowDataPacket & { max_id: number }>(
      'SELECT COALESCE(MAX(id), 0) AS max_id FROM users'
    );
    const userCode = `OFC-${101 + (countRow?.max_id || 0)}`;
    const passwordHash = await hashPassword(req.body.password || 'Admin@123');

    const result = await executeSql(
      `INSERT INTO users (
        user_code, username, email, password_hash, full_name, mobile, role_id,
        rank_title, badge_pis, department, supervisor_name, joining_date, photo_url,
        jurisdiction_level, district_id, division_id, sub_division_id, circle_id, police_station_id, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'STATION', ?, ?, ?, ?, ?, ?)`,
      [
        userCode,
        req.body.username,
        req.body.email,
        passwordHash,
        req.body.fullName,
        req.body.mobile,
        roleRow.id,
        req.body.rankTitle,
        req.body.badgePis,
        req.body.department,
        req.body.supervisorName,
        req.body.joiningDate || null,
        req.body.photoUrl || null,
        req.body.districtId,
        req.body.divisionId,
        req.body.subDivisionId,
        req.body.circleId,
        req.body.policeStationId,
        req.body.isActive ? 1 : 0,
      ]
    );

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'PoliceOfficer',
      entityId: userCode,
      description: `Added police officer '${req.body.fullName}' (${req.body.rankTitle}).`,
      req,
    });

    res.status(201).json({ success: true, data: { id: result.insertId, user_code: userCode } });
  })
);

router.put(
  '/:id',
  requirePermission('officers.manage'),
  validate(updateOfficerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const existing = await queryOne<RowDataPacket & { id: number; user_code: string; full_name: string }>(
      'SELECT id, user_code, full_name FROM users WHERE id = ?',
      [id]
    );
    if (!existing) {
      throw new ApiError(404, 'Police officer not found', 'NOT_FOUND');
    }

    const colMap: Record<string, string> = {
      fullName: 'full_name',
      badgePis: 'badge_pis',
      rankTitle: 'rank_title',
      mobile: 'mobile',
      email: 'email',
      department: 'department',
      joiningDate: 'joining_date',
      supervisorName: 'supervisor_name',
      districtId: 'district_id',
      divisionId: 'division_id',
      subDivisionId: 'sub_division_id',
      circleId: 'circle_id',
      policeStationId: 'police_station_id',
      username: 'username',
      photoUrl: 'photo_url',
    };

    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [k, col] of Object.entries(colMap)) {
      if (req.body[k] !== undefined) {
        sets.push(`${col} = ?`);
        params.push(req.body[k] === '' ? null : req.body[k]);
      }
    }
    if (req.body.isActive !== undefined) {
      sets.push('is_active = ?');
      params.push(req.body.isActive ? 1 : 0);
    }

    if (sets.length > 0) {
      params.push(id);
      await executeSql(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
    }

    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'PoliceOfficer',
      entityId: existing.user_code,
      description: `Updated police officer '${existing.full_name}'.`,
      req,
    });

    res.json({ success: true, message: 'Police officer updated' });
  })
);

router.delete(
  '/:id',
  requirePermission('officers.manage'),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const existing = await queryOne<RowDataPacket & { id: number; user_code: string; full_name: string }>(
      'SELECT id, user_code, full_name FROM users WHERE id = ?',
      [id]
    );
    if (!existing) {
      throw new ApiError(404, 'Police officer not found', 'NOT_FOUND');
    }
    if (existing.id === req.user!.id) {
      throw new ApiError(400, 'Cannot delete your own officer account', 'SELF_DELETE');
    }
    await executeSql('DELETE FROM users WHERE id = ?', [id]);
    await recordAuditLog({
      action: 'DELETE',
      entityType: 'PoliceOfficer',
      entityId: existing.user_code,
      description: `Deleted police officer '${existing.full_name}'.`,
      req,
    });
    res.json({ success: true, message: 'Police officer deleted' });
  })
);

export default router;
