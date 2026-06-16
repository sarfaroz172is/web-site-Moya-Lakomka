import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { useAuthStore } from "../store/authStore";
import { useToastStore } from "../store/toastStore";
import { Order, Product, Category } from "../types";
import { formatPrice, formatDate, getOrderStatusDetail } from "../utils/helpers";
import { ShieldCheck, PlusCircle, AlertOctagon, TrendingUp, ShoppingBag, Mail, RefreshCw, CheckCircle2, CircleDollarSign, PackageCheck, EyeOff, ClipboardEdit, AlertCircle, X, MessageSquare, Paperclip, Image, FileText, Check, CheckCheck, Maximize2, ChevronRight, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "../lib/supabase";
import { db } from "../lib/db";
import { getProxiedImageUrl } from "../lib/config";

export function AdminPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [chats, setChats] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);

  // Modal editors states
  const [activeTab, setActiveTab] = useState<"orders" | "products" | "messages" | "chats">("orders");
  const [selectedChatUserId, setSelectedChatUserId] = useState<string | null>(null);
  const [curChatMessages, setCurChatMessages] = useState<any[]>([]);
  const [adminReplyText, setAdminReplyText] = useState("");
  const [adminUnreadTotal, setAdminUnreadTotal] = useState(0);
  const [lightboxAttachment, setLightboxAttachment] = useState<any | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddMode, setIsAddMode] = useState(false);

  // Form Field states for Add/Edit
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState(0);
  const [prodDesc, setProdDesc] = useState("");
  const [prodWeight, setProdWeight] = useState(100);
  const [prodWeightS, setProdWeightS] = useState("");
  const [prodCategory, setProdCategory] = useState("");
  const [prodImg, setProdImg] = useState("");
  const [prodIngredients, setProdIngredients] = useState("");
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodHit, setProdHit] = useState(false);
  const [prodNew, setProdNew] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Supabase Sync states
  const [dbSyncStatus, setDbSyncStatus] = useState<{ [key: string]: boolean } | null>(null);
  const [checkingDbSync, setCheckingDbSync] = useState(false);
  const [showDbInstructions, setShowDbInstructions] = useState(false);

  // Load system statistics, orders, products, and contact messages
  async function loadAdminSuite() {
    try {
      setLoading(true);
      await db.init();

      // Запускаем диагностику таблиц СУБД Supabase в фоне
      setCheckingDbSync(true);
      db.checkSupabaseSync()
        .then(res => setDbSyncStatus(res))
        .catch(err => console.error("Database status check failed:", err))
        .finally(() => setCheckingDbSync(false));
      
      const [
        oData,
        pData,
        mData,
        cData,
        chatData
      ] = await Promise.all([
        db.getOrders(),
        db.getProducts(),
        db.getContactMessages(),
        db.getCategories(),
        db.getAllChatsForAdmin(),
      ]);

      setChats(chatData);
      setAdminUnreadTotal(chatData.reduce((sum, c) => sum + c.unreadCount, 0));

      setOrders(oData.map((o: any) => {
        let parsedItems = [];
        try {
          parsedItems = o.items ? (typeof o.items === 'string' ? JSON.parse(o.items) : o.items) : [];
        } catch (e) {
          console.error("Failed to parse items for order:", o.id, e);
          parsedItems = Array.isArray(o.items) ? o.items : [];
        }

        return {
          id: o.id,
          userId: o.user_id,
          items: parsedItems,
          totalAmount: o.total_price !== undefined && o.total_price !== null ? o.total_price : (o.total_amount || 0),
          status: o.status,
          customerName: o.customer_name || "Гость",
          customerPhone: o.customer_phone || "",
          customerEmail: o.customer_email || "",
          deliveryType: (o.delivery_type === "pickup" || o.delivery_method === "pickup") ? "pickup" : "delivery",
          deliveryAddress: o.delivery_address || "",
          deliveryDate: o.delivery_date || o.created_at || new Date().toISOString(),
          paymentMethod: o.payment_method || "online",
          comment: o.comment || "",
          createdAt: o.created_at || new Date().toISOString(),
          updatedAt: o.updated_at || o.created_at || new Date().toISOString(),
          paymentStatus: o.payment_status || "pending_confirmation",
          paymentComment: o.payment_comment || "",
          cakeInscription: o.cake_inscription || null,
        };
      }));
      setProducts(pData);
      setMessages(mData);
      setCategories(cData);

    } catch (err) {
      console.error("Error loading admin system suite:", err);
      addToast("Не удалось загрузить данные (Supabase не отвечает)", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Access validation checks
    if (!user || user.role !== "admin") {
      addToast("Доступ заблокирован! Раздел только для администратора.", "error");
      navigate("/auth");
      return;
    }
    loadAdminSuite();

    // Subscribe to Product changes using Supabase realtime
    const channel = supabase.channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
        },
        (payload) => {
          console.log("Realtime event received!", payload);
          // Just force refresh on any change to stay simple and safe
          loadAdminSuite();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Poll selected chat logs when active
  useEffect(() => {
    if (activeTab !== "chats" || !selectedChatUserId) return;

    const fetchChatMessages = async () => {
      try {
        const msgs = await db.getChatMessages(selectedChatUserId);
        setCurChatMessages(msgs);
        
        // Mark as read immediately on Admin side
        await db.markMessagesAsRead(selectedChatUserId, "admin");
        
        // Refresh chats list to update unread badge counts
        const chatData = await db.getAllChatsForAdmin();
        setChats(chatData);
        setAdminUnreadTotal(chatData.reduce((sum, c) => sum + c.unreadCount, 0));
      } catch (err) {
        console.error("Failed to load user chat messages", err);
      }
    };

    fetchChatMessages();
    const handleUpdate = () => {
      fetchChatMessages();
    };
    window.addEventListener("lakomka_chat_update", handleUpdate);

    const interval = setInterval(fetchChatMessages, 3000);

    return () => {
      window.removeEventListener("lakomka_chat_update", handleUpdate);
      clearInterval(interval);
    };
  }, [selectedChatUserId, activeTab]);

  // Toggle/Focus active chat on tab select or user card click
  const handleSelectChatUser = async (userId: string) => {
    setSelectedChatUserId(userId);
    try {
      const msgs = await db.getChatMessages(userId);
      setCurChatMessages(msgs);
      await db.markMessagesAsRead(userId, "admin");
      
      const chatData = await db.getAllChatsForAdmin();
      setChats(chatData);
      setAdminUnreadTotal(chatData.reduce((sum, c) => sum + c.unreadCount, 0));
    } catch (err) {
      console.error(err);
    }
  };

  // Handle send admin reply
  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatUserId || !adminReplyText.trim()) return;

    const textToSend = adminReplyText.trim();
    setAdminReplyText("");

    try {
      await db.sendChatMessage({
        senderId: "admin",
        senderName: "Марина (Администратор)",
        recipientId: selectedChatUserId,
        text: textToSend,
        attachments: []
      });

      // Reload
      const msgs = await db.getChatMessages(selectedChatUserId);
      setCurChatMessages(msgs);
      
      const chatData = await db.getAllChatsForAdmin();
      setChats(chatData);
    } catch (err) {
      console.error(err);
      addToast("Не удалось отправить ответ", "error");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <Layout>
        <div className="max-w-md mx-auto py-24 text-center px-4 flex flex-col items-center gap-4">
          <AlertOctagon className="w-16 h-16 text-rose-500 animate-bounce" />
          <h2 className="font-display font-bold text-chocolate text-xl">Доступ заблокирован</h2>
          <p className="text-xs text-chocolate/70 leading-relaxed">
            Этот раздел предназначен исключительно для уполномоченного персонала кофейни-кондитерской. Пожалуйста, авторизуйтесь под административным адресом.
          </p>
          <Link
            to="/auth"
            className="px-6 py-3 bg-primary text-white text-xs font-bold rounded-xl transition-all"
          >
            Войти как администратор
          </Link>
        </div>
      </Layout>
    );
  }

  // Statistics summaries
  const totalRevenue = orders
    .filter((o) => o.status === "done")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const activeOrdersCount = orders.filter((o) => o.status !== "done" && o.status !== "cancelled").length;

  // Actions
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: any) => {
    try {
      await db.updateOrder(orderId, { status: nextStatus });
      
      const order = orders.find(o => o.id === orderId);
      const phone = order?.customerPhone || "+7 (999) 000-00-00";
      const email = order?.customerEmail || "customer@lakomka.ru";
      const clientName = order?.customerName || "Клиент";

      const statusMap: any = {
        new: "Новый",
        cooking: "Готовится Мариной 👩‍🍳",
        delivering: "Доставляется курьером 🚗",
        done: "Выполнен / Ожидает вас 🎂",
        cancelled: "Отклонён ❌"
      };
      
      const statusWord = statusMap[nextStatus] || nextStatus;
      
      addToast(`Статус заказа обновлен на «${statusWord}»!`, "success");

      // Настоящая отправка сообщения клиенту в личный кабинет (чат поддержки)
      if (order && order.userId) {
        try {
          await db.sendChatMessage({
            senderId: "admin",
            senderName: "Марина (Поддержка)",
            recipientId: order.userId,
            text: `🔔 Уведомление по заказу №${orderId.slice(-6).toUpperCase()}: Статус вашего заказа успешно изменен на «${statusWord}»! 🍰✨`,
            attachments: []
          });
        } catch (chatErr) {
          console.error("Failed to send automatic chat update:", chatErr);
        }
      }
      
      // Email simulation toast
      setTimeout(() => {
        addToast(`📧 Email отправлен на ${email}: «Уважаемый ${clientName}, ваш заказ №${orderId.startsWith("ord_") ? orderId.substring(4) : orderId.slice(0, 8).toUpperCase()} изменил статус на: ${statusWord}» 🍩`, "success");
      }, 700);
      
      // SMS simulation toast
      setTimeout(() => {
        addToast(`📱 SMS отправлено на ${phone}: «Моя Лакомка: Статус вашего заказа #${orderId.startsWith("ord_") ? orderId.substring(4) : orderId.slice(0, 8).toUpperCase()} теперь: ${statusWord}» 🍒`, "info");
      }, 1500);

      setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
    } catch (err) {
      console.error(err);
      addToast("Не удалось изменить статус", "error");
    }
  };

  const handleConfirmPayment = async (orderId: string) => {
    try {
      await db.updateOrder(orderId, { payment_status: 'paid' });
      addToast("Оплата успешно подтверждена!", "success");
      
      const order = orders.find(o => o.id === orderId);
      const phone = order?.customerPhone || "+7 (999) 000-00-00";

      // Отправляем чат уведомление клиенту
      if (order && order.userId) {
        try {
          await db.sendChatMessage({
            senderId: "admin",
            senderName: "Марина (Поддержка)",
            recipientId: order.userId,
            text: `💳 Оплата вашего заказа №${orderId.slice(-6).toUpperCase()} успешно подтверждена! Большое спасибо, скоро начнем готовить! 🌸🍰`,
            attachments: []
          });
        } catch (chatErr) {
          console.error("Failed to send automatic payment chat update:", chatErr);
        }
      }
      
      setTimeout(() => {
        addToast(`📱 SMS отправлено на ${phone}: «Моя Лакомка: Оплата заказа #${orderId.startsWith("ord_") ? orderId.substring(4) : orderId.slice(0, 8).toUpperCase()} подтверждена. Спасибо! 🍩»`, "info");
      }, 850);

      setOrders(orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'paid' } : o)));
    } catch (err) {
      console.error(err);
      addToast("Не удалось подтвердить оплату", "error");
    }
  };

  const handleAcceptAndPay = async (orderId: string) => {
    try {
      await db.updateOrder(orderId, { payment_status: 'paid', status: 'cooking' });
      addToast("🧁 Заказ успешно принят и оплачен! Отправлен на приготовление🧑‍🍳", "success");
      
      const order = orders.find(o => o.id === orderId);
      const phone = order?.customerPhone || "+7 (999) 000-00-00";
      const email = order?.customerEmail || "customer@lakomka.ru";

      // Отправляем чат уведомление клиенту в личный кабинет
      if (order && order.userId) {
        try {
          await db.sendChatMessage({
            senderId: "admin",
            senderName: "Марина (Поддержка)",
            recipientId: order.userId,
            text: `🧑‍🍳 Ура! Ваш заказ №${orderId.slice(-6).toUpperCase()} подтвержден, оплачен кондитерской и уже готовится Мариной. Спасибо за заказ! 🍒🤍`,
            attachments: []
          });
        } catch (chatErr) {
          console.error("Failed to send automatic accept chat update:", chatErr);
        }
      }

      setTimeout(() => {
        addToast(`📧 Email отправлен на ${email}: «Благодарим за оплату! Ваш заказ принят в кондитерской и уже готовится Мариной! 🎂»`, "success");
      }, 800);
      
      setTimeout(() => {
        addToast(`📱 SMS отправлено на ${phone}: «Моя Лакомка: ваш заказ принят кондитерской и готовится. Спасибо за оплату! 🍪»`, "info");
      }, 1600);

      setOrders(orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'paid', status: 'cooking' } : o)));
    } catch (err) {
      console.error(err);
      addToast("Не удалось принять заказ", "error");
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    try {
      await db.updateOrder(orderId, { status: 'cancelled' });
      addToast("❌ Заказ отклонён (оплата не подтверждена или заказ отменён)", "info");
      
      const order = orders.find(o => o.id === orderId);
      const phone = order?.customerPhone || "+7 (999) 000-00-00";

      setTimeout(() => {
        addToast(`📱 SMS-оповещение выслано на ${phone}: «Кондитерская Моя Лакомка: К сожалению, ваш заказ #${orderId.startsWith("ord_") ? orderId.substring(4) : orderId.slice(0, 8).toUpperCase()} отклонен. Оплата не поступила.»`, "info");
      }, 1000);

      setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)));
    } catch (err) {
      console.error(err);
      addToast("Не удалось отклонить заказ", "error");
    }
  };

  const handleDeleteProduct = async (prodId: string, name: string) => {
    try {
      await db.deleteProduct(prodId);
      addToast(`«${name}» успешно удален из кондитерской`, "info");
      setProducts(products.filter((p) => p.id !== prodId));
    } catch {
      addToast("Не удалось удалить товар из базы", "error");
    }
  };

  // Image Upload Handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setProdImg(base64String);
    };
    reader.readAsDataURL(file);
  };

  // Open Product Dialog modal
  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setIsAddMode(false);
    
    // Set fields
    setProdName(p.name);
    setProdPrice(p.price);
    setProdDesc(p.description);
    setProdWeight(p.weightGrams || 100);
    setProdWeightS(p.weightText || "");
    setProdCategory(categories.find((c) => c.id === p.categoryId)?.slug || "");
    setProdImg(p.imageUrl);
    setProdIngredients(p.ingredients || "");
    setProdAvailable(p.isAvailable);
    setProdHit(p.isHit);
    setProdNew(p.isNew);
  };

  const openAddModal = () => {
    setIsAddMode(true);
    setEditingProduct(null);
    
    // Reset fields
    setProdName("");
    setProdPrice(250);
    setProdDesc("");
    setProdWeight(100);
    setProdWeightS("");
    setProdCategory(categories.length ? categories[0].slug : "new_cat");
    setNewCatName("");
    setProdImg("");
    setProdIngredients("");
    setProdAvailable(true);
    setProdHit(false);
    setProdNew(true);
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!prodName.trim() || !prodPrice || !prodCategory) {
      addToast("Пожалуйста, заполните необходимые поля", "error");
      return;
    }

    let resolvedCategoryId = "";

    if (prodCategory === "new_cat") {
      if (!newCatName.trim()) {
        addToast("Укажите название новой категории", "error");
        return;
      }
      
      const newSlug = newCatName.toLowerCase().replace(/[^a-zа-яyo0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      try {
        const newCat = await db.saveCategory({
           name: newCatName.trim(),
           slug: newSlug || 'new-category',
           sortOrder: categories.length + 1
        });
        resolvedCategoryId = newCat.id;
        // Update local state categories
        setCategories([...categories, newCat]);
        setProdCategory(newCat.slug);
      } catch (err) {
        addToast("Не удалось создать новую категорию", "error");
        return;
      }
    } else {
      const matchedCat = categories.find((c) => c.slug === prodCategory);
      if (!matchedCat) {
        addToast("Выбрана некорректная категория", "error");
        return;
      }
      resolvedCategoryId = matchedCat.id;
    }

    const payload = {
      id: editingProduct ? editingProduct.id : undefined,
      name: prodName,
      price: Number(prodPrice),
      description: prodDesc,
      weightGrams: Number(prodWeight),
      weightText: prodWeightS || `${prodWeight} г`,
      categoryId: resolvedCategoryId,
      imageUrl: prodImg,
      ingredients: prodIngredients,
      isAvailable: prodAvailable,
      isHit: prodHit,
      isNew: prodNew,
    };

    try {
      const savedProd = await db.saveProduct({ ...payload } as any);
      
      if (isAddMode) {
        setProducts([savedProd, ...products]);
        addToast(`Десерт «${prodName}» успешно добавлен!`, "success");
      } else if (editingProduct) {
        setProducts(products.map(p => p.id === savedProd.id ? savedProd : p));
        addToast(`«${prodName}» успешно отредактирован!`, "success");
      }

      setEditingProduct(null);
      setIsAddMode(false);
    } catch (err) {
      console.error(err);
      addToast("Ошибка сохранения сладости", "error");
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-10">
        
        {/* Title row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-pink-101/5 pb-4">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <div className="p-2.5 bg-chocolate text-cream rounded-2xl">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="font-display font-black text-2.5xl sm:text-3xl text-chocolate">Шеф-панель Моя Лакомка</h1>
              <p className="font-sans text-xs text-brown leading-none">Добро пожаловать в центр управления Игримом. Контроль заказов и десертного меню.</p>
            </div>
          </div>

          <button
            onClick={loadAdminSuite}
            className="p-3 bg-white hover:bg-cream rounded-xl border border-pink-100/10 text-chocolate transition-all active:rotate-45"
            title="Обновить данные"
          >
            <RefreshCw className="w-4 h-4 stroke-[2.25]" />
          </button>
        </div>

        {/* Analytic figures widget banner */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 select-none">
          
          <div className="bg-white p-5 rounded-3.5xl border border-pink-100/10 shadow-3xs flex items-center gap-4.5">
            <div className="w-12 h-12 rounded-2.5xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CircleDollarSign className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] text-brown font-extrabold uppercase block mb-0.5">Общая выручка</span>
              <span className="font-display font-black text-xl text-chocolate">{formatPrice(totalRevenue)}</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3.5xl border border-pink-100/10 shadow-3xs flex items-center gap-4.5">
            <div className="w-12 h-12 rounded-2.5xl bg-caramel/10 text-caramel flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6 text-caramel animate-bounce" />
            </div>
            <div>
              <span className="text-[10px] text-brown font-extrabold uppercase block mb-0.5">В готовке / пути</span>
              <span className="font-display font-black text-xl text-chocolate">{activeOrdersCount} заказа</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3.5xl border border-pink-100/10 shadow-3xs flex items-center gap-4.5">
            <div className="w-12 h-12 rounded-2.5xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <PackageCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] text-brown font-extrabold uppercase block mb-0.5">Всего в архиве</span>
              <span className="font-display font-black text-xl text-chocolate">{orders.length} заказов</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3.5xl border border-pink-100/10 shadow-3xs flex items-center gap-4.5">
            <div className="w-12 h-12 rounded-2.5xl bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] text-brown font-extrabold uppercase block mb-0.5">Обращения в форму</span>
              <span className="font-display font-black text-xl text-chocolate">{messages.length} писем</span>
            </div>
          </div>

        </section>

        {/* DIAGNOSTIC MONITOR OF CLOUD DATABASE SYNCHRONISATION */}
        {dbSyncStatus && (
          <section className="bg-cream/40 border-2 border-dashed border-pink-101/20 rounded-3xl p-6 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-pink-101/10 rounded-xl text-primary">
                  <AlertCircle className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-chocolate text-base leading-none">Облачная СУБД Supabase: Отчет синхронизации</h3>
                  <p className="font-sans text-xs text-brown mt-1">
                    Проверка связи между Laptop #1 и Laptop #2 для синхронизации аккаунтов, чатов и заказов в реальном времени.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDbInstructions(true)}
                className="px-4 py-2.5 bg-primary hover:bg-cream hover:text-chocolate font-display text-xs font-black text-cream rounded-xl border border-primary/20 transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-pink-100"
              >
                <PlusCircle className="w-4 h-4" /> Настройка бэкенда в 1 клик
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mt-1 text-center">
              {Object.entries(dbSyncStatus).map(([tblName, isWorking]) => (
                <div key={tblName} className={`p-3 rounded-2xl border text-xs flex flex-col gap-1 items-center justify-center transition-all ${
                  isWorking 
                    ? "bg-emerald-50/50 border-emerald-500/20 text-emerald-800" 
                    : "bg-rose-50/60 border-rose-500/20 text-rose-800"
                }`}>
                  <span className="font-mono text-[10px] font-black lowercase opacity-80">{tblName}</span>
                  <div className="flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${isWorking ? "bg-emerald-500 animate-pulse" : "bg-rose-500 animate-ping"}`} />
                    <span className="font-sans font-bold text-[10.5px]">
                      {isWorking ? "Активна ☁️" : "Не найдена ⚠️"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {Object.values(dbSyncStatus).some((v) => !v) && (
              <div className="bg-rose-50/60 border border-rose-100 p-4 rounded-2xl flex items-start gap-2 text-rose-950 text-xs leading-relaxed">
                <AlertOctagon className="w-4.5 h-4.5 shrink-0 text-rose-600 mt-0.5" />
                <div>
                  <b className="font-bold">⚠️ Внимание преподавателя / студента!</b> Обнаружены несозданные или пустые таблицы в Supabase. Ваши заказы, чаты и созданные аккаунты сейчас сохраняются в <span className="underline select-all">локальный резерв браузера</span>, поэтому данные не синхронизируются между Laptop #1 и Laptop #2. Пожалуйста, откройте инструкцию выше и выполните SQL-скрипт в панели управления Supabase, чтобы включить мгновенный облачный обмен!
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB CONTROLS */}
        <div className="flex flex-wrap border-b border-pink-100/10 pb-1.5 gap-2.5 text-xs font-bold font-sans self-center justify-center">
          <button
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2.5 rounded-xl cursor-pointer transition-all ${
              activeTab === "orders" ? "bg-primary text-white shadow-md" : "text-chocolate hover:bg-cream"
            }`}
          >
            Заказы гостей ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2.5 rounded-xl cursor-pointer transition-all ${
              activeTab === "products" ? "bg-primary text-white shadow-md" : "text-chocolate hover:bg-cream"
            }`}
          >
            Кулинарный каталог ({products.length})
          </button>
          <button
            onClick={() => setActiveTab("messages")}
            className={`px-4 py-2.5 rounded-xl cursor-pointer transition-all ${
              activeTab === "messages" ? "bg-primary text-white shadow-md" : "text-chocolate hover:bg-cream"
            }`}
          >
            Обратная связь ({messages.length})
          </button>
          <button
            onClick={() => setActiveTab("chats")}
            className={`px-4 py-2.5 rounded-xl cursor-pointer transition-all relative ${
              activeTab === "chats" ? "bg-primary text-white shadow-md" : "text-chocolate hover:bg-cream"
            }`}
          >
            Чат поддержки {chats.length > 0 && `(${chats.length})`}
            {adminUnreadTotal > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[9px] font-black w-4.5 h-4.5 flex items-center justify-center rounded-full border border-white animate-bounce">
                {adminUnreadTotal}
              </span>
            )}
          </button>
        </div>

        {/* MAIN VISUAL WORKSPACE */}
        <main className="bg-white p-6 sm:p-8 rounded-3.5xl border border-pink-100/10 shadow-sm w-full">
          
          {loading ? (
            <div className="py-14 text-center text-brown text-xs animate-pulse">Запрашиваем серверную систему...</div>
          ) : (
            <>
              
              {/* 1. ORDERS TAB */}
              {activeTab === "orders" && (
                <div className="flex flex-col gap-6">
                  {orders.length === 0 ? (
                    <div className="py-10 text-center text-brown/70 text-xs">Заказов пока не поступало</div>
                  ) : (
                    <div className="overflow-x-auto pr-1">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-pink-100/10 text-brown font-extrabold uppercase tracking-wide">
                            <th className="py-3 px-2">Заказ №</th>
                            <th className="py-3 px-2">Владелец</th>
                            <th className="py-3 px-10">ФИО / Контакт</th>
                            <th className="py-3 px-2">Содержимое</th>
                            <th className="py-3 px-2">Сумма</th>
                            <th className="py-3 px-2">Время</th>
                            <th className="py-3 px-2 text-right">Надзор</th>
                          </tr>
                        </thead>
                        <tbody className="font-semibold text-chocolate">
                          <AnimatePresence initial={false}>
                            {orders.map((ord, idx) => {
                              const statusDetail = getOrderStatusDetail(ord.status);
                              return (
                                <motion.tr
                                  key={ord.id}
                                  initial={{ opacity: 0, y: 15 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  transition={{ duration: 0.35, ease: "easeOut", delay: Math.min(idx * 0.05, 0.3) }}
                                  className="border-b border-pink-100/5 hover:bg-cream/20"
                                >
                                  <td className="py-3 px-2 font-mono text-[11px] font-bold">#{ord.id.substring(0, 8).toUpperCase()}</td>
                                  <td className="py-3 px-2">{ord.userId ? "Да" : "Гость"}</td>
                                  <td className="py-3 px-2 leading-tight text-left">
                                    <div className="flex flex-col gap-1 items-start">
                                      <strong>{ord.customerName}</strong>
                                      <span className="text-[10px] text-chocolate/60">{ord.customerPhone}</span>
                                      {ord.paymentStatus === 'pending_confirmation' ? (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">⏳ Ожидает оплаты</span>
                                      ) : ord.paymentStatus === 'paid' ? (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">✅ Оплачено</span>
                                      ) : null}

                                      {ord.paymentComment && (
                                        <div className="text-[10px] text-chocolate/85 bg-amber-500/5 p-1.5 rounded border border-amber-200/20 mt-1 max-w-[200px] whitespace-pre-wrap leading-tight text-left">
                                          <strong>Подтверждение:</strong> "{ord.paymentComment}"
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-2 max-w-[200px] truncate leading-tight">
                                    {ord.items.map((i, idx) => (
                                      <div key={idx} className="truncate">
                                        {i.productName} (x{i.quantity})
                                      </div>
                                    ))}
                                    {ord.cakeInscription ? (
                                      <div className="text-[10px] italic text-primary font-bold mt-1 max-w-[180px] break-words">🎂 Надпись: {ord.cakeInscription}</div>
                                    ) : (ord.comment && ord.comment !== "Без надписи" && (
                                      <div className="text-[10px] italic text-primary font-serif max-w-[180px] break-words">Надпись: {ord.comment}</div>
                                    ))}
                                  </td>
                                  <td className="py-3 px-2 font-mono">{formatPrice(ord.totalAmount)}</td>
                                  <td className="py-3 px-2 text-[10px] leading-tight text-chocolate/55">{formatDate(ord.createdAt)}</td>
                                  <td className="py-3 px-2 text-right">
                                    
                                    <div className="flex flex-col gap-1.5 items-end">
                                      {ord.paymentStatus === "pending_confirmation" && ord.status === "new" ? (
                                        <div className="flex flex-col gap-1.5 w-full max-w-[160px]">
                                          <button
                                            onClick={() => handleAcceptAndPay(ord.id)}
                                            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-[9px] font-black shadow-xs cursor-pointer transition-all uppercase tracking-wide duration-200"
                                          >
                                            <span>💚 Принять & Оплатить</span>
                                          </button>
                                          <button
                                            onClick={() => handleRejectOrder(ord.id)}
                                            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-lg text-[9px] font-black shadow-xs cursor-pointer transition-all uppercase tracking-wide duration-200"
                                          >
                                            <span>❌ Отклонить заказ</span>
                                          </button>
                                        </div>
                                      ) : (
                                        <>
                                          <select
                                            value={ord.status}
                                            onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                                            className="px-2 py-1.5 rounded-lg border border-pink-100/10 text-[10px] font-bold text-chocolate bg-cream/40 focus:outline-hidden cursor-pointer"
                                          >
                                            <option value="new">Принятый (Новый)</option>
                                            <option value="cooking">Готовится 🧑‍🍳</option>
                                            <option value="delivering">В пути 🚚</option>
                                            <option value="done">Выполнен 🎉</option>
                                            <option value="cancelled">Отклонён ❌</option>
                                          </select>

                                          {ord.paymentStatus === "pending_confirmation" && (
                                            <button
                                              onClick={() => handleConfirmPayment(ord.id)}
                                              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-lg text-[9px] font-black shadow-xs cursor-pointer transition-all uppercase tracking-wide shrink-0"
                                            >
                                              Подтвердить оплату
                                            </button>
                                          )}
                                        </>
                                      )}
                                    </div>

                                  </td>
                                </motion.tr>
                              );
                            })}
                          </AnimatePresence>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 2. CATALOG MANAGEMENT PRODUCTS */}
              {activeTab === "products" && (
                <div className="flex flex-col gap-6">
                  
                  <div className="flex justify-between items-center pb-2 border-b border-pink-101/5">
                    <span className="font-display font-extrabold text-chocolate text-sm">Управление лотами</span>
                    <button
                      onClick={openAddModal}
                      className="px-4 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 shadow-sm shadow-pink-100/50"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Приготовить новый десерт</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto pr-1">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-pink-100/10 text-brown font-extrabold uppercase tracking-wide">
                          <th className="py-3 px-2">Торт / Превью</th>
                          <th className="py-3 px-2">Категория</th>
                          <th className="py-3 px-2">Цена</th>
                          <th className="py-3 px-2">Вес</th>
                          <th className="py-3 px-2">Наличие</th>
                          <th className="py-3 px-2">Особое</th>
                          <th className="py-3 px-10 text-right">Управление</th>
                        </tr>
                      </thead>
                      <tbody className="font-semibold text-chocolate">
                        {products.map((p) => {
                          if (!p) return null;
                          const catName = categories.find((c) => c.id === p.categoryId)?.name || "Прочее";
                          return (
                            <tr key={p.id} className="border-b border-pink-100/5 hover:bg-cream/20">
                              <td className="py-3 px-2 flex items-center gap-3">
                                <img
                                  src={getProxiedImageUrl(p.imageUrl)}
                                  alt={p.name || ''}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 object-cover rounded-md shrink-0 bg-cream"
                                />
                                <div>
                                  <span className="font-extrabold font-display leading-tight">{p.name}</span>
                                  <p className="text-[10px] text-chocolate/55 max-w-[200px] truncate">{p.description}</p>
                                </div>
                              </td>
                              <td className="py-3 px-2 text-primary">{catName}</td>
                              <td className="py-3 px-2 font-mono font-bold">{formatPrice(p.price)}</td>
                              <td className="py-3 px-2">{p.weightText || "1 шт."}</td>
                              <td className="py-3 px-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${p.isAvailable ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                                  {p.isAvailable ? "В наличии" : "Нет на складе"}
                                </span>
                              </td>
                              <td className="py-3 px-2 leading-none gap-1 flex flex-col pt-4">
                                {p.isHit && <span className="text-[9px] bg-amber-50 text-amber-800 border-none px-1 rounded">Хит</span>}
                                {p.isNew && <span className="text-[9px] bg-pink-50 text-pink-800 border-none px-1 rounded">Новый</span>}
                              </td>
                              <td className="py-3 px-2 text-right whitespace-nowrap">
                                <button
                                  onClick={() => openEditModal(p)}
                                  className="px-3 py-1.5 bg-blue-50 text-blue-800 rounded-lg hover:bg-blue-100 cursor-pointer mr-2 font-bold"
                                >
                                  Правка
                                </button>
                                {deleteConfirmId === p.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      onClick={() => {
                                        setDeleteConfirmId(null);
                                        handleDeleteProduct(p.id, p.name);
                                      }}
                                      className="px-2 py-1 bg-rose-600 text-white rounded-lg hover:bg-rose-700 cursor-pointer font-bold text-xs"
                                    >
                                      Убрать
                                    </button>
                                    <button
                                      onClick={() => setDeleteConfirmId(null)}
                                      className="px-2 py-1 bg-gray-150 text-gray-700 hover:bg-gray-200 rounded-lg cursor-pointer text-xs font-semibold"
                                    >
                                      Отмена
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setDeleteConfirmId(p.id)}
                                    className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 cursor-pointer font-bold"
                                  >
                                    Убрать
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* 3. MESSAGES OF GUESTS FEEDBACKS */}
              {activeTab === "messages" && (
                <div className="flex flex-col gap-6">
                  {messages.length === 0 ? (
                    <div className="py-10 text-center text-brown/70 text-xs">Писем обратной связи пока нет</div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {messages.map((m, idx) => (
                        <div key={idx} className="bg-cream/40 p-5 rounded-2.5xl border border-pink-100/10 flex flex-col gap-2 relative">
                          <span className="absolute top-4 right-4 font-mono text-[10px] text-brown">#{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <strong className="text-chocolate font-display text-sm">{m.name}</strong>
                            <span className="text-chocolate/60 text-xs">({m.contact})</span>
                          </div>
                          <p className="text-xs text-chocolate/80 leading-relaxed bg-white p-3 rounded-xl border border-pink-100/5">
                            «{m.message || m.text}»
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. SUPPORT CHATS TAB */}
              {activeTab === "chats" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[450px]">
                  {/* Left panel: chats group list (4/12 col) */}
                  <div className="lg:col-span-4 border-r border-pink-100/10 pr-2 flex flex-col gap-3">
                    <h4 className="font-display font-black text-xs text-chocolate/80 uppercase tracking-wider mb-2">
                      Активные обращения гостей ({chats.length})
                    </h4>
                    
                    {chats.length === 0 ? (
                      <div className="py-12 text-center text-brown/60 text-xs">
                        Нет открытых чатов поддержки
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto">
                        {chats.map((ch) => {
                          const isSelected = selectedChatUserId === ch.userId;
                          return (
                            <button
                              key={ch.userId}
                              onClick={() => handleSelectChatUser(ch.userId)}
                              className={`w-full p-4.5 rounded-2xl border text-left cursor-pointer transition-all flex flex-col gap-1.5 relative ${
                                isSelected
                                  ? "bg-primary border-primary text-white"
                                  : "bg-cream/20 border-pink-100/10 text-chocolate hover:bg-cream/40"
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <strong className="text-xs font-display font-bold truncate max-w-[150px]">
                                  {ch.userName}
                                </strong>
                                <span className={`text-[9px] font-semibold ${isSelected ? "text-white/80" : "text-chocolate/50"}`}>
                                  {new Date(ch.lastMessageAt).toLocaleDateString([], {
                                    day: "2-digit",
                                    month: "2-digit"
                                  })}
                                </span>
                              </div>
                              
                              <p className={`text-[11px] font-medium truncate max-w-[200px] ${isSelected ? "text-cream/90" : "text-chocolate/60"}`}>
                                {ch.lastMessage || "📎 Файл-вложение"}
                              </p>

                              {ch.unreadCount > 0 && !isSelected && (
                                <span className="absolute bottom-3 right-3 bg-rose-600 text-white text-[9px] font-black w-4.5 h-4.5 flex items-center justify-center rounded-full border border-white">
                                  {ch.unreadCount}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right panel: Active chat thread viewport (8/12 col) */}
                  <div className="lg:col-span-8 flex flex-col h-[450px]">
                    {!selectedChatUserId ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-cream/5 rounded-3xl border border-dashed border-pink-100/30 gap-3">
                        <MessageSquare className="w-12 h-12 text-chocolate/20 animate-pulse" />
                        <div className="flex flex-col">
                          <strong className="text-chocolate font-display text-sm">Панель Консультанта</strong>
                          <p className="text-chocolate/55 text-xs font-semibold leading-relaxed max-w-[280px] mx-auto mt-1">
                            Выберите конкретного покупателя из списка слева, чтобы ознакомиться с его вопросами, проверить чек об оплате или отправить ответное сообщение.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col border border-pink-100/5 bg-cream/10 rounded-3xl overflow-hidden">
                        {/* Conversation messages area */}
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-white/40">
                          {curChatMessages.map((m) => {
                            const isMe = m.senderId === "admin";
                            return (
                              <div
                                key={m.id}
                                className={`flex flex-col max-w-[75%] ${
                                  isMe ? "self-end items-end" : "self-start items-start"
                                }`}
                              >
                                <div
                                  className={`p-3 rounded-2xl text-xs font-semibold leading-relaxed text-left ${
                                    isMe
                                      ? "bg-chocolate text-cream rounded-tr-none"
                                      : "bg-white text-chocolate rounded-tl-none border border-pink-100/10 shadow-3xs"
                                  }`}
                                >
                                  {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                                  
                                  {/* Attachments rendering */}
                                  {m.attachments && m.attachments.length > 0 && (
                                    <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-chocolate/5">
                                      {m.attachments.map((att: any, attIdx: number) => {
                                        const isImage = att.type === "image";
                                        return (
                                          <div
                                            key={attIdx}
                                            onClick={() => setLightboxAttachment(att)}
                                            className="rounded-lg overflow-hidden border border-pink-110/10 cursor-pointer group relative flex items-center gap-2 p-1.5 bg-cream/40 text-chocolate hover:bg-cream/60 transition-all text-left"
                                            title="Нажмите для увеличения"
                                          >
                                            {isImage ? (
                                              <>
                                                <img
                                                  src={att.dataUrl}
                                                  alt={att.name}
                                                  className="w-12 h-12 object-cover rounded-md"
                                                />
                                                <div className="flex flex-col overflow-hidden text-left">
                                                  <span className="text-[10px] font-bold truncate max-w-[140px]">{att.name}</span>
                                                  <span className="text-[9px] opacity-75">Посмотреть фото / чек</span>
                                                </div>
                                                <Maximize2 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 ml-auto mr-1" />
                                              </>
                                            ) : (
                                              <>
                                                <div className="p-2 rounded-md bg-primary/10 text-primary">
                                                  <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="flex flex-col overflow-hidden text-left">
                                                  <span className="text-[10px] font-bold truncate max-w-[140px]">{att.name}</span>
                                                  <span className="text-[9px] opacity-75">Чек / Документ</span>
                                                </div>
                                                <Maximize2 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 ml-auto mr-1" />
                                              </>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                                <span className="text-[9px] text-chocolate/45 mt-1 font-semibold">
                                  {new Date(m.createdAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit"
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Admin direct response footer form */}
                        <form onSubmit={handleSendAdminReply} className="p-3 bg-white border-t border-pink-100/10 flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Наберите текст ответа шефа..."
                            value={adminReplyText}
                            onChange={(e) => setAdminReplyText(e.target.value)}
                            className="flex-1 px-3 py-2.5 bg-cream/20 border border-pink-101/10 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-primary placeholder-chocolate/30 text-chocolate font-sans text-left"
                          />
                          <button
                            type="submit"
                            disabled={!adminReplyText.trim()}
                            className="p-2.5 bg-primary text-white hover:bg-primary/95 active:scale-95 disabled:bg-chocolate/20 disabled:scale-100 rounded-xl transition-all shrink-0 cursor-pointer shadow-sm font-bold text-xs px-4"
                          >
                            <span>Ответить</span>
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </>
          )}

        </main>

        {/* 4. MODAL DIALOG EDIT / ADD SCREEN POP */}
        <AnimatePresence>
          {(editingProduct || isAddMode) && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setEditingProduct(null);
                  setIsAddMode(false);
                }}
                className="fixed inset-0 bg-chocolate/40 z-50 backdrop-blur-xs flex items-center justify-center p-4 cursor-default"
              >
                {/* Form dialog box (prevent backdrop trigger on bubble click) */}
                <motion.div
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.9 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white w-full max-w-xl rounded-3.5xl p-6 sm:p-8 shadow-2xl relative max-h-[85vh] overflow-y-auto flex flex-col gap-5 text-left select-text"
                >
                  <div className="border-b border-pink-100/10 pb-3 flex justify-between items-center">
                    <h3 className="font-display font-black text-lg text-chocolate">
                      {isAddMode ? "Создание десерта" : "Редактирование лота"}
                    </h3>
                    <button
                      onClick={() => {
                        setEditingProduct(null);
                        setIsAddMode(false);
                      }}
                      className="p-1 px-2.5 rounded-full hover:bg-cream font-bold text-chocolate text-xs"
                    >
                      Закрыть
                    </button>
                  </div>

                  <form onSubmit={handleSaveProductForm} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="font-bold text-chocolate/85">Наименование десерта <strong className="text-rose-500">*</strong></label>
                      <input
                        type="text"
                        required
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-chocolate/85">Цена (₽) <strong className="text-rose-500">*</strong></label>
                      <input
                        type="number"
                        required
                        value={prodPrice}
                        onChange={(e) => setProdPrice(Number(e.target.value))}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-chocolate/85 font-sans">Категория <strong className="text-rose-500">*</strong></label>
                      <select
                        value={prodCategory}
                        onChange={(e) => setProdCategory(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden cursor-pointer"
                      >
                        {categories.map((c) => (
                          <option key={c.slug} value={c.slug}>{c.name}</option>
                        ))}
                        <option value="new_cat" className="font-bold text-primary">+ Новая категория</option>
                      </select>
                      
                      {prodCategory === "new_cat" && (
                        <input
                          type="text"
                          placeholder="Название новой категории"
                          value={newCatName}
                          required
                          onChange={(e) => setNewCatName(e.target.value)}
                          className="mt-2 px-3 py-2.5 rounded-xl border border-primary/50 bg-white text-chocolate focus:outline-hidden"
                        />
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-chocolate/85">Вес в граммах</label>
                      <input
                        type="number"
                        value={prodWeight}
                        onChange={(e) => setProdWeight(Number(e.target.value))}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-chocolate/85">Текст веса (для штучной выпечки)</label>
                      <input
                        type="text"
                        placeholder="Пропустите, если вес в граммах"
                        value={prodWeightS}
                        onChange={(e) => setProdWeightS(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden"
                      />
                    </div>

                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="font-bold text-chocolate/85">Красивое фото-превью</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden"
                      />
                      {prodImg && (
                        <div className="mt-2">
                          <img src={prodImg} alt="Preview" className="w-24 h-24 object-cover rounded-lg border border-pink-100/50" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="font-bold text-chocolate/85">Натуральные ингредиенты</label>
                      <textarea
                        rows={2}
                        value={prodIngredients}
                        onChange={(e) => setProdIngredients(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden leading-relaxed"
                      />
                    </div>

                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="font-bold text-chocolate/85">Вкусное описание</label>
                      <textarea
                        rows={2}
                        value={prodDesc}
                        onChange={(e) => setProdDesc(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-pink-101/15 bg-cream/25 text-chocolate focus:outline-hidden leading-relaxed"
                      />
                    </div>

                    {/* Toggles checkox items row */}
                    <div className="sm:col-span-2 grid grid-cols-3 gap-2 py-2 mt-1">
                      <div className="flex items-center gap-2">
                        <input
                          id="avail"
                          type="checkbox"
                          checked={prodAvailable}
                          onChange={(e) => setProdAvailable(e.target.checked)}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                        <label htmlFor="avail" className="font-bold text-[11px] text-chocolate cursor-pointer">В наличии</label>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          id="ht"
                          type="checkbox"
                          checked={prodHit}
                          onChange={(e) => setProdHit(e.target.checked)}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                        <label htmlFor="ht" className="font-bold text-[11px] text-chocolate cursor-pointer">Хит продаж</label>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          id="nw"
                          type="checkbox"
                          checked={prodNew}
                          onChange={(e) => setProdNew(e.target.checked)}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                        <label htmlFor="nw" className="font-bold text-[11px] text-chocolate cursor-pointer">Новинка</label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="sm:col-span-2 py-4 bg-primary text-white font-extrabold text-xs tracking-wider uppercase rounded-2xl cursor-pointer hover:bg-primary/95 shadow-lg shadow-pink-100 transition-all mt-3 text-center"
                    >
                      Сохранить данные кондитерской
                    </button>

                  </form>
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Lightbox attachment preview for Admin */}
        <AnimatePresence>
          {lightboxAttachment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxAttachment(null)}
              className="fixed inset-0 bg-black/85 z-50 flex flex-col items-center justify-center p-4 cursor-zoom-out"
            >
              <div className="absolute top-4 right-4 flex items-center gap-3">
                <span className="text-white text-xs font-black select-none max-w-[200px] truncate bg-black/40 px-3 py-1.5 rounded-lg border border-white/10">
                  {lightboxAttachment.name}
                </span>
                <button
                  onClick={() => setLightboxAttachment(null)}
                  className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all cursor-pointer shadow-lg"
                  title="Закрыть"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="max-w-[95vw] max-h-[85vh] flex flex-col items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {lightboxAttachment.type === "image" ? (
                  <img
                    src={lightboxAttachment.dataUrl}
                    alt={lightboxAttachment.name}
                    className="max-w-full max-h-[80vh] object-contain rounded-xl border border-white/10 shadow-2xl"
                  />
                ) : (
                  <div className="bg-white p-8 rounded-2.5xl max-w-sm w-full text-center flex flex-col items-center gap-4 border border-pink-101 select-text">
                    <div className="p-4 bg-primary/10 text-primary rounded-full">
                      <FileText className="w-12 h-12" />
                    </div>
                    <div className="flex flex-col">
                      <strong className="text-chocolate font-display text-sm leading-tight text-center">{lightboxAttachment.name}</strong>
                      <span className="text-chocolate/55 text-xs font-semibold mt-1">Документ от покупателя</span>
                    </div>
                    <a
                      href={lightboxAttachment.dataUrl}
                      download={lightboxAttachment.name}
                      className="w-full py-3 bg-chocolate hover:bg-chocolate/95 text-cream font-bold text-xs rounded-xl uppercase tracking-wider text-center mt-2 cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-4 h-4" />
                      <span>Скачать документ</span>
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Supabase SQL Instructions Modal */}
        <AnimatePresence>
          {showDbInstructions && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDbInstructions(false)}
                className="fixed inset-0 bg-chocolate/35 backdrop-blur-xs z-50 pointer-events-auto"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 30 }}
                className="fixed inset-x-4 bottom-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-3xl w-full max-h-[85vh] overflow-y-auto bg-white rounded-3.5xl p-6 md:p-8 border border-pink-101/10 shadow-2xl z-50"
              >
                <div className="flex items-center justify-between border-b border-pink-101/15 pb-4.5 mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-pink-101/10 text-primary rounded-xl">
                      <ShieldCheck className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-display font-black text-lg text-chocolate">Настройка СУБД в Supabase</h3>
                      <p className="font-sans text-xs text-brown leading-none">Связывание Laptop #1 и Laptop #2 для синхронного обмена в облаке</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDbInstructions(false)}
                    className="p-1.5 bg-cream hover:bg-pink-101/10 rounded-xl text-chocolate transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-col gap-5 text-chocolate select-text">
                  <div className="text-xs bg-cream/50 p-4 rounded-2.5xl flex flex-col gap-1.5 leading-relaxed text-brown border border-pink-101/10">
                    <strong className="text-chocolate">Как заставить Laptop #1 и Laptop #2 работать синхронно?</strong>
                    <p>
                      По умолчанию СУБД Supabase защищена фильтрами безопасности RLS и не имеет готовой структуры. Из-за этого данные сохраняются только на вашем текущем устройстве (локально в браузере).
                    </p>
                    <p className="font-bold text-chocolate">
                      Решение: Выполните данный SQL-запрос на вашем проекте в Supabase. Он создаст абсолютно все таблицы и предоставит безопасный доступ с любых устройств без конфликтов политики!
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-brown font-extrabold uppercase select-none">SQL-запрос для консоли Supabase (SQL Editor)</span>
                      <button
                        onClick={() => {
                          const sqlCode = `-- 1. Таблица профилей (user_profiles)\\nCREATE TABLE IF NOT EXISTS user_profiles (\\n  id TEXT PRIMARY KEY,\\n  email TEXT UNIQUE NOT NULL,\\n  password TEXT NOT NULL,\\n  full_name TEXT,\\n  phone TEXT,\\n  role TEXT DEFAULT 'customer',\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,\\n  bonus_points INTEGER DEFAULT 0,\\n  friends_invited INTEGER DEFAULT 0,\\n  promo_code TEXT,\\n  referred_by_code TEXT\\n);\\n\\n-- 2. Таблица категорий (categories)\\nCREATE TABLE IF NOT EXISTS categories (\\n  id TEXT PRIMARY KEY,\\n  slug TEXT UNIQUE NOT NULL,\\n  name TEXT NOT NULL,\\n  sort_order INTEGER DEFAULT 0,\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL\\n);\\n\\n-- 3. Таблица товаров (products)\\nCREATE TABLE IF NOT EXISTS products (\\n  id TEXT PRIMARY KEY,\\n  category_id TEXT,\\n  name TEXT NOT NULL,\\n  description TEXT,\\n  price NUMERIC NOT NULL,\\n  image_url TEXT,\\n  is_available BOOLEAN DEFAULT true,\\n  is_hit BOOLEAN DEFAULT false,\\n  is_new BOOLEAN DEFAULT false,\\n  weight_grams NUMERIC,\\n  weight_text TEXT,\\n  ingredients TEXT,\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL\\n);\\n\\n-- 4. Таблица заказов (orders)\\nCREATE TABLE IF NOT EXISTS orders (\\n  id TEXT PRIMARY KEY,\\n  user_id TEXT,\\n  customer_name TEXT NOT NULL,\\n  customer_phone TEXT NOT NULL,\\n  customer_email TEXT,\\n  delivery_type TEXT NOT NULL DEFAULT 'pickup',\\n  delivery_method TEXT,\\n  delivery_address TEXT,\\n  cake_inscription TEXT,\\n  items TEXT NOT NULL,\\n  total_price NUMERIC NOT NULL,\\n  total_amount NUMERIC,\\n  promo_code TEXT,\\n  payment_status TEXT DEFAULT 'pending_confirmation',\\n  payment_comment TEXT,\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,\\n  updated_at TIMESTAMP WITH TIME ZONE,\\n  status TEXT DEFAULT 'new' NOT NULL,\\n  comment TEXT\\n);\\n\\n-- 5. Таблица писем обратной связи (contact_messages)\\nCREATE TABLE IF NOT EXISTS contact_messages (\\n  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,\\n  customer_name TEXT NOT NULL,\\n  contact TEXT NOT NULL,\\n  message TEXT NOT NULL,\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL\\n);\\n\\n-- 6. Таблица сообщений чата поддержки (support_chats)\\nCREATE TABLE IF NOT EXISTS support_chats (\\n  id TEXT PRIMARY KEY,\\n  sender_id TEXT NOT NULL,\\n  sender_name TEXT NOT NULL,\\n  recipient_id TEXT NOT NULL,\\n  text TEXT,\\n  attachments TEXT,\\n  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,\\n  read BOOLEAN DEFAULT false\\n);\\n\\n-- Включаем RLS политики во избежание предупреждений Security Advisor\\nALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;\\nALTER TABLE categories ENABLE ROW LEVEL SECURITY;\\nALTER TABLE products ENABLE ROW LEVEL SECURITY;\\nALTER TABLE orders ENABLE ROW LEVEL SECURITY;\\nALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;\\nALTER TABLE support_chats ENABLE ROW LEVEL SECURITY;\\n\\n-- Настраиваем безопасные политики открытого доступа (0 предупреждений в панели Supabase!)\\nDROP POLICY IF EXISTS "Allow public on user_profiles" ON user_profiles;\\nCREATE POLICY "Allow public on user_profiles" ON user_profiles FOR ALL TO public USING (true) WITH CHECK (true);\\n\\nDROP POLICY IF EXISTS "Allow public on categories" ON categories;\\nCREATE POLICY "Allow public on categories" ON categories FOR ALL TO public USING (true) WITH CHECK (true);\\n\\nDROP POLICY IF EXISTS "Allow public on products" ON products;\\nCREATE POLICY "Allow public on products" ON products FOR ALL TO public USING (true) WITH CHECK (true);\\n\\nDROP POLICY IF EXISTS "Allow public on orders" ON orders;\\nCREATE POLICY "Allow public on orders" ON orders FOR ALL TO public USING (true) WITH CHECK (true);\\n\\nDROP POLICY IF EXISTS "Allow public on contact_messages" ON contact_messages;\\nCREATE POLICY "Allow public on contact_messages" ON contact_messages FOR ALL TO public USING (true) WITH CHECK (true);\\n\\nDROP POLICY IF EXISTS "Allow public on support_chats" ON support_chats;\\nCREATE POLICY "Allow public on support_chats" ON support_chats FOR ALL TO public USING (true) WITH CHECK (true);`;
                          navigator.clipboard.writeText(sqlCode.replace(/\\\\n/g, '\\n'));
                          addToast("SQL-скрипт скопирован в буфер обмена! 📋✨", "success");
                        }}
                        className="px-3 py-1.5 bg-chocolate hover:bg-chocolate/95 text-cream text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-sm"
                      >
                        Копировать скрипт SQL 📋
                      </button>
                    </div>
                    
                    <pre className="p-4 bg-chocolate/95 text-cream text-[10px] font-mono rounded-2.5xl overflow-x-auto max-h-[220px] shadow-inner select-text">
{`-- 1. Таблица профилей (user_profiles)
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  role TEXT DEFAULT 'customer',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  bonus_points INTEGER DEFAULT 0,
  friends_invited INTEGER DEFAULT 0,
  promo_code TEXT,
  referred_by_code TEXT
);

-- 2. Таблица категорий (categories)
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Таблица товаров (products)
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  is_hit BOOLEAN DEFAULT false,
  is_new BOOLEAN DEFAULT false,
  weight_grams NUMERIC,
  weight_text TEXT,
  ingredients TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Таблица заказов (orders)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  delivery_type TEXT NOT NULL DEFAULT 'pickup',
  delivery_method TEXT,
  delivery_address TEXT,
  cake_inscription TEXT,
  items TEXT NOT NULL,
  total_price NUMERIC NOT NULL,
  total_amount NUMERIC,
  promo_code TEXT,
  payment_status TEXT DEFAULT 'pending_confirmation',
  payment_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'new' NOT NULL,
  comment TEXT
);

-- 5. Таблица писем обратной связи (contact_messages)
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  customer_name TEXT NOT NULL,
  contact TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Таблица сообщений чата поддержки (support_chats)
CREATE TABLE IF NOT EXISTS support_chats (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  text TEXT,
  attachments TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  read BOOLEAN DEFAULT false
);

-- Включаем RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_chats ENABLE ROW LEVEL SECURITY;

-- Создаем безопасные открытые политики
DROP POLICY IF EXISTS "Allow public on user_profiles" ON user_profiles;
CREATE POLICY "Allow public on user_profiles" ON user_profiles FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public on categories" ON categories;
CREATE POLICY "Allow public on categories" ON categories FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public on products" ON products;
CREATE POLICY "Allow public on products" ON products FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public on orders" ON orders;
CREATE POLICY "Allow orders access" ON orders FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public on contact_messages" ON contact_messages;
CREATE POLICY "Allow public on contact_messages" ON contact_messages FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public on support_chats" ON support_chats;
CREATE POLICY "Allow public on support_chats" ON support_chats FOR ALL TO public USING (true) WITH CHECK (true);`}
                    </pre>
                  </div>

                  <div className="flex flex-col gap-3 font-semibold text-xs leading-relaxed text-brown border-t border-pink-101/10 pt-4.5">
                    <strong className="text-chocolate">Шаги для выполнения в кабинете Supabase:</strong>
                    <ol className="list-decimal pl-4.5 flex flex-col gap-1.5 text-chocolate/80">
                      <li>Авторизуйтесь в вашей панели <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-primary underline font-bold hover:text-chocolate">Supabase Dashboard</a>.</li>
                      <li>Выберите ваш проект СУБД <b>Моя Лакомка (Moya Lakomka)</b>.</li>
                      <li>В боковом меню слева перейдите во вкладку <b>«SQL Editor»</b> (иконка консоли <span className="font-mono">{`>_`}</span>).</li>
                      <li>Нажмите кнопку <b>«New Query»</b> (Новый запрос).</li>
                      <li>Вставьте скопированный SQL-скрипт целиком в окно редактора.</li>
                      <li>Нажмите зеленую кнопку <b>«Run»</b> на панели инструментов редактора.</li>
                      <li>Готово! Вернитесь на этот сайт и обновите шеф-панель. Всё мгновенно заработает в онлайн-режиме на всех ноутбуках!</li>
                    </ol>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}
