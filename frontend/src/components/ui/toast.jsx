"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 4000;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((toast) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((current) => {
      const next = [...current, { ...toast, id, open: true }];
      return next.slice(-TOAST_LIMIT);
    });
    return id;
  }, []);

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    toasts.forEach((toast) => {
      if (toast.open && !toast.timer) {
        const timer = setTimeout(() => {
          setToasts((current) =>
            current.map((t) =>
              t.id === toast.id ? { ...t, open: false } : t
            )
          );
        }, toast.duration ?? TOAST_REMOVE_DELAY);
        toast.timer = timer;
      }
    });
  }, [toasts]);

  useEffect(() => {
    return () => {
      toasts.forEach((t) => t.timer && clearTimeout(t.timer));
    };
  }, []);

  return (
    <div className="fixed top-0 right-0 z-[100] p-4 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto max-w-xs flex items-start gap-3 rounded-lg border border-[#30274a] bg-sd-modal p-3 text-sm shadow-2xl animate-in fade-in slide-in-from-right-2",
            toast.variant === "error" && "border-[#6b2a38]",
            toast.variant === "success" && "border-[#2e5d42]",
            !toast.open &&
              "animate-out fade-out slide-out-to-right-2 duration-200"
          )}
        >
          <div className="flex items-start gap-2 shrink-0">
            {toast.variant === "error" ? (
              <span className="text-[#e5738c]">⚠</span>
            ) : toast.variant === "success" ? (
              <span className="text-[#78d0a3]">✓</span>
            ) : (
              <span className="text-sd-pink">•</span>
            )}
          </div>
          <div className="flex flex-col leading-tight">
            {toast.title && (
              <strong className="text-sd-text">{toast.title}</strong>
            )}
            <span className="text-sd-muted">{toast.description}</span>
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
  );
};

export const useToast = () => {
  const providerRef = useRef(null);
  const toast = useCallback(
    (options) => {
      if (providerRef.current) {
        return providerRef.current.add(options);
      }
    },
    []
  );
  return { toast, setProviderRef: (ref) => (providerRef.current = ref) };
};

export default ToastProvider;
