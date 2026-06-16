import { useToastStore } from "../../store/toastStore";
import { AnimatePresence, motion } from "motion/react";
import { X, CheckCircle, AlertTriangle, Info } from "lucide-react";

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none mb-14 md:mb-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8, x: 50, transition: { duration: 0.2 } }}
            className="pointer-events-auto flex items-start gap-3 p-4 rounded-2xl bg-white shadow-xl border border-pink-100/40 relative overflow-hidden group"
          >
            {/* Animated accent line */}
            <div
              className={`absolute top-0 left-0 bottom-0 w-1 ${
                toast.type === "success"
                  ? "bg-success"
                  : toast.type === "error"
                  ? "bg-error"
                  : "bg-caramel"
              }`}
            />

            <div className="mt-0.5">
              {toast.type === "success" && (
                <CheckCircle className="w-5 h-5 text-success" />
              )}
              {toast.type === "error" && (
                <AlertTriangle className="w-5 h-5 text-error" />
              )}
              {toast.type === "info" && (
                <Info className="w-5 h-5 text-caramel" />
              )}
            </div>

            <div className="flex-1 text-sm font-medium text-chocolate">
              {toast.message}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-full text-chocolate/40 hover:text-chocolate hover:bg-cream/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
