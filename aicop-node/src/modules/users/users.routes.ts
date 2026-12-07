import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { usersController } from './users.controller';
import {
  createUserSchema,
  resetPasswordSchema,
  toggleStatusSchema,
  updateUserSchema,
} from './users.schema';

const router = Router();
router.use(authenticate);

router.get('/', requirePermission('users.view'), asyncHandler(usersController.list));
router.get('/:id', requirePermission('users.view'), asyncHandler(usersController.getOne));
router.post('/', requirePermission('users.manage'), validate(createUserSchema), asyncHandler(usersController.create));
router.put('/:id', requirePermission('users.manage'), validate(updateUserSchema), asyncHandler(usersController.update));
router.patch(
  '/:id/status',
  requirePermission('users.manage'),
  validate(toggleStatusSchema),
  asyncHandler(usersController.toggleStatus)
);
router.patch(
  '/:id/reset-password',
  requirePermission('users.manage'),
  validate(resetPasswordSchema),
  asyncHandler(usersController.resetPassword)
);
router.delete('/:id', requirePermission('users.manage'), asyncHandler(usersController.remove));

export default router;
