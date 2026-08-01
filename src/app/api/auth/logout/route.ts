import { NextRequest, NextResponse } from 'next/server';
import { deleteSession, validateSession } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('session_token')?.value;

    if (token) {
      const session = validateSession(token);
      if (session) {
        deleteSession(token);
      }
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete('session_token');
    return response;
  } catch (error) {
    console.error('POST /api/auth/logout error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
