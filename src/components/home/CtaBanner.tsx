import { Link } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";
import { motion } from "motion/react";

export function CtaBanner() {
  return (
    <section className="py-20 px-4 md:px-8 w-full select-none relative z-10 overflow-hidden">
      <div className="max-w-6xl mx-auto rounded-3.5xl bg-chocolate text-cream relative overflow-hidden shadow-2xl p-8 sm:p-14 border border-chocolate/5 animate-float-medium">
        
        {/* Background Visual circular overlay shades */}
        <div className="absolute top-[-50px] right-[-50px] w-52 h-52 bg-primary/10 rounded-full blur-[40px] pointer-events-none" />
        <div className="absolute bottom-[-100px] left-[-30px] w-64 h-64 bg-caramel/10 rounded-full blur-[60px] pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-center justify-between gap-10 relative z-10 text-center lg:text-left">
          
          {/* Slogan details */}
          <div className="flex flex-col gap-4 max-w-2xl">
            <div className="self-center lg:self-start flex items-center gap-1.5 px-3 py-1 bg-white/5 rounded-full text-primary border border-white/10 text-[10px] font-black uppercase tracking-widest leading-none">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Создайте неповторимый шедевр</span>
            </div>
            
            <h2 className="font-display font-extrabold text-3xl sm:text-4.5xl text-white leading-tight">
              Закажите торт на ваш праздник по индивидуальному заказу
            </h2>
            
            <p className="font-sans text-xs sm:text-sm text-beige/80 leading-relaxed">
              Обсудите с Мариной дизайн, выберите начинку, форму и надпись. Только натуральные свежие ягоды, бельгийский шоколад и нежные фермерские сливки высокой жирности. Подарите незабываемые вкусовые моменты вашим близким.
            </p>
          </div>

          {/* Button Link */}
          <div className="shrink-0 w-full lg:w-auto">
            <Link
              to="/catalog?category=torty"
              className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-8 py-4.5 bg-caramel hover:bg-caramel/95 text-white font-extrabold text-sm rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all text-center cursor-pointer"
            >
              <span>Собрать торт</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>

      </div>
    </section>
  );
}
