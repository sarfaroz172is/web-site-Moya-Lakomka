import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { Product } from "../types";
import { useCartStore } from "../store/cartStore";
import { useToastStore } from "../store/toastStore";
import { formatPrice } from "../utils/helpers";
import { Card } from "../components/ui/Card";
import { ChevronRight, ShoppingCart, Minus, Plus, Calendar, ArrowLeft, Send, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { getProxiedImageUrl } from "../lib/config";

import { supabase } from "../lib/supabase";
import { db } from "../lib/db";

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { addToast } = useToastStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    async function loadProductDetail() {
      try {
        setLoading(true);
        // Load all products using the robust fallback mechanism
        const allProds = await db.getProducts();
        if (!allProds || allProds.length === 0) return;

        const current = allProds.find((p) => p.id === id);
        if (!current) {
          // If not found, navigate to 404/catalog
          addToast("Товар не найден", "error");
          navigate("/catalog");
          return;
        }

        setProduct(current);
        setQuantity(1);

        // Filter similar items under same category (excluding current)
        const similar = allProds
          .filter((p) => p && p.categoryId === current.categoryId && p.id !== current.id)
          .slice(0, 4);
        setSimilarProducts(similar);

      } catch (err) {
        console.error("Error loading product detail:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProductDetail();
  }, [id]);

  const handleIncrement = () => setQuantity((q) => q + 1);
  const handleDecrement = () => setQuantity((q) => (q > 1 ? q - 1 : 1));

  const handleAddToCart = () => {
    if (!product || !product.isAvailable) return;
    addItem(product, quantity);
    addToast(`«${product.name}» (${quantity} шт.) добавлен в корзину!`, "success");
  };

  const handleShareTelegram = () => {
    const url = window.location.href;
    const text = `Посмотри, какую вкуснятину я нашел в кондитерской «Моя Лакомка» в Игриме: ${product?.name}! Хочу заказать! 😍`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleShareVK = () => {
    const url = window.location.href;
    const text = `Кондитерская «Моя Лакомка» — ${product?.name} 🍰`;
    window.open(`https://vk.com/share.php?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`, "_blank");
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 text-center text-brown flex flex-col items-center gap-2">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span>Замешиваем тесто для детального просмотра...</span>
        </div>
      </Layout>
    );
  }

  if (!product) return null;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-10">
        
        {/* Navigation Breadcrumbs helper */}
        <div className="flex items-center gap-1.5 text-xs text-chocolate/50 font-bold self-start bg-white px-4 py-2 rounded-full border border-pink-100/10 shadow-3xs">
          <Link to="/" className="hover:text-primary transition-colors">Главная</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-chocolate/20" />
          <Link to="/catalog" className="hover:text-primary transition-colors">Каталог</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-chocolate/20" />
          <span className="text-chocolate truncate max-w-[150px]">{product.name}</span>
        </div>

        {/* Back Link Button */}
        <Link to="/catalog" className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-chocolate/60 hover:text-primary transition-colors self-start -mt-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Вернуться в каталог</span>
        </Link>

        {/* Detail Showcase Container Split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          
          {/* Left Grid: Big Image Show (5/12 Column) */}
          <div className="md:col-span-5 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="aspect-square w-full rounded-3.5xl overflow-hidden shadow-md border-4 border-white bg-cream relative group"
            >
              <img
                src={getProxiedImageUrl(product.imageUrl)}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-chocolate/10 via-transparent to-transparent pointer-events-none" />
            </motion.div>

            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5">
              {product.isHit && (
                <span className="px-3.5 py-1.5 rounded-full bg-caramel text-white text-[10px] font-black uppercase tracking-widest shadow-md">
                  🔥 Любимое гостей
                </span>
              )}
              {product.isNew && (
                <span className="px-3.5 py-1.5 rounded-full bg-primary text-white text-[10px] font-black uppercase tracking-widest shadow-md">
                  ✨ Новая рецептура
                </span>
              )}
            </div>
          </div>

          {/* Right Grid: Descriptions Column (7/12 Column) */}
          <div className="md:col-span-7 flex flex-col gap-6 bg-white p-6 sm:p-8 rounded-3.5xl shadow-sm border border-pink-100/10">
            
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-black uppercase tracking-widest text-primary">Вес/Объем десерта: {product.weightText || "1 шт."}</span>
              <h1 className="font-display font-black text-2xl sm:text-3.5xl text-chocolate leading-tight">
                {product.name}
              </h1>
            </div>

            <div className="font-display font-black text-2xl sm:text-3xl text-chocolate flex items-center gap-1">
              <span>{formatPrice(product.price)}</span>
              {product.weightGrams && <span className="text-xs text-chocolate/50 font-sans font-medium">({product.weightGrams}г)</span>}
            </div>

            <div className="border-t border-pink-100/10 pt-4 flex flex-col gap-1.5">
              <span className="font-display font-bold text-sm text-chocolate">Вкусное описание</span>
              <p className="font-sans text-xs sm:text-sm text-chocolate/80 leading-relaxed">
                {product.description}
              </p>
            </div>

            {product.ingredients && (
              <div className="border-t border-pink-100/10 pt-4 flex flex-col gap-1.5">
                <span className="font-display font-bold text-sm text-chocolate">Натуральный состав по ГОСТу</span>
                <p className="font-sans text-xs text-chocolate/70 leading-relaxed bg-cream/40 p-3.5 rounded-2xl border border-pink-100/5">
                  {product.ingredients}
                </p>
              </div>
            )}

            {/* Ordering Controls & Quantity selector Column */}
            <div className="border-t border-pink-100/10 pt-5 mt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs text-chocolate/70 mr-1 shrink-0">Выбрать кол-во:</span>
                <div className="flex items-center bg-cream/60 border border-pink-100/10 p-1.5 rounded-2xl">
                  <button
                    onClick={handleDecrement}
                    className="p-1.5 rounded-xl bg-white hover:bg-pink-100/20 text-chocolate transition-colors font-extrabold active:scale-95 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                  <span className="min-w-[40px] text-center font-mono font-bold text-sm text-chocolate">
                    {quantity}
                  </span>
                  <button
                    onClick={handleIncrement}
                    className="p-1.5 rounded-xl bg-white hover:bg-pink-100/20 text-chocolate transition-colors font-extrabold active:scale-95 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </div>
              </div>

              <div className="flex-1 flex items-stretch">
                <button
                  onClick={handleAddToCart}
                  disabled={!product.isAvailable}
                  className={`w-full py-4 rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    product.isAvailable
                      ? "bg-primary text-white hover:bg-primary/95 active:scale-95"
                      : "bg-chocolate/10 text-chocolate/40 cursor-not-allowed"
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{product.isAvailable ? "Добавить в корзину" : "Нет в наличии"}</span>
                </button>
              </div>

            </div>

            {/* Sharing buttons */}
            <div className="border-t border-pink-100/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-chocolate/60">
              <span className="font-serif italic text-chocolate/70">Поделиться десертом из Игрима в соцсетях:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleShareTelegram}
                  className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-800 rounded-xl hover:bg-blue-100 transition-colors cursor-pointer font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram</span>
                </button>
                <button
                  onClick={handleShareVK}
                  className="flex items-center gap-1.5 px-3 py-2 bg-sky-50 text-sky-800 rounded-xl hover:bg-sky-100 transition-colors cursor-pointer font-bold"
                >
                  <span className="font-black text-[10px]">ВК</span>
                  <span>ВКонтакте</span>
                </button>
              </div>
            </div>

          </div>

        </div>

        {/* Similar Products Column (4 cards) */}
        {similarProducts.length > 0 && (
          <div className="flex flex-col gap-6 border-t border-pink-101/10 pt-10">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-chocolate">
                Вам также может понравиться
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarProducts.map((prod) => (
                <Card key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
