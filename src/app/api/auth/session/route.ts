import { NextRequest, NextResponse } from 'next/server';
import { validateSession } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('session_token')?.value;

    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const session = validateSession(token);
    if (!session) {
      const response = NextResponse.json({ authenticated: false }, { status: 401 });
      response.cookies.delete('session_token');
      return response;
    }

    return NextResponse.json({
      authenticated: true,
      user: { id: session.id, username: session.username },
    });
  } catch (error) {
    console.error('GET /api/auth/session error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
