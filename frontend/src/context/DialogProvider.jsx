import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

/**
 * App-wide dialog system that replaces the native window.confirm / alert.
 *
 *   const confirm = useConfirm();
 *   if (await confirm({ title, message, tone: 'danger' })) { ... }
 *
 *   const toast = useToast();
 *   toast.error('Something went wrong');
 *
 * Purely presentational — no business logic lives here.
 */
const ConfirmContext = createContext(() => Promise.resolve(false));
const ToastContext = createContext({ show() {}, success() {}, error() {}, warning() {}, info() {} });

export const useConfirm = () => useContext(ConfirmContext);
export const useToast = () => useContext(ToastContext);

let toastSeq = 0;

const toastStyles = {
  success: { icon: CheckCircleIcon, iconClass: 'text-good', bar: 'bg-good' },
  error: { icon: XCircleIcon, iconClass: 'text-coral', bar: 'bg-coral' },
  warning: { icon: ExclamationTriangleIcon, iconClass: 'text-amber', bar: 'bg-amber' },
  info: { icon: InformationCircleIcon, iconClass: 'text-sky', bar: 'bg-sky' },
};

export const DialogProvider = ({ children }) => {
  const [dialog, setDialog] = useState(null); // { title, message, confirmText, cancelText, tone, resolve }
  const [toasts, setToasts] = useState([]);

  // ---- confirm ----
  const confirm = useCallback((opts = {}) => {
    return new Promise((resolve) => {
      setDialog({
        title: opts.title || 'Are you sure?',
        message: opts.message || '',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        tone: opts.tone || 'danger',
        resolve,
      });
    });
  }, []);

  const settle = useCallback((result) => {
    setDialog((cur) => {
      if (cur) cur.resolve(result);
      return null;
    });
  }, []);

  // keyboard: Esc cancels, Enter confirms
  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === 'Escape') settle(false);
      if (e.key === 'Enter') settle(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, settle]);

  // ---- toasts ----
  const remove = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((message, type = 'info', duration = 4500) => {
    const id = ++toastSeq;
    setToasts((list) => [...list, { id, message, type }]);
    if (duration) setTimeout(() => remove(id), duration);
    return id;
  }, [remove]);

  const toast = useMemo(() => ({
    show,
    success: (m, d) => show(m, 'success', d),
    error: (m, d) => show(m, 'error', d),
    warning: (m, d) => show(m, 'warning', d),
    info: (m, d) => show(m, 'info', d),
  }), [show]);

  const danger = dialog?.tone === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      <ToastContext.Provider value={toast}>
        {children}

        {/* Confirmation modal */}
        <AnimatePresence>
          {dialog && (
            <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => settle(false)}
                className="absolute inset-0 bg-[#000000]/75 backdrop-blur-sm"
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="card-raised relative w-full max-w-md p-6"
              >
                <div className="flex items-start gap-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    danger ? 'border-coral/25 bg-coral/10 text-coral' : 'border-sky/25 bg-sky/10 text-sky'
                  }`}>
                    <ExclamationTriangleIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="section-title text-xl">{dialog.title}</h3>
                    {dialog.message && (
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{dialog.message}</p>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <button onClick={() => settle(false)} className="btn-secondary w-full sm:w-auto">
                    {dialog.cancelText}
                  </button>
                  <button
                    onClick={() => settle(true)}
                    autoFocus
                    className={`w-full sm:w-auto ${danger ? 'btn bg-coral text-background hover:bg-coral/90' : 'btn-primary'}`}
                  >
                    {dialog.confirmText}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Toasts */}
        <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:top-4 z-[100] flex flex-col gap-3 pointer-events-none sm:w-96">
          <AnimatePresence>
            {toasts.map((t) => {
              const s = toastStyles[t.type] || toastStyles.info;
              const Icon = s.icon;
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: -16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.96 }}
                  transition={{ type: 'spring', damping: 22, stiffness: 320 }}
                  className="card-raised pointer-events-auto relative flex items-start gap-3 overflow-hidden py-3 pl-5 pr-4"
                >
                  <div className={`absolute bottom-0 left-0 top-0 w-1 ${s.bar}`} />
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.iconClass}`} />
                  <p className="flex-1 break-words text-sm leading-relaxed text-foreground">{t.message}</p>
                  <button
                    onClick={() => remove(t.id)}
                    aria-label="Dismiss"
                    className="shrink-0 rounded text-subtle transition-colors hover:text-foreground"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </ToastContext.Provider>
    </ConfirmContext.Provider>
  );
};

export default DialogProvider;
