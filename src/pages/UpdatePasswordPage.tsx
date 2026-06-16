import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { useAuth } from "../hooks/useAuth";
import { Lock, Sparkles, Check } from "lucide-react";
import { motion } from "motion/react";

export function UpdatePasswordPage() {
  const navigate = useNavigate();
  const { updateUserPassword, loading } = useAuth();
  
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorText, setErrorText] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText("");

    if (!password || password.length < 6) {
      setErrorText("Пароль должен содержать минимум 6 символов");
      return;
    }

    if (password !== confirmPassword) {
      setErrorText("Пароли не совпадают");
      return;
    }

    const res = await updateUserPassword(password);
    if (res && res.error) {
      setErrorText(res.error.message || "Не удалось обновить пароль");
    } else if (res && res.success) {
      setSuccess(true);
      setTimeout(() => {
        navigate("/auth");
      }, 3000);
    }
  };

  return (
    <Layout>
      <div className="max-w-md mx-auto px-4 py-16 w-full flex-1 flex flex-col justify-center items-center gap-6">
        <div className="bg-white p-6 sm:p-8 rounded-3.5xl border border-pink-101/10 shadow-sm w-full relative overflow-hidden flex flex-col gap-6">
          <div className="text-center flex flex-col gap-1.5">
            <span className="text-4xl">🔑</span>
            <h1 className="font-display font-black text-2xl text-chocolate">
              Новый пароль
            </h1>
            <p className="font-sans text-xs text-brown leading-relaxed select-none">
              Пожалуйста, введите и подтвердите ваш новый постоянный пароль для входа.
            </p>
          </div>

          {success ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-3 text-center py-6"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center">
                <Check className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="font-semibold text-sm text-chocolate">Пароль успешно обновлен!</span>
              <p className="text-xs text-brown/70">Сейчас мы перенаправим вас на страницу входа...</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {errorText && (
                <span className="text-xs text-rose-500 font-bold text-center bg-rose-50 border border-rose-100 p-2.5 rounded-xl block">
                  {errorText}
                </span>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-chocolate/85">
                  Новый пароль <strong className="text-rose-500">*</strong>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-chocolate/40" />
                  <input
                    type="password"
                    placeholder="Минимум 6 символов"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/20 text-chocolate placeholder-chocolate/35 focus:outline-hidden focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-chocolate/85">
                  Подтвердите пароль <strong className="text-rose-500">*</strong>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-chocolate/40" />
                  <input
                    type="password"
                    placeholder="Повторите ввод пароля"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border border-pink-101/15 bg-cream/20 text-chocolate placeholder-chocolate/35 focus:outline-hidden focus:border-primary transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-4 bg-primary hover:bg-primary/95 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-pink-100 flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 disabled:bg-chocolate/35"
              >
                {loading ? "Сохранение..." : "Сохранить новый пароль"}
              </button>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}
export default UpdatePasswordPage;
