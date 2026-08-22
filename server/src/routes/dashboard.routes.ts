import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();
const dashboardController = new DashboardController();

router.use(authenticateJWT);
router.get('/analytics', dashboardController.getAnalytics);

export default router;
