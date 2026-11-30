// ============================================================
// Incident Routes
// ============================================================
import { Router } from 'express';

import { incidentController } from './incident.controller';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import {
  createIncidentSchema,
  updateIncidentStatusSchema,
} from './incident.schema';

const router = Router();

router.use(authenticate);

// View: residents see own reports; staff see all
router.get('/', incidentController.list);
// Fixed classification list with counts (must precede /:id)
router.get('/types', incidentController.types);
router.get('/:id', incidentController.get);

// Report an incident: any authenticated user
router.post(
  '/',
  authorize('resident', 'hoa_officer', 'admin'),
  validate(createIncidentSchema),
  incidentController.create
);

// Update status/remarks: admin only (officers have read-only access)
router.put(
  '/:id',
  authorize('admin'),
  validate(updateIncidentStatusSchema),
  incidentController.update
);

// Delete: admin only
router.delete('/:id', authorize('admin'), incidentController.remove);

export default router;
