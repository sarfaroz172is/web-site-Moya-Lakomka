import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { LoyaltyProgress } from "../components/ui/LoyaltyProgress";
import { useAuthStore } from "../store/authStore";
import { useToastStore } from "../store/toastStore";
import { Order } from "../types";
import { supabase } from "../lib/supabase";
import { db } from "../lib/db";
import { formatPrice, formatDate, getOrderStatusDetail } from "../utils/helpers";
import { User, ShoppingBag, Clock, Heart, ClipboardCheck, ArrowRight, UserCog, CalendarClock, Bell, Coins, Copy, Users, Check } from "lucide-react";
import { motion } from "motion/react";

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuthStore();
  const { addToast } = useToastStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<Order | null>(null);
  const [realOrdersCount, setRealOrdersCount] = useState<number>(0);

  // Edit fields
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [editing, setEditing] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notificationsEnabled ?? true);
  const [promoCode, setPromoCode] = useState(user?.promoCode || "");

  const [friendCodeInput, setFriendCodeInput] = useState("");
  const [isReferredApplied, setIsReferredApplied] = useState(() => localStorage.getItem("lakomka_referred_applied") === "true");

  const handleApplyFriendCode = () => {
    if (!friendCodeInput.trim()) {
      addToast("Пожалуйста, введите промокод вашего друга!", "error");
      return;
    }
    
    const formattedCode = friendCodeInput.trim().toUpperCase();
    
    if (formattedCode === promoCode) {
      addToast("Нельзя применить собственный промокод!", "error");
      return;
    }

    if (!formattedCode.startsWith("LAKOMKA-")) {
      addToast("Неверный формат промокода! Код должен начинаться с «LAKOMKA-»", "error");
      return;
    }

    setIsReferredApplied(true);
    localStorage.setItem("lakomka_referred_applied", "true");
    
    const currentPoints = user?.bonusPoints || 0;
    updateUser({ bonusPoints: currentPoints + 200 });
    
    addToast("🎉 Промокод друга успешно активирован! Вам начислено 200 бонусов! 🎁🍰", "success");
    setFriendCodeInput("");
  };

  useEffect(() => {
    // Force redirect if not logged in
    if (!user) {
      addToast("Пожалуйста, авторизуйтесь для входа в кабинет", "info");
      navigate("/auth");
      return;
    }
    
    setFullName(user.fullName);
    setPhone(user.phone);
    setNotificationsEnabled(user.notificationsEnabled ?? true);
    
    // Generate promo code if user does not have one
    if (!user.promoCode && user.phone) {
        const generated = `LAKOMKA-${user.phone.slice(-4)}-${user.id.slice(0,3)}`.toUpperCase();
        setPromoCode(generated);
        updateUser({ promoCode: generated });
    } else {
        setPromoCode(user.promoCode || "");
    }

    async function loadUserOrders() {
      try {
        setLoadingOrders(true);

        const dbOrders = await db.getOrders();
        
        const loggedInUserEmail = user?.email?.trim().toLowerCase();
        const loggedInUserPhone = (user?.phone || "").trim().replace(/[\s\(\)\-+]/g, "");
        const loadedOrders: Order[] = dbOrders.filter((o: any) => {
          const orderUserId = o.user_id || o.userId;
          const orderEmail = (o.customer_email || o.customerEmail || "").trim().toLowerCase();
          const orderPhone = (o.customer_phone || o.customerPhone || "").trim().replace(/[\s\(\)\-+]/g, "");
          return (
            (user?.id && orderUserId === user.id) ||
            (loggedInUserEmail && orderEmail === loggedInUserEmail) ||
            (loggedInUserPhone && orderPhone && orderPhone === loggedInUserPhone)
          );
        }).map((o: any) => {
          let parsedItems = [];
          if (o.items) {
            try {
              parsedItems = typeof o.items === "string" ? JSON.parse(o.items) : o.items;
            } catch {
              parsedItems = [];
            }
          }
          return {
            id: o.id,
            userId: o.user_id || o.userId,
            items: parsedItems || [],
            totalAmount: o.total_price !== undefined ? o.total_price : (o.total_amount || 0),
            status: o.status,
            customerName: o.customer_name || o.customerName || "Гость",
            customerPhone: o.customer_phone || o.customerPhone || "",
            customerEmail: o.customer_email || o.customerEmail || "",
            deliveryType: (o.delivery_type || o.delivery_method || o.deliveryType) === "pickup" ? "pickup" : "delivery",
            deliveryAddress: o.delivery_address || o.deliveryAddress || "",
            deliveryDate: o.delivery_date || o.deliveryDate || o.created_at || o.createdAt || new Date().toISOString(),
            paymentMethod: o.payment_method || o.paymentMethod || "online",
            comment: o.comment || "",
            createdAt: o.created_at || o.createdAt || new Date().toISOString(),
            updatedAt: o.updated_at || o.updatedAt || o.created_at || o.createdAt || new Date().toISOString()
          };
        });

        setOrders(loadedOrders);

        // Рассчитываем настоящие успешные заказы из локальной БД
        let count = loadedOrders.filter(o => o.status !== "cancelled").length;
        setRealOrdersCount(count);

        // Dynamic sync from shared support_chats database representing registered referrals
        if (user?.promoCode) {
          try {
            const { data: refEvents } = await supabase
              .from('support_chats')
              .select('*')
              .eq('recipient_id', user.promoCode)
              .eq('sender_id', 'system_referral');

            if (refEvents && refEvents.length > 0) {
              const uniqueFriends = Array.from(new Set(refEvents.map(ev => ev.text)));
              const activeCount = uniqueFriends.length;
              const earnedReferralPoints = activeCount * 500;
              
              if (activeCount !== user.friendsInvited) {
                // Safely update referrer's state with exact dynamic values
                updateUser({
                  friendsInvited: activeCount,
                  bonusPoints: (user.bonusPoints - ((user.friendsInvited || 0) * 500)) + earnedReferralPoints
                });
              }
            }
          } catch (refErr) {
            console.error("Failed to dynamically sync referral points:", refErr);
          }
        }

        // Pre-select first unfinished order to track automatically!
        const unfinished = loadedOrders.find((o: Order) => o.status !== "done" && o.status !== "cancelled");
        if (unfinished) {
          setSelectedTrackingOrder(unfinished);
        } else if (loadedOrders.length) {
          setSelectedTrackingOrder(loadedOrders[0]);
        }

      } catch (err) {
        console.error("Error loading user orders:", err);
      } finally {
        setLoadingOrders(false);
      }
    }
    loadUserOrders();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      addToast("Заполните все контактные поля", "error");
      return;
    }

    updateUser({ fullName, phone });
    addToast("Данные личного кабинета обновлены успешно!", "success");
    setEditing(false);
  };

  if (!user) return null;

  // Render Order Tracking Visual timeline
  const renderTrackingTimeline = (order: Order) => {
    const detail = getOrderStatusDetail(order.status);
    const steps = [
      { key: "new", title: "Проверка платежа 💳", desc: "Администратор проверяет платёж" },
      { key: "cooking", title: "Принят кондитерской 🧑‍🍳", desc: "Оплата подтверждена, готовится" },
      { key: "delivering", title: "В пути 🚚", desc: "Везем по Игриму" },
      { key: "done", title: "Выполнен 🎉", desc: "Сладости у вас! Приятного аппетита!" },
    ];

    const currentStepIndex = detail.stepIndex;

    return (
      <div className="bg-white p-5 sm:p-6 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-5">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-pink-101/5 pb-3">
          <div>
            <span className="text-[10px] uppercase font-black tracking-widest text-primary">Отслеживание заказа</span>
            <h3 className="font-display font-extrabold text-chocolate text-base sm:text-lg">Заказ #{order.id.slice(0, 8).toUpperCase()}</h3>
          </div>
          <div className={`px-3 py-1 rounded-full border text-xs font-bold leading-tight ${detail.bgColor} ${detail.textColor} ${detail.borderColor}`}>
            {detail.text}
          </div>
        </div>

        {/* Timeline visualization */}
        {order.status === "cancelled" ? (
          <div className="p-4 bg-red-50 text-red-800 text-xs font-semibold rounded-2xl border border-red-200 text-center">
            Этот заказ был отменён. Напишите Марине в Telegram @marina_iz_igrima, если возникли вопросы.
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-stretch gap-6 relative py-2">
            {/* Desktop connecting linear bar */}
            <div className="hidden sm:block absolute top-[24px] left-[10%] right-[10%] h-0.5 bg-pink-100" />
            <motion.div
              className="hidden sm:block absolute top-[24px] left-[10%] h-0.5 bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${(currentStepIndex / 3) * 80}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />

            {steps.map((st, sidx) => {
              const isCompleted = sidx <= currentStepIndex;
              const isCurrent = sidx === currentStepIndex;

              return (
                <div key={st.key} className="flex sm:flex-col items-center gap-3 sm:gap-2 flex-1 relative z-10 transition-all">
                  {/* Circle Bubble */}
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: isCurrent ? 1.1 : 1, opacity: 1 }}
                    transition={{ delay: sidx * 0.15, type: "spring", stiffness: 200 }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-md shrink-0 transition-colors duration-500 ${
                      isCurrent
                        ? "bg-primary text-white ring-4 ring-pink-100"
                        : isCompleted
                        ? "bg-primary text-white"
                        : "bg-white text-chocolate/30 border-2 border-pink-100/50"
                    }`}
                  >
                    {isCompleted && !isCurrent ? "✓" : sidx + 1}
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: sidx * 0.15 + 0.1 }}
                    className="text-left sm:text-center"
                  >
                    <span className={`text-xs font-bold block ${isCurrent ? "text-primary" : "text-chocolate"}`}>
                      {st.title}
                    </span>
                    <span className="text-[10px] text-brown font-semibold leading-tight block mt-0.5">
                      {st.desc}
                    </span>
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detailed goods table of tracked order */}
        <div className="bg-cream/45 p-4 rounded-2.5xl border border-pink-101/5 text-xs text-chocolate/85 flex flex-col gap-2 mt-1">
          <span className="font-display font-extrabold text-chocolate text-xs border-b border-pink-100/10 pb-2 mb-1.5 flex items-center gap-1">
            <ShoppingBag className="w-4 h-4 text-primary" />
            <span>Содержимое посылки:</span>
          </span>
          {order.items.map((i, idx) => (
            <div key={idx} className="flex justify-between gap-2.5">
              <span className="font-bold truncate max-w-[200px]">{i.productName}</span>
              <span className="text-chocolate/60">x{i.quantity}</span>
              <span className="font-bold font-mono ml-auto">{formatPrice(i.productPrice * i.quantity)}</span>
            </div>
          ))}
          {order.comment && order.comment !== "Без надписи" && (
            <div className="mt-2.5 pt-2.5 border-t border-pink-100/10 text-chocolate/70 font-sans italic text-[11px] leading-relaxed">
              <strong className="text-chocolate not-italic font-bold">Надпись на торте:</strong> «{order.comment}»
            </div>
          )}
          <div className="border-t border-pink-100/10 pt-2.5 mt-1.5 flex justify-between font-display font-black text-sm text-chocolate">
            <span>Общая сумма:</span>
            <span className="text-primary font-mono">{formatPrice(order.totalAmount)}</span>
          </div>
        </div>

        {/* Помощь/Прикрепление чека через чат */}
        {order.status !== "done" && order.status !== "cancelled" && (
          <div className="mt-2.5 bg-pink-50/40 border border-pink-100/50 p-3 sm:p-4 rounded-2.5xl flex flex-col gap-1.5 text-xs text-chocolate/85">
            <div className="font-bold flex items-center gap-1.5 text-primary">
              <span className="text-base">💬</span>
              <span>Подтвердить оплату чеком</span>
            </div>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-brown select-none font-medium">
              Поскольку ваш заказ ожидает обработки Мариной, вы можете отправить банковский чек перевода (изображение или документ) в чат поддержки для ускорения подтверждения заказа Мариной.
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("lakomka_open_chat"))}
              className="text-left text-[11px] font-black text-chocolate hover:text-primary transition-colors cursor-pointer uppercase tracking-wider flex items-center gap-1 mt-1"
            >
              <span>Открыть чат &rarr;</span>
            </button>
          </div>
        )}

      </div>
    );
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-8">
        
        {/* Profile Heading header */}
        <div className="flex flex-col gap-1 text-center md:text-left">
          <h1 className="font-display font-black text-3xl text-chocolate">
            Личный кабинет лакомки
          </h1>
          <p className="font-sans text-xs text-brown font-semibold">
            Рады видеть вас здесь, {user.fullName}! Отслеживайте статусы ваших тортиков и обновляйте контакты
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
          
          {/* Left Grid: Contact settings (4/12 column) */}
          <section className="lg:col-span-4 flex flex-col gap-6 bg-white p-5 sm:p-6 rounded-3.5xl border border-pink-100/10 shadow-sm">
            
            <div className="flex items-center justify-between border-b border-pink-100/10 pb-3">
              <span className="font-display font-bold text-sm text-chocolate flex items-center gap-1.5">
                <UserCog className="w-5 h-5 text-primary" />
                <span>Личные данные</span>
              </span>
              
              <button
                type="button"
                onClick={() => setEditing(!editing)}
                className="text-[11px] font-black text-primary uppercase tracking-wide cursor-pointer text-center"
              >
                {editing ? "Отмена" : "Изм."}
              </button>
            </div>

            {editing ? (
              
              /* Edit profile form inputs */
              <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-chocolate/85">Ваши имя и фамилия</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="px-3.5 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/20 focus:outline-hidden focus:border-primary text-chocolate"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-chocolate/85">Мобильный телефон </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="px-3.5 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/20 focus:outline-hidden focus:border-primary text-chocolate"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-primary text-white text-xs font-bold rounded-2xl cursor-pointer hover:bg-primary/95 transition-all shadow-xs"
                >
                  Записать изменения
                </button>
              </form>

            ) : (
              
              /* Statics parameters user info details */
              <div className="flex flex-col gap-4 text-xs">
                <div className="flex flex-col">
                  <span className="text-[10px] text-brown font-extrabold tracking-wider uppercase mb-0.5">Владелец профиля</span>
                  <span className="text-sm font-extrabold text-chocolate">{user.fullName}</span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] text-brown font-extrabold tracking-wider uppercase mb-0.5">Мобильный</span>
                  <span className="text-sm font-semibold text-chocolate">{user.phone}</span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] text-brown font-extrabold tracking-wider uppercase mb-0.5">Электронный адрес</span>
                  <span className="text-sm font-semibold text-chocolate">{user.email}</span>
                </div>

                {user.role === "admin" && (
                  <div className="p-3 bg-caramel/10 text-caramel border border-caramel/15 rounded-2xl font-bold flex flex-col gap-1">
                    <span className="text-[10px] tracking-wide uppercase">Системные полномочия:</span>
                    <span className="text-xs">Вы являетесь Администратором Игрима 🔐</span>
                    <Link to="/admin" className="text-xs text-chocolate hover:underline flex items-center gap-1 mt-1 font-extrabold">
                      <span>В админпанель</span>
                      <ArrowRight className="w-3.5 h-3.5 text-primary" />
                    </Link>
                  </div>
                )}
              </div>

            )}
            
            {/* Notifications Toggle */}
            <div className="mt-2 pt-4 border-t border-pink-100/10 flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-chocolate flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-primary" />
                  Email & SMS
                </span>
                <span className="text-[10px] leading-tight text-brown font-semibold">
                  Уведомления о статусе заказа и секретных акциях
                </span>
              </div>
              
              <button
                type="button"
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-300 ease-in-out focus:outline-hidden ${
                  notificationsEnabled ? 'bg-primary' : 'bg-pink-100/40'
                }`}
                onClick={() => {
                  setNotificationsEnabled(!notificationsEnabled);
                  updateUser({ notificationsEnabled: !notificationsEnabled });
                  addToast(notificationsEnabled ? "Уведомления отключены" : "Уведомления включены", "info");
                }}
              >
                <span className="sr-only">Включить уведомления</span>
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-300 ease-in-out ${
                    notificationsEnabled ? 'translate-x-2' : '-translate-x-2'
                  }`}
                />
              </button>
            </div>

          </section>

          {/* Referral Program Section - Like Everyone Else (Программа "Пригласи друга") */}
          <section className="lg:col-span-4 flex flex-col gap-5 bg-gradient-to-br from-primary/5 to-pink-500/5 p-5 sm:p-6 rounded-3.5xl border border-primary/20 shadow-sm relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
            <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-pink-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10 flex flex-col gap-4 font-sans">
              {/* Header */}
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-white shadow-sm border border-pink-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-chocolate text-sm">Пригласи друга</h3>
                  <p className="text-[10px] text-brown font-semibold leading-tight">Сладкие бонусы для вас и ваших близких!</p>
                </div>
              </div>

              {/* Steps overview */}
              <div className="bg-white/60 p-3 rounded-2xl border border-pink-101/50 flex flex-col gap-2 flex-left text-left text-[11px] font-medium text-chocolate/90 leading-tight">
                <div className="flex gap-2">
                  <span className="text-primary font-bold">1.</span>
                  <span><strong>Поделитесь кодом:</strong> Отправьте друзьям свой промокод.</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-primary font-bold">2.</span>
                  <span><strong>Друг получает +200:</strong> При регистрации друг введет ваш код и получит приветственные 200 бонусов.</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-primary font-bold">3.</span>
                  <span><strong>Вы получаете +500:</strong> Вам мгновенно зачислится 500 бонусов и зачтется приглашение друга!</span>
                </div>
              </div>

              {/* Copy Promo Code */}
              <div className="flex flex-col gap-1">
                <span className="text-[9px] uppercase font-bold text-brown tracking-wider">Ваш личный промокод:</span>
                <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-pink-100 shadow-xs">
                  <span className="font-mono font-bold text-chocolate tracking-wider text-sm">{promoCode}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(promoCode || "");
                      addToast("Промокод скопирован в буфер обмена! 🍬", "success");
                    }}
                    className="p-1.5 rounded-lg bg-cream/50 text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                    title="Копировать"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats Counters */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white rounded-xl p-3 border border-pink-100 flex flex-col items-center text-center gap-1 shadow-2xs">
                  <span className="text-xl font-black text-primary">{user.friendsInvited || 0}</span>
                  <span className="text-[9px] uppercase font-black text-brown tracking-tight leading-none">Друзей пришло</span>
                </div>
                <div className="bg-white rounded-xl p-3 border border-pink-100 flex flex-col items-center text-center gap-1 shadow-2xs">
                  <span className="text-xl font-black text-primary flex items-center gap-1">
                    {user.bonusPoints || 0}
                    <Coins className="w-4 h-4 text-amber-500" />
                  </span>
                  <span className="text-[9px] uppercase font-black text-brown tracking-tight leading-none">Бонусных баллов</span>
                </div>
              </div>

              {/* Enter friend code if forgot on registration */}
              <div className="border-t border-pink-100 mt-2 pt-3 flex flex-col gap-1.5">
                <span className="text-[9px] uppercase font-bold text-brown tracking-wider">Вас пригласил друг?</span>
                {isReferredApplied ? (
                  <div className="bg-green-50 border border-green-200 text-green-700 text-[10px] font-bold p-2.5 rounded-xl text-center flex items-center justify-center gap-1.5 animate-pulse">
                    <Check className="w-3.5 h-3.5 text-green-600 stroke-[3]" />
                    <span>Промокод друга успешно активирован!</span>
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Код друга (LAKOMKA-...)"
                      value={friendCodeInput}
                      onChange={(e) => setFriendCodeInput(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white text-chocolate border border-pink-100 text-[11px] font-bold rounded-xl placeholder-chocolate/30 focus:outline-hidden focus:border-primary uppercase shadow-inner"
                    />
                    <button
                      type="button"
                      onClick={handleApplyFriendCode}
                      className="px-3.5 py-2 bg-primary hover:bg-primary/95 text-white text-[11px] font-bold rounded-xl cursor-pointer transition-all active:scale-95 shadow-md flex items-center justify-center font-display focus:outline-hidden"
                    >
                      Ввести
                    </button>
                  </div>
                )}
              </div>
              
            </div>
          </section>

          {/* Right Grid: Order history lists and real tracking timeline (8/12 column) */}
          <main className="lg:col-span-8 flex flex-col gap-6 lg:row-span-2">

            {/* Loyalty interactive gamification progress builder */}
            <LoyaltyProgress realOrdersCount={realOrdersCount} />
            
            {/* 1. Track timeline box if selected */}
            {selectedTrackingOrder && renderTrackingTimeline(selectedTrackingOrder)}

            {/* 2. Order records table list */}
            <div className="bg-white p-5 sm:p-6 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-4">
              
              <div className="flex items-center gap-2 border-b border-pink-101/5 pb-3">
                <CalendarClock className="w-5 h-5 text-primary" />
                <h3 className="font-display font-extrabold text-sm text-chocolate">История ваших заказов</h3>
              </div>

              {loadingOrders ? (
                <div className="py-8 text-center text-brown text-xs animate-pulse">
                  Загружаем архив заказов...
                </div>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center text-brown/70 flex flex-col items-center gap-3">
                  <span className="text-4xl text-chocolate/20">📦🧁</span>
                  <p className="font-sans text-xs">У вас пока ещё нет ни одного совершенного заказа.</p>
                  <Link
                    to="/catalog"
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Перейти к аппетитному выбору
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-3 max-h-[450px] overflow-y-auto pr-1">
                  {orders.map((o) => {
                    const statusDetail = getOrderStatusDetail(o.status);
                    const isSelected = selectedTrackingOrder?.id === o.id;

                    return (
                      <div
                        key={o.id}
                        onClick={() => setSelectedTrackingOrder(o)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                          isSelected
                            ? "bg-primary/5 border-primary"
                            : "bg-cream/20 border-pink-100/10 hover:border-pink-100/40"
                        }`}
                      >
                        <div className="flex flex-col gap-1.5">
                          <span className="font-mono text-xs font-bold text-chocolate">
                            Заказ #{o.id.slice(0, 8).toUpperCase()}
                          </span>
                          <span className="text-[10px] text-brown font-semibold flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{formatDate(o.createdAt)}</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-3.5 self-stretch sm:self-auto justify-between sm:justify-start">
                          <span className="font-display font-black text-sm text-chocolate whitespace-nowrap">
                            {formatPrice(o.totalAmount)}
                          </span>

                          <span className={`px-2.5 py-1 rounded-full border text-[10px] font-black uppercase leading-none tracking-wider ${statusDetail.bgColor} ${statusDetail.textColor} ${statusDetail.borderColor}`}>
                            {statusDetail.text}
                          </span>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}

            </div>

          </main>

        </div>
      </div>
    </Layout>
  );
}
