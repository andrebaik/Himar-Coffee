import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, AlertCircle, RefreshCw, MessageSquare } from 'lucide-react';

export default function MessageBubble({ message, onRetry, onClosePanel }) {
  const navigate = useNavigate();

  if (message.sender === 'user') {
    return (
      <div className="bubble-enter mb-4 flex justify-end">
        <div className="max-w-[84%] bg-[#b5451d] px-4 py-3 text-sm leading-6 text-[#fbf7f0] whitespace-pre-wrap">
          {message.text}
        </div>
      </div>
    );
  }

  if (message.sender === 'error') {
    return (
      <div className="bubble-enter mb-4 flex justify-start">
        <div className="max-w-[88%] border-l-2 border-[#b5451d] bg-[#fff8f3] px-4 py-3 text-sm leading-6 text-[#1a110c]">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-[#b5451d]" aria-hidden="true" />
            <span className="whitespace-pre-wrap">{message.text}</span>
          </div>
          {message.retryText && (
            <button type="button" onClick={() => onRetry(message.retryText)} className="mt-3 inline-flex min-h-11 items-center gap-2 border border-[#1a110c] px-3 text-xs font-bold uppercase tracking-[0.08em] text-[#1a110c] transition hover:bg-[#1a110c] hover:text-[#fbf7f0]">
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
      <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#38533b] text-[#38533b]">
        <Coffee className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="max-w-[88%] space-y-3">
        <div className="border border-[#d3c3ad] bg-[#fbf7f0] px-4 py-3 text-sm leading-6 text-[#1a110c] whitespace-pre-wrap">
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
                    className="inline-flex min-h-11 items-center gap-2 border border-[#b5532c] px-3 text-left text-xs font-bold uppercase tracking-[0.08em] text-[#b5532c] transition hover:bg-[#b5532c] hover:text-white"
                  >
                    {action.label}
                  </button>
                );
              }

              if (action.type === 'whatsapp') {
                return (
                  <a key={index} href={action.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 bg-[#25d366] px-3 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#20ba59]">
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
