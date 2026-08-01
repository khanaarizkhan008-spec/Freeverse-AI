'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Menu, Trash2, ShieldAlert, LogOut } from 'lucide-react';
import type { Conversation, Message } from '@/types/chat';
import type { AIModel } from '@/lib/models';
import { AiMessageBubble } from '../ui/message-bubble';
import ConversationSidebar from './ConversationSidebar';
import { PromptInput } from '@/components/ui/ai-chat-input';
import TopModelSelector from './TopModelSelector';
import { ScrollArea } from '../ui/scroll-area';

export default function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [modelName, setModelName] = useState('Nemotron-3 550B');
  const [modelId, setModelId] = useState('nvidia/nemotron-3-ultra-550b-a55b:free');
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error('Failed to load conversations', err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      fetchConversations();
    });

    const fetchModel = async () => {
      try {
        const res = await fetch('/api/model');
        if (res.ok && !cancelled) {
          const data = await res.json();
          setModelName(data.name);
          setModelId(data.modelId);
          setAvailableModels(data.models || []);
        }
      } catch (err) {
        console.error('Failed to fetch model info', err);
      }
    };
    queueMicrotask(() => {
      if (!cancelled) fetchModel();
    });
    return () => { cancelled = true; };
  }, [fetchConversations]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (!activeConversationId) {
      queueMicrotask(() => {
        if (!cancelled) setMessages([]);
      });
      return () => { cancelled = true; };
    }
    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/conversations/${activeConversationId}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setMessages(data.messages || []);
          setError(null);
        }
      } catch (err) {
        console.error('Failed to load messages', err);
        setError('Could not load messages.');
      }
    };
    fetchMessages();
    return () => { cancelled = true; };
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleNewChat = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
    setError(null);
    setIsSidebarOpen(false);
  }, []);

  const handleSelectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
    setIsSidebarOpen(false);
    setError(null);
  }, []);

  const handleDeleteConversation = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation', err);
    }
  }, [activeConversationId, handleNewChat]);

  const handlePromptSubmit = useCallback(async (value: string, meta: { model: string; effort: string; attachments: File[] }) => {
    if (!value.trim() || isStreaming) return;

    const messageText = value.trim();
    setError(null);

    const tempUserMessage: Message = {
      id: Math.random().toString(),
      conversation_id: activeConversationId || 'temp',
      role: 'user',
      content: messageText,
      created_at: Date.now(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);
    setIsStreaming(true);
    setStreamingContent('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: activeConversationId || undefined,
          message: messageText,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to send message');
      }

      const returnedConvId = res.headers.get('X-Conversation-Id');
      const isNewConv = res.headers.get('X-Is-New-Conversation') === 'true';

      if (isNewConv && returnedConvId) {
        setActiveConversationId(returnedConvId);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No body stream reader');

      let done = false;
      let accumulated = '';

      while (!done) {
        const { value: chunkValue, done: doneReading } = await reader.read();
        done = doneReading;
        if (chunkValue) {
          const chunkStr = decoder.decode(chunkValue, { stream: true });
          const lines = chunkStr.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim();
              if (data === '[DONE]') continue;
              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta?.content ?? '';
                accumulated += delta;
                setStreamingContent(accumulated);
              } catch {
                // Ignore JSON parse errors for incomplete chunks
              }
            }
          }
        }
      }

      if (returnedConvId) {
        const messagesRes = await fetch(`/api/conversations/${returnedConvId}`);
        if (messagesRes.ok) {
          const data = await messagesRes.json();
          setMessages(data.messages || []);
        }
        await fetchConversations();
      }
    } catch (err) {
      const error = err as Error;
      console.error(error);
      setError(error.message || 'An error occurred while communicating with the AI.');
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  }, [isStreaming, activeConversationId, fetchConversations]);

  return (
    <div className="chat-layout-wrapper">
      <ConversationSidebar
        conversations={conversations}
        activeId={activeConversationId}
        onSelect={handleSelectConversation}
        onNew={handleNewChat}
        onDelete={handleDeleteConversation}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        modelName={modelName}
      />

      <main className="chat-main">
        <header className="chat-header">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 rounded-md hover:bg-white/10 text-white/80 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <TopModelSelector
              currentModelId={modelId}
              currentModelName={modelName}
              models={availableModels}
              onModelChange={(id, name) => {
                setModelId(id);
                setModelName(name);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            {activeConversationId && (
              <button
                onClick={() => handleDeleteConversation(activeConversationId)}
                className="p-2 rounded-md hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors"
                title="Clear current chat"
                aria-label="Delete current conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleLogout}
              className="p-2 rounded-md hover:bg-white/10 text-white/60 hover:text-white/90 transition-colors"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <ScrollArea className="chat-viewport">
          <div className="chat-container">
            {messages.length === 0 && !isStreaming ? (
              <div className="chat-empty-state">
                <div className="empty-logo">F</div>
                <h2 className="empty-title">Freeverse AI</h2>
                <p className="empty-subtitle">
                  Ask anything. Get answers from {modelName} on OpenRouter.
                </p>
                <div className="empty-suggestions">
                  <button
                    onClick={() => {
                      setInputValue('lets brain strom Ideas');
                    }}
                    className="suggestion-card"
                  >
                    <span>Brainstrom</span>
                    <p>lets brain strom Ideas</p>
                  </button>
                  <button
                    onClick={() => {
                      setInputValue("lets do some kind of coding");
                    }}
                    className="suggestion-card"
                  >
                    <span>CODE</span>
                    <p>Lets code something like A website</p>
                  </button>
                </div>
              </div>
            ) : (
              <div className="chat-messages-list">
                {messages
                  .filter((msg) => msg.role === 'user' || msg.role === 'assistant')
                  .map((msg) => (
                    <AiMessageBubble
                      key={msg.id}
                      role={msg.role as 'user' | 'assistant'}
                      content={msg.content}
                      provider={msg.provider}
                    />
                  ))}
                {isStreaming && streamingContent && (
                  <AiMessageBubble
                    role="assistant"
                    content={streamingContent}
                    isStreaming={true}
                    provider="gemini"
                  />
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {error && (
          <div className="error-toast">
            <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
            <p className="error-toast-text">{error}</p>
          </div>
        )}

        <div className="chat-footer-wrapper">
          <PromptInput
            value={inputValue}
            onChange={setInputValue}
            onSubmit={handlePromptSubmit}
            placeholder="Ask Freeverse AI anything..."
          />
        </div>
      </main>
    </div>
  );
}