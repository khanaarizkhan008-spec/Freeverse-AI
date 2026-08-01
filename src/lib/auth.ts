import { validateSession } from './db';
import { NextRequest } from 'next/server';

export function getSessionUser(request: NextRequest) {
  const token = request.cookies.get('session_token')?.value;
  if (!token) return null;
  return validateSession(token);
}

export function requireAuth(request: NextRequest) {
  const user = getSessionUser(request);
  return user;
}
