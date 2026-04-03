'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const quickReplies = [
  'Телефон до 5000 ₽',
  'Ноутбук для работы',
  'Что посоветуете?',
  'Расскажи о гарантии',
];

interface AIChatProps {
  productContext?: string;
}

export function AIChat({ productContext }: AIChatProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(text: string) {
    if (!text.trim() || streaming) return;

    const userMessage: Message = { role: 'user', content: text.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          productContext,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        setMessages([...newMessages, { role: 'assistant', content: err.error || 'Ошибка' }]);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let assistantContent = '';
      setMessages([...newMessages, { role: 'assistant', content: '' }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantContent += decoder.decode(value, { stream: true });
        setMessages([...newMessages, { role: 'assistant', content: assistantContent }]);
      }
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: 'Не удалось подключиться. Попробуйте позже.' }]);
    } finally {
      setStreaming(false);
    }
  }

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-brand-red text-white shadow-lg shadow-brand-red/30 flex items-center justify-center hover:bg-brand-red-dark transition-colors"
          >
            <MessageCircle className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100vh-6rem)] rounded-2xl bg-card border border-border shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background-secondary">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-brand-red" />
                <span className="font-semibold text-sm text-foreground">AI-Помощник</span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-6">
                  <Bot className="w-10 h-10 text-brand-red/30 mx-auto mb-3" />
                  <p className="text-sm text-foreground-muted">
                    Привет! Помогу подобрать технику по вашим потребностям и бюджету.
                  </p>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex gap-2',
                    msg.role === 'user' ? 'justify-end' : 'justify-start',
                  )}
                >
                  {msg.role === 'assistant' && (
                    <Bot className="w-5 h-5 text-brand-red shrink-0 mt-1" />
                  )}
                  <div
                    className={cn(
                      'max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-brand-red text-white rounded-br-sm'
                        : 'bg-background-secondary text-foreground rounded-bl-sm',
                    )}
                  >
                    {msg.content || (
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground-muted animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground-muted animate-bounce [animation-delay:0.1s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground-muted animate-bounce [animation-delay:0.2s]" />
                      </span>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <User className="w-5 h-5 text-foreground-muted shrink-0 mt-1" />
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick replies */}
            {messages.length === 0 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                {quickReplies.map((text) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    className="px-2.5 py-1 text-xs rounded-lg border border-border text-foreground-muted hover:border-brand-red hover:text-brand-red transition-colors"
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 px-3 py-3 border-t border-border"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Введите сообщение..."
                disabled={streaming}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-foreground-hint disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || streaming}
                className="p-2 rounded-lg bg-brand-red text-white disabled:opacity-30 hover:bg-brand-red-dark transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
