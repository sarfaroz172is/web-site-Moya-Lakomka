import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, Calendar, ChevronRight } from "lucide-react";

interface Sprinkle {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  emoji: string;
}

interface TrailItem {
  id: number;
  x: number;
  y: number;
  char: string;
}

export function HeroSection() {
  const [sprinkles, setSprinkles] = useState<Sprinkle[]>([]);
  const [trail, setTrail] = useState<TrailItem[]>([]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Generate 22 unique delicious falling sprinkle pieces
    const colors = ["#D4527A", "#F2A7B5", "#E8A045", "#F5E6D3", "#FFFFFF"];
    const emojis = ["⭐", "💖", "✨", "🌸", "🍬"];
    const temp: Sprinkle[] = [];

    for (let i = 0; i < 22; i++) {
      temp.push({
        id: i,
        left: Math.random() * 95,
        delay: Math.random() * 5,
        duration: 4 + Math.random() * 5,
        size: 10 + Math.random() * 14,
        color: colors[i % colors.length],
        emoji: emojis[i % emojis.length],
      });
    }
    setSprinkles(temp);

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleContainerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // 1. Particle Trail Generation
    if (Math.random() <= 0.2) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const chars = ["⭐", "💖", "✨", "🌸", "🍬", "🧁", "🍒", "🍓"];
      const char = chars[Math.floor(Math.random() * chars.length)];
      const newId = Date.now() + Math.random();

      setTrail((prev) => [...prev.slice(-18), { id: newId, x, y, char }]);
    }

    // 2. Parallax Calculation
    if (!isMobile) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      setMousePos({ x, y });
    }
  };

  // Automatically clean up old trail particles
  useEffect(() => {
    const interval = setInterval(() => {
      setTrail((prev) => (prev.length > 0 ? prev.slice(1) : prev));
    }, 150);
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      onMouseMove={handleContainerMouseMove}
      className="relative min-h-[85vh] flex items-center bg-transparent py-12 md:py-20 px-4 md:px-8 overflow-hidden cursor-default select-none"
    >
      
      {/* Edible Cake Toppings Rain Layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {sprinkles.map((s) => (
          <div
            key={s.id}
            className="falling-sprinkle animate-fall"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
              fontSize: `${s.size}px`,
              opacity: 0.15 + Math.random() * 0.4
            }}
          >
            {s.emoji}
          </div>
        ))}
      </div>

      {/* Interactive Sweet Cursor Trail */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-30">
        <AnimatePresence>
          {trail.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 1, scale: 0.6, x: t.x, y: t.y }}
              animate={{
                opacity: 0,
                scale: 1.5,
                y: t.y + 40 + Math.random() * 30,
                x: t.x + (Math.random() - 0.5) * 40,
                rotate: Math.random() * 360,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="absolute pointer-events-none text-base"
              style={{ left: 0, top: 0, transform: "translate(-50%, -50%)" }}
            >
              {t.char}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Parallax Floating Dessert Decor */}
      {!isMobile && (
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-20">
          <motion.div
            animate={{ x: mousePos.x * -40, y: mousePos.y * -40 }}
            transition={{ type: "spring", stiffness: 45, damping: 15 }}
            className="absolute left-[6%] top-[22%] text-4xl"
          >
            🍓
          </motion.div>
          <motion.div
            animate={{ x: mousePos.x * -65, y: mousePos.y * -65 }}
            transition={{ type: "spring", stiffness: 35, damping: 12 }}
            className="absolute left-[88%] top-[18%] text-5xl"
          >
            🍫
          </motion.div>
          <motion.div
            animate={{ x: mousePos.x * -30, y: mousePos.y * -30 }}
            transition={{ type: "spring", stiffness: 50, damping: 18 }}
            className="absolute left-[45%] top-[82%] text-3xl"
          >
            🍃
          </motion.div>
          <motion.div
            animate={{ x: mousePos.x * -55, y: mousePos.y * -55 }}
            transition={{ type: "spring", stiffness: 40, damping: 14 }}
            className="absolute left-[68%] top-[74%] text-4xl"
          >
            🍒
          </motion.div>
        </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10 w-full">
        
        {/* Left text parameters */}
        <div className="lg:col-span-7 flex flex-col gap-6 text-center lg:text-left">
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="self-center lg:self-start flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-extrabold tracking-widest uppercase shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
            <span>Со вкусом счастливого детства</span>
          </motion.div>

          <div className="flex flex-col gap-3">
            <motion.h1
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 85, delay: 0.15 }}
              className="font-display font-bold text-4xl sm:text-5xl md:text-6xl text-chocolate leading-[1.1] sm:leading-tight animate-pulse-slow"
            >
              Сладкий мир <br />
              <span className="text-primary font-serif italic">начинается здесь</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 0.85, y: 0 }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="font-sans text-base sm:text-lg md:text-xl text-chocolate/90 leading-relaxed max-w-2xl mx-auto lg:mx-0"
            >
              Торты, пирожные и десерты ручной работы от кофейни-кондитерской{" "}
              <strong>«Моя Лакомка»</strong> в пгт. Игрим. Только натуральные фермерские ингредиенты, окутанные заботой и подлинной любовью.
            </motion.p>
          </div>

          {/* CTA Buttons with Spring Whiletap effects */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 mt-2"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto"
            >
              <Link
                to="/catalog"
                className="w-full text-center px-8 py-4 bg-primary text-white font-bold rounded-2xl shadow-[0_10px_25px_rgba(212,82,122,0.3)] transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>Смотреть каталог</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto"
            >
              <Link
                to="/catalog?category=torty"
                className="w-full text-center px-8 py-4 bg-white hover:bg-beige/30 text-caramel border-2 border-caramel shadow-sm rounded-2xl font-bold transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Заказать торт</span>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Right showcase image with revolving decorative circle */}
        <div className="lg:col-span-5 flex justify-center items-center relative select-none">
          
          {/* Slowly Spinning Backing Circle */}
          <div className="absolute w-[330px] h-[330px] sm:w-[420px] sm:h-[420px] border-2 border-pink-100/50 border-dashed rounded-full -z-10 animate-spin-slow pointer-events-none flex items-center justify-center">
            {/* Tiny stars along circumference */}
            <div className="absolute top-1/2 left-0 text-primary text-sm -translate-x-1/2">✦</div>
            <div className="absolute top-1/2 right-0 text-caramel text-sm translate-x-1/2">✦</div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 60, delay: 0.25 }}
            className="relative w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full overflow-hidden border-8 border-white shadow-2xl animate-float-slow group"
          >
            <img
              src="/src/assets/images/hero_confectionery_1780915564079.png"
              alt="Сладкая витрина Моя Лакомка"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
            />
            
            {/* Visual Glassmorphism overlay reflection */}
            <div className="absolute inset-0 bg-linear-to-tr from-transparent via-white/5 to-white/10 pointer-events-none" />
          </motion.div>

          {/* Floating badge over display photo */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.65 }}
            className="absolute -bottom-4 -right-2 sm:-right-4 bg-white p-3.5 rounded-2xl shadow-xl border border-pink-100/30 text-center max-w-[130px] sm:max-w-[150px] animate-float-medium flex flex-col"
          >
            <span className="text-xl sm:text-2xl font-bold text-primary tracking-tight">100%</span>
            <span className="text-[10px] sm:text-xs font-bold text-chocolate/85">Натуральные ягоды и сливки</span>
          </motion.div>
        </div>

      </div>
    </section>
  );
}
