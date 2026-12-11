import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, AlertCircle, RefreshCw, MessageSquare } from 'lucide-react';

export default function MessageBubble({ message, onRetry, onClosePanel }) {
  const navigate = useNavigate();

  if (message.sender === 'user') {
    return (
      <div className="bubble-enter mb-4 flex justify-end">
        <div className="max-w-[84%] bg-black px-4 py-3 text-sm leading-6 text-white whitespace-pre-wrap">
          {message.text}
        </div>
      </div>
    );
  }

  if (message.sender === 'error') {
    return (
      <div className="bubble-enter mb-4 flex justify-start">
        <div className="max-w-[88%] border-l-2 border-black bg-[#f3ecde] px-4 py-3 text-sm leading-6 text-black">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
            <span className="whitespace-pre-wrap">{message.text}</span>
          </div>
          {message.retryText && (
            <button
              type="button"
              onClick={() => onRetry(message.retryText)}
              className="mt-3 inline-flex min-h-11 items-center gap-2 border border-black px-3 text-xs font-bold uppercase tracking-[0.08em] !text-black transition hover:!bg-black hover:!text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bubble-enter mb-4 flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-black bg-white text-black">
        <Coffee className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="max-w-[88%] space-y-3">
        <div className="border border-black/20 bg-white px-4 py-3 text-sm leading-6 text-black whitespace-pre-wrap">
          {message.text}
        </div>

        {Array.isArray(message.actions) && message.actions.length > 0 && (
          <div className="grid gap-2">
            {message.actions.map((action, index) => {
              if (action.type === 'link') {
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => {
                      navigate(action.path);
                      onClosePanel?.();
                    }}
                    className="inline-flex min-h-11 items-center gap-2 border border-black !bg-white px-3 text-left text-xs font-bold uppercase tracking-[0.08em] !text-black transition hover:!bg-black hover:!text-white"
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
                    className="inline-flex min-h-11 items-center gap-2 border border-black bg-black px-3 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#1e1d19]"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    {action.label}
                  </a>
                );
              }

              return null;
            })}
          </div>
        )}
      </div>
    </div>
  );
}
