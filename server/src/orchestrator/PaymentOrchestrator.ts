import { prisma } from '../config/prisma';
import { RoutingEngine } from './RoutingEngine';
import { providerRegistry } from '../providers/MockProviders';
import { v4 as uuidv4 } from 'uuid';
import { PaymentRequest } from '../providers/ProviderInterface';
import { PaymentStatus, AttemptStatus, Prisma } from '@prisma/client';
import { IdempotencyService } from '../services/idempotency.service';
import { PaymentStateService } from '../services/paymentState.service';
import { CircuitBreaker } from './CircuitBreaker';

export class PaymentOrchestrator {
  private routingEngine: RoutingEngine;
  private idempotencyService: IdempotencyService;
  private circuitBreaker: CircuitBreaker;

  constructor() {
    this.routingEngine = new RoutingEngine();
    this.idempotencyService = new IdempotencyService();
    this.circuitBreaker = new CircuitBreaker();
  }

  async processPayment(merchantId: string, payload: any, idempotencyKey: string) {
    // 1. Idempotency Check with Redis Lock
    const locked = await this.idempotencyService.acquireLock(merchantId, idempotencyKey);
    if (!locked) {
      // If we couldn't acquire the lock, another request is processing it right now.
      // We could throw a 409 Conflict, or poll, but for now we'll just throw an error.
      throw new Error('Concurrent request processing');
    }

    try {
      const existingRecord = await this.idempotencyService.getExistingRecord(merchantId, idempotencyKey);
      if (existingRecord) {
        return existingRecord.responseBody; // Return previous result safely
      }

      // Check if payment already exists (fallback in case IdempotencyRecord wasn't saved but Payment was)
      let payment = await prisma.payment.findUnique({
        where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
        include: { attempts: true }
      });

      if (!payment) {
        // 2. Create Payment Record
        payment = await prisma.payment.create({
          data: {
            merchantId,
            amount: payload.amount,
            currency: payload.currency,
            idempotencyKey,
            metadata: payload.metadata ? payload.metadata as Prisma.InputJsonValue : Prisma.JsonNull,
            status: PaymentStatus.CREATED
          },
          include: { attempts: true }
        });
      }

      if (payment.status === PaymentStatus.CREATED) {
        await PaymentStateService.transitionState(payment.id, PaymentStatus.PROCESSING);
      }

      // 3. Routing
      const eligibleProviders = await this.routingEngine.getEligibleProviders(merchantId);
      
      if (eligibleProviders.length === 0) {
        return await this.finalizePayment(payment.id, merchantId, idempotencyKey, PaymentStatus.FAILED, null, null, 'No eligible providers available');
      }

      let attemptNumber = payment.attempts.length;

      // 4. Provider Execution Loop
      for (const providerCode of eligibleProviders) {
        attemptNumber++;
        
        const provider = providerRegistry.getProvider(providerCode);
        
        const attempt = await prisma.paymentAttempt.create({
          data: {
            paymentId: payment.id,
            providerId: provider.code,
            attemptNumber,
            status: AttemptStatus.PENDING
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

          let attemptStatus: AttemptStatus = AttemptStatus.FAILED;
          if (response.status === 'SUCCESS') attemptStatus = AttemptStatus.SUCCESS;
          else if (response.status === 'DECLINED') attemptStatus = AttemptStatus.DECLINED;
          else if (response.status === 'TIMEOUT') attemptStatus = AttemptStatus.TIMEOUT;

          await prisma.paymentAttempt.update({
            where: { id: attempt.id },
            data: {
              status: attemptStatus,
              responseCode: response.responseCode,
              responseMessage: response.responseMessage,
              latency,
              completedAt: new Date()
            }
          });

          if (response.success) {
            await this.circuitBreaker.recordSuccess(provider.code);
            // Success! Update Payment and break.
            return await this.finalizePayment(
              payment.id, merchantId, idempotencyKey,
              PaymentStatus.SUCCESS, 
              provider.code, 
              response.providerTransactionId
            );
          } else {
            // Handle Failure
            if (response.status === 'DECLINED') {
              // DECLINED is a permanent failure for the card, not the provider. It's a "success" from provider perspective.
              await this.circuitBreaker.recordSuccess(provider.code);
              // Permanent failure, do not fallback
              return await this.finalizePayment(
                payment.id, merchantId, idempotencyKey,
                PaymentStatus.DECLINED, 
                provider.code, 
                null, 
                response.responseMessage
              );
            }
            
            // If TIMEOUT or FAILED (5xx), we let the loop continue and fallback to next provider
            await this.circuitBreaker.recordFailure(provider.code);
          }
        } catch (error: any) {
          // Unexpected error from provider
          await this.circuitBreaker.recordFailure(provider.code);
          const latency = Date.now() - startTime;
          await prisma.paymentAttempt.update({
            where: { id: attempt.id },
            data: {
              status: AttemptStatus.FAILED,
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
      // Determine if we should retry
      const canRetry = attemptNumber > 0; // In a real scenario, check if errors were temporary
      if (canRetry) {
        // Enqueue retry
        const { paymentRetryQueue } = await import('../workers/queues');
        
        // Calculate attempt count from existing attempts length
        const retryCount = payment.attempts.length;
        if (retryCount < 3) {
          const delay = Math.pow(2, retryCount) * 500; // Exponential backoff: 1s, 2s, 4s...
          await paymentRetryQueue.add('retry', {
            merchantId, payload, idempotencyKey
          }, { delay });
          
          return await this.finalizePayment(payment.id, merchantId, idempotencyKey, PaymentStatus.PROCESSING, null, null, 'Queued for retry due to provider failures');
        }
      }

      return await this.finalizePayment(payment.id, merchantId, idempotencyKey, PaymentStatus.FAILED, null, null, 'All providers failed and retries exhausted');
    } finally {
      await this.idempotencyService.releaseLock(merchantId, idempotencyKey);
    }
  }

  private async finalizePayment(
    paymentId: string, 
    merchantId: string,
    idempotencyKey: string,
    status: PaymentStatus, 
    providerId: string | null = null, 
    providerTransactionId: string | null = null,
    failureReason: string | null = null
  ) {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (payment && PaymentStateService.canTransition(payment.status, status)) {
      await PaymentStateService.transitionState(paymentId, status);
    }
    
    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        providerId,
        providerTransactionId,
        failureReason
      },
      include: { attempts: true }
    });

    const responsePayload = {
      success: updatedPayment.status === PaymentStatus.SUCCESS,
      paymentId: updatedPayment.id,
      status: updatedPayment.status,
      provider: updatedPayment.providerId,
      failureReason: updatedPayment.failureReason,
      attempts: updatedPayment.attempts
    };

    await this.idempotencyService.createRecord(merchantId, idempotencyKey, updatedPayment.status === PaymentStatus.SUCCESS ? 200 : 400, responsePayload);

    return responsePayload;
  }
}
