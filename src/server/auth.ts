import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const projectId = firebaseConfig?.projectId;
const adminApp =
  projectId && projectId !== 'remixed-project-id'
    ? getApps().length
      ? getApp()
      : initializeApp({ projectId })
    : null;

const adminAuth = adminApp ? getAuth(adminApp) : null;

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (!adminAuth) {
    res.status(503).json({ error: 'Authentication service is not configured.' });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access this feature.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    // Cryptographic verification only — requires zero IAM permissions.
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Token verification failed:', error instanceof Error ? error.message : 'invalid token');
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

export function isVerifiedAdmin(user?: DecodedIdToken): boolean {
  return Boolean(
    user &&
      user.email_verified === true &&
      user.email?.toLowerCase() === 'nazeerahmedkhaskhelin51@gmail.com'
  );
}
