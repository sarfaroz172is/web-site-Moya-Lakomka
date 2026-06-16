import React, { useState, useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ToastContainer } from "../ui/Toast";
import { AiAssistant } from "../AiAssistant";
import { SupportChat } from "../SupportChat";
import { motion, AnimatePresence } from "motion/react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [loading, setLoading] = useState(true);
  const [flyingItems, setFlyingItems] = useState<{ id: number; startX: number; startY: number; image: string }[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setFlyingItems((prev) => [
        ...prev,
        {
          id: Math.random() + Date.now(),
          startX: detail.startX,
          startY: detail.startY,
          image: detail.image,
        },
      ]);
    };
    window.addEventListener("gourmet-fly-to-cart", handler);
    return () => window.removeEventListener("gourmet-fly-to-cart", handler);
  }, []);

  const getCartCoordinates = () => {
    const el = document.getElementById("header-cart-icon");
    if (el) {
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return { x: window.innerWidth - 120, y: 35 };
  };

  useEffect(() => {
    // 1.5 seconds loading state simulation
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col min-h-screen relative bg-cream grainy-bg selection:bg-primary/20 selection:text-chocolate">
      
      {/* 1.5s Confectionery Preloader Screen */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5, ease: "easeOut" } }}
            className="fixed inset-0 z-50 bg-cream flex flex-col items-center justify-center pointer-events-auto"
          >
            <div className="flex flex-col items-center gap-6">
              
              {/* Rotating cake/confectionary container */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
                className="text-7xl cursor-default filter drop-shadow-[0_8px_16px_rgba(214,82,122,0.2)]"
              >
                🎂
              </motion.div>

              <div className="flex flex-col items-center">
                <motion.h2
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="font-display font-bold text-2xl md:text-3xl text-chocolate tracking-tight"
                >
                  Моя Лакомка
                </motion.h2>
                
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.8 }}
                  transition={{ delay: 0.5 }}
                  className="font-accent text-primary text-base font-bold mt-1"
                >
                  со вкусом тёплого детства...
                </motion.p>
              </div>

              {/* Baking recipe progress dots indicator */}
              <div className="flex items-center gap-2 mt-2">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ scale: [0.8, 1.3, 0.8] }}
                    transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                    className="w-2.5 h-2.5 rounded-full bg-primary"
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Sparkles decorative background behind main body content */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft elegant glowing circles in the background */}
        <div className="absolute top-[15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-primary/3 blur-[140px]" />
        <div className="absolute top-[60%] right-[-10%] w-[600px] h-[600px] rounded-full bg-caramel/3 blur-[160px]" />
      </div>

      {/* Main Page Layout Header, children container & Footer */}
      {!loading && (
        <>
          <Header />
          
          <main className="flex-1 pt-24 md:pt-28 flex flex-col">
            {children}
          </main>

          <Footer />
        </>
      )}

      {/* Absolute/Fixed flying badges mapping */}
      <AnimatePresence>
        {flyingItems.map((item) => {
          const end = getCartCoordinates();
          return (
            <motion.div
              key={item.id}
              initial={{
                position: "fixed",
                top: item.startY,
                left: item.startX,
                scale: 1,
                opacity: 1,
                x: "-50%",
                y: "-50%",
                zIndex: 100,
              }}
              animate={{
                top: end.y,
                left: end.x,
                scale: 0.15,
                opacity: 0.7,
              }}
              exit={{
                opacity: 0,
                scale: 0,
              }}
              transition={{
                type: "spring",
                stiffness: 90,
                damping: 18,
                mass: 1.1,
              }}
              onAnimationComplete={() => {
                setFlyingItems((prev) => prev.filter((x) => x.id !== item.id));
              }}
              className="w-12 h-12 rounded-full border-2 border-primary bg-white shadow-lg pointer-events-none overflow-hidden"
            >
              <img src={item.image || null} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" />
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Global Toast Alerts */}
      <ToastContainer />

      {/* Умный ИИ-Кондитер Ассистент Gemini */}
      {!loading && <AiAssistant />}

      {/* Чат поддержки пользователей */}
      {!loading && <SupportChat />}
    </div>
  );
}
