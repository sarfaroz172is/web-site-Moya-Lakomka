import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "motion/react";
import { BookOpen, Star, Sparkles } from "lucide-react";

export function AboutMiniSection() {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.3 });

  // Custom states for counters
  const [dessertCount, setDessertCount] = useState(0);
  const [clientCount, setClientCount] = useState(0);
  const [yearsCount, setYearsCount] = useState(0);

  useEffect(() => {
    if (isInView) {
      // Animate desserts from 0 -> 100
      let dStart = 0;
      const dEnd = 100;
      const dTimer = setInterval(() => {
        dStart += 4;
        if (dStart >= dEnd) {
          setDessertCount(dEnd);
          clearInterval(dTimer);
        } else {
          setDessertCount(dStart);
        }
      }, 35);

      // Animate customers from 0 -> 460
      let cStart = 0;
      const cEnd = 460;
      const cTimer = setInterval(() => {
        cStart += 10;
        if (cStart >= cEnd) {
          setClientCount(cEnd);
          clearInterval(cTimer);
        } else {
          setClientCount(cStart);
        }
      }, 20);

      // Animate years from 0 -> 3
      let yStart = 0;
      const yEnd = 3;
      const yTimer = setInterval(() => {
        yStart += 1;
        if (yStart >= yEnd) {
          setYearsCount(yEnd);
          clearInterval(yTimer);
        } else {
          setYearsCount(yStart);
        }
      }, 150);

      return () => {
        clearInterval(dTimer);
        clearInterval(cTimer);
        clearInterval(yTimer);
      };
    }
  }, [isInView]);

  return (
    <section ref={containerRef} className="py-20 bg-cream/30 gap-12 max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 items-center w-full overflow-hidden">
      
      {/* Left visual columns (Photos montage) */}
      <div className="lg:col-span-5 relative flex justify-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55, type: "spring" }}
          className="relative w-80 h-96 rounded-3xl overflow-hidden shadow-lg border-4 border-white"
        >
          <img
            src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&auto=format&fit=crop&q=60"
            alt="Выпечка с любовью в Моей Лакомке"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-primary/20 pointer-events-none" />
        </motion.div>

        {/* Small secondary overlay photo floating */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, delay: 0.2 }}
          className="absolute bottom-[-20px] right-[-10px] sm:right-6 bg-white p-2.5 rounded-2xl shadow-2xl border border-pink-100/30 max-w-[150px] sm:max-w-[170px]"
        >
          <img
            src="https://images.unsplash.com/photo-1517433456452-f9633a875f6f?w=400&auto=format&fit=crop&q=60"
            alt="Наши ягоды"
            referrerPolicy="no-referrer"
            className="w-full h-24 object-cover rounded-xl"
          />
          <span className="text-[10px] font-bold text-chocolate/80 text-center block mt-2">
            Свежие лесные ягоды
          </span>
        </motion.div>
      </div>

      {/* Right Column, detailed historical about and responsive stats count */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        
        <div className="flex items-center gap-1.5 text-primary text-xs font-bold uppercase tracking-wider">
          <BookOpen className="w-4 h-4" />
          <span>Коротко о нашей душе</span>
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-chocolate leading-tight">
            Моя Лакомка — это больше, <br />
            <span className="text-primary">чем классическая кондитерская</span>
          </h2>
          <p className="font-sans text-sm sm:text-base text-chocolate/85 leading-relaxed">
            Мы — небольшая семейная кофейня в самом центре посёлка Игрим, где абсолютно каждый торт, капкейк или круассан создаётся вручную с невероятной заботой. Мы бережно храним секреты тех самых рецептов нашего советского детства — когда выпечка пахла настоящим молоком, а крем взбивался из свежих отборных коровьих сливок.
          </p>
          <p className="font-sans text-sm text-chocolate/75 leading-relaxed italic">
            «Для нас десерты — это не просто еда, это тёплые воспоминания, искренние улыбки родных людей и капелька волшебства в любой обычный день.»
          </p>
        </div>

        {/* Animated counting statistics */}
        <div className="grid grid-cols-3 gap-4 py-4 bg-white/60 p-5 rounded-3xl border border-pink-100/15">
          
          <div className="flex flex-col text-center">
            <span className="font-display font-black text-2xl sm:text-3.5xl text-primary tracking-tight">
              {dessertCount}+
            </span>
            <span className="font-sans text-[10px] sm:text-xs text-brown font-extrabold mt-1">
              Рецептов десертов
            </span>
          </div>

          <div className="flex flex-col text-center border-x border-chocolate/5">
            <span className="font-display font-black text-2xl sm:text-3.5xl text-caramel tracking-tight">
              {clientCount}+
            </span>
            <span className="font-sans text-[10px] sm:text-xs text-brown font-extrabold mt-1">
              Довольных гостей
            </span>
          </div>

          <div className="flex flex-col text-center">
            <span className="font-display font-black text-2xl sm:text-3.5xl text-chocolate tracking-tight">
              {yearsCount}+ года
            </span>
            <span className="font-sans text-[10px] sm:text-xs text-brown font-extrabold mt-1">
              Радуем Игрим
            </span>
          </div>

        </div>

        <div className="flex self-center lg:self-start mt-2">
          <Link
            to="/about"
            className="px-6 py-3 bg-chocolate hover:bg-chocolate/90 hover:scale-105 active:scale-95 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
          >
            <span>Наша полная история</span>
            <Sparkles className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </section>
  );
}
