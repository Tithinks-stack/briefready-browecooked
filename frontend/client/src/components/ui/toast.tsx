"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "default" | "success" | "warning" | "error";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastContextValue {
  notify: (msg: Omit<ToastMessage, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function MidnightToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);

  const notify = useCallback((msg: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [...prev, { ...msg, id }]);
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      <ToastPrimitive.Provider swipeDirection="right" duration={4200}>
        {children}
        {items.map((item) => {
          const variant = item.variant || "default";
          const Icon =
            variant === "success"
              ? CheckCircle2
              : variant === "error" || variant === "warning"
                ? AlertCircle
                : Info;
          return (
            <ToastPrimitive.Root
              key={item.id}
              onOpenChange={(open) => {
                if (!open) remove(item.id);
              }}
              className={cn(
                "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border p-4 shadow-glass-lg backdrop-blur-2xl transition-all",
                variant === "success"
                  ? "border-[#34D399]/35 bg-[#0D1425]/95 text-[#F4F6FC]"
                  : variant === "error"
                    ? "border-[#FB7185]/35 bg-[#0D1425]/95 text-[#F4F6FC]"
                    : variant === "warning"
                      ? "border-[#FBBF24]/35 bg-[#0D1425]/95 text-[#F4F6FC]"
                      : "border-white/[0.14] bg-[#0D1425]/95 text-[#F4F6FC]"
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  variant === "success"
                    ? "text-[#34D399]"
                    : variant === "error"
                      ? "text-[#FB7185]"
                      : variant === "warning"
                        ? "text-[#FBBF24]"
                        : "text-[#8B9CFF]"
                )}
              />
              <div className="flex-1 space-y-0.5 pr-4">
                <ToastPrimitive.Title className="text-sm font-semibold">
                  {item.title}
                </ToastPrimitive.Title>
                {item.description && (
                  <ToastPrimitive.Description className="text-xs text-[#929DB3] leading-relaxed">
                    {item.description}
                  </ToastPrimitive.Description>
                )}
              </div>
              <ToastPrimitive.Close
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[#929DB3] hover:bg-white/10 hover:text-[#F4F6FC]"
              >
                <X className="h-3.5 w-3.5" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          );
        })}
        <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-[100] flex max-h-screen w-full max-w-sm flex-col gap-2.5 p-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useMidnightToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useMidnightToast must be used within MidnightToastProvider");
  }
  return ctx;
}
