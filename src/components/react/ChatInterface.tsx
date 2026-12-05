import React, { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Send, Bot, User, Loader2, Search, Smile, Paperclip, Plus, Trash2, PanelLeft, Square } from 'lucide-react';
import Markdown from './Markdown';

const MODELS = [
  { id: 'hf.co/laravelcompany/laravelseo:latest', name: 'Laravel SEO (3.2B)' },
  { id: 'gemma4:e2b', name: 'Gemma 4 (E2B)' },
  { id: 'gemma3:4b', name: 'Gemma 3 (4B)' },
  { id: 'hf.co/laravelcompany/laravelmail:latest', name: 'Laravel Mail (3.2B)' },
] as const;

interface Message {
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

const STORAGE_KEY = 'lseo-conversations-v1';
const REQUEST_TIMEOUT_MS = 150_000;

function loadConversations(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is Conversation =>
        c && typeof c.id === 'string' && typeof c.title === 'string' && Array.isArray(c.messages),
    );
  } catch {
    return [];
  }
}

function relTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const model = MODELS[0].id;
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadedRef = useRef(false);

  // Load saved conversations after hydration (SSR-safe)
  useEffect(() => {
    const saved = loadConversations();
    setConversations(saved);
    loadedRef.current = true;
  }, []);

  // Persist whenever conversations change (but only after the initial load)
  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // storage full or unavailable - ignore
    }
  }, [conversations]);

  const current = conversations.find((c) => c.id === currentId) ?? null;
  const messages = current?.messages ?? [];

  // Keep the view pinned to the latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-grow the input as content wraps
  useEffect(() => {
    const el = inputRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  }, [input]);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  // Append/patch messages on the active conversation, creating it on first send
  const patchConversation = (id: string, updater: (msgs: Message[]) => Message[]) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, messages: updater(c.messages), updatedAt: Date.now() } : c,
      ),
    );
  };

  const startNewChat = () => {
    setCurrentId(null);
    setSidebarOpen(false);
    inputRef.current?.focus();
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === currentId) setCurrentId(null);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    const userMessage: Message = { role: 'user', content: trimmed, createdAt: Date.now() };

    // Resolve the conversation this message belongs to
    let convoId = currentId;
    let history: Message[];
    if (convoId && conversations.some((c) => c.id === convoId)) {
      history = [...(conversations.find((c) => c.id === convoId)?.messages ?? []), userMessage];
      patchConversation(convoId, (msgs) => [...msgs, userMessage]);
    } else {
      convoId = newId();
      history = [userMessage];
      const title = trimmed.length > 44 ? `${trimmed.slice(0, 44)}...` : trimmed;
      setConversations((prev) => [
        { id: convoId as string, title, messages: [userMessage], updatedAt: Date.now() },
        ...prev,
      ]);
      setCurrentId(convoId);
    }

    setInput('');
    setIsStreaming(true);
    const cid = convoId as string;

    const assistantMessage: Message = { role: 'assistant', content: '', createdAt: Date.now() };
    patchConversation(cid, (msgs) => [...msgs, assistantMessage]);

    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const t = line.trim();
          if (!t) continue;
          try {
            const json = JSON.parse(t);
            if (json.message?.content) {
              const chunk = json.message.content as string;
              patchConversation(cid, (msgs) => {
                const updated = [...msgs];
                const last = updated[updated.length - 1];
                if (last && last.role === 'assistant') {
                  updated[updated.length - 1] = { ...last, content: last.content + chunk };
                }
                return updated;
              });
            }
          } catch {
            // skip malformed JSON lines
          }
        }
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      patchConversation(cid, (msgs) => {
        const updated = [...msgs];
        const last = updated[updated.length - 1];
        if (last && last.role === 'assistant') {
          const note = aborted
            ? last.content
              ? ''
              : 'Stopped.'
            : `Error: ${err instanceof Error ? err.message : 'Failed to get response'}. Please try again.`;
          if (note) {
            updated[updated.length - 1] = { ...last, content: last.content + note };
          } else if (!last.content) {
            updated[updated.length - 1] = { ...last, content: 'Stopped.' };
          }
        }
        return updated;
      });
    } finally {
      window.clearTimeout(timeout);
      abortRef.current = null;
      setIsStreaming(false);
      const el = inputRef.current;
      if (el) {
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
        el.focus();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const selectedModel = MODELS.find((m) => m.id === model);

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
  const q = query.trim().toLowerCase();
  const visible = q
    ? sorted.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
    : sorted;

  return (
    <div className="relative w-full border border-slate-700/50 rounded-xl overflow-hidden bg-slate-900/80">
      <div className="flex h-[70dvh] min-h-[420px] md:h-[600px]">
        {/* Sidebar: overlay on mobile, static column on md+ */}
        <div
          className={`${sidebarOpen ? 'flex' : 'hidden'} md:flex absolute md:static inset-0 z-20 md:z-auto w-full md:w-72 lg:w-80 shrink-0 border-r border-slate-700/50 flex-col min-h-0 bg-slate-900 md:bg-slate-900/60`}
        >
          <div className="p-4 border-b border-slate-700/50 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="block w-full rounded-lg border border-slate-700 bg-slate-800/50 pl-10 pr-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:outline-none transition-all"
                />
              </div>
              <button
                type="button"
                onClick={startNewChat}
                title="New chat"
                className="flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {visible.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">
                {conversations.length === 0
                  ? 'No conversations yet. Ask a question to start one.'
                  : 'No conversations match your search.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-700/50">
                {visible.map((convo) => {
                  const lastMsg = convo.messages[convo.messages.length - 1];
                  const active = convo.id === currentId;
                  return (
                    <li
                      key={convo.id}
                      onClick={() => {
                        setCurrentId(convo.id);
                        setSidebarOpen(false);
                      }}
                      className={`group p-4 hover:bg-slate-800/50 cursor-pointer transition-colors ${active ? 'bg-violet-500/10' : ''}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="relative shrink-0">
                          <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                            <Bot className="w-5 h-5 text-violet-400" />
                          </div>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${active ? 'bg-green-400' : 'bg-slate-500'}`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-200 truncate">{convo.title}</p>
                          <p className="text-sm text-slate-500 truncate">
                            {lastMsg ? lastMsg.content.slice(0, 60) : 'Empty conversation'}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-xs font-medium text-slate-500">{relTime(convo.updatedAt)}</span>
                          <button
                            type="button"
                            title="Delete conversation"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteConversation(convo.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-900/40">
          {/* Chat Header */}
          <div className="p-4 bg-slate-900/80 border-b border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center space-x-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                title="Toggle conversations"
                className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg border border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200 transition-colors shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-violet-400" />
                </div>
                <span className="absolute -top-0.5 -left-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 bg-green-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-medium text-slate-200 truncate">SEO Agent</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-green-400">Active now</span>
                  <span className="text-xs text-slate-600">|</span>
                  <span className="text-xs text-slate-500 truncate">{selectedModel?.name}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/15 flex items-center justify-center mb-4 border border-violet-500/20">
                  <Bot className="w-8 h-8 text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-slate-200 mb-2">SEO Agent</h3>
                <p className="text-slate-500 max-w-sm text-sm">
                  Ask me about Laravel SEO optimization, meta tags, structured data, site audits, or any SEO strategy questions.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6 w-full max-w-md">
                  {[
                    'How do I add meta tags in Laravel?',
                    'What is JSON-LD structured data?',
                    'Run an SEO audit on my site',
                    'Best SEO practices for Laravel',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setInput(suggestion);
                        inputRef.current?.focus();
                      }}
                      className="text-left px-3 py-2 rounded-lg border border-slate-700/50 bg-slate-800/30 text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-200 hover:border-slate-600 transition-all"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-3 min-w-0 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-violet-400" />
                  </div>
                )}
                <div className={`flex flex-col min-w-0 max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`w-full rounded-2xl px-4 py-3 text-sm leading-relaxed break-words ${
                      msg.role === 'user'
                        ? 'bg-violet-600 text-white rounded-br-sm'
                        : 'bg-slate-800/80 text-slate-200 border border-slate-700/50 rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    ) : msg.content ? (
                      <div className="min-w-0">
                        <Markdown content={msg.content} />
                        {isStreaming && i === messages.length - 1 && (
                          <span className="inline-block w-2 h-4 ml-0.5 -mb-0.5 bg-violet-400/80 animate-pulse rounded-sm" />
                        )}
                      </div>
                    ) : isStreaming && i === messages.length - 1 ? (
                      <div className="flex items-center gap-1.5 py-1" role="status" aria-label="Assistant is typing">
                        <span className="sr-only">Assistant is typing</span>
                        {[0, 1, 2].map((d) => (
                          <span
                            key={d}
                            className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"
                            style={{ animationDelay: `${d * 150}ms` }}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <span className="mt-1 text-[10px] text-slate-500 tabular-nums">{formatTime(msg.createdAt)}</span>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-slate-700/80 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSubmit} className="p-4 bg-slate-900/80 border-t border-slate-700/50">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full border border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full border border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors shrink-0"
              >
                <Smile className="w-4 h-4" />
              </button>
              <div className="flex-1 relative min-w-0">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  rows={1}
                  className="block w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:outline-none transition-all resize-none"
                  style={{ minHeight: '42px', maxHeight: '120px' }}
                />
              </div>
              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  title="Stop generating"
                  className="rounded-xl bg-slate-700 px-4 py-2.5 font-medium text-white transition-all hover:bg-slate-600 active:scale-[0.98] flex items-center justify-center gap-2 shrink-0"
                >
                  <Square className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm">Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="rounded-xl bg-linear-to-r from-violet-600 to-pink-600 px-4 py-2.5 font-medium text-white transition-all hover:from-violet-500 hover:to-pink-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0"
                >
                  <Send className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <p className="text-[11px] text-slate-600">Enter to send · Shift+Enter for new line</p>
              <p className="text-[11px] text-slate-600 truncate">{selectedModel?.name}</p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default React.memo(ChatInterface);
