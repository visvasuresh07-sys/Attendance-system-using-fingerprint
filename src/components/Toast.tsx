import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "warning" | "info";
}

interface ToastProps {
  toasts: ToastItem[];
  removeToast: (id: string) => void;
}

export default function ToastContainer({ toasts, removeToast }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-5 w-5 text-brand-sage-700 shrink-0" />,
          error: <AlertCircle className="h-5 w-5 text-brand-coral shrink-0" />,
          warning: <AlertCircle className="h-5 w-5 text-brand-amber shrink-0" />,
          info: <Info className="h-5 w-5 text-brand-muted shrink-0" />
        };

        const bgMap = {
          success: "bg-[#EBF7F0] border border-[#CBEAD7] text-brand-sage-900 shadow-brand-sage-500/10",
          error: "bg-[#FDF3F1] border border-[#FBE1DA] text-[#6A2518] shadow-brand-coral/10",
          warning: "bg-[#FCF7ED] border border-[#F8E9CD] text-[#5A3F15] shadow-brand-amber/10",
          info: "bg-brand-white border border-brand-sage-300 text-brand-ink shadow-black/5"
        };

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-4 rounded-xl shadow-lg border pointer-events-auto transition-all duration-300 animate-slide-in ${
              bgMap[toast.type]
            }`}
          >
            {iconMap[toast.type]}
            <div className="flex-1 text-sm font-medium leading-normal">{toast.message}</div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
