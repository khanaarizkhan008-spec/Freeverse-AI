'use client';

import { useCallback } from 'react';
import { Plus, Trash2, MessageSquare, X } from 'lucide-react';
import type { Conversation } from '@/types/chat';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  modelName?: string;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (days === 1) {
    return 'Yesterday';
  } else if (days < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

export default function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  isOpen,
  onClose,
  modelName = 'Nemotron-3 550B',
}: ConversationSidebarProps) {
  const handleDelete = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      onDelete(id);
    },
    [onDelete]
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-mark">F</div>
            <span className="sidebar-logo-text">Freeverse AI</span>
          </div>
          <button
            id="close-sidebar-btn"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="sidebar-new-chat-wrapper">
          <button
            id="new-chat-btn"
            className="new-chat-btn"
            onClick={onNew}
            aria-label="New chat"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Conversations List */}
        <ScrollArea className="sidebar-scroll">
          <div className="sidebar-section-label">Recent</div>
          {conversations.length === 0 ? (
            <div className="sidebar-empty">
              <MessageSquare className="w-8 h-8 opacity-20 mx-auto mb-2" />
              <p>No conversations yet</p>
            </div>
          ) : (
            <ul className="sidebar-conv-list" role="list">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <button
                    id={`conv-${conv.id}`}
                    className={`sidebar-conv-item ${activeId === conv.id ? 'sidebar-conv-active' : ''}`}
                    onClick={() => onSelect(conv.id)}
                    aria-current={activeId === conv.id ? 'true' : undefined}
                  >
                    <div className="sidebar-conv-icon">
                      <MessageSquare className="w-3 h-3" />
                    </div>
                    <div className="sidebar-conv-info">
                      <span className="sidebar-conv-title">{conv.title}</span>
                      <span className="sidebar-conv-date">
                        {formatDate(conv.updated_at)}
                      </span>
                    </div>
                    <button
                      className="sidebar-delete-btn"
                      onClick={(e) => handleDelete(e, conv.id)}
                      aria-label={`Delete conversation: ${conv.title}`}
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-footer-text">
            <span>Khan AI</span>
            <span className="sidebar-footer-dot">·</span>
            <span>{modelName}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
