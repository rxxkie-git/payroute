import { prisma } from '../config/prisma';
import { RoutingEngine } from './RoutingEngine';
import { providerRegistry } from '../providers/MockProviders';
import { v4 as uuidv4 } from 'uuid';
import { PaymentRequest } from '../providers/ProviderInterface';

export class PaymentOrchestrator {
  private routingEngine: RoutingEngine;

  constructor() {
    this.routingEngine = new RoutingEngine();
  }

  async processPayment(merchantId: string, payload: any, idempotencyKey: string) {
    // 1. Idempotency Check
    const existing = await prisma.payment.findUnique({
      where: {
        merchantId_idempotencyKey: {
          merchantId,
          idempotencyKey
        }
      },
      include: { attempts: true }
    });

    if (existing) {
      return existing; // Return previous result
    }

    // 2. Create Payment Record
    const payment = await prisma.payment.create({
      data: {
        merchantId,
        amount: payload.amount,
        currency: payload.currency,
        idempotencyKey,
        metadata: payload.metadata ? JSON.stringify(payload.metadata) : null,
        status: 'PROCESSING'
      }
    });

    // 3. Routing
    const eligibleProviders = await this.routingEngine.getEligibleProviders(merchantId);
    
    if (eligibleProviders.length === 0) {
      return this.updatePaymentStatus(payment.id, 'FAILED', null, null, 'No eligible providers available');
    }

    let attemptNumber = 0;

    // 4. Provider Execution Loop
    for (const providerCode of eligibleProviders) {
      attemptNumber++;
      
      const provider = providerRegistry.getProvider(providerCode);
      
      const attempt = await prisma.paymentAttempt.create({
        data: {
          paymentId: payment.id,
          providerId: provider.code,
          attemptNumber,
          status: 'PENDING'
        }
      });

      const startTime = Date.now();
      
      const request: PaymentRequest = {
        paymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        customer: payload.customer,
        paymentMethod: payload.paymentMethod,
        metadata: payload.metadata
      };

      try {
        const response = await provider.processPayment(request);
        const latency = Date.now() - startTime;

        await prisma.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: response.status,
            responseCode: response.responseCode,
            responseMessage: response.responseMessage,
            latency,
            completedAt: new Date()
          }
        });

        if (response.success) {
          // Success! Update Payment and break.
          return this.updatePaymentStatus(
            payment.id, 
            'SUCCESS', 
            provider.code, 
            response.providerTransactionId
          );
        } else {
          // Handle Failure
          if (response.status === 'DECLINED') {
            // Permanent failure, do not fallback
            return this.updatePaymentStatus(
              payment.id, 
              'DECLINED', 
              provider.code, 
              null, 
              response.responseMessage
            );
          }
          
          // If TIMEOUT or FAILED (5xx), we let the loop continue and fallback to next provider
          // We could log this metric here for provider health
        }
      } catch (error: any) {
        // Unexpected error from provider
        const latency = Date.now() - startTime;
        await prisma.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: 'FAILED',
            responseCode: 'NETWORK_ERROR',
            responseMessage: error.message,
            latency,
            completedAt: new Date()
          }
        });
        // Continue to next provider
      }
    }

    // 5. If we exhaust all providers
    return this.updatePaymentStatus(payment.id, 'FAILED', null, null, 'All providers failed');
  }

  private async updatePaymentStatus(
    paymentId: string, 
    status: string, 
    providerId: string | null = null, 
    providerTransactionId: string | null = null,
    failureReason: string | null = null
  ) {
    return prisma.payment.update({
      where: { id: paymentId },
      data: {
        status,
        providerId,
        providerTransactionId,
        failureReason
      },
      include: { attempts: true }
    });
  }
}
