"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 4000;

const listeners = new Set();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const add = useCallback((toast) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((current) => {
      const next = [...current, { ...toast, id, open: true }];
      return next.slice(-TOAST_LIMIT);
    });

    const timer = setTimeout(() => {
      remove(id);
    }, toast.duration ?? TOAST_REMOVE_DELAY);
    timersRef.current.set(id, timer);

    return id;
  }, [remove]);

  useEffect(() => {
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, [add]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <>
      <div className="pointer-events-none fixed right-0 top-0 z-[100] flex flex-col gap-2 p-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "sd-grad-card pointer-events-auto flex max-w-xs items-start gap-3 rounded-[14px] border border-sd-border p-3 text-sm shadow-2xl",
              toast.variant === "error" && "border-[#7a3348]",
              toast.variant === "success" && "border-[#3f6e58]"
            )}
          >
            <div className="flex shrink-0 items-start gap-2">
              {toast.variant === "error" ? (
                <span className="text-sd-danger">⚠</span>
              ) : toast.variant === "success" ? (
                <span className="text-sd-success">✓</span>
              ) : (
                <span className="text-sd-pink">•</span>
              )}
            </div>
            <div className="flex flex-col leading-tight">
              {toast.title && (
                <strong className="text-sd-text">{toast.title}</strong>
              )}
              {toast.description && (
                <span className="text-sd-muted">{toast.description}</span>
              )}
            </div>
            <button
              type="button"
              className="ml-auto shrink-0 text-sd-muted hover:text-sd-text"
              onClick={() => remove(toast.id)}
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      {children}
    </>
  );
};

export const useToast = () => {
  const toast = useCallback((options) => {
    let result;
    listeners.forEach((listener) => {
      result = listener(options);
    });
    return result;
  }, []);

  // Kept for backwards compatibility with components that register a provider.
  const setProviderRef = useCallback(() => {}, []);

  return { toast, setProviderRef };
};

export default ToastProvider;
