import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { isObjectId } from '../utils/validate.js';

// Extend Express Request interface to include authenticated user info
export interface AuthenticatedRequest extends Request {
  user?: { userId: string; username: string };
}

// Returns the user behind a valid access token, or null
export const userFromToken = async (token: unknown) => {
  if (typeof token !== 'string' || !token) return null;

  let userId: unknown;

  try {
    const payload = jwt.verify(token, env.accessSecret, { algorithms: ['HS256'] });
    userId = typeof payload === 'string' ? null : payload.userId;
  } catch {
    return null;
  }

  if (!isObjectId(userId)) return null;

  const user = await User.findById(userId);
  return user ? { userId, username: user.username } : null;
};

export const verifyAccessToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  try {
    const user = await userFromToken(authHeader.slice(7));

    if (!user) {
      res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error. Try again later!' });
  }
};
