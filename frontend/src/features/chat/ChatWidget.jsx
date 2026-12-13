import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { ArrowUp, X } from 'lucide-react';
import { useChat, SUGGESTIONS } from './useChat.js';
import { useMenuIndex } from './useMenuIndex.js';
import MessageBubble, { Stamp } from './MessageBubble.jsx';
import MenuDetailModal from '../catalog/MenuDetailModal.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import useKeyboardViewport from '../../lib/useKeyboardViewport.js';

const EASE = [0.16, 1, 0.3, 1];
// Panel tumbuh dari pojok kanan bawah, tempat tombol pembukanya berada (desktop dan bottom bar HP).
const CLOSED = 'circle(0% at 88% 100%)';
const OPEN = 'circle(150% at 88% 100%)';

// Kalimat yang bergantian selama menunggu balasan barista.
const THINKING = [
  'Menyeruput kopi dulu',
  'Mencari jawabannya',
  'Membuka buku menu',
  'Menggiling biji kopi',
  'Bertanya ke barista',
  'Menuang espresso',
  'Mengecek catatan kedai',
];
const THINKING_MS = 1800;

function Typing({ cold }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (cold) return undefined;
    const id = setInterval(() => setStep((n) => (n + 1) % THINKING.length), THINKING_MS);
    return () => clearInterval(id);
  }, [cold]);

  const text = cold ? 'Asisten sedang bersiap, sebentar ya.' : THINKING[step];

  return (
    <div className="bubble-enter flex items-start gap-3">
      <Stamp />
      <p className="flex min-h-6 items-center gap-3 text-sm text-husk">
        <span className="inline-flex items-center gap-1.5" aria-hidden="true">
          <span className="chat-dot h-1.5 w-1.5 rotate-45 bg-sand" />
          <span className="chat-dot chat-dot-2 h-1.5 w-1.5 rotate-45 bg-sand" />
          <span className="chat-dot chat-dot-3 h-1.5 w-1.5 rotate-45 bg-sand" />
        </span>
        {/* Pembaca layar cukup diberi tahu sekali; kalimat yang berganti tidak diumumkan berulang. */}
        <span className="sr-only">{cold ? text : 'Barista sedang mengetik'}</span>
        <span aria-hidden="true" className="relative inline-flex overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={text}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
              className="inline-block"
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </span>
      </p>
    </div>
  );
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [picked, setPicked] = useState(null);
  const [compact, setCompact] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const pickedRef = useRef(null);
  pickedRef.current = picked;
  const reduce = useReducedMotion();
  // Di checkout tombol mengambang menutupi ringkasan & tombol bayar.
  const hideToggle = useLocation().pathname === '/checkout';
  const { messages, isLoading, isColdStart, sendMessage, retryLast } = useChat();
  const menus = useMenuIndex(isOpen);
  // HP: panel mengikuti area yang terlihat di atas keyboard; pesan terakhir tetap kelihatan.
  const keyboardStyle = useKeyboardViewport(isOpen, {
    onChange: () => messagesEndRef.current?.scrollIntoView({ block: 'end' }),
  });

  // Setelah halaman di-scroll, tombol mengecil jadi lingkaran supaya tidak menutupi konten.
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [messages, isLoading, isOpen, reduce]);

  useEffect(() => {
    if (!isOpen) return undefined;
    inputRef.current?.focus();
    const lockOnMobile = window.matchMedia('(max-width: 767px)').matches;
    if (lockOnMobile) document.body.classList.add('overlay-open');
    // Esc di detail menu cukup menutup detailnya, bukan seluruh panel. Didengar di fase capture
    // window supaya berjalan sebelum sheet detail menutup dirinya sendiri.
    const onKey = (e) => e.key === 'Escape' && !pickedRef.current && setIsOpen(false);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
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

  const showLabel = isOpen || !compact;

  return (
    <>
      {/* Di HP tombol ini disembunyikan via CSS; dibuka dari tombol "Tanya" di bottom bar */}
      <button
        id="himar-chat-toggle"
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className={`group fixed bottom-7 right-7 z-40 ${hideToggle && !isOpen ? 'hidden' : 'inline-flex'} h-14 items-center rounded-full bg-sand p-2 font-semibold text-roast shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.97]`}
        aria-label={isOpen ? 'Tutup tanya barista' : 'Buka tanya barista'}
        aria-expanded={isOpen}
        aria-controls="barista-panel"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-roast text-sand">
          {isOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <HimarEmblem title="" className="h-6 w-6" />}
        </span>
        <span
          aria-hidden="true"
          className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,padding] duration-300 ease-[var(--ease-out-quart)] group-hover:max-w-[10rem] group-hover:px-3 group-hover:opacity-100 group-focus-visible:max-w-[10rem] group-focus-visible:px-3 group-focus-visible:opacity-100 ${
            showLabel ? 'max-w-[10rem] px-3 opacity-100' : 'max-w-0 px-0 opacity-0'
          }`}
        >
          {isOpen ? 'Tutup' : 'Tanya barista'}
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="barista-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="barista-title"
            initial={reduce ? { opacity: 0 } : { clipPath: CLOSED }}
            animate={reduce ? { opacity: 1 } : { clipPath: OPEN }}
            exit={reduce ? { opacity: 0 } : { clipPath: CLOSED, transition: { duration: 0.32, ease: [0.7, 0, 0.84, 0] } }}
            transition={{ duration: 0.55, ease: EASE }}
            style={keyboardStyle}
            className="fixed inset-0 z-50 flex flex-col bg-crema md:inset-auto md:bottom-24 md:right-7 md:h-[min(40rem,calc(100dvh-8rem))] md:w-[24rem] md:overflow-hidden md:rounded-[var(--radius-sheet)] md:border md:border-line md:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
          >
            <header className="flex items-center justify-between gap-3 bg-sand px-5 pb-4 text-roast" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-roast text-sand">
                  <HimarEmblem title="" className="h-7 w-7" />
                </span>
                <div>
                  <h2 id="barista-title" className="display text-[1.35rem] leading-none [color:inherit]">
                    Tanya barista
                  </h2>
                  <p className="mt-1.5 text-sm text-roast/65">Dijawab asisten AI Himar</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-roast/25 transition-colors hover:bg-roast hover:text-sand"
                aria-label="Tutup tanya barista"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <div aria-live="polite" className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pb-2 pt-6">
              {/* Pengisi: pesan menempel di bawah, dekat kolom ketik. Saat belum ada percakapan,
                  ruang kosongnya diisi emblem domba samar. */}
              <div aria-hidden="true" className="relative min-h-0 grow">
                {messages.length === 1 && (
                  <HimarEmblem title="" className="absolute inset-0 m-auto h-[72%] max-h-44 w-auto text-sand/[0.07] md:hidden" />
                )}
              </div>

              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  menus={menus}
                  onPickMenu={setPicked}
                  onRetry={retryLast}
                  onClosePanel={() => setIsOpen(false)}
                />
              ))}

              {messages.length === 1 && !isLoading && (
                <ul aria-label="Contoh pertanyaan" className="border-t border-line">
                  {SUGGESTIONS.map((suggestion) => (
                    <li key={suggestion} className="border-b border-line">
                      <button
                        type="button"
                        onClick={() => sendMessage(suggestion)}
                        className="group flex min-h-12 w-full items-center gap-4 py-3 text-left text-[0.95rem] text-foam transition-colors hover:text-sand"
                      >
                        <span
                          aria-hidden="true"
                          className="ml-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-facet transition-transform duration-300 ease-[var(--ease-out-quart)] group-hover:rotate-[225deg] group-hover:scale-150"
                        />
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {isLoading && <Typing cold={isColdStart} />}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
              <label htmlFor="barista-message" className="sr-only">
                Pesan untuk barista
              </label>
              <div className="flex items-end gap-2 rounded-[1.4rem] border border-line-strong bg-roast p-1.5 pl-4 transition-colors focus-within:border-sand">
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

      <MenuDetailModal menu={picked} onClose={() => setPicked(null)} />
    </>
  );
}
