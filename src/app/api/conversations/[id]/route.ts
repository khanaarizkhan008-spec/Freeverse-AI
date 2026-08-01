import { NextRequest, NextResponse } from 'next/server';
import {
  getConversation,
  getMessages,
  deleteConversation,
} from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: RouteContext<'/api/conversations/[id]'>
) {
  try {
    const user = requireAuth(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await context.params;
    const conversation = getConversation(id, user.id);
    if (!conversation) {
      return Response.json({ error: 'Conversation not found' }, { status: 404 });
    }
    const messages = getMessages(id);
    return Response.json({ ...conversation, messages });
  } catch (error) {
    console.error('GET /api/conversations/[id] error:', error);
    return Response.json(
      { error: 'Failed to fetch conversation' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<'/api/conversations/[id]'>
) {
  try {
    const user = requireAuth(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await context.params;
    const conversation = getConversation(id, user.id);
    if (!conversation) {
      return Response.json({ error: 'Conversation not found' }, { status: 404 });
    }
    deleteConversation(id, user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error('DELETE /api/conversations/[id] error:', error);
    return Response.json(
      { error: 'Failed to delete conversation' },
      { status: 500 }
    );
  }
}
