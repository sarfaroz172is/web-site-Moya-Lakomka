import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { useCartStore } from "../store/cartStore";
import { useToastStore } from "../store/toastStore";
import { formatPrice } from "../utils/helpers";
import { Trash2, Minus, Plus, ArrowRight, Tag, Percent, ShoppingBag } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { getProxiedImageUrl } from "../lib/config";

export function CartPage() {
  const {
    items,
    promoCode,
    discountPercentage,
    updateQuantity,
    removeItem,
    applyPromo,
    subtotal,
    totalWithDiscount,
    clearCart,
  } = useCartStore();

  const { addToast } = useToastStore();
  const [promoInput, setPromoInput] = useState("");

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;

    const success = applyPromo(promoInput);
    if (success) {
      addToast(`Промокод «${promoInput.toUpperCase()}» успешно применен! Скидка ${discountPercentage + 15}%! ✨`, "success");
      setPromoInput("");
    } else {
      addToast("Неверный или просроченный промокод", "error");
    }
  };

  const handlesQuantityChange = (pId: string, currentVal: number, step: number) => {
    const newVal = currentVal + step;
    updateQuantity(pId, newVal);
  };

  const handleRemove = (pId: string, name: string) => {
    removeItem(pId);
    addToast(`Угощение «${name}» удалено из заказа`, "info");
  };

  const sub = subtotal();
  const discountedTotal = totalWithDiscount();

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-6">
        
        {/* Title and stats Header */}
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <h1 className="font-display font-black text-3xl text-chocolate">Ваша сладкая корзина зазов</h1>
          <p className="font-sans text-xs text-brown">Готовится Мариной специально к вашему праздничному столу</p>
        </div>

        {items.length === 0 ? (
          
          /* Empty tray visually */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-14 rounded-3.5xl border border-pink-100/10 text-center flex flex-col items-center gap-5 my-10 max-w-md mx-auto relative overflow-hidden"
          >
            {/* Soft decorative background circles */}
            <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-full blur-xl" />

            <span className="text-6xl cursor-default animate-bounce duration-1000">🧁</span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-display font-bold text-chocolate text-xl">Ваша тарелка пуста!</h3>
              <p className="font-sans text-xs sm:text-sm text-chocolate/70 leading-relaxed max-w-xs mx-auto">
                Вы ещё не добавили ни одного десерта ручной работы в ваш праздничный лист заказа. Посетите наш каталог!
              </p>
            </div>
            <Link
              to="/catalog"
              className="px-6 py-3.5 bg-primary hover:bg-primary/95 text-white text-xs font-bold rounded-2xl shadow-md transition-all active:scale-95 flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Перейти в каталог кондитерской</span>
            </Link>
          </motion.div>

        ) : (
          
          /* Cart contents rows split */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
            
            {/* List Rows column (7/12) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              
              <div className="bg-white p-4 sm:p-5 rounded-3.5xl shadow-sm border border-pink-100/10 flex flex-col gap-4">
                
                <div className="flex justify-between items-center border-b border-pink-100/10 pb-3">
                  <span className="font-display font-bold text-base text-chocolate">
                    Товары в заказе ({items.length})
                  </span>
                  <button
                    onClick={() => {
                      clearCart();
                      addToast("Корзина полностью очищена", "info");
                    }}
                    className="text-[11px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-wider"
                  >
                    Очистить все
                  </button>
                </div>

                <div className="flex flex-col gap-4">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.div
                        key={item.product.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, x: -60, transition: { duration: 0.25 } }}
                        className="flex flex-col sm:flex-row items-center sm:items-stretch gap-4 bg-cream/35 p-4 rounded-3xl border border-pink-100/5 hover:border-pink-100/20 transition-all relative group"
                      >
                        
                        {/* Mini Image thumbnail */}
                        <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-cream border border-pink-100/10">
                          <img
                            src={getProxiedImageUrl(item.product.imageUrl)}
                            alt={item.product.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Title, weights, price */}
                        <div className="flex-1 flex flex-col justify-between text-center sm:text-left">
                          <div>
                            <Link
                              to={`/catalog/${item.product.id}`}
                              className="font-display font-extrabold text-sm sm:text-base text-chocolate hover:text-primary transition-colors line-clamp-1"
                            >
                              {item.product.name}
                            </Link>
                            <span className="text-[10px] sm:text-xs text-chocolate/50 font-semibold uppercase mt-0.5 block">
                              {item.product.weightText || "1 шт."} · {formatPrice(item.product.price)} / ед.
                            </span>
                          </div>

                          <div className="font-display font-extrabold text-sm sm:text-base text-chocolate mt-2 sm:mt-0">
                            Сумма: {formatPrice(item.product.price * item.quantity)}
                          </div>
                        </div>

                        {/* Quantity controls & Delete */}
                        <div className="flex items-center gap-3 sm:self-center">
                          <div className="flex items-center bg-white border border-pink-100/10 p-1.5 rounded-2xl shadow-3xs">
                            <button
                              onClick={() => handlesQuantityChange(item.product.id, item.quantity, -1)}
                              className="p-1 px-2 rounded-lg bg-cream/40 hover:bg-pink-100/20 text-chocolate transition-colors font-extrabold cursor-pointer"
                            >
                              <Minus className="w-3" />
                            </button>
                            <span className="min-w-[30px] text-center font-mono font-bold text-xs text-chocolate">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handlesQuantityChange(item.product.id, item.quantity, 1)}
                              className="p-1 px-2 rounded-lg bg-cream/40 hover:bg-pink-100/20 text-chocolate transition-colors font-extrabold cursor-pointer"
                            >
                              <Plus className="w-3" />
                            </button>
                          </div>

                          <button
                            onClick={() => handleRemove(item.product.id, item.product.name)}
                            className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-500 transition-colors cursor-pointer active:scale-95"
                            title="Удалить"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

              </div>

            </div>

            {/* Calculations Summary side Card column (4/12) */}
            <aside className="lg:col-span-4 flex flex-col gap-6">
              
              {/* Promo input code block card */}
              <div className="bg-white p-5 rounded-3.5xl shadow-sm border border-pink-100/10 flex flex-col gap-3">
                <span className="font-display font-bold text-sm text-chocolate flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-primary" />
                  <span>Промокод на скидку 15%</span>
                </span>
                
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Пример: DETSTVO"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    className="flex-1 px-3.5 py-3 text-xs font-bold uppercase rounded-xl border border-pink-100/15 focus:outline-hidden focus:border-primary bg-cream/20 text-chocolate placeholder-chocolate/35"
                  />
                  <button
                    type="submit"
                    className="px-4 py-3 bg-chocolate hover:bg-chocolate/90 text-cream text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
                  >
                    Ввод
                  </button>
                </form>

                {promoCode ? (
                  <div className="p-3 bg-emerald-50 rounded-xl text-emerald-800 text-[11px] font-bold flex items-center gap-2 border border-emerald-100 animate-pulse">
                    <Percent className="w-3.5 h-3.5" />
                    <span>Промокод {promoCode} активен (-{discountPercentage}%)!</span>
                  </div>
                ) : (
                  <span className="text-[10px] text-brown/70 font-semibold leading-relaxed">
                    Введите промокод <span className="font-bold underline text-primary">DETSTVO</span> для скидки ко дню рождения!
                  </span>
                )}
              </div>

              {/* Totals computation Card */}
              <div className="bg-white p-6 rounded-3.5xl shadow-sm border border-pink-100/10 flex flex-col gap-4">
                
                <h3 className="font-display font-bold text-base text-chocolate pb-3 border-b border-pink-100/10">
                  Детализация заказа
                </h3>

                <div className="flex flex-col gap-3.5 text-xs text-chocolate/80">
                  
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-chocolate/70">Стоимость сладостей:</span>
                    <span className="font-bold font-mono">{formatPrice(sub)}</span>
                  </div>

                  {discountPercentage > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 font-bold">
                      <span className="flex items-center gap-1">
                        Скидка по промокоду ({discountPercentage}%):
                      </span>
                      <span className="font-mono">-{formatPrice(sub - discountedTotal)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-pink-100/5 pt-3">
                    <span className="font-semibold text-chocolate/70">Адрес доставки Игрим:</span>
                    <span className="font-bold text-caramel">Доставка / Самовывоз</span>
                  </div>

                  <div className="border-t border-dashed border-chocolate/5 my-1" />

                  <div className="flex items-center justify-between font-display font-black text-lg text-chocolate pt-2">
                    <span>Итого к оплате:</span>
                    <span className="text-primary font-mono text-xl">{formatPrice(discountedTotal)}</span>
                  </div>

                </div>

                <Link
                  to="/checkout"
                  className="w-full py-4.5 bg-primary hover:bg-primary/95 text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-100 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 text-center mt-3"
                >
                  <span>Перейти к оформлению</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/catalog"
                  className="text-center text-xs font-black uppercase text-chocolate/50 hover:text-primary transition-colors hover:underline mt-1 block"
                >
                  Продолжить покупки
                </Link>

              </div>

            </aside>

          </div>

        )}

      </div>
    </Layout>
  );
}
