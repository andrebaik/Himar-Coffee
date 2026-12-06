import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Coffee, MessageSquare, RefreshCw } from 'lucide-react';

export default function MessageBubble({ message, onRetry, onClosePanel }) {
  const navigate = useNavigate();

  if (message.sender === 'user') {
    return (
      <div className="mb-4 flex justify-end">
        <div className="max-w-[85%] rounded-[1.3rem] rounded-br-md bg-terracotta px-4 py-3 text-sm leading-6 text-white shadow-soft whitespace-pre-wrap">
          {message.text}
        </div>
      </div>
    );
  }

  if (message.sender === 'error') {
    return (
      <div className="mb-4 flex justify-start">
        <div className="max-w-[90%] rounded-[1.3rem] rounded-bl-md border border-terracotta/25 bg-terracotta/5 px-4 py-3 text-sm leading-6 text-espresso">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
            <span className="whitespace-pre-wrap">{message.text}</span>
          </div>
          {message.retryText && (
            <button
              type="button"
              onClick={() => onRetry(message.retryText)}
              className="btn btn-outline btn-sm mt-3"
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
    <div className="mb-4 flex items-start gap-2.5">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage">
        <Coffee className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="max-w-[85%] space-y-2">
        <div className="rounded-[1.3rem] rounded-bl-md border border-line bg-surface px-4 py-3 text-sm leading-6 text-espresso shadow-soft whitespace-pre-wrap">
          {message.text}
        </div>

        {Array.isArray(message.actions) && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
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
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-terracotta/30 bg-terracotta/5 px-3 text-xs font-semibold text-terracotta-dark transition hover:bg-terracotta hover:text-white"
                  >
                    {action.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#25d366] px-3 text-xs font-semibold text-white transition hover:bg-[#1fbd59]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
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
