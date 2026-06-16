import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Gift, Award, HelpCircle, RefreshCw, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { useToastStore } from "../../store/toastStore";
import { formatPrice } from "../../utils/helpers";

interface LoyaltyProgressProps {
  realOrdersCount?: number;
}

export function LoyaltyProgress({ realOrdersCount }: LoyaltyProgressProps) {
  const { addToast } = useToastStore();
  const [ordersCount, setOrdersCount] = useState<number>(0);
  const [isGiftClaimed, setIsGiftClaimed] = useState<boolean>(false);
  const [showPromo, setShowPromo] = useState<boolean>(false);
  const [promoCode, setPromoCode] = useState<string>("");
  const [showConfirmReset, setShowConfirmReset] = useState<boolean>(false);

  // Sync real orders count when prop changes
  useEffect(() => {
    if (realOrdersCount !== undefined) {
      setOrdersCount(realOrdersCount);
      localStorage.setItem("lakomka_loyalty_count", String(realOrdersCount));
    }
  }, [realOrdersCount]);

  // Load state on mount
  useEffect(() => {
    const savedCount = localStorage.getItem("lakomka_loyalty_count");
    const savedClaimed = localStorage.getItem("lakomka_loyalty_claimed");
    const savedPromo = localStorage.getItem("lakomka_loyalty_promo");

    if (savedCount && realOrdersCount === undefined) setOrdersCount(Number(savedCount));
    if (savedClaimed === "true") setIsGiftClaimed(true);
    if (savedPromo) {
      setPromoCode(savedPromo);
      setShowPromo(true);
    }
  }, []);

  // Safe launcher for confetti explosion
  const triggerConfetti = () => {
    const duration = 2.5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      // Confetti burst from left and right corners
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  const handleClaimGift = () => {
    if (ordersCount < 3) return;
    
    // Generate lovely promo code
    const codes = ["SWEET-GIFT-100", "LAKOMKA-DIPLOM-15", "MARINA-SECRET-20", "GOLD-CAKE-FREE"];
    const chosen = codes[Math.floor(Math.random() * codes.length)];
    
    setPromoCode(chosen);
    setShowPromo(true);
    setIsGiftClaimed(true);
    
    localStorage.setItem("lakomka_loyalty_claimed", "true");
    localStorage.setItem("lakomka_loyalty_promo", chosen);

    triggerConfetti();
    addToast("Поздравляем! Ваш секретный промокод успешно сгенерирован 🎁🍰", "success");
  };

  const handleResetProgress = () => {
    if (!showConfirmReset) {
      setShowConfirmReset(true);
      addToast("Нажмите «Подтвердить» для сброса состояния подарка торта! 🎂", "info");
      setTimeout(() => setShowConfirmReset(false), 5000);
    } else {
      setShowConfirmReset(false);
      setIsGiftClaimed(false);
      setShowPromo(false);
      setPromoCode("");
      localStorage.removeItem("lakomka_loyalty_claimed");
      localStorage.removeItem("lakomka_loyalty_promo");
      addToast("Статус получения промокода сброшен! 🍰✨", "success");
    }
  };

  // Progress percentage for background gradient standard indicators
  const progressPercent = Math.min((ordersCount / 3) * 100, 100);

  return (
    <div className="bg-white p-6 md:p-8 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-6 relative overflow-hidden">
      
      {/* Decorative background sprinkles */}
      <div className="absolute top-2 right-2 opacity-15 pointer-events-none select-none text-3xl">
        🍬
      </div>
      <div className="absolute bottom-3 left-3 opacity-15 pointer-events-none select-none text-3xl">
        🍓
      </div>

      {/* Header and loyalty info */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-pink-101/5 pb-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-wider">
              Дипломный Wow-эффект
            </span>
            <div className="flex items-center text-amber-500 animate-pulse text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              <span>Геймификация Личного Кабинета</span>
            </div>
          </div>
          <h3 className="font-display font-extrabold text-chocolate text-lg md:text-xl flex items-center gap-2 mt-1">
            <Gift className="w-5.5 h-5.5 text-primary stroke-[2.25]" />
            <span>Собери Торт Марины</span>
          </h3>
          <p className="font-sans text-[11px] md:text-xs text-brown leading-relaxed max-w-xl">
            Каждый успешный заказ от 2000₽ добавляет аппетитный кондитерский слой вашему праздничному торту. Соберите его целиком и разблокируйте шикарный подарок-промокод!
          </p>
        </div>

        {/* Action triggers: Reset demonstration */}
        <button
          onClick={handleResetProgress}
          className={`p-2 rounded-xl transition-all flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase self-start md:self-center cursor-pointer ${
            showConfirmReset 
              ? "text-red-500 bg-red-50 animate-pulse font-bold" 
              : "text-chocolate/40 hover:text-primary hover:bg-pink-50/50"
          }`}
          title="Сбросить прогресс симуляции для повторной презентации на защите диплома"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${showConfirmReset ? 'animate-spin' : ''}`} />
          <span>{showConfirmReset ? "⚠️ Подтвердить сброс?" : "Сброс презентации"}</span>
        </button>
      </div>

      {/* Main interactive split block */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Left Side: Animated SVG Cake Builder (5 cols) */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-4 bg-cream/35 rounded-3xl border border-pink-100/10 min-h-[260px] relative">
          
          {/* Cake display stage */}
          <div className="w-full max-w-[200px] aspect-square flex items-center justify-center relative">
            <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_8px_16px_rgba(214,82,122,0.15)]">
              {/* Stand / Plate base */}
              <ellipse cx="100" cy="170" rx="80" ry="15" fill="#EAD5D5" />
              <ellipse cx="100" cy="166" rx="76" ry="12" fill="#F4E9E9" />
              
              {/* Layer Silhouette Guide (0 items) */}
              {ordersCount === 0 && (
                <g opacity="0.3" stroke="#D4527A" strokeWidth="2" strokeDasharray="3 3" fill="none">
                  {/* Layer 1 */}
                  <rect x="45" y="115" width="110" height="40" rx="6" />
                  {/* Layer 2 */}
                  <rect x="55" y="75" width="90" height="35" rx="6" />
                  {/* Cherry topper silhouette */}
                  <circle cx="100" cy="45" r="10" />
                  <path d="M100,35 Q115,15 125,20" />
                </g>
              )}

              {/* Step 1: Bottom Biscuit (Sponge cake layer) */}
              {ordersCount >= 1 && (
                <motion.g
                  initial={{ scaleY: 0, originY: 1, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 100, damping: 10 }}
                >
                  {/* Biscuit Cake Body (Tasty chocolate or strawberry biscuit) */}
                  <rect x="45" y="115" width="110" height="40" rx="8" fill="#8B5A2B" />
                  {/* Cream Biscuit Center Filling stripe */}
                  <rect x="45" y="132" width="110" height="8" fill="#FFF0F5" />
                  {/* Bottom crust glaze styling */}
                  <path d="M45,150 Q100,160 155,150 L155,155 L45,155 Z" fill="#65350F" opacity="0.2" />
                </motion.g>
              )}

              {/* Step 2: Middle Cream Layer with drippings */}
              {ordersCount >= 2 && (
                <motion.g
                  initial={{ y: -50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 120, damping: 9, delay: 0.15 }}
                >
                  {/* Cream Base Layer */}
                  <rect x="55" y="75" width="90" height="35" rx="6" fill="#F5FFFA" stroke="#FCE4EC" strokeWidth="1" />
                  {/* Sweet Pink frosting drippings */}
                  <path d="M55,90 Q65,100 70,90 Q75,100 80,90 Q85,100 95,95 Q105,105 110,95 Q115,100 120,90 Q125,100 135,92 Q145,100 145,90 L145,75 L55,75 Z" fill="#D4527A" />
                  {/* Strawberry sprinkles */}
                  <circle cx="70" cy="85" r="2.5" fill="#FFC0CB" />
                  <circle cx="95" cy="82" r="2.5" fill="#FFE4E1" />
                  <circle cx="125" cy="86" r="2.5" fill="#FFC0CB" />
                </motion.g>
              )}

              {/* Step 3: Top Cream Swirls, Glistening Cherry & Sparkle */}
              {ordersCount >= 3 && (
                <motion.g
                  initial={{ scale: 0, rotate: -45, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 150, damping: 8, delay: 0.3 }}
                >
                  {/* Frosting Crown swirls */}
                  <path d="M70,75 C70,68 80,65 85,75 C85,68 95,62 100,75 C100,68 110,65 115,75 C115,68 125,65 130,75 Z" fill="#FFFFFF" />
                  
                  {/* Glowing glistening Red Cherry on top */}
                  <circle cx="100" cy="50" r="12" fill="#D2143A" />
                  {/* Cherry Stem */}
                  <path d="M100,38 Q115,15 125,18" fill="none" stroke="#4A2F13" strokeWidth="2.5" strokeLinecap="round" />
                  {/* Glisten highlight accent */}
                  <circle cx="96" cy="46" r="3.5" fill="#FFFFFF" opacity="0.8" />
                </motion.g>
              )}
            </svg>

            {/* Sparkle effects on completion */}
            {ordersCount >= 3 && (
              <motion.div
                animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
                transition={{ repeat: Infinity, duration: 4 }}
                className="absolute inset-0 border border-primary/20 pointer-events-none rounded-full flex items-center justify-center"
              >
                <div className="absolute top-2 left-6 text-xl">✨</div>
                <div className="absolute bottom-6 right-4 text-xl">⭐</div>
              </motion.div>
            )}
          </div>

          {/* Current action level explanation badge */}
          <div className="mt-2 text-center">
            <span className="font-display font-black text-xs text-chocolate tracking-tight">
              {ordersCount === 0 && "🍬 Посуда пустует... "}
              {ordersCount === 1 && "🎂 Слой 1: Нежный корж"}
              {ordersCount === 2 && "🍓 Слой 2: Ягодный суфле"}
              {ordersCount >= 3 && "🍒 Слой 3: Вишенка и декор!"}
            </span>
            <div className="text-[10px] text-brown font-semibold mt-0.5">
              Собрано: {ordersCount} из 3 заветных этапов
            </div>
          </div>
        </div>

        {/* Right Side: Step logs, Simulation controller and Gifts unveiling (7 cols) */}
        <div className="md:col-span-7 flex flex-col gap-4">
          
          {/* Progress bar info layout */}
          <div className="flex flex-col gap-1.5 font-sans">
            <div className="flex justify-between items-center text-xs font-bold text-chocolate">
              <span>Сборка торта</span>
              <span className="text-primary font-mono">{progressPercent.toFixed(0)}%</span>
            </div>
            
            {/* Standard progress track */}
            <div className="w-full h-3 bg-pink-50 rounded-full overflow-hidden border border-pink-100/10">
              <motion.div
                className="h-full bg-linear-to-r from-primary to-caramel"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Checklist timeline */}
          <div className="flex flex-col gap-2 bg-cream/15 p-3 rounded-2xl border border-pink-101/5">
            <div className="text-[10px] font-black text-chocolate/50 uppercase tracking-wider mb-1">
              Регистрационные кулинарные шаги в Игриме:
            </div>

            {/* Step 1 label */}
            <div className="flex items-center gap-2.5">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${ordersCount >= 1 ? "bg-primary text-white" : "bg-white text-chocolate/30 border border-pink-100"}`}>
                {ordersCount >= 1 ? "✓" : "1"}
              </div>
              <span className={`text-xs ${ordersCount >= 1 ? "text-chocolate font-bold" : "text-chocolate/40 font-semibold"}`}>
                Первый заказ (от 2000₽) — Бисквитная основа
              </span>
            </div>

            {/* Step 2 label */}
            <div className="flex items-center gap-2.5">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${ordersCount >= 2 ? "bg-primary text-white" : "bg-white text-chocolate/30 border border-pink-100"}`}>
                {ordersCount >= 2 ? "✓" : "2"}
              </div>
              <span className={`text-xs ${ordersCount >= 2 ? "text-chocolate font-bold" : "text-chocolate/40 font-semibold"}`}>
                Второй заказ (от 2000₽) — Слой сливочного крема
              </span>
            </div>

            {/* Step 3 label */}
            <div className="flex items-center gap-2.5">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${ordersCount >= 3 ? "bg-primary text-white" : "bg-white text-chocolate/30 border border-pink-100"}`}>
                {ordersCount >= 3 ? "✓" : "3"}
              </div>
              <span className={`text-xs ${ordersCount >= 3 ? "text-chocolate font-bold" : "text-chocolate/40 font-semibold"}`}>
                Третий заказ (от 2000₽) — Топпинг, вишенка и упаковка
              </span>
            </div>
          </div>

          {/* Interactive controls and state logic */}
          <div className="flex flex-col gap-3">
            {ordersCount < 3 ? (
              <div className="flex flex-col gap-2.5 bg-pink-50/35 p-4 rounded-2xl border border-pink-101/5">
                <p className="text-xs font-semibold text-chocolate text-left leading-relaxed">
                  🧁 <strong>Как собрать торт Марины:</strong> Для добавления слоёв просто совершайте заказы на сумму от 2000₽ каждый. Когда вы совершите 3 таких заказа, вы сможете открыть заветный секретный промокод! 🌸🎁
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-[11px] font-bold text-chocolate">
                    У вас оформлено заказов выше 2000₽: <span className="text-primary font-black font-mono">{ordersCount}</span> из 3
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                <AnimatePresence mode="wait">
                  {!showPromo ? (
                    <motion.button
                      key="claim-btn"
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: [1, 1.05, 1], opacity: 1 }}
                      transition={{ scale: { repeat: Infinity, duration: 1.5 }, opacity: { duration: 0.3 } }}
                      onClick={handleClaimGift}
                      className="w-full py-4 bg-linear-to-r from-primary to-amber-500 hover:to-amber-600 text-white text-xs font-black uppercase tracking-wider rounded-2xl cursor-pointer shadow-lg shadow-pink-100/70 flex items-center justify-center gap-2 border-2 border-white"
                    >
                      <Gift className="w-4 h-4 text-white animate-bounce" />
                      <span>Забрать сладкий подарок! 🍒🎁</span>
                    </motion.button>
                  ) : (
                    <motion.div
                      key="promo-unveiled"
                      initial={{ scale: 0.9, y: 15, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      transition={{ type: "spring", damping: 10 }}
                      className="bg-amber-50/80 border-2 border-dashed border-amber-500/50 p-5 rounded-2.5xl flex flex-col items-center gap-2 text-center shadow-lg relative"
                    >
                      {/* Decorative elements */}
                      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-500 text-white font-extrabold text-[9px] uppercase tracking-widest leading-none">
                        Ваш промокод
                      </span>

                      <span className="text-2xl mt-1.5 animate-bounce select-none">🎉🍰⭐</span>
                      
                      <div className="font-mono text-lg font-black text-amber-800 tracking-wider bg-white px-5 py-2 rounded-xl shadow-xs border border-amber-200 select-all my-1.5 uppercase cursor-copy" title="Нажмите, чтобы скопировать">
                        {promoCode}
                      </div>

                      <p className="text-xs font-semibold text-chocolate max-w-sm leading-relaxed">
                        Используйте этот код в корзине при оформлении следующего заказа Марине для получения <strong>скидки 15% на весь ассортимент</strong> или <strong>бесплатного набора трайфлов</strong>!
                      </p>

                      <div className="text-[10px] text-brown font-semibold leading-none mt-1">
                        Промокод успешно зафиксирован в вашем аккаунте.
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
