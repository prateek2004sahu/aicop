import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { rolesController } from './roles.controller';
import { createPermissionSchema, createRoleSchema, updateRoleSchema } from './roles.schema';

const router = Router();
router.use(authenticate);

// Permissions endpoints
router.get('/permissions', requirePermission('roles.view'), asyncHandler(rolesController.listPermissions));
router.post(
  '/permissions',
  requirePermission('permissions.manage'),
  validate(createPermissionSchema),
  asyncHandler(rolesController.createPermission)
);

// Roles endpoints
router.get('/', requirePermission('roles.view'), asyncHandler(rolesController.listRoles));
router.get('/:id', requirePermission('roles.view'), asyncHandler(rolesController.getRole));
router.post(
  '/',
  requirePermission('roles.manage'),
  validate(createRoleSchema),
  asyncHandler(rolesController.createRole)
);
router.put(
  '/:id',
  requirePermission('roles.manage'),
  validate(updateRoleSchema),
  asyncHandler(rolesController.updateRole)
);
router.delete('/:id', requirePermission('roles.manage'), asyncHandler(rolesController.deleteRole));

export default router;
