import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { subscribeToast, type ToastMessage } from '../lib/toast';

export const ToastHost: React.FC = () => {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = subscribeToast((msg) => {
      setToast(msg);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 2800);
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="toast-in fixed bottom-6 left-1/2 z-[90] flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950/85 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-[0_18px_45px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
    >
      {toast.tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
      ) : (
        <Info className="h-4 w-4 text-sky-300 shrink-0" />
      )}
      <span>{toast.text}</span>
    </div>
  );
};
