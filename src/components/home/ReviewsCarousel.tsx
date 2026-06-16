import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Review } from "../../types";
import { motion, AnimatePresence } from "motion/react";
import { Quote, ChevronLeft, ChevronRight, Star, Send } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useToastStore } from "../../store/toastStore";
import { supabase } from "../../lib/supabase";

interface ReviewsCarouselProps {
  reviews: Review[];
}

export function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  
  const [localReviews, setLocalReviews] = useState<Review[]>(reviews);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Form states
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLocalReviews(reviews);
  }, [reviews]);

  useEffect(() => {
    if (!localReviews.length) return;
    // Automate sliding rotation every 4.5 seconds
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % localReviews.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [localReviews.length]);

  const handlePrev = () => {
    if (!localReviews.length) return;
    setCurrentIndex((prev) => (prev === 0 ? localReviews.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (!localReviews.length) return;
    setCurrentIndex((prev) => (prev + 1) % localReviews.length);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      addToast("Пожалуйста, зарегистрируйтесь или войдите, чтобы оставить отзыв", "error");
      return;
    }

    const reviewText = text.trim();
    if (!reviewText) {
      addToast("Пожалуйста, напишите текст вашего отзыва!", "error");
      return;
    }

    setSubmitting(true);

    const reviewBody = {
      name: user.fullName,
      rating: rating,
      text: reviewText
    };

    try {
      // 1. Постим в Supabase
      const { data: newRevData, error } = await supabase.from("reviews").insert({
        customer_name: user.fullName,
        rating: rating,
        text: reviewText
      }).select().single();

      if (error) {
        throw error;
      }

      const newReview: Review = {
        id: newRevData.id,
        name: newRevData.customer_name,
        rating: newRevData.rating,
        text: newRevData.text,
        date: newRevData.created_at || new Date().toISOString()
      };

      // Обновляем локальное состояние у карусели
      const updatedList = [newReview, ...localReviews];
      setLocalReviews(updatedList);
      setCurrentIndex(0); // показать новый отзыв сразу!
      setText("");
      setRating(5);
      addToast("Спасибо за ваш отзыв! Он украсил нашу карусель отзывов! 🎂✨", "success");

    } catch (err: any) {
      addToast(err?.message || "Не удалось отправить отзыв", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const current = localReviews[currentIndex];

  return (
    <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto w-full overflow-hidden flex flex-col gap-8">
      
      {/* Title */}
      <div className="text-center flex flex-col gap-2">
        <span className="font-accent text-primary text-xl font-bold">Сердечные отзывы</span>
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-chocolate">
          Что говорят наши любимые гости
        </h2>
      </div>

      {localReviews.length > 0 && current ? (
        <>
          {/* Slide frame */}
          <div className="relative bg-white pt-10 pb-8 px-6 sm:px-12 rounded-3xl shadow-sm border border-pink-100/10 min-h-[220px] flex flex-col items-center justify-center text-center">
            
            {/* Quote watermark */}
            <Quote className="absolute top-4 left-6 w-12 h-12 text-pink-100 opacity-40 stroke-[1.5]" />

            {/* Swipe Slide Animation */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col items-center gap-4 w-full"
              >
                {/* Stars rating */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: current.rating || 5 }).map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-caramel stroke-caramel filter drop-shadow-xs" />
                  ))}
                </div>

                <p className="font-sans text-sm sm:text-base text-chocolate/85 leading-relaxed italic max-w-2xl px-2">
                  «{current.text}»
                </p>

                <div className="flex flex-col items-center mt-2">
                  <span className="font-display font-bold text-base text-chocolate leading-tight">
                    {current.name}
                  </span>
                  <span className="font-sans text-[11px] text-brown/75 font-semibold mt-0.5">
                    Гость · {current.date}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Arrow Buttons */}
            <div className="absolute inset-y-0 left-2 sm:left-4 flex items-center">
              <button
                onClick={handlePrev}
                className="p-2 rounded-full bg-cream/60 hover:bg-primary hover:text-white text-chocolate/70 transition-all shadow-xs active:scale-90 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
            <div className="absolute inset-y-0 right-2 sm:right-4 flex items-center">
              <button
                onClick={handleNext}
                className="p-2 rounded-full bg-cream/60 hover:bg-primary hover:text-white text-chocolate/70 transition-all shadow-xs active:scale-90 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>

          {/* Nav dots */}
          <div className="flex items-center justify-center gap-2 mt-[-5px]">
            {localReviews.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx ? "w-6 bg-primary" : "w-2 bg-pink-200"
                }`}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center text-brown text-sm italic py-8 bg-white rounded-3xl border border-pink-100/10">
          Пока отзывов нет. Станьте первым, кто оставит теплые слова!
        </div>
      )}

      {/* REVIEW ADDITION FORM CARD */}
      <div className="bg-gradient-to-br from-pink-50/20 to-pink-100/10 p-6 sm:p-8 rounded-3.5xl border border-pink-100/15 shadow-sm mt-4 flex flex-col gap-6">
        <div className="text-center flex flex-col gap-1">
          <h3 className="font-display font-extrabold text-lg text-chocolate">Поделитесь вашим сладким настроением!</h3>
          <p className="font-sans text-xs text-brown max-w-md mx-auto">
            Оцените нашу кондитерскую, чтобы мы знали, как сделать ваш день ещё вкуснее и ярче. Котик передаст отзыв Марине на кухню! 🍬
          </p>
        </div>

        {user ? (
          <form onSubmit={handleSubmitReview} className="flex flex-col gap-4">
            {/* Rating Star Selection */}
            <div className="flex flex-col items-center gap-1.5 justify-center">
              <span className="text-xs font-bold text-chocolate/80">Ваша оценка:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onMouseEnter={() => setHoverRating(val)}
                    onMouseLeave={() => setHoverRating(null)}
                    onClick={() => setRating(val)}
                    className="p-1 cursor-pointer transition-all hover:scale-115 active:scale-90 bg-transparent border-0 outline-hidden"
                  >
                    <Star
                      className={`w-7 h-7 stroke-caramel transition-colors duration-200 ${
                        val <= (hoverRating ?? rating)
                          ? "fill-caramel text-caramel filter drop-shadow-[0_2px_4px_rgba(217,119,6,0.25)]"
                          : "text-chocolate/15 fill-transparent"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Review Comment Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-chocolate/85">Текст вашего отзыва</label>
              <textarea
                rows={3}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Расскажите, какой торт понравился больше всего или как прошел визит в нашу кондитерскую в Игриме..."
                className="w-full p-4 text-xs font-bold rounded-xl border border-pink-101/15 bg-white text-chocolate placeholder-chocolate/35 focus:outline-hidden focus:border-primary transition-all resize-none shadow-3xs"
              />
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-primary hover:bg-primary/95 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-pink-100/40 cursor-pointer transition-all active:scale-95 disabled:bg-chocolate/30 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Секундочку, отправляем письмо...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Отправить отзыв</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="text-center p-6 border-2 border-dashed border-pink-100/30 rounded-2xl bg-white/70 flex flex-col items-center gap-4">
            <span className="text-xs font-bold text-chocolate/75">
              Чтобы оставить личный отзыв об Игримских кондитерских чудесах, вам необходимо войти в систему.
            </span>
            <Link
              to="/auth"
              className="px-6 py-3 bg-primary hover:bg-primary/95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition-all active:scale-95 text-center"
            >
              Войти или Создать Аккаунт 💖
            </Link>
          </div>
        )}
      </div>

    </section>
  );
}
