"use client";

import { useEffect } from "react";
import { Btn } from "./btn";

export const Modal = ({ open, onClose, title, children, className = "" }) => {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-2xl rounded-xl border border-[#30274a] bg-sd-panel text-sd-text shadow-2xl flex flex-col max-h-[90vh]",
          className
        )}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2c2440] px-5 py-4">
            <h2 className="text-lg font-semibold font-display">{title}</h2>
            <Btn
              asChild
              variant="ghost"
              className="text-xl text-sd-muted hover:text-sd-text p-0"
              title="Close"
            >
              <button onClick={onClose}>✕</button>
            </Btn>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

import { cn } from "@/lib/utils";

export default Modal;
