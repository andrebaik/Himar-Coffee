import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { useChat, SUGGESTIONS } from './useChat.js';
import MessageBubble from './MessageBubble.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const reduce = useReducedMotion();
  // Di checkout tombol mengambang menutupi ringkasan & tombol bayar.
  const hideToggle = useLocation().pathname === '/checkout';
  const { messages, isLoading, isColdStart, sendMessage, retryLast } = useChat();

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, isLoading, isOpen, reduce]);

  useEffect(() => {
    if (!isOpen) return undefined;
    inputRef.current?.focus();
    const lockOnMobile = window.matchMedia('(max-width: 767px)').matches;
    if (lockOnMobile) document.body.classList.add('overlay-open');
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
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
      {/* Di HP tombol ini disembunyikan via CSS; dibuka dari tombol "Tanya" di bottom bar */}
      <button
        id="himar-chat-toggle"
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className={`fixed bottom-7 right-7 z-40 ${hideToggle && !isOpen ? 'hidden' : 'inline-flex'} h-14 items-center gap-2 rounded-full bg-sand pl-5 pr-6 font-semibold text-roast shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.97]`}
        aria-label={isOpen ? 'Tutup tanya barista' : 'Buka tanya barista'}
        aria-expanded={isOpen}
        aria-controls="barista-panel"
      >
        {isOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
        {isOpen ? 'Tutup' : 'Tanya barista'}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="barista-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="barista-title"
            initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col bg-crema md:inset-auto md:bottom-24 md:right-7 md:h-[min(40rem,calc(100dvh-8rem))] md:w-[24rem] md:origin-bottom-right md:overflow-hidden md:rounded-[var(--radius-sheet)] md:border md:border-line md:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
          >
            <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-roast text-sand">
                  <HimarEmblem title="" className="h-6 w-auto" />
                </span>
                <div>
                  <h2 id="barista-title" className="font-semibold text-foam">Tanya barista</h2>
                  <p className="text-sm text-husk">Menu, event, atau cara pesan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-sand hover:bg-sand/10"
                aria-label="Tutup tanya barista"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <div aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} onRetry={retryLast} onClosePanel={() => setIsOpen(false)} />
              ))}

              {messages.length === 1 && !isLoading && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => sendMessage(suggestion)}
                      className="min-h-11 rounded-full border border-line-strong px-4 text-left text-sm text-foam hover:border-sand"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && (
                <div className="bubble-enter mt-2 inline-flex items-center gap-3 rounded-2xl rounded-tl-md bg-roast px-4 py-3 text-sm text-husk">
                  <span className="inline-flex items-center gap-1.5" aria-label="Barista sedang mengetik">
                    <span className="chat-dot h-1.5 w-1.5 rounded-full bg-sand" />
                    <span className="chat-dot chat-dot-2 h-1.5 w-1.5 rounded-full bg-sand" />
                    <span className="chat-dot chat-dot-3 h-1.5 w-1.5 rounded-full bg-sand" />
                  </span>
                  {isColdStart && <span>Asisten sedang bersiap, sebentar ya.</span>}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="border-t border-line p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
              <label htmlFor="barista-message" className="sr-only">Pesan untuk barista</label>
              <div className="flex items-end gap-2 rounded-3xl border border-line-strong bg-roast p-1.5 pl-4 focus-within:border-sand">
                <textarea
                  ref={inputRef}
                  id="barista-message"
                  value={input}
                  onChange={(e) => setInput(e.target.value.slice(0, 500))}
                  onKeyDown={handleKeyDown}
                  placeholder="Tulis pertanyaanmu"
                  rows={1}
                  className="max-h-28 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-foam placeholder:text-husk/70 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand text-roast transition-opacity disabled:opacity-35"
                  aria-label="Kirim pesan"
                >
                  <ArrowUp className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {input.length > 400 && <p className="mt-1 px-2 text-right text-xs text-husk">{input.length}/500</p>}
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
