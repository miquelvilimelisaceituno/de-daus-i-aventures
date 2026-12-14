import type { Request, RequestHandler } from 'express';
import { verifyToken, type AuthUser } from '../auth/verify-token';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Cal iniciar sessió' });
    return;
  }

  try {
    req.auth = await verifyToken(token);
  } catch {
    res.status(401).json({ error: 'La sessió no és vàlida o ha caducat' });
    return;
  }

  next();
};

export function currentUser(req: Request): AuthUser {
  if (!req.auth) throw new Error('Falta requireAuth en aquesta ruta');
  return req.auth;
}