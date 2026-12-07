import { Request, Response, Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { executeSql, queryOne, queryRows } from '../../config/database';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recordAuditLog } from '../../utils/audit';

const router = Router();
router.use(authenticate);

const sendNotificationSchema = z.object({
  title: z.string().trim().min(2).max(200),
  message: z.string().trim().min(2).max(2000),
  category: z.enum(['urgent', 'live', 'info', 'warning']).default('info'),
  recipientUserId: z.number().int().positive().nullable().optional(),
  operationId: z.number().int().positive().nullable().optional(),
  incidentId: z.number().int().positive().nullable().optional(),
});

router.get(
  '/',
  requirePermission('notifications.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const isSuperAdmin = req.user!.roleSlug === 'super-admin';

    const clauses: string[] = [];
    const params: unknown[] = [];

    if (!isSuperAdmin) {
      clauses.push('(n.recipient_user_id = ? OR n.recipient_user_id IS NULL OR n.sender_user_id = ?)');
      params.push(req.user!.id, req.user!.id);
    }
    if (category && category !== 'ALL') {
      clauses.push('n.category = ?');
      params.push(category);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const items = await queryRows<RowDataPacket>(
      `SELECT n.*,
              su.full_name AS sender_user_name,
              sa.full_name AS sender_agent_name,
              ru.full_name AS recipient_user_name,
              op.operation_code, op.name AS operation_name,
              inc.incident_code, inc.title AS incident_title
       FROM notifications n
       LEFT JOIN users su ON su.id = n.sender_user_id
       LEFT JOIN agents sa ON sa.id = n.sender_agent_id
       LEFT JOIN users ru ON ru.id = n.recipient_user_id
       LEFT JOIN operations op ON op.id = n.operation_id
       LEFT JOIN incidents inc ON inc.id = n.incident_id
       ${whereSql}
       ORDER BY n.id DESC
       LIMIT 100`,
      params
    );

    const unreadCount = items.filter((n) => !n.is_read).length;
    res.json({ success: true, data: { items, unreadCount } });
  })
);

router.post(
  '/',
  requirePermission('notifications.send'),
  validate(sendNotificationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const senderType = req.user!.roleSlug === 'admin' ? 'Admin' : 'Police Officer';
    const result = await executeSql(
      `INSERT INTO notifications (
        title, message, category, sender_type, sender_user_id,
        recipient_user_id, operation_id, incident_id,
        district_id, division_id, police_station_id, is_read
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        req.body.title,
        req.body.message,
        req.body.category,
        senderType,
        req.user!.id,
        req.body.recipientUserId ?? null,
        req.body.operationId ?? null,
        req.body.incidentId ?? null,
        req.user!.jurisdiction.districtId,
        req.user!.jurisdiction.divisionId,
        req.user!.jurisdiction.policeStationId,
      ]
    );

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'Notification',
      entityId: result.insertId,
      description: `Sent notification '${req.body.title}'.`,
      req,
    });

    const created = await queryOne<RowDataPacket>('SELECT * FROM notifications WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json({ success: true, data: created });
  })
);

router.patch(
  '/:id/read',
  requirePermission('notifications.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const existing = await queryOne<RowDataPacket>('SELECT id FROM notifications WHERE id = ?', [id]);
    if (!existing) {
      throw new ApiError(404, 'Notification not found', 'NOT_FOUND');
    }
    await executeSql('UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ?', [id]);
    res.json({ success: true, message: 'Marked as read' });
  })
);

router.patch(
  '/read-all',
  requirePermission('notifications.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const isSuperAdmin = req.user!.roleSlug === 'super-admin';
    if (isSuperAdmin) {
      await executeSql('UPDATE notifications SET is_read = 1, read_at = NOW() WHERE is_read = 0');
    } else {
      await executeSql(
        'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE is_read = 0 AND (recipient_user_id = ? OR recipient_user_id IS NULL)',
        [req.user!.id]
      );
    }
    res.json({ success: true, message: 'All notifications marked as read' });
  })
);

export default router;
