// ============================================================
// User Routes (verify users, manage accounts)
// ============================================================
import { Router } from 'express';

import { userController } from './user.controller';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { verifyUserSchema, updateUserSchema, updateOwnProfileSchema, userIdParamSchema } from './user.schema';

const router = Router();

router.use(authenticate);

// Own account details (any signed-in user) — must come before /:id
router.put('/me', validate(updateOwnProfileSchema), userController.updateMe);

// View users: hoa_officer, admin
router.get(
  '/',
  authorize('hoa_officer', 'admin'),
  userController.list
);
router.get(
  '/:id',
  authorize('hoa_officer', 'admin'),
  userController.get
);

// Basic info and role/status updates: admin only
router.put(
  '/:id',
  authorize('admin'),
  validate(updateUserSchema),
  userController.update
);

// Verify/reject: hoa_officer, admin (suspend is admin-only in the controller)
router.post(
  '/:id/verify',
  authorize('hoa_officer', 'admin'),
  validate(verifyUserSchema),
  userController.verify
);

// Enable suspended accounts: admin only (suspension is done via /verify)
router.post(
  '/:id/enable',
  authorize('admin'),
  validate(userIdParamSchema),
  userController.enable
);

export default router;
