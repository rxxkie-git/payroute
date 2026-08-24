import Redis from 'ioredis';
import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

export const redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export class IdempotencyService {
  /**
   * Tries to acquire a lock in Redis. If successful, checks the DB.
   */
  async acquireLock(merchantId: string, idempotencyKey: string): Promise<boolean> {
    const lockKey = `idempotency_lock:${merchantId}:${idempotencyKey}`;
    // Try to set a lock for 10 seconds, only if it doesn't exist (NX)
    const result = await redisClient.set(lockKey, 'locked', 'EX', 10, 'NX');
    return result === 'OK';
  }

  async releaseLock(merchantId: string, idempotencyKey: string): Promise<void> {
    const lockKey = `idempotency_lock:${merchantId}:${idempotencyKey}`;
    await redisClient.del(lockKey);
  }

  async getExistingRecord(merchantId: string, idempotencyKey: string) {
    return prisma.idempotencyRecord.findUnique({
      where: {
        merchantId_idempotencyKey: { merchantId, idempotencyKey }
      }
    });
  }

  async createRecord(merchantId: string, idempotencyKey: string, responseCode: number, responseBody: any) {
    return prisma.idempotencyRecord.create({
      data: {
        merchantId,
        idempotencyKey,
        responseCode,
        responseBody: responseBody as Prisma.InputJsonValue
      }
    });
  }
}
