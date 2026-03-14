"use client";

import { Toaster, toast } from "sonner";

const BASE = {
  position: "bottom-right" as const,
  duration: 4000
};

export function ToastProvider() {
  return <Toaster position={BASE.position} duration={BASE.duration} richColors theme="dark" />;
}

export function useToast() {
  return {
    success: (message: string) =>
      toast.success(message, {
        ...BASE,
        className: "border-l-4 border-l-emerald-500"
      }),
    error: (message: string) =>
      toast.error(message, {
        ...BASE,
        className: "border-l-4 border-l-red-500"
      }),
    info: (message: string) =>
      toast(message, {
        ...BASE,
        className: "border-l-4 border-l-teal-500"
      })
  };
}
