'use client';

import { useState, useCallback } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Provider } from '@/types/chat';
import GeminiLogo from './message-bubble-utils/gemini';
import OpenAILogo from './message-bubble-utils/openai';
import AnthropicLogo from './message-bubble-utils/anthropic';
import MetaLogo from './message-bubble-utils/meta';
import MistralLogo from './message-bubble-utils/mistral';
import GroqLogo from './message-bubble-utils/groq';
import DeepSeekLogo from './message-bubble-utils/deepseek';
import CohereLogo from './message-bubble-utils/cohere';
import XAILogo from './message-bubble-utils/xai';

interface MessageBubbleProps {
  content: string;
  role: 'user' | 'assistant';
  provider?: Provider;
  isStreaming?: boolean;
}

function ProviderIcon({ provider, className }: { provider?: Provider; className?: string }) {
  const props = { className: className ?? 'w-3.5 h-3.5' };
  switch (provider) {
    case 'openai': return <OpenAILogo {...props} />;
    case 'anthropic': return <AnthropicLogo {...props} />;
    case 'meta': return <MetaLogo {...props} />;
    case 'mistral': return <MistralLogo {...props} />;
    case 'groq': return <GroqLogo {...props} />;
    case 'deepseek': return <DeepSeekLogo {...props} />;
    case 'cohere': return <CohereLogo {...props} />;
    case 'xai': return <XAILogo {...props} />;
    default: return <GeminiLogo {...props} />;
  }
}

function formatInline(text: string): string {
  return text
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function parseMarkdownTables(content: string): string {
  const lines = content.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }

      if (tableLines.length >= 2) {
        const headerCells = tableLines[0]
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        const separatorLine = tableLines[1];
        const separatorCells = separatorLine
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        const isSeparatorValid = separatorCells.every(
          (c) => /^:?-+:?$/.test(c)
        );

        if (isSeparatorValid) {
          const alignments = separatorCells.map((c) => {
            const left = c.startsWith(':');
            const right = c.endsWith(':');
            if (left && right) return 'center';
            if (right) return 'right';
            return 'left';
          });

          const dataRows = tableLines.slice(2).map((row) =>
            row
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim())
          );

          let tableHtml = '<div class="table-wrapper"><table class="markdown-table">';
          tableHtml += '<thead><tr>';
          headerCells.forEach((cell, idx) => {
            const align = alignments[idx] || 'left';
            tableHtml += `<th style="text-align:${align}">${formatInline(escapeHtml(cell))}</th>`;
          });
          tableHtml += '</tr></thead>';

          if (dataRows.length > 0) {
            tableHtml += '<tbody>';
            dataRows.forEach((row) => {
              tableHtml += '<tr>';
              row.forEach((cell, idx) => {
                const align = alignments[idx] || 'left';
                tableHtml += `<td style="text-align:${align}">${formatInline(escapeHtml(cell))}</td>`;
              });
              tableHtml += '</tr>';
            });
            tableHtml += '</tbody>';
          }

          tableHtml += '</table></div>';
          result.push(tableHtml);
          continue;
        }
      }

      result.push(...tableLines);
    } else {
      result.push(line);
      i++;
    }
  }

  return result.join('\n');
}

function formatContent(content: string): string {
  let processed = content;

  // Step 1: Extract and protect code blocks
  const codeBlocks: string[] = [];
  processed = processed.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre class="code-block"><code class="language-${lang}">${escapeHtml(code)}</code></pre>`);
    return `__CODE_BLOCK_${idx}__`;
  });

  // Step 2: Parse markdown tables
  processed = parseMarkdownTables(processed);

  // Step 3: Apply remaining markdown transformations
  processed = processed
    // Headers
    .replace(/^### (.+)$/gm, '<h3 class="bubble-h3">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="bubble-h2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="bubble-h1">$1</h1>')
    // Unordered lists
    .replace(/^[\-\*] (.+)$/gm, '<li class="bubble-li">$1</li>')
    // Ordered lists
    .replace(/^\d+\. (.+)$/gm, '<li class="bubble-li bubble-oli">$1</li>');

  // Step 4: Inline formatting for remaining text (not inside HTML tags)
  processed = processed.replace(/(^|>)([^<]*?)(?=<|$)/g, (_, prefix, text) => {
    return prefix + formatInline(text);
  });

  // Step 5: Restore code blocks
  processed = processed.replace(/__CODE_BLOCK_(\d+)__/g, (_, idx) => {
    return codeBlocks[parseInt(idx, 10)];
  });

  // Step 6: Line breaks (but not inside tables/code blocks)
  processed = processed
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');

  return processed;
}

export function AiMessageBubble({
  content,
  role,
  provider = 'gemini',
  isStreaming = false,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }, [content]);

  const isUser = role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end mb-4 px-4">
        <div className="user-bubble">
          <p className="bubble-text">{content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 mb-6 px-4 group">
      {/* Provider Avatar */}
      <div className="provider-avatar">
        <ProviderIcon provider={provider} className="w-3.5 h-3.5 text-white/70" />
      </div>

      {/* Message Content */}
      <div className="ai-bubble-wrapper">
        <div
          className="ai-bubble-content"
          dangerouslySetInnerHTML={{
            __html: formatContent(content) + (isStreaming ? '<span class="streaming-cursor">▋</span>' : ''),
          }}
        />

        {/* Actions */}
        {!isStreaming && content && (
          <div className="bubble-actions">
            <button
              onClick={handleCopy}
              className="bubble-action-btn"
              aria-label="Copy message"
              title="Copy"
            >
              {copied ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
