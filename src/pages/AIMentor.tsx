import { useEffect, useRef, useState } from 'react';
import {
  MessageCircle, Send, Loader2, Trash2, Plus, AlertTriangle, Compass, History, X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  sendMentorMessage, fetchConversations, fetchMessages, deleteConversation,
} from '@/lib/aiMentor';
import { ChatConversation, ChatMessage } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

const suggestedQuestions = [
  'What skills should I learn to become an AI/ML engineer?',
  'How do I choose between web development and data science?',
  'Explain what a REST API is in simple terms.',
  'I have 6 months free — what should I learn first?',
];

export default function AIMentor() {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    fetchConversations()
      .then(setConversations)
      .catch(() => setConversations([]));
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const openConversation = async (id: string) => {
    setActiveId(id);
    setShowHistory(false);
    setError(null);
    setLoadingThread(true);
    try {
      const msgs = await fetchMessages(id);
      setMessages(msgs);
    } catch {
      setError('Could not load this conversation.');
    } finally {
      setLoadingThread(false);
    }
  };

  const startNew = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
    setShowHistory(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) startNew();
    } catch {
      setError('Could not delete conversation.');
    }
  };

  const handleSend = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    if (!user) return;

    setInput('');
    setSending(true);
    setError(null);
    const now = new Date().toISOString();
    setMessages((prev) => [
      ...prev,
      { id: `temp-${Date.now()}`, role: 'user', content, created_at: now },
    ]);

    try {
      const res = await sendMentorMessage(activeId, content);
      setMessages((prev) => [
        ...prev,
        { id: `reply-${Date.now()}`, role: 'assistant', content: res.reply, created_at: new Date().toISOString() },
      ]);
      if (!activeId) {
        setActiveId(res.conversation_id);
        setConversations((prev) => [
          {
            id: res.conversation_id,
            title: res.conversation_title ?? 'New conversation',
            created_at: now,
            updated_at: now,
          },
          ...prev,
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSending(false);
    }
  };

  if (authLoading) return <LoadingSpinner message="Loading Course Compass AI..." />;

  if (!user) {
    return (
      <div className="container-max px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
          <MessageCircle className="h-8 w-8 text-white" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Course Compass AI</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate-500">
          Your personal AI career mentor. It knows your profile, goals, and progress — and answers
          questions about skills, careers, and learning paths.
        </p>
        <a href="/login" className="btn-primary mt-6">Sign in to start chatting</a>
      </div>
    );
  }

  return (
    <div className="container-max px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
              <Compass className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Course Compass AI</h1>
              <p className="text-xs text-slate-500">Your AI career mentor</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory((v) => !v)}
              className="btn-ghost lg:hidden"
              aria-label="Toggle history"
            >
              <History className="h-4 w-4" />
            </button>
            <button onClick={startNew} className="btn-secondary text-xs py-2">
              <Plus className="h-4 w-4" /> New chat
            </button>
          </div>
        </div>

        <div className="flex gap-4">
          {/* Conversation history sidebar (desktop) */}
          <aside className={`w-56 flex-shrink-0 ${showHistory ? 'block' : 'hidden'} lg:block`}>
            <div className="card max-h-[60vh] overflow-y-auto p-2">
              <p className="px-2 pb-2 pt-1 text-xs font-semibold text-slate-400">HISTORY</p>
              {conversations.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate-400">No conversations yet.</p>
              ) : (
                conversations.map((c) => (
                  <div
                    key={c.id}
                    className={`group flex items-center gap-1 rounded-lg px-2 py-2 ${
                      activeId === c.id ? 'bg-violet-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => openConversation(c.id)}
                      className="min-w-0 flex-1 truncate text-left text-xs font-medium text-slate-700"
                    >
                      {c.title}
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="rounded p-1 text-slate-300 opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Chat area */}
          <div className="min-w-0 flex-1">
            <div className="card flex h-[65vh] flex-col p-0">
              {/* Messages */}
              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {loadingThread ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600">
                      <MessageCircle className="h-7 w-7 text-white" />
                    </div>
                    <p className="mt-4 text-sm font-medium text-slate-700">Ask me anything about your career</p>
                    <div className="mt-5 grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2">
                      {suggestedQuestions.map((q) => (
                        <button
                          key={q}
                          onClick={() => handleSend(q)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-left text-xs text-slate-600 transition-colors hover:border-violet-300 hover:bg-violet-50"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? 'bg-gradient-to-br from-violet-600 to-purple-600 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))
                )}
                {sending && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5">
                      <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
                      <span className="text-xs text-slate-500">Thinking…</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Error banner */}
              {error && (
                <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 sm:mx-6">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-500" />
                  <p className="text-xs text-red-700">{error}</p>
                  <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Input */}
              <div className="border-t border-slate-100 p-3 sm:p-4">
                <div className="flex items-end gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Ask about careers, skills, or learning paths…"
                    rows={1}
                    maxLength={4000}
                    className="input-field max-h-32 min-h-[44px] flex-1 resize-none"
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || sending}
                    className="btn-primary flex-shrink-0 px-3 disabled:opacity-50 disabled:pointer-events-none"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  AI can make mistakes. Verify important information.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
