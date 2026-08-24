import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

import { authRateLimiter } from '../middleware/rateLimit.middleware';

const router = Router();
const authController = new AuthController();

router.post('/register', authRateLimiter, authController.register);
router.post('/login', authRateLimiter, authController.login);

export default router;
