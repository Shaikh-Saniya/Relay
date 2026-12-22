"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { Btn } from "./btn";
import { Icon } from "./icons";
import { GlassSurface } from "./glass-surface";

const ModalRoot = typeof document !== "undefined" ? document.body : null;

export const Modal = ({ open, onClose, title, children, className = "" }) => {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open || !ModalRoot) return null;

  return (
    createPortal(
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <GlassSurface
          variant="regular"
          className={cn(
            "flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden text-sd-text shadow-2xl",
            className
          )}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          {title && (
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sd-border/60 px-5 py-4">
              <h2 className="font-display text-xl font-semibold tracking-[0.04em]">
                {title}
              </h2>
              <Btn
                asChild
                variant="ghost"
                size="xs"
                title="Close"
                aria-label="Close"
                className="p-0 text-base min-h-[36px] min-w-[36px]"
              >
                <button onClick={onClose}>
                  <Icon name="close" size={18} />
                </button>
              </Btn>
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
        </GlassSurface>
      </div>,
      ModalRoot
    )
  );
};

export default Modal;
