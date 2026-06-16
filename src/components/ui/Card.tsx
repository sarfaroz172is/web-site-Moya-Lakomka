import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Product } from "../../types";
import { useCartStore } from "../../store/cartStore";
import { useToastStore } from "../../store/toastStore";
import { formatPrice } from "../../utils/helpers";
import { ShoppingCart, Heart, Activity } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { getProxiedImageUrl } from "../../lib/config";

interface CardProps {
  product: Product;
  key?: any;
}

interface Particle {
  id: number;
  col: string;
  x: number;
  y: number;
  s: number;
}

export function Card({ product }: CardProps) {
  const { addItem } = useCartStore();
  const { addToast } = useToastStore();
  const [isFavorite, setIsFavorite] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

  // Floating addition to cart trigger
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); // prevent navigation if clicked on card wrapper link
    e.stopPropagation();

    if (!product.isAvailable) return;

    // Dispatch the custom event carrying coordinates and image URL for the premium "Fly to Cart" effect
    const rect = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("gourmet-fly-to-cart", {
        detail: {
          startX: rect.left + rect.width / 2,
          startY: rect.top + rect.height / 2,
          image: product.imageUrl,
        },
      })
    );

    // Trigger sweet confetti micro-explosion outward radially
    const colors = ["#D4527A", "#FFC0CB", "#FFD700", "#98FB98", "#87CEFA", "#D8BFD8", "#F2A7B5"];
    const burst = Array.from({ length: 14 }).map((_, i) => {
      const angle = (i / 13) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const velocity = 35 + Math.random() * 55;
      const x = Math.cos(angle) * velocity;
      const y = Math.sin(angle) * velocity - 15;
      const s = 6 + Math.random() * 8;
      const col = colors[Math.floor(Math.random() * colors.length)];
      return { id: Math.random() + i + Date.now(), col, x, y, s };
    });
    setParticles(burst);
    setTimeout(() => setParticles([]), 800);

    addItem(product, 1);
    addToast(`«${product.name}» успешно добавлен в корзину!`, "success");
  };

  const toggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(!isFavorite);
    addToast(
      isFavorite
        ? `«${product.name}» удален из избранного`
        : `«${product.name}» добавлен в список желаний!`,
      "info"
    );
  };

  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl border border-pink-100/10 flex flex-col relative h-full group"
    >
      {/* Favorite Heart Trigger */}
      <button
        onClick={toggleFavorite}
        className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/85 hover:bg-white text-chocolate/70 hover:text-rose-500 shadow-md backdrop-blur-xs transition-all active:scale-90"
      >
        <Heart
          className={`w-4 h-4 transition-transform duration-300 ${
            isFavorite ? "fill-rose-500 stroke-rose-500 scale-120" : ""
          }`}
        />
      </button>

      {/* Badges Layout overlay */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 pointer-events-none select-none">
        {product.isHit && (
          <span className="px-3 py-1 rounded-full bg-caramel text-white text-[10px] font-black uppercase tracking-widest shadow-md pulse-badge">
            🔥 Хит
          </span>
        )}
        {product.isNew && (
          <span className="px-3 py-1 rounded-full bg-primary text-white text-[10px] font-black uppercase tracking-widest shadow-md pulse-badge">
            ✨ Новинка
          </span>
        )}
        {!product.isAvailable && (
          <span className="px-3 py-1 rounded-full bg-chocolate/40 text-cream text-[10px] font-black uppercase tracking-widest shadow-md">
            Нет в наличии
          </span>
        )}
      </div>

      {/* Main card navigation wrapper */}
      <Link to={`/catalog/${product.id}`} className="flex flex-col flex-1">
        
        {/* Gourmet Image cover */}
        <div className="aspect-[4/3] w-full bg-cream relative overflow-hidden">
          <img
            src={getProxiedImageUrl(product.imageUrl)}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=600";
            }}
          />
          {/* Subtle vignette shade */}
          <div className="absolute inset-0 bg-linear-to-t from-chocolate/10 to-transparent pointer-events-none" />
        </div>

        {/* Card Metadata Description */}
        <div className="p-5 flex flex-col flex-1 gap-2">
          
          <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wider uppercase text-brown">
            <span>Раздел кондитерской</span>
            {product.weightGrams ? (
              <span>{product.weightGrams} г</span>
            ) : product.weightText ? (
              <span>{product.weightText}</span>
            ) : null}
          </div>

          <h3 className="font-display font-bold text-lg text-chocolate line-clamp-1 group-hover:text-primary transition-colors">
            {product.name}
          </h3>

          <p className="font-sans text-xs text-chocolate/70 line-clamp-2 leading-relaxed flex-1">
            {product.description}
          </p>

          <div className="flex items-center justify-between pt-3 border-t border-pink-100/10 mt-auto">
            <span className="font-display font-extrabold text-xl text-chocolate">
              {formatPrice(product.price)}
            </span>

            {/* Click mechanism to buy */}
            <motion.button
              onClick={handleAddToCart}
              disabled={!product.isAvailable}
              whileTap={product.isAvailable ? { scale: 0.95 } : undefined}
              className={`relative overflow-visible flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs shadow-sm transition-all cursor-pointer ${
                product.isAvailable
                  ? "bg-primary hover:bg-primary/95 text-white shadow-pink-100/50"
                  : "bg-chocolate/10 text-chocolate/40 cursor-not-allowed"
              }`}
            >
              {/* Confetti Explosion Burst */}
              <AnimatePresence>
                {particles.map((p) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                    animate={{
                      opacity: 0,
                      scale: 0.2,
                      x: p.x,
                      y: p.y,
                      rotate: Math.random() * 320,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                    className="absolute pointer-events-none rounded-full z-30"
                    style={{
                      backgroundColor: p.col,
                      width: p.s,
                      height: p.s,
                      left: "50%",
                      top: "50%",
                      marginLeft: -p.s / 2,
                      marginTop: -p.s / 2,
                    }}
                  />
                ))}
              </AnimatePresence>
              <ShoppingCart className="w-4 h-4" />
              <span>Купить</span>
            </motion.button>
          </div>

        </div>
      </Link>
    </motion.div>
  );
}
