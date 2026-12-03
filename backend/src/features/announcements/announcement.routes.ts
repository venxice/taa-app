// ============================================================
// Announcement Routes
// ============================================================
import { Router } from 'express';

import { announcementController } from './announcement.controller';
import { authenticate, authorize } from '../../middlewares/auth';
import { uploadAnnouncementImage } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from './announcement.schema';

const router = Router();

router.use(authenticate);

// View: all authenticated users (residents only see published)
router.get('/', announcementController.list);
router.get('/:id', announcementController.get);

// Create/update: admin only (officers have read-only access)
router.post(
  '/',
  authorize('admin'),
  validate(createAnnouncementSchema),
  announcementController.create
);
// Image upload: admin only (multipart, field "image")
router.post(
  '/upload',
  authorize('admin'),
  uploadAnnouncementImage,
  announcementController.uploadImage
);
router.put(
  '/:id',
  authorize('admin'),
  validate(updateAnnouncementSchema),
  announcementController.update
);

// Archive/restore (soft delete): admin only. Posts remain in the history.
router.delete('/:id/permanent', authorize('admin'), announcementController.permanentDelete);
router.delete('/:id', authorize('admin'), announcementController.archive);
router.post('/:id/restore', authorize('admin'), announcementController.restore);

export default router;
