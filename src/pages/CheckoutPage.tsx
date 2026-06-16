/*
SUPABASE SQL SCHEMA FOR ORDERS TABLE:

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_type TEXT NOT NULL, -- 'pickup' or 'courier'
  delivery_address TEXT,
  cake_inscription TEXT,
  items JSONB NOT NULL,
  total_price NUMERIC NOT NULL,
  total_amount NUMERIC, -- backwards compatibility
  promo_code TEXT,
  payment_status TEXT DEFAULT 'pending_confirmation',
  payment_comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  status TEXT DEFAULT 'new' NOT NULL, -- 'new', 'cooking', 'delivering', 'done', 'cancelled'
  customer_email TEXT,
  delivery_date TIMESTAMP WITH TIME ZONE,
  payment_method TEXT DEFAULT 'online',
  comment TEXT,
  updated_at TIMESTAMP WITH TIME ZONE
);

-- ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow anonymous inserts" ON orders FOR INSERT TO anon WITH CHECK (true);
-- OR: ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
*/

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { useCartStore } from "../store/cartStore";
import { useAuthStore } from "../store/authStore";
import { useToastStore } from "../store/toastStore";
import { formatPrice } from "../utils/helpers";
import { Check, ClipboardList, MapPin, CreditCard, ChevronRight, ShoppingBag, Send } from "lucide-react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";

import { supabase } from "../lib/supabase";
import { db } from "../lib/db";
import { ADMIN_CARD, ADMIN_PHONE, ADMIN_NAME } from "../config/paymentConfig";

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, promoCode, discountPercentage, totalWithDiscount, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();

  // Screen Stages: "form" | "success"
  const [stage, setStage] = useState<"form" | "success">("form");
  const [createdOrder, setCreatedOrder] = useState<any | null>(null);

  // Form Fields (Step 1 validations)
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [deliveryType, setDeliveryType] = useState<"pickup" | "courier">("pickup");
  const [address, setAddress] = useState("");
  const [customText, setCustomText] = useState(""); // text on first cake
  const [paymentComment, setPaymentComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Error validations
  const [errorName, setErrorName] = useState("");
  const [errorPhone, setErrorPhone] = useState("");
  const [errorAddress, setErrorAddress] = useState("");
  const [errorPayment, setErrorPayment] = useState("");
  const [checkoutError, setCheckoutError] = useState<any | null>(null);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    let invalid = false;
    setErrorName("");
    setErrorPhone("");
    setErrorAddress("");
    setErrorPayment("");
    setCheckoutError(null);

    // • customer_name: required, min 2 chars
    if (!fullName.trim()) {
      setErrorName("Пожалуйста, заполните ФИО получателя");
      invalid = true;
    } else if (fullName.trim().length < 2) {
      setErrorName("Имя должно содержать не менее 2 символов");
      invalid = true;
    }

    // • customer_phone: required, must be valid Russian phone (+7XXXXXXXXXX or 8XXXXXXXXXX)
    const normalizedPhone = phone.trim().replace(/[\s\(\)\-]/g, "");
    const isRussianPhone = /^(?:\+7|8)\d{10}$/.test(normalizedPhone);
    if (!phone.trim()) {
      setErrorPhone("Укажите мобильный для подтверждения заказа");
      invalid = true;
    } else if (!isRussianPhone) {
      setErrorPhone("Введите корректный российский номер (например, +79XXXXXXXXX или 8XXXXXXXXXX)");
      invalid = true;
    }

    // • delivery_address: required ONLY if delivery_type === 'courier'
    if (deliveryType === "courier" && !address.trim()) {
      setErrorAddress("Укажите адрес доставки для курьера");
      invalid = true;
    }

    // • payment_comment: required, min 4 chars
    if (!paymentComment.trim()) {
      setErrorPayment("Пожалуйста, заполните подтверждение оплаты");
      invalid = true;
    } else if (paymentComment.trim().length < 4) {
      setErrorPayment("Комментарий об оплате должен содержать не менее 4 символов");
      invalid = true;
    }

    if (invalid) {
      addToast("Пожалуйста, заполните обязательные поля и исправьте ошибки", "error");
      
      // Scroll to the first invalid field
      setTimeout(() => {
        const firstErrorEl = document.querySelector(".invalid-field-error");
        if (firstErrorEl) {
          firstErrorEl.scrollIntoView({ behavior: "smooth", block: "center" });
          const inputOrTextarea = firstErrorEl.parentElement?.querySelector("input, textarea");
          if (inputOrTextarea) {
            (inputOrTextarea as HTMLElement).focus();
          }
        }
      }, 50);

      return;
    }

    try {
      setSubmitting(true);

      const cartItems = items.map((i) => ({
        productId: i.product.id,
        productName: i.product.name,
        productPrice: i.product.price,
        quantity: i.quantity,
      }));

      // STEP 2 — Save to local state and Supabase with db.saveOrder
      const newOrder = {
        customer_name: fullName,
        customer_phone: phone,
        customer_email: user?.email || "",
        delivery_type: deliveryType,
        delivery_address: deliveryType === 'courier' ? address : null,
        cake_inscription: customText.trim() ? customText : null,
        items: cartItems, // Save as actual array, db.saveOrder will serialize for DB
        total_price: totalWithDiscount(),
        promo_code: promoCode || null,
        payment_status: 'pending_confirmation',
        payment_comment: paymentComment,
        created_at: new Date().toISOString(),
        user_id: user ? user.id : null,
        status: "new"
      };

      const orderData = await db.saveOrder(newOrder);

      if (!orderData || !orderData.id) {
        throw new Error("Unable to create order data structure");
      }

      setCreatedOrder({
        id: orderData.id,
        items: typeof orderData.items === 'string' ? JSON.parse(orderData.items) : orderData.items,
        totalAmount: orderData.total_price || orderData.total_amount,
        customer_phone: phone,
      });

      // Clear all cart items
      clearCart();

      // Trigger high-frequent delicious confetti celebrate shower!
      setStage("success");
      confetti({
        particleCount: 160,
        spread: 90,
        origin: { y: 0.55 },
        colors: ["#D4527A", "#F2A7B5", "#E8A045", "#FFF8F0"],
      });

    } catch (err: any) {
      console.error('Supabase order error:', err);
      setCheckoutError(err);
      addToast(
        <div className="flex flex-col gap-1.5 text-left">
          <span className="font-semibold text-xs text-chocolate">Не удалось отправить заказ. Попробуйте еще раз.</span>
          <pre className="p-1 px-1.5 bg-stone-900 text-stone-100 rounded text-[9px] font-mono overflow-auto max-w-[280px] whitespace-pre-wrap select-all leading-normal">
            {`message: ${err?.message || 'unknown'}\ncode: ${err?.code || 'unknown'}`}
          </pre>
        </div>,
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const discountedTotal = totalWithDiscount();

  // If items represent empty basket, direct back to catalog
  if (items.length === 0 && stage === "form") {
    return (
      <Layout>
        <div className="max-w-md mx-auto py-24 text-center px-4 flex flex-col items-center gap-4">
          <span className="text-5xl">🧁</span>
          <h2 className="font-display font-bold text-chocolate text-xl">Ваша корзина пуста</h2>
          <Link
            to="/catalog"
            className="px-6 py-3 bg-primary text-white text-xs font-bold rounded-xl transition-all"
          >
            Смотреть каталог сладостей
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-6">
        
        {stage === "form" ? (
          
          /* Checkout Inputs Column */
          <div className="flex flex-col gap-8">
            
            <div className="border-b border-pink-100/10 pb-4 flex flex-col gap-1.5 text-center sm:text-left">
              <h1 className="font-display font-black text-3xl text-chocolate">Оформление вашего заказа</h1>
              <p className="font-sans text-xs text-brown font-semibold">
                Заполните вежливые реквизиты. Все заказы собираются свежими в день выдачи
              </p>
            </div>

            <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Core Forms side (7/12) */}
              <div className="lg:col-span-8 flex flex-col gap-6">

                {/* 1. Recipient credentials */}
                <div className="bg-white p-5 rounded-3.5xl border border-pink-101/5 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-2 border-b border-pink-100/10 pb-2.5">
                    <ClipboardList className="w-5 h-5 text-primary" />
                    <h3 className="font-display font-extrabold text-sm text-chocolate">1. Контакты получателя</h3>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-chocolate/80">Ваше имя и фамилия <strong className="text-rose-500">*</strong></label>
                      <input
                        type="text"
                        placeholder="Пример: Марина Петрова"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={`px-3.5 py-3 text-xs font-bold rounded-xl border ${
                          errorName ? "border-rose-400 focus:border-rose-500" : "border-pink-100/15 focus:border-primary"
                        } focus:outline-hidden bg-cream/25 text-chocolate placeholder-chocolate/35`}
                      />
                      {errorName && <span className="text-[10px] text-rose-500 font-bold invalid-field-error">{errorName}</span>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-chocolate/80">Номер телефона для подтверждения <strong className="text-rose-500">*</strong></label>
                      <input
                        type="tel"
                        placeholder="Пример: +7 (950) 123-4567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={`px-3.5 py-3 text-xs font-bold rounded-xl border ${
                          errorPhone ? "border-rose-400 focus:border-rose-500" : "border-pink-100/15 focus:border-primary"
                        } focus:outline-hidden bg-cream/25 text-chocolate placeholder-chocolate/35`}
                      />
                      {errorPhone && <span className="text-[10px] text-rose-500 font-bold invalid-field-error">{errorPhone}</span>}
                    </div>
                  </div>
                </div>

                {/* 2. Dispatch Methods */}
                <div className="bg-white p-5 rounded-3.5xl border border-pink-101/5 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-2 border-b border-pink-100/10 pb-2.5">
                    <MapPin className="w-5 h-5 text-primary" />
                    <h3 className="font-display font-extrabold text-sm text-chocolate">2. Способ доставки в Игриме</h3>
                  </div>
 
                  <div className="grid grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryType("pickup")}
                      className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                        deliveryType === "pickup"
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-pink-100/15 bg-cream/10 text-chocolate hover:bg-cream/40"
                      }`}
                    >
                      <span className="font-display font-extrabold text-sm block">Самовывоз</span>
                      <span className="text-[10px] text-brown mt-1 block">Ул. Кооперативная 48А</span>
                    </button>
 
                    <button
                      type="button"
                      onClick={() => setDeliveryType("courier")}
                      className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                        deliveryType === "courier"
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-pink-100/15 bg-cream/10 text-chocolate hover:bg-cream/40"
                      }`}
                    >
                      <span className="font-display font-extrabold text-sm block">Доставка курьером</span>
                      <span className="text-[10px] text-brown mt-1 block">По посёлку Игрим</span>
                    </button>
                  </div>
 
                  {deliveryType === "courier" && (
                    <div className="flex flex-col gap-1.5 mt-2">
                      <label className="text-xs font-bold text-chocolate/80">Улица, дом, квартира в Игриме <strong className="text-rose-500">*</strong></label>
                      <textarea
                        rows={2}
                        placeholder="Пример: ул. Ленина, д. 12, кв. 4"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className={`px-3.5 py-3 text-xs font-bold rounded-xl border ${
                          errorAddress ? "border-rose-400 focus:border-rose-500" : "border-pink-100/15 focus:border-primary"
                        } focus:outline-hidden bg-cream/25 text-chocolate placeholder-chocolate/35`}
                      />
                      {errorAddress && <span className="text-[10px] text-rose-500 font-bold invalid-field-error">{errorAddress}</span>}
                    </div>
                  )}

                  {/* Add customized cake texts greetings input */}
                  <div className="flex flex-col gap-1.5 mt-2">
                    <label className="text-xs font-bold text-chocolate/80">Текст надписи на кондитерском изделии (пожелания к декору)</label>
                    <textarea
                      rows={2}
                      placeholder="Пример: Напишите кремом шоколадного цвета 'С юбилеем, папочка!'"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      className="px-3.5 py-3 text-xs font-bold rounded-xl border border-pink-100/15 focus:outline-hidden focus:border-primary bg-cream/25 text-chocolate/90 placeholder-chocolate/35"
                    />
                    <span className="text-[10px] text-brown/60 leading-none">Кондитер Марина бесплатно сделает аккуратную подпись кремом или шоколадом!</span>
                  </div>
                </div>

                {/* 3. Оплата (предоплата) */}
                <div className="bg-white p-5 rounded-3.5xl border border-pink-101/5 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-2 border-b border-pink-100/10 pb-2.5">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <h3 className="font-display font-extrabold text-sm text-chocolate">3. Оплата (предоплата)</h3>
                  </div>

                  {/* Styled Info Block for requisites */}
                  <div className="p-4 rounded-2xl bg-cream/30 border border-pink-100/20 text-chocolate flex flex-col gap-2.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold flex items-center gap-1">💳 Карта:</span>
                      <span className="font-mono bg-white px-2 py-1 rounded-md border border-pink-100/10 shadow-3xs font-extrabold text-chocolate">{ADMIN_CARD}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold flex items-center gap-1 font-sans">📱 СБП:</span>
                      <span className="font-mono bg-white px-2 py-1 rounded-md border border-pink-100/10 shadow-3xs font-extrabold text-chocolate">{ADMIN_PHONE}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold flex items-center gap-1">👤 Получатель:</span>
                      <span className="font-extrabold text-primary">{ADMIN_NAME}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs border-t border-pink-100/10 pt-2.5 mt-0.5">
                      <span className="font-bold flex items-center gap-1">💰 Сумма к переводу:</span>
                      <span className="font-mono text-base font-black text-primary">{formatPrice(discountedTotal)}</span>
                    </div>
                  </div>

                  {/* Required textarea field for payment confirmation */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-chocolate/80">Подтверждение оплаты <strong className="text-rose-500">*</strong></label>
                    <textarea
                      rows={2}
                      placeholder="Введите последние 4 цифры карты или комментарий к переводу"
                      value={paymentComment}
                      onChange={(e) => setPaymentComment(e.target.value)}
                      className={`px-3.5 py-3 text-xs font-semibold rounded-xl border ${
                        errorPayment ? "border-rose-400 focus:border-rose-500 animate-pulse" : "border-pink-100/15 focus:border-primary"
                      } focus:outline-hidden bg-cream/25 text-chocolate placeholder-chocolate/35`}
                    />
                    {errorPayment && <p className="text-[10px] text-rose-500 font-bold invalid-field-error">{errorPayment}</p>}
                    <p className="text-[10px] text-brown/60 leading-none">
                      Заказ будет обработан после проверки оплаты администратором
                    </p>
                  </div>
                </div>

              </div>

              {/* Order total widget side panel (4/12) */}
              <aside className="lg:col-span-4 flex flex-col gap-6">
                
                <div className="bg-white p-6 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-4">
                  <h3 className="font-display font-bold text-base text-chocolate pb-3 border-b border-pink-100/10">Суммарный заказ</h3>

                  <div className="flex flex-col gap-3 text-xs text-chocolate/80 pb-3 border-b border-pink-100/5">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex items-center justify-between gap-2">
                        <span className="truncate max-w-[130px] font-bold">{item.product.name}</span>
                        <span className="text-chocolate/65 shrink-0">x{item.quantity}</span>
                        <span className="font-semibold font-mono ml-auto">{formatPrice(item.product.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2.5 text-xs text-chocolate/50 pt-1">
                    {promoCode && (
                      <div className="flex items-center justify-between font-bold text-emerald-800">
                        <span>Скидка за промокод ({discountPercentage}%):</span>
                        <span>Активен</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between font-display font-black text-base text-chocolate pt-2">
                      <span>Итого к оплате:</span>
                      <span className="text-primary font-mono text-lg">{formatPrice(discountedTotal)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full mt-3 py-4 bg-primary hover:bg-primary/95 text-white rounded-2xl font-bold text-sm shadow-lg shadow-pink-100/50 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:bg-chocolate/30"
                  >
                    {submitting ? (
                      <span>Отправляем заказ...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Отправить заказ</span>
                      </>
                    )}
                  </button>

                  {checkoutError && (
                    <div className="mt-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex flex-col gap-1.5 font-sans leading-tight">
                      <p className="font-bold text-rose-900">Ошибка отправки заказа (Supabase):</p>
                      <pre className="p-2 bg-stone-900 text-stone-100 rounded text-[9.5px] font-mono overflow-auto max-w-full text-left whitespace-pre-wrap select-all leading-normal">
                        {`message: ${checkoutError.message || JSON.stringify(checkoutError)}\ncode: ${checkoutError.code || 'N/A'}`}
                      </pre>
                    </div>
                  )}

                  <Link
                    to="/cart"
                    className="text-center text-xs font-black uppercase text-chocolate/40 hover:text-primary transition-colors mt-1 block"
                  >
                    Вернуться в корзину
                  </Link>
                </div>

              </aside>

            </form>

          </div>

        ) : (
          
          /* Success Screen layout of order placed */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-10 sm:p-14 text-center rounded-3.5xl border border-pink-101/10 shadow-lg max-w-lg mx-auto flex flex-col items-center gap-5 my-6 relative overflow-hidden"
          >
            {/* Visual Success badge indicator */}
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-1">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-display font-black text-2xl sm:text-3xl text-chocolate text-center">✅ Ваш заказ принят!</h1>
              <p className="font-sans text-xs sm:text-sm text-chocolate/85 leading-relaxed max-w-md mx-auto">
                Номер заказа: <strong className="font-mono text-primary">#{createdOrder?.id ? (createdOrder.id.startsWith("ord_") ? createdOrder.id.substring(4) : createdOrder.id.slice(0, 8).toUpperCase()) : ""}</strong>
              </p>
              <p className="font-sans text-xs sm:text-sm text-chocolate/70 leading-relaxed max-w-md mx-auto">
                Мы свяжемся с вами по номеру <strong className="text-chocolate font-bold">{createdOrder?.customer_phone || phone}</strong> после проверки оплаты.
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full mt-4">
              <button
                onClick={() => navigate('/catalog')}
                className="w-full py-4 bg-primary hover:bg-primary/95 text-white font-extrabold text-sm rounded-xl shadow-md text-center cursor-pointer transition-all active:scale-95"
              >
                Вернуться в каталог
              </button>
            </div>

          </motion.div>

        )}

      </div>
    </Layout>
  );
}
