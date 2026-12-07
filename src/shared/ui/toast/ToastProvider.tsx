"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, XCircle, Info, AlertTriangle } from "lucide-react";

type ToastType = "success" | "error" | "info" | "warning";

interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [mounted, setMounted] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  }, []);

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case "success":
        return {
          icon: (
            <CheckCircle2
              className="w-[18px] h-[18px] text-[#3182f6]"
              strokeWidth={2}
            />
          ),
        };
      case "error":
        return {
          icon: (
            <XCircle
              className="w-[18px] h-[18px] text-[#f04452]"
              strokeWidth={2}
            />
          ),
        };
      case "warning":
        return {
          icon: (
            <AlertTriangle
              className="w-[18px] h-[18px] text-[#ff9500]"
              strokeWidth={2}
            />
          ),
        };
      case "info":
      default:
        return {
          icon: (
            <Info
              className="w-[18px] h-[18px] text-[#6b7684]"
              strokeWidth={2}
            />
          ),
        };
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {mounted &&
        createPortal(
          <div className="fixed bottom-24 left-0 right-0 z-[9999] flex flex-col items-center gap-2 pointer-events-none px-4">
            {toasts.map((toast) => {
              const styles = getToastStyles(toast.type);
              return (
                <div
                  key={toast.id}
                  className="pointer-events-auto bg-white rounded-xl px-4 py-3 flex items-center gap-2.5 animate-in slide-in-from-bottom-4 fade-in duration-200 w-fit max-w-[340px]"
                  style={{
                    boxShadow:
                      "0 2px 12px rgba(0, 0, 0, 0.08), 0 0 1px rgba(0, 0, 0, 0.1)",
                  }}
                >

                  <div className="flex-shrink-0">{styles.icon}</div>


                  <span className="flex-1 text-[#191f28] text-[14px] font-medium leading-[1.4]">
                    {toast.message}
                  </span>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
};
