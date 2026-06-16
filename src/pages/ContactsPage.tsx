import React, { useState } from "react";
import { Layout } from "../components/layout/Layout";
import { useToastStore } from "../store/toastStore";
import { MapPin, Clock, Send, MessageCircle, Mail, Map, MailCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { db } from "../lib/db";

export function ContactsPage() {
  const { addToast } = useToastStore();

  const [name, setName] = useState("");
  const [contact, setContact] = useState(""); // phone or telegram
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !text.trim()) {
      addToast("Пожалуйста, заполните все поля формы обратной связи", "error");
      return;
    }

    try {
      setLoading(true);
      
      await db.saveContactMessage({
        customer_name: name,
        contact: contact,
        message: text,
      });

      setSuccess(true);
      addToast("Спасибо за весточку! Марина свяжется с вами", "success");
      setName("");
      setContact("");
      setText("");

      // Automatically reset message success dialog after 5s
      setTimeout(() => setSuccess(false), 5000);

    } catch (err) {
      console.error(err);
      addToast("Не удалось отправить сообщение. Пожалуйста, напишите напрямую в Telegram", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-14">
        
        {/* Banner heading */}
        <div className="text-center flex flex-col gap-2">
          <h1 className="font-display font-black text-3.5xl text-chocolate">Контакты «Моя Лакомка»</h1>
          <p className="font-sans text-xs sm:text-sm text-brown max-w-md mx-auto">
            Будем безумно рады ответить на ваши вопросы, обсудить выпечку детских тортов под заказ или сварить вам утренний раф!
          </p>
        </div>

        {/* Info Grid Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start w-full">
          
          {/* Left Grid: Contacts detail list (5/12 column) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            <div className="bg-white p-5 sm:p-6 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-5">
              <h3 className="font-display font-extrabold text-chocolate text-base sm:text-lg border-b border-pink-101/5 pb-2.5">
                Наши координаты
              </h3>

              <ul className="flex flex-col gap-4.5 text-xs sm:text-sm text-chocolate/85 font-semibold">
                
                <li className="flex items-start gap-3">
                  <div className="p-2.5 bg-primary/10 text-primary rounded-xl shrink-0 mt-0.5">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-brown font-extrabold block mb-0.5 uppercase">Адрес кофейни</span>
                    <span className="text-chocolate leading-relaxed">
                      Россия, ХМАО-Югра,
                      <br />
                      пгт. Игрим, ул. Кооперативная, 48А
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="p-2.5 bg-caramel/10 text-caramel rounded-xl shrink-0 mt-0.5">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-brown font-extrabold block mb-0.5 uppercase">Время работы</span>
                    <span className="text-chocolate">Ежедневно с 10:00 до 20:00</span>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="p-2.5 bg-rose-100/40 text-rose-600 rounded-xl shrink-0 mt-0.5">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-brown font-extrabold block mb-0.5 uppercase">Телефон</span>
                    <a
                      href="tel:+79825926697"
                      className="text-primary hover:underline font-bold"
                    >
                      +7 (982) 592-66-97
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <div className="p-2.5 bg-blue-100/40 text-blue-800 rounded-xl shrink-0 mt-0.5">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-brown font-extrabold block mb-0.5 uppercase">Аккаунт в Telegram</span>
                    <a
                      href="https://t.me/marina_iz_igrima"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline font-bold"
                    >
                      @marina_iz_igrima
                    </a>
                  </div>
                </li>

              </ul>
            </div>

            {/* Retro callout design banner */}
            <div className="bg-chocolate text-beige p-5 rounded-3.5xl border border-chocolate/5 shadow-md flex flex-col gap-1.5 justify-center relative overflow-hidden">
              <span className="font-accent text-primary text-xl font-bold">«Вкус теплых воспоминаний»</span>
              <p className="text-[11px] leading-relaxed text-beige/75">
                Если вы едете ко мне издалека или хотите забрать торт на машине, у кофейни есть отличная просторная парковка. Заглядывайте прямо сейчас!
              </p>
            </div>

            {/* Секция живой чат-поддержки */}
            <div className="bg-pink-50/50 p-5 rounded-3.5xl border border-pink-100 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">👩‍🍳💬</span>
                <div className="flex flex-col text-left">
                  <h4 className="font-display font-black text-xs text-chocolate uppercase tracking-wider">Чат поддержки (Марина)</h4>
                  <p className="text-[10px] text-chocolate/65 font-semibold">Для срочных вопросов и отправки чеков</p>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-chocolate/80 font-semibold">
                Если у вас возникла проблема с оплатой заказа, или вы хотите прикрепить банковский чек (подтверждение платежа) либо показать пример авторского торта, вы можете запустить наш чат поддержки!
              </p>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("lakomka_open_chat"))}
                className="w-full py-2.5 bg-chocolate hover:bg-chocolate/95 text-cream font-extrabold text-xs rounded-xl shadow-xs transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider"
              >
                <span>Открыть чат поддержки</span>
              </button>
            </div>

          </div>

          {/* Right Grid: Form feedback message column (7/12 column) */}
          <div className="lg:col-span-7 flex-1 w-full bg-white p-6 sm:p-8 rounded-3.5xl border border-pink-100/10 shadow-sm flex flex-col gap-5">
            
            <div>
              <h3 className="font-display font-extrabold text-chocolate text-base sm:text-lg">Письмо кондитеру</h3>
              <p className="font-sans text-xs text-brown font-semibold leading-relaxed mt-0.5">
                Есть идеи или предложения по вкусам тортиков? Оставьте ваш вопрос в форме пониже!
              </p>
            </div>

            <AnimatePresence mode="wait">
              {success ? (
                
                /* Success animation block alert */
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8 bg-emerald-50 rounded-2.5xl border border-emerald-100 text-center flex flex-col items-center gap-3.5 my-4"
                >
                  <MailCheck className="w-12 h-12 text-emerald-600 animate-bounce" />
                  <div className="flex flex-col">
                    <strong className="text-emerald-800 font-display text-sm">Ваше сообщение успешно улетело Марине!</strong>
                    <span className="text-emerald-700/80 text-xs font-semibold leading-relaxed mt-1">
                      Я бережно прочитаю его и перезвоню в ближайший час. Спасибо за теплые слова!
                    </span>
                  </div>
                </motion.div>

              ) : (
                
                /* Message posting form */
                <form id="feedback-form" onSubmit={handleSubmitMessage} className="flex flex-col gap-4">
                  
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="customer-name" className="text-xs font-bold text-chocolate/85">Как к вам обращаться (ФИО) <strong className="text-rose-500">*</strong></label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      placeholder="Пример: Наталья Смирнова"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="px-3.5 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/25 focus:outline-hidden focus:border-primary text-chocolate placeholder-chocolate/35"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="customer-contact" className="text-xs font-bold text-chocolate/85">Где с вами связаться (Телеграм / Номер сотового) <strong className="text-rose-500">*</strong></label>
                    <input
                      id="customer-contact"
                      type="text"
                      required
                      placeholder="Пример: @natalya_s или +7 (982) OOO-1234"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      className="px-3.5 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/25 focus:outline-hidden focus:border-primary text-chocolate placeholder-chocolate/35"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="customer-message" className="text-xs font-bold text-chocolate/85">Текст вашего вопроса <strong className="text-rose-500">*</strong></label>
                    <textarea
                      id="customer-message"
                      rows={4}
                      required
                      placeholder="Расскажите вашу идею торта..."
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      className="px-3.5 py-3 text-xs font-semibold rounded-xl border border-pink-101/15 bg-cream/25 focus:outline-hidden focus:border-primary text-chocolate placeholder-chocolate/35"
                    />
                  </div>

                  <button
                    id="submit-feedback-btn"
                    type="submit"
                    disabled={loading}
                    className="w-full py-4.5 bg-primary hover:bg-primary/95 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all active:scale-95 disabled:bg-chocolate/30 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    <span>{loading ? "Отправляем..." : "Передать послание"}</span>
                  </button>

                </form>

              )}
            </AnimatePresence>

          </div>

        </div>

        {/* Yandex Maps widget embedding pointing to Igrim location */}
        <section className="flex flex-col gap-5 w-full">
          <div className="flex items-center gap-1.5 self-center lg:self-start">
            <Map className="w-5 h-5 text-primary" />
            <h3 className="font-display font-extrabold text-lg text-chocolate">Как нас найти на карте Игрима</h3>
          </div>

          <div className="aspect-[21/9] w-full rounded-3.5xl overflow-hidden border border-pink-110/10 shadow-lg relative bg-white min-h-[300px]">
            <iframe
              title="Моя Лакомка на Яндекс Картах"
              src="https://yandex.ru/map-widget/v1/?mode=search&text=%D0%98%D0%B3%D1%80%D0%B8%D0%BC,+%D1%83%D0%BB%D0%B8%D1%86%D0%B0+%D0%9A%D0%BE%D0%BE%D0%BF%D0%B5%D1%80%D0%B0%D1%82%D0%B8%D0%B2%D0%BD%D0%B0%D1%8F,+48%D0%90"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen={true}
              loading="lazy"
            />
          </div>
        </section>

      </div>
    </Layout>
  );
}
