import { Router } from 'express';
import { ProviderController } from '../controllers/provider.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();
const providerController = new ProviderController();

router.use(authenticateJWT);

router.get('/', providerController.getProviders);
router.get('/routing', providerController.getRoutingRules);
router.post('/routing', providerController.updateRoutingRules);

export default router;
