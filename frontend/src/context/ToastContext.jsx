import { useCallback, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { ToastContext } from './useToast';

const TOAST_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-900',
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />,
    bar: 'bg-emerald-700',
  },
  error: {
    container: 'border-rose-200 bg-white text-slate-900',
    icon: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
    bar: 'bg-rose-600',
  },
  warning: {
    container: 'border-amber-200 bg-white text-slate-900',
    icon: <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />,
    bar: 'bg-amber-600',
  },
  info: {
    container: 'border-slate-200 bg-white text-slate-900',
    icon: <Info className="h-5 w-5 text-slate-700 shrink-0" />,
    bar: 'bg-slate-700',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'info', title, message, duration = 4200 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border shadow-lg shadow-slate-900/5 transition-all duration-200 ${style.container}`}
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${style.bar}`} />
              <div className="flex items-start gap-3 p-3.5 pl-4">
                {style.icon}
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {toast.title}
                    </p>
                  )}
                  {toast.message && (
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                      {toast.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
