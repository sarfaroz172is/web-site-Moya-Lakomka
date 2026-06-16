import { Link } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { Home } from "lucide-react";
import { motion } from "motion/react";

export function NotFoundPage() {
  return (
    <Layout>
      <div className="max-w-md mx-auto px-4 py-16 w-full flex-1 flex flex-col justify-center items-center select-none text-center gap-6">
        
        {/* Main 404 block card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="bg-white p-10 rounded-3.5xl border border-pink-100/10 shadow-lg flex flex-col items-center gap-5 relative overflow-hidden"
        >
          {/* Sparkles backdrop */}
          <div className="absolute top-[-30px] right-[-30px] w-24 h-24 bg-primary/5 rounded-full blur-xl" />

          {/* Typewriter bitten cake representation */}
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
            transition={{ repeat: Infinity, repeatDelay: 3, duration: 0.5 }}
            className="text-7xl filter drop-shadow-md cursor-default"
          >
            🍰💔
          </motion.div>

          <div className="flex flex-col items-center gap-1.5">
            <h1 className="font-display font-black text-6xl text-chocolate tracking-tight">404</h1>
            
            {/* Typewriter slogan visual text */}
            <h2 className="font-serif font-black text-base text-primary uppercase tracking-wider block mt-1">
              Ой, корж раскрошился!
            </h2>

            <p className="font-sans text-xs sm:text-sm text-chocolate/70 leading-relaxed max-w-xs mx-auto mt-2">
              Кажется, эту страницу кто-то полностью съел вместе со сладкими взбитыми сливками и свежими лесными ягодами!
            </p>
          </div>

          <Link
            to="/"
            className="w-full mt-2 py-4 bg-primary hover:bg-primary/95 text-cream hover:scale-105 active:scale-95 font-bold text-xs rounded-2xl shadow-lg shadow-pink-100/55 transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Вернуться на главную</span>
          </Link>

          <span className="text-[10px] text-brown/50">Кондитерская «Моя Лакомка» ❤️ пгт Игрим</span>
        </motion.div>

      </div>
    </Layout>
  );
}
