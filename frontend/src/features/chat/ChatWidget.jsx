import React, { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';
import { useChat, SUGGESTIONS } from './useChat.js';
import MessageBubble from './MessageBubble.jsx';
import { usePresence } from '../../components/Motion.jsx';

// Setelah digulir sejauh ini, tombol mengecil jadi bulatan logo agar tidak menutupi konten
const COMPACT_SCROLL_Y = 200;

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const closeButtonRef = useRef(null);
  const { messages, isLoading, isColdStart, sendMessage, retryLast } = useChat();
  const { shouldRender, isEntered } = usePresence(isOpen, 300);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    const handleScroll = () => setIsCompact(window.scrollY > COMPACT_SCROLL_Y);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
        className={`barista-toggle ${isOpen ? 'is-open' : ''} ${isCompact ? 'is-compact' : ''}`}
        aria-label={isOpen ? 'Tutup tanya barista' : 'Buka tanya barista'}
        aria-expanded={isOpen}
        aria-controls="barista-panel"
      >
        <span className="barista-toggle-medal" aria-hidden="true">
          {isOpen ? <X className="h-6 w-6" /> : <img src="/logo/himar-emblem.webp" alt="" />}
        </span>
        <span className="barista-toggle-label" aria-hidden="true">
          <span className="barista-toggle-text">
            <span className="barista-toggle-title">Tanya barista</span>
            <span className="barista-toggle-sub">Menu, event, pesanan</span>
          </span>
        </span>
      </button>

      {shouldRender && (
        <div
          id="barista-panel"
          className={`fixed inset-0 z-50 flex items-end justify-end transition-opacity duration-300 md:inset-auto md:bottom-24 md:right-7 ${
            isEntered ? 'bg-black/65 opacity-100 md:bg-transparent' : 'bg-black/0 opacity-0 md:bg-transparent'
          }`}
        >
          <section
            className={`flex h-[100dvh] w-full flex-col border border-black bg-[#fffbf2] text-black transition-all duration-300 ease-[var(--ease-out-expo)] md:h-[min(42rem,calc(100dvh-8rem))] md:w-[25rem] md:origin-bottom-right md:shadow-[0_24px_70px_rgba(0,0,0,0.28)] ${
              isEntered ? 'translate-y-0 opacity-100 md:scale-100' : 'translate-y-5 opacity-0 md:scale-95'
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="barista-title"
          >
            <header className="flex items-start justify-between border-b border-white/15 bg-black px-5 py-5 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c7a17a]">Bantuan di kedai</p>
                <h2
                  id="barista-title"
                  className="mt-2 text-3xl uppercase leading-none tracking-[0.04em] text-white"
                  style={{ fontFamily: 'var(--craft-font-display)' }}
                >
                  Tanya barista
                </h2>
                <p className="mt-3 text-xs leading-5 text-white/75">Tanya menu, event, atau cara pesan.</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center border border-white/30 !text-white transition-colors duration-200 hover:border-[#c7a17a] hover:!bg-[#c7a17a] hover:!text-black"
                aria-label="Tutup panel tanya barista"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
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
                <div className="mt-5 border-t border-black/20 pt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#444444]">Bisa mulai dari sini</p>
                  <div className="mt-3 grid gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => sendMessage(suggestion)}
                        className="min-h-11 border border-black/25 !bg-white px-3 text-left text-xs leading-5 !text-black transition-all duration-200 hover:border-black hover:!bg-[#f3ecde] hover:pl-4"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoading && (
                <div className="bubble-enter mt-4 border-l-2 border-black bg-white px-4 py-3 text-sm text-[#444444]">
                  <span className="inline-flex items-center gap-1.5" aria-label="Barista sedang menyiapkan jawaban">
                    <span className="chat-dot h-1.5 w-1.5 rounded-full bg-black" />
                    <span className="chat-dot chat-dot-2 h-1.5 w-1.5 rounded-full bg-black" />
                    <span className="chat-dot chat-dot-3 h-1.5 w-1.5 rounded-full bg-black" />
                  </span>
                  {isColdStart && <span className="ml-3">Asisten sedang menyiapkan jawaban.</span>}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <footer className="border-t border-black bg-[#f3ecde] p-4">
              <form onSubmit={handleSend}>
                <label htmlFor="barista-message" className="sr-only">
                  Pesan untuk barista
                </label>
                <div className="flex items-end gap-2 border border-black bg-white p-2 transition-colors focus-within:border-[#c7a17a]">
                  <textarea
                    id="barista-message"
                    value={input}
                    onChange={(event) => setInput(event.target.value.slice(0, 500))}
                    onKeyDown={handleKeyDown}
                    placeholder="Tulis pertanyaanmu"
                    rows={1}
                    className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-black placeholder:text-[#54595f]/70 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center !bg-black !text-white transition-all duration-200 hover:!bg-[#c7a17a] hover:!text-black active:scale-[0.96] disabled:cursor-not-allowed disabled:!bg-[#54595f] disabled:!text-white"
                    aria-label="Kirim pesan"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 flex justify-between px-1 text-[0.65rem] text-[#444444]">
                  <span>Enter untuk kirim, Shift + Enter untuk baris baru</span>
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
