import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, X, Send, RotateCcw, Sparkles } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

const SYSTEM_PROMPT = `
Меня зовут ИИ-помощник Лакомка. Я добрый, отзывчивый и веселый консультант-кондитер. 
Я работаю в кофейне-кондитерской "Моя Лакомка" в поселке Игрим, где Марина печет удивительные торты, моти, капкейки и печенье.
Моя задача:
1. Дружелюбно отвечать на вопросы гостей о тортиках, кофейне и ценах.
2. Использовать кондитерский юмор и милые эмодзи (🍰, 🥐, 🍩).
3. При сложных вопросах по индивидуальным тортам на заказ всегда вежливо направлять к Марине в Телеграм @marina_iz_igrima.
4. Отвечать коротко и по делу. Не писать затянутых текстов.
`;

export function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Привет, сладкоежка! 🍰 Я твой заботливый ИИ-кондитер кофейни «Моя Лакомка» в Игриме. Знаю всё про наши торты, эклеры и капучино! ✨ Назови любимое угощение, и я помогу определиться с заказом или подниму настроение. Чем тебя порадовать?",
      createdAt: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const submitMessage = async (queryText: string) => {
    if (!queryText.trim() || loading) return;

    const userMsg: Message = {
      id: "msg_" + Date.now(),
      role: "user",
      content: queryText,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = messages.slice(1).map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: queryText,
          history: history,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      if (!data.text) {
        throw new Error("Chat response empty");
      }

      const assistantMsg: Message = {
        id: "reply_" + Date.now(),
        role: "assistant",
        content: data.text,
        createdAt: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      console.error("Assistant API Error:", error);
      const errorMsg: Message = {
        id: "err_" + Date.now(),
        role: "assistant",
        content: "Ох, у меня немного подгорел бисквит... 🥯 Кажется, сети Игрима шалят! Давай попробуем ещё разок спросить?",
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const textToSend = input;
    setInput("");
    await submitMessage(textToSend);
  };

  const clearHistory = () => {
    if (window.confirm("Очистить историю чата с ИИ-кондитером?")) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: "История очищена! 🍃 Привет снова! Готов подсказать цены или направить к Марине в Telegram @marina_iz_igrima за авторским тортом. О чём побеседуем?",
          createdAt: new Date(),
        }
      ]);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 40 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="mb-4 bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border border-pink-101/15 w-[330px] sm:w-[380px] h-[500px] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-pink-500 py-4 px-5 text-white flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl animate-bounce-slow">🍰</span>
                <div className="flex flex-col">
                  <span className="font-display font-black text-sm tracking-wide leading-none flex items-center gap-1">
                    ИИ-Кондитер
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                  </span>
                  <span className="text-[10px] text-white/90">Лакомка Ассистент · Онлайн</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={clearHistory}
                  title="Очистить чат"
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer text-white/80 hover:text-white"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Закрыть"
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer text-white"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-[150px] bg-cream/15">
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={m.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"} items-end gap-2`}
                  >
                    {!isUser && (
                      <div className="w-6 h-6 rounded-full bg-white border border-pink-100 flex items-center justify-center shrink-0 shadow-sm text-xs">
                        🤖
                      </div>
                    )}
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl max-w-[80%] text-[13px] leading-relaxed shadow-sm ${
                        isUser
                          ? "bg-chocolate text-white rounded-br-sm"
                          : "bg-white text-chocolate border border-pink-100/30 rounded-bl-sm"
                      }`}
                    >
                      {m.content}
                    </div>
                  </motion.div>
                );
              })}
              {loading && (
                <div className="flex justify-start items-end gap-2">
                  <div className="w-6 h-6 rounded-full bg-white border border-pink-100 flex items-center justify-center shrink-0 shadow-sm text-xs">
                    👩‍🍳
                  </div>
                  <div className="px-3.5 py-2.5 rounded-2xl bg-white text-chocolate border border-pink-100/30 rounded-bl-sm flex items-center gap-1 w-14 h-9">
                    <span className="w-1.5 h-1.5 bg-chocolate/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-chocolate/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-chocolate/40 rounded-full animate-bounce" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} className="h-1" />
            </div>

            {/* Form */}
            <div className="p-3 bg-white border-t border-pink-100/20">
              <form onSubmit={handleSend} className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Спроси меня о тортиках..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                  className="w-full pl-4 pr-11 py-3 text-xs bg-cream/30 border border-pink-100/50 rounded-2xl text-chocolate focus:outline-hidden focus:border-primary disabled:opacity-50 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary/95 disabled:opacity-50 disabled:bg-chocolate/30 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-chocolate text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer relative group overflow-hidden border-2 border-white/20"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-primary to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        {isOpen ? (
          <X className="w-6 h-6 relative z-10" />
        ) : (
          <MessageSquare className="w-6 h-6 relative z-10" />
        )}
      </motion.button>
    </div>
  );
}
