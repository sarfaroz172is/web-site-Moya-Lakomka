import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageCircle, Send, Paperclip, Image, FileText, X, User, Check, CheckCheck, Maximize2, Coffee } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { db } from "../lib/db";
import { useToastStore } from "../store/toastStore";

interface Attachment {
  name: string;
  type: string;
  dataUrl: string;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  text: string;
  attachments?: Attachment[];
  createdAt: string;
  read: boolean;
}

export function SupportChat() {
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [viewingAttachment, setViewingAttachment] = useState<Attachment | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load chat messages when open or user changes
  useEffect(() => {
    if (!user) {
      setMessages([]);
      setUnreadCount(0);
      return;
    }

    const fetchMessages = async () => {
      try {
        const msgs = await db.getChatMessages(user.id);
        setMessages(msgs);
        
        // Count unread (sent to customer)
        const unread = msgs.filter(m => !m.read && m.recipientId === user.id).length;
        setUnreadCount(unread);
        
        if (isOpen && unread > 0) {
          // Mark as read
          await db.markMessagesAsRead(user.id, user.id);
          setUnreadCount(0);
        }
      } catch (err) {
        console.error("Failed to load chat messages", err);
      }
    };

    fetchMessages();

    // Listen to local sync events for cross-tab or instant local support simulator
    const handleUpdate = () => {
      fetchMessages();
    };
    window.addEventListener("lakomka_chat_update", handleUpdate);
    
    // Polling interval if supabase doesn't support WebSockets for simple local flow
    const interval = setInterval(fetchMessages, 4000);

    return () => {
      window.removeEventListener("lakomka_chat_update", handleUpdate);
      clearInterval(interval);
    };
  }, [user, isOpen]);

  // Listen to external request to open chat
  useEffect(() => {
    const handleOpenChat = () => {
      setIsOpen(true);
    };
    window.addEventListener("lakomka_open_chat", handleOpenChat);
    return () => {
      window.removeEventListener("lakomka_open_chat", handleOpenChat);
    };
  }, []);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  if (user && user.role === "admin") {
    // Admins have chat integrated in their dashboard, don't show the floating client widget
    return null;
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      if (file.size > 5 * 1024 * 1024) {
        addToast("Размер файла не должен превышать 5 МБ", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        let fileType = "document";
        if (file.type.startsWith("image/")) {
          fileType = "image";
        }

        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            type: fileType,
            dataUrl,
          },
        ]);
        addToast(`Файл "${file.name}" прикреплён`, "info");
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!inputText.trim() && attachments.length === 0) return;

    const textToSend = inputText.trim();
    const currentAttachments = [...attachments];

    // Clear inputs immediately for Snappy responsive UI feel
    setInputText("");
    setAttachments([]);

    try {
      setLoading(true);
      await db.sendChatMessage({
        senderId: user.id,
        senderName: user.fullName,
        recipientId: "admin",
        text: textToSend,
        attachments: currentAttachments,
      });

      // Instantly load to optimize
      const msgs = await db.getChatMessages(user.id);
      setMessages(msgs);
    } catch (err) {
      console.error(err);
      addToast("Не удалось отправить сообщение. Повторите попытку.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Sticky chat toggle bubble on the bottom-LEFT */}
      <div className="fixed bottom-6 left-6 z-30 flex flex-col items-start gap-2">
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.div
              initial={{ scale: 0, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0, y: 10 }}
              className="px-3 py-1 bg-primary text-white text-[10px] font-black rounded-full shadow-lg border border-white uppercase tracking-wider animate-bounce"
            >
              💬 Сообщение от Марины ({unreadCount})
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-14 h-14 bg-chocolate text-cream hover:bg-chocolate/95 hover:scale-105 active:scale-95 rounded-full shadow-2xl flex items-center justify-center cursor-pointer transition-all border border-pink-100/10 float-chat-btn"
          title="Связаться с Администрацией / Техподдержка"
        >
          {isOpen ? <X className="w-6 h-6 animate-spin-once" /> : <MessageCircle className="w-6 h-6" />}
        </button>
      </div>

      {/* Slide-out Sidebar/Dialog of the Customer Support Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 50, x: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50, x: -20 }}
            transition={{ type: "spring", damping: 25, stiffness: 220 }}
            className="fixed bottom-24 left-6 z-30 w-[90vw] sm:w-[380px] h-[500px] bg-white rounded-3xl border border-pink-100/30 shadow-2xl overflow-hidden flex flex-col font-sans"
          >
            {/* Header row */}
            <div className="bg-chocolate text-cream p-4 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-primary/25 rounded-full flex items-center justify-center border border-primary/25 text-primary text-lg">
                  👩‍🍳
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-display font-black text-sm text-white flex items-center gap-1.5">
                    Марина (Поддержка) <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </span>
                  <span className="text-[10px] text-cream/70 font-semibold">Готова помочь в кофейне</span>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-cream/50 hover:text-cream p-1 rounded-lg hover:bg-white/5 transition-colors"
                title="Свернуть чат"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat message threads board */}
            <div className="flex-1 overflow-y-auto p-4 bg-cream/30 flex flex-col gap-3 min-h-[100px]">
              {!user ? (
                <div className="my-auto text-center p-6 flex flex-col items-center gap-4">
                  <Coffee className="w-12 h-12 text-chocolate/30 animate-pulse" />
                  <div className="flex flex-col gap-1.5">
                    <strong className="text-chocolate font-display text-sm">Чат с Администратором</strong>
                    <p className="text-chocolate/60 text-xs font-semibold leading-relaxed">
                      Пожалуйста, авторизуйтесь в личном кабинете, чтобы иметь возможность отправлять чеки, документы и задавать вопросы Марине.
                    </p>
                  </div>
                  <a
                    href="/auth"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 bg-primary hover:bg-primary/95 text-white font-extrabold text-xs rounded-xl shadow-xs transition-transform active:scale-95 text-center uppercase"
                  >
                    Войти в систему
                  </a>
                </div>
              ) : messages.length === 0 ? (
                <div className="my-auto text-center p-6 flex flex-col items-center gap-1.5">
                  <span className="text-3xl">☕🕊️</span>
                  <strong className="text-chocolate font-display text-sm">Начать диалог с поддержкой</strong>
                  <p className="text-chocolate/55 text-[11px] font-semibold leading-relaxed max-w-[240px] mx-auto">
                    Вы можете задать любой вопрос о торте под заказ или прикрепить банковский чек перевода, если ваш заказ ожидает оплаты.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === user.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col max-w-[78%] ${
                        isMe ? "self-end items-end" : "self-start items-start"
                      }`}
                    >
                      <div
                        className={`p-3 rounded-2xl text-xs font-semibold shadow-xs leading-relaxed text-left ${
                          isMe
                            ? "bg-primary text-white rounded-tr-none"
                            : "bg-white text-chocolate rounded-tl-none border border-pink-100/10"
                        }`}
                      >
                        {/* Text */}
                        {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}

                        {/* Attachments rendering */}
                        {m.attachments && m.attachments.length > 0 && (
                          <div className={`flex flex-col gap-2 ${m.text ? "mt-2 pt-2 border-t border-white/10" : ""}`}>
                            {m.attachments.map((att, attIdx) => {
                              const isImage = att.type === "image";
                              return (
                                <div
                                  key={attIdx}
                                  onClick={() => setViewingAttachment(att)}
                                  className={`rounded-lg overflow-hidden border cursor-pointer group relative flex items-center gap-2 p-1.5 ${
                                    isMe
                                      ? "bg-black/10 border-white/10 hover:bg-black/15 text-white"
                                      : "bg-cream/40 border-pink-100/20 hover:bg-cream/70 text-chocolate"
                                  }`}
                                  title="Нажмите, чтобы развернуть во весь экран"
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
                                        <span className="text-[9px] opacity-75">Просмотр картинки</span>
                                      </div>
                                      <Maximize2 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 ml-auto mr-1" />
                                    </>
                                  ) : (
                                    <>
                                      <div className={`p-2 rounded-md ${isMe ? "bg-white/20 text-white" : "bg-primary/10 text-primary"}`}>
                                        <FileText className="w-5 h-5" />
                                      </div>
                                      <div className="flex flex-col overflow-hidden text-left">
                                        <span className="text-[10px] font-bold truncate max-w-[140px]">{att.name}</span>
                                        <span className="text-[9px] opacity-75">Документ / Чек</span>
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

                      {/* Info footer */}
                      <div className="flex items-center gap-1 mt-1 text-[9px] text-chocolate/45 font-semibold">
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isMe && (
                          <span>
                            {m.read ? (
                              <CheckCheck className="w-3 h-3 text-emerald-600 inline" />
                            ) : (
                              <Check className="w-3 h-3 text-chocolate/40 inline" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Attachments picker preview bar */}
            {attachments.length > 0 && (
              <div className="px-4 py-2 border-t border-pink-100/10 bg-white flex flex-wrap gap-2 max-h-[85px] overflow-y-auto">
                {attachments.map((att, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1.5 bg-cream/50 border border-pink-110/10 px-2 py-1 rounded-lg text-[10px] font-semibold text-chocolate max-w-[140px] truncate"
                  >
                    {att.type === "image" ? <Image className="w-3.5 h-3.5 text-primary shrink-0" /> : <FileText className="w-3.5 h-3.5 text-caramel shrink-0" />}
                    <span className="truncate">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(index)}
                      className="text-rose-600 hover:bg-rose-50 rounded-full p-0.5 shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input message form footer */}
            {user && (
              <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-pink-100/10 flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 bg-cream/40 text-chocolate/75 hover:text-primary rounded-xl hover:bg-cream/80 active:scale-95 transition-all text-xs shrink-0 cursor-pointer"
                  title="Прикрепить фото, скриншот оплаты или документ"
                >
                  <Paperclip className="w-4 h-4.5" />
                </button>

                <input
                  type="text"
                  placeholder="Задать вопрос..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={loading}
                  className="flex-1 px-3 py-2.5 bg-cream/20 border border-pink-101/10 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-primary placeholder-chocolate/30 text-chocolate font-sans text-left"
                />

                <button
                  type="submit"
                  disabled={loading || (!inputText.trim() && attachments.length === 0)}
                  className="p-2.5 bg-primary text-white hover:bg-primary/95 active:scale-95 disabled:bg-chocolate/20 disabled:scale-100 rounded-xl transition-all shrink-0 cursor-pointer shadow-sm"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox full-screen attachment viewer Overlay */}
      <AnimatePresence>
        {viewingAttachment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 z-50 flex flex-col items-center justify-center p-4"
          >
            <div className="absolute top-4 right-4 flex items-center gap-3">
              <span className="text-white text-xs font-black select-none max-w-[200px] truncate bg-black/40 px-3 py-1.5 rounded-lg border border-white/10">
                {viewingAttachment.name}
              </span>
              <button
                onClick={() => setViewingAttachment(null)}
                className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all cursor-pointer shadow-lg"
                title="Закрыть просмотр"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="max-w-[95vw] max-h-[80vh] flex flex-col items-center justify-center">
              {viewingAttachment.type === "image" ? (
                <img
                  src={viewingAttachment.dataUrl}
                  alt={viewingAttachment.name}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl border border-white/10 shadow-2xl animate-fade-in"
                />
              ) : (
                <div className="bg-white p-8 rounded-2.5xl max-w-sm w-full text-center flex flex-col items-center gap-4 border border-pink-102">
                  <div className="p-4 bg-primary/10 text-primary rounded-full">
                    <FileText className="w-12 h-12" />
                  </div>
                  <div className="flex flex-col">
                    <strong className="text-chocolate font-display text-sm leading-tight text-center">{viewingAttachment.name}</strong>
                    <span className="text-chocolate/55 text-xs font-semibold mt-1">Документ загружен успешно</span>
                  </div>
                  <a
                    href={viewingAttachment.dataUrl}
                    download={viewingAttachment.name}
                    className="w-full py-3 bg-chocolate hover:bg-chocolate/95 text-cream font-bold text-xs rounded-xl uppercase tracking-wider text-center mt-2 cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <span>Скачать документ</span>
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
