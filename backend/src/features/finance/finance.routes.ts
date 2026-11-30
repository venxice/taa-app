import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { financeController } from './finance.controller';

const router = Router();
// Both staff roles can view finance data; only admins can record entries or
// suspend dues collection.
router.use(authenticate, authorize('hoa_officer', 'admin'));
router.get('/', financeController.list);
router.get('/collection-trend', financeController.collectionTrend);
router.post('/entries', authorize('admin'), financeController.create);
router.put('/dues-setting', authorize('admin'), financeController.setDuesSuspended);
export default router;
