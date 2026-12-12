import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MessageSquare, RefreshCw } from 'lucide-react';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { findMentionedMenus } from './mentions.js';

// Cap domba di depan setiap jawaban barista.
export function Stamp() {
  return <HimarEmblem title="" className="mt-0.5 h-6 w-6 shrink-0 text-sand/75" />;
}

// Menu yang disebut di jawaban tampil sebagai kartu foto; ketuk untuk detail dan pesan.
function MenuStrip({ items, onPick }) {
  return (
    <ul aria-label="Menu yang disebut" className="no-scrollbar -mr-5 mt-4 flex snap-x snap-mandatory scroll-pr-5 gap-3 overflow-x-auto pb-1 pr-5">
      {items.map((menu) => {
        const img = getMenuImage(menu);
        const available = menu.is_available !== false;
        return (
          <li key={menu.id} className={`w-[8.25rem] shrink-0 snap-start ${available ? '' : 'opacity-50'}`}>
            <button
              type="button"
              onClick={() => onPick(menu)}
              aria-label={`Lihat ${menu.name}, ${available ? formatRupiah(menu.price) : 'sedang habis'}`}
              className="group block w-full text-left"
            >
              <span className="block aspect-square overflow-hidden rounded-xl bg-sand">
                {img ? (
                  <img
                    src={img}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover mix-blend-multiply transition-transform duration-500 ease-[var(--ease-out-quart)] group-hover:scale-105"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center">
                    <HimarEmblem title="" className="w-10 text-roast/25" />
                  </span>
                )}
              </span>
              <span className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-foam transition-colors group-hover:text-sand">{menu.name}</span>
              <span className="mt-0.5 block text-sm tabular-nums text-husk">{available ? formatRupiah(menu.price) : 'Habis'}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Actions({ actions, onClosePanel }) {
  const navigate = useNavigate();
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {actions.map((action, index) => {
        if (action.type === 'link') {
          return (
            <button
              key={index}
              type="button"
              onClick={() => {
                navigate(action.path);
                onClosePanel?.();
              }}
              className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-sand transition-colors hover:border-sand hover:bg-sand hover:text-roast"
            >
              {action.label}
            </button>
          );
        }
        if (action.type === 'whatsapp') {
          return (
            <a
              key={index}
              href={action.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-sand px-4 text-sm font-semibold text-roast transition-colors hover:bg-foam"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              {action.label}
            </a>
          );
        }
        return null;
      })}
    </div>
  );
}

export default function MessageBubble({ message, menus, onPickMenu, onRetry, onClosePanel }) {
  const isBot = message.sender === 'bot';
  const mentioned = useMemo(
    () => (isBot && message.id !== 'welcome' ? findMentionedMenus(message.text, menus) : []),
    [isBot, message.id, message.text, menus],
  );

  if (message.sender === 'user') {
    return (
      <div className="bubble-enter flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-roast px-4 py-2.5 leading-6 text-foam">{message.text}</p>
      </div>
    );
  }

  if (message.sender === 'error') {
    return (
      <div className="bubble-enter flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-sand" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-wrap text-[0.95rem] leading-[1.65] text-foam">{message.text}</p>
          {message.retryText && (
            <button
              type="button"
              onClick={() => onRetry(message.retryText)}
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-sand transition-colors hover:border-sand"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  const isWelcome = message.id === 'welcome';
  return (
    <div className="bubble-enter flex items-start gap-3">
      <Stamp />
      <div className="min-w-0 flex-1">
        <p className={`whitespace-pre-wrap text-foam ${isWelcome ? 'text-[1.125rem] leading-[1.55]' : 'text-[0.95rem] leading-[1.65]'}`}>{message.text}</p>
        {mentioned.length > 0 && <MenuStrip items={mentioned} onPick={onPickMenu} />}
        {Array.isArray(message.actions) && message.actions.length > 0 && <Actions actions={message.actions} onClosePanel={onClosePanel} />}
      </div>
    </div>
  );
}
