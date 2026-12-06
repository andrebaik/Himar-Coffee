import React, { useEffect, useRef, useState } from 'react';
import { Coffee, MessageSquare, Send, X } from 'lucide-react';
import { useChat, SUGGESTIONS } from './useChat.js';
import MessageBubble from './MessageBubble.jsx';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const closeButtonRef = useRef(null);
  const { messages, isLoading, isColdStart, sendMessage, retryLast } = useChat();

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeButtonRef.current?.focus();
    document.body.classList.add('overlay-open');
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [isOpen]);

  const handleSend = (event) => {
    event?.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <button
        id="himar-chat-toggle"
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className={`fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-lift transition hover:-translate-y-0.5 md:bottom-7 md:right-7 ${
          isOpen ? 'bg-espresso text-cream' : 'bg-terracotta text-white hover:bg-terracotta-dark'
        }`}
        aria-label={isOpen ? 'Tutup tanya barista' : 'Buka tanya barista'}
        aria-expanded={isOpen}
        aria-controls="barista-panel"
      >
        {isOpen ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <>
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-cream bg-sage" />
          </>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-espresso/45 backdrop-blur-sm md:inset-auto md:bottom-24 md:right-6 md:bg-transparent md:backdrop-blur-none">
          <section
            id="barista-panel"
            className="flex h-[100dvh] w-full flex-col overflow-hidden bg-cream md:h-[min(43rem,calc(100dvh-8rem))] md:w-[24.5rem] md:rounded-[1.75rem] md:border md:border-line md:shadow-lift"
            role="dialog"
            aria-modal="true"
            aria-labelledby="barista-title"
          >
            <header className="relative overflow-hidden bg-espresso px-5 py-5 text-cream">
              <div
                className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-terracotta/30 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage/25 text-cream">
                    <Coffee className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-cream/50">
                      Asisten Himar
                    </p>
                    <h2 id="barista-title" className="mt-1 font-display text-2xl leading-none text-cream">
                      Tanya barista
                    </h2>
                    <p className="mt-2 flex items-center gap-1.5 text-[0.68rem] text-cream/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8fc394]" aria-hidden="true" />
                      Siap membantu menu, event, dan pesanan
                    </p>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream transition hover:bg-cream/10"
                  aria-label="Tutup panel tanya barista"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div aria-live="polite" className="flex-1 overflow-y-auto px-4 py-5 md:px-5">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onRetry={retryLast}
                  onClosePanel={() => setIsOpen(false)}
                />
              ))}

              {messages.length === 1 && !isLoading && (
                <div className="mt-5 rounded-2xl border border-line bg-surface/70 p-3.5">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Bisa mulai dari sini
                  </p>
                  <div className="mt-2.5 grid gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => sendMessage(suggestion)}
                        className="rounded-xl border border-line bg-cream/50 px-3 py-2.5 text-left text-xs leading-5 text-espresso-soft transition hover:border-terracotta/40 hover:bg-terracotta/5 hover:text-espresso"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoading && (
                <div className="mb-4 flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage">
                    <Coffee className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="rounded-[1.3rem] rounded-bl-md border border-line bg-surface px-4 py-3 text-sm text-muted shadow-soft">
                    <span className="inline-flex items-center gap-1" aria-label="Barista sedang menyiapkan jawaban">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-terracotta [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-terracotta [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-terracotta" />
                    </span>
                    {isColdStart && (
                      <span className="ml-2.5 text-xs">Asisten sedang menyiapkan jawaban…</span>
                    )}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <footer className="border-t border-line bg-surface/80 p-4 backdrop-blur">
              <form onSubmit={handleSend}>
                <label htmlFor="barista-message" className="sr-only">
                  Pesan untuk barista
                </label>
                <div className="flex items-end gap-2 rounded-2xl border border-line bg-cream/60 p-1.5 transition focus-within:border-terracotta/50 focus-within:bg-surface">
                  <textarea
                    id="barista-message"
                    value={input}
                    onChange={(event) => setInput(event.target.value.slice(0, 500))}
                    onKeyDown={handleKeyDown}
                    placeholder="Tulis pertanyaanmu…"
                    rows={1}
                    className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-espresso placeholder:text-muted/70 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:bg-muted/50"
                    aria-label="Kirim pesan"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-1.5 flex justify-between px-1 text-[0.62rem] text-muted">
                  <span>Enter kirim · Shift + Enter baris baru</span>
                  <span>{input.length}/500</span>
                </div>
              </form>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
