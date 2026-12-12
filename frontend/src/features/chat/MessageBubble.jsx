import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MessageSquare, RefreshCw } from 'lucide-react';

export default function MessageBubble({ message, onRetry, onClosePanel }) {
  const navigate = useNavigate();

  if (message.sender === 'user') {
    return (
      <div className="bubble-enter mb-3 flex justify-end">
        <div className="max-w-[84%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-sand px-4 py-2.5 leading-6 text-roast">{message.text}</div>
      </div>
    );
  }

  if (message.sender === 'error') {
    return (
      <div className="bubble-enter mb-3 flex justify-start">
        <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-sand/30 bg-roast px-4 py-3 leading-6 text-foam">
          <p className="flex items-start gap-2">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
            <span className="whitespace-pre-wrap">{message.text}</span>
          </p>
          {message.retryText && (
            <button type="button" onClick={() => onRetry(message.retryText)} className="btn-ghost mt-3 min-h-10 px-4 text-sm">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bubble-enter mb-3 flex justify-start">
      <div className="max-w-[88%] space-y-2">
        <div className="whitespace-pre-wrap rounded-2xl rounded-tl-md bg-roast px-4 py-2.5 leading-6 text-foam">{message.text}</div>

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
                    className="min-h-10 rounded-full border border-sand/50 px-4 text-sm text-sand hover:bg-sand/10"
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
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-sand px-4 text-sm font-semibold text-roast"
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
