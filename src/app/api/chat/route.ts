import { NextRequest, NextResponse } from 'next/server';
import { streamChat, parseSSEChunk } from '@/lib/openrouter';
import {
  getConversation,
  createConversation,
  saveMessage,
  generateTitle,
  updateConversationTitle,
  getMessages,
} from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import type { ChatMessage } from '@/types/chat';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, message } = body as {
      conversationId?: string;
      message: string;
    };

    if (!message?.trim()) {
      return Response.json({ error: 'Message is required' }, { status: 400 });
    }

    // Resolve or create conversation
    let convId = conversationId;
    let isNew = false;
    if (!convId) {
      const conv = createConversation(generateTitle(message), user.id);
      convId = conv.id;
      isNew = true;
    } else {
      const conv = getConversation(convId, user.id);
      if (!conv) {
        return Response.json({ error: 'Conversation not found' }, { status: 404 });
      }
    }

    // Save user message
    saveMessage(convId, 'user', message.trim(), undefined, user.id);

    // If new conversation, update title from first message
    if (isNew) {
      updateConversationTitle(convId, generateTitle(message));
    }

    // Build message history for API
    const history = getMessages(convId);
    const apiMessages: ChatMessage[] = history.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Stream from OpenRouter
    const upstream = await streamChat(apiMessages, request.signal);

    // Transform stream: accumulate full response, save on completion
    let fullContent = '';
    const finalConvId = convId;
    const finalIsNew = isNew;

    const transform = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        controller.enqueue(chunk);
        // Accumulate text for saving
        const text = new TextDecoder().decode(chunk);
        const lines = text.split('\n');
        for (const line of lines) {
          const content = parseSSEChunk(line);
          if (content) fullContent += content;
        }
      },
      flush() {
        // Save assistant message when stream ends
        if (fullContent.trim()) {
          saveMessage(finalConvId, 'assistant', fullContent.trim(), 'gemini', user.id);
        }
      },
    });

    const responseStream = upstream.pipeThrough(transform);

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Conversation-Id': finalConvId,
        'X-Is-New-Conversation': finalIsNew ? 'true' : 'false',
      },
    });
  } catch (error) {
    console.error('POST /api/chat error:', error);
    const message =
      error instanceof Error ? error.message : 'Internal server error';

    const isApiKeyError = message.includes('OPENROUTER_API_KEY');
    return Response.json(
      {
        error: isApiKeyError
          ? 'OpenRouter API key not configured. Add OPENROUTER_API_KEY to .env.local'
          : message,
      },
      { status: isApiKeyError ? 503 : 500 }
    );
  }
}
