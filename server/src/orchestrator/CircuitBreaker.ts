import { redisClient } from '../services/idempotency.service';
import { CircuitState } from '@prisma/client';

export class CircuitBreaker {
  private failureThreshold = parseInt(process.env.CIRCUIT_FAILURE_THRESHOLD || '3', 10);
  private resetTimeout = parseInt(process.env.CIRCUIT_RESET_TIMEOUT || '30000', 10);

  private getFailureKey(providerCode: string) {
    return `circuit:failures:${providerCode}`;
  }

  private getStateKey(providerCode: string) {
    return `circuit:state:${providerCode}`;
  }

  async getState(providerCode: string): Promise<CircuitState> {
    const state = await redisClient.get(this.getStateKey(providerCode));
    return (state as CircuitState) || CircuitState.CLOSED;
  }

  async recordSuccess(providerCode: string) {
    const state = await this.getState(providerCode);
    if (state === CircuitState.HALF_OPEN || state === CircuitState.OPEN) {
      await redisClient.set(this.getStateKey(providerCode), CircuitState.CLOSED);
      await redisClient.del(this.getFailureKey(providerCode));
    } else {
      await redisClient.del(this.getFailureKey(providerCode));
    }
  }

  async recordFailure(providerCode: string) {
    const failures = await redisClient.incr(this.getFailureKey(providerCode));
    
    if (failures >= this.failureThreshold) {
      await redisClient.set(this.getStateKey(providerCode), CircuitState.OPEN, 'PX', this.resetTimeout);
    }
  }

  async canExecute(providerCode: string): Promise<boolean> {
    const state = await this.getState(providerCode);

    if (state === CircuitState.CLOSED) {
      return true;
    }

    if (state === CircuitState.OPEN) {
      // Check if it should transition to HALF_OPEN
      // Since we set PX on OPEN state, when it expires, redisClient.get returns null (so CLOSED), 
      // but strictly we can manage HALF_OPEN if we want.
      // If we use expiration to signify HALF_OPEN eligibility:
      const pttl = await redisClient.pttl(this.getStateKey(providerCode));
      if (pttl <= 0) {
        await redisClient.set(this.getStateKey(providerCode), CircuitState.HALF_OPEN);
        return true; // Allow one request
      }
      return false;
    }

    if (state === CircuitState.HALF_OPEN) {
      // In half-open, we typically allow a limited number of requests. We'll allow 1 concurrently.
      // For simplicity, we just return false if it's already HALF_OPEN, wait, if it's HALF_OPEN we should allow execution to test it.
      // But we should limit concurrency. Let's just allow it, and the next success/failure will transition it.
      return true;
    }

    return true;
  }
}
