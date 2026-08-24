import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import crypto from 'crypto';
import { Role, MerchantStatus } from '@prisma/client';

export class AuthService {
  async registerUser(name: string, email: string, password: string) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestError('Email already in use');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // For simplicity, we create a Merchant record alongside the user automatically
    // In a real system, you might have separate registration for merchants
    
    const rawApiKey = 'sk_test_' + crypto.randomBytes(24).toString('hex');
    const keyHash = crypto.createHash('sha256').update(rawApiKey).digest('hex');
    const hint = rawApiKey.substring(0, 12) + '...';
    const webhookSecret = 'whsec_' + crypto.randomBytes(24).toString('hex');

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: Role.MERCHANT
        }
      });

      const merchant = await tx.merchant.create({
        data: {
          name: `${name}'s Business`,
          email,
          webhookSecret,
          status: MerchantStatus.ACTIVE
        }
      });

      const apiKeyRecord = await tx.aPIKey.create({
        data: {
          merchantId: merchant.id,
          keyHash,
          hint
        }
      });

      return { user, merchant, rawApiKey };
    });

    return {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      merchantId: result.merchant.id,
      apiKey: result.rawApiKey
    };
  }

  async loginUser(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // find merchant
    const merchant = await prisma.merchant.findUnique({ where: { email } });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, merchantId: merchant?.id },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' } as jwt.SignOptions
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        merchantId: merchant?.id
      }
    };
  }
}
