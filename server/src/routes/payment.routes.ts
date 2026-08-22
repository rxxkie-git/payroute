import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authenticateAPIKey, authenticateJWT } from '../middleware/auth.middleware';

const router = Router();
const paymentController = new PaymentController();

// Support both JWT (dashboard) and API Key (merchant integration)
// Using a middleware wrapper to try one then the other or simply allow both.
// For simplicity, we'll write a combined auth middleware or let clients use API Key for payments.
// Here we'll use a wrapper:

const requireAuth = (req: any, res: any, next: any) => {
  if (req.headers.authorization?.startsWith('Bearer sk_test_')) {
    return authenticateAPIKey(req, res, next);
  }
  return authenticateJWT(req, res, next);
};

router.use(requireAuth);

router.post('/', paymentController.createPayment);
router.get('/', paymentController.listPayments);
router.get('/:id', paymentController.getPayment);
router.post('/:id/refund', paymentController.refundPayment);

export default router;
