// ============================================================
// Official Routes
// ============================================================
import { Router } from 'express';

import { officialController } from './official.controller';
import { authenticate, authorize } from '../../middlewares/auth';
import { uploadOfficialImage } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import {
  createOfficialSchema,
  updateOfficialSchema,
} from './official.schema';

const router = Router();

router.use(authenticate);

// View: all authenticated users
router.get('/', officialController.list);

// Upload photo (admin only) - must come before /:id
router.post(
  '/upload',
  authorize('admin'),
  uploadOfficialImage,
  officialController.uploadImage
);

router.get('/:id', officialController.get);

// Manage: admin only (officers have read-only access)
router.post(
  '/',
  authorize('admin'),
  validate(createOfficialSchema),
  officialController.create
);
router.put(
  '/:id',
  authorize('admin'),
  validate(updateOfficialSchema),
  officialController.update
);

// Delete: admin only
router.delete('/:id', authorize('admin'), officialController.remove);

export default router;
