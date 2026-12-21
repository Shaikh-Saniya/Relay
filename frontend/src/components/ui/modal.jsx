"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { Btn } from "./btn";
import { Icon } from "./icons";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0810cc] p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "sd-grad-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-sd-raised text-sd-text shadow-2xl",
          className
        )}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sd-border px-5 py-4">
            <h2 className="font-display text-xl font-semibold tracking-[0.04em]">
              {title}
            </h2>
            <Btn
              asChild
              variant="ghost"
              size="xs"
              title="Close"
              aria-label="Close"
              className="p-0 text-base"
            >
              <button onClick={onClose}>
                <Icon name="close" size={18} />
              </button>
            </Btn>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
