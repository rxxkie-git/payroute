import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../utils/errors';
import { prisma } from '../config/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    merchantId?: string;
  };
}

export const authenticateJWT = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or invalid authorization header'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    req.user = decoded;
    next();
  } catch (error) {
    next(new UnauthorizedError('Invalid token'));
  }
};

export const authenticateAPIKey = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing API Key'));
  }

  const apiKey = authHeader.split(' ')[1];
  try {
    const merchant = await prisma.merchant.findUnique({ where: { apiKey } });
    if (!merchant) {
      return next(new UnauthorizedError('Invalid API Key'));
    }
    
    // Attach minimal user info
    req.user = {
      id: merchant.id,
      email: merchant.email,
      role: 'MERCHANT',
      merchantId: merchant.id
    };
    next();
  } catch (error) {
    next(error);
  }
};
