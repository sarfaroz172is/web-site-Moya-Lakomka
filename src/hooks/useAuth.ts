import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/authStore";
import { useToastStore } from "../store/toastStore";
import { UserProfile } from "../types";

export function useAuth() {
  const [loading, setLoading] = useState(false);
  const { login, logout } = useAuthStore();
  const { addToast } = useToastStore();

  const register = async (email: string, password: string, fullName: string, phone: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            fullName,
            phone,
          },
        },
      });

      if (error) {
        addToast(`Ошибка регистрации: ${error.message}`, "error");
        return { error };
      }

      // Если требуется подтверждение по почте (сессия не создана сразу)
      if (data.user && !data.session) {
        addToast("Регистрация успешна! Пожалуйста, проверьте свою почту для подтверждения аккаунта 🍰", "success");
        return { success: true, emailConfirmationRequired: true };
      }

      if (data.user && data.session) {
        const checkEmail = (data.user.email || email || "").trim().toLowerCase();
        const profile: UserProfile = {
          id: data.user.id,
          fullName: data.user.user_metadata?.fullName || fullName,
          phone: data.user.user_metadata?.phone || phone,
          email: data.user.email || email,
          role: checkEmail === "sarfaroz038@gmail.com" ? "admin" : "customer",
          createdAt: data.user.created_at || new Date().toISOString(),
        };
        login(profile);
        addToast("Добро пожаловать в Мою Лакомку! ☕✨", "success");
        return { success: true, profile };
      }

      return { error: new Error("Произошла неизвестная ошибка при регистрации") };
    } catch (err: any) {
      addToast(err?.message || "Произошла ошибка при регистрации", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("email not confirmed") || msg.includes("confirm your email")) {
          addToast("Пожалуйста, подтвердите вашу электронную почту перед входом! ✉️", "error");
        } else if (msg.includes("invalid login credentials") || msg.includes("invalid credentials")) {
          addToast("Неверный адрес почты или пароль! 🍫", "error");
        } else {
          addToast(`Ошибка входа: ${error.message}`, "error");
        }
        return { error };
      }

      if (data.user) {
        const checkEmail = (data.user.email || email || "").trim().toLowerCase();
        const profile: UserProfile = {
          id: data.user.id,
          fullName: data.user.user_metadata?.fullName || data.user.user_metadata?.full_name || "Гость",
          phone: data.user.user_metadata?.phone || "",
          email: data.user.email || email,
          role: checkEmail === "sarfaroz038@gmail.com" ? "admin" : "customer",
          createdAt: data.user.created_at || new Date().toISOString(),
        };
        login(profile);
        addToast("С возвращением в Мою Лакомку! 🎉🍒", "success");
        return { success: true, profile };
      }

      return { error: new Error("Пользователь не найден") };
    } catch (err: any) {
      addToast(err?.message || "Произошла ошибка при входе", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const sendEmailOtp = async (email: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        addToast(`Ошибка отправки кода: ${error.message}`, "error");
        return { error };
      }

      addToast("Код подтверждения отправлен на вашу почту! 🎂", "success");
      return { success: true };
    } catch (err: any) {
      addToast(err?.message || "Не удалось отправить код на почту", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const sendPhoneOtp = async (phone: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: phone.trim(),
      });

      if (error) {
        addToast(`Ошибка отправки СМС: ${error.message}`, "error");
        return { error };
      }

      addToast("Код подтверждения отправлен на ваш телефон посредством СМС! 📱🍰", "success");
      return { success: true };
    } catch (err: any) {
      addToast(err?.message || "Не удалось отправить СМС с кодом", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpCode = async (params: { email?: string; phone?: string; token: string; type: "email" | "sms" }) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: params.email,
        phone: params.phone,
        token: params.token,
        type: params.type,
      });

      if (error) {
        addToast(`Ошибка проверки кода: ${error.message}`, "error");
        return { error };
      }

      if (data.user) {
        const checkEmail = (data.user.email || params.email || "").trim().toLowerCase();
        const profile: UserProfile = {
          id: data.user.id,
          fullName: data.user.user_metadata?.fullName || data.user.user_metadata?.full_name || "Гость",
          phone: data.user.user_metadata?.phone || params.phone || "",
          email: data.user.email || params.email || "",
          role: checkEmail === "sarfaroz038@gmail.com" ? "admin" : "customer",
          createdAt: data.user.created_at || new Date().toISOString(),
        };
        login(profile);
        addToast("Авторизация успешно пройдена! Рады вас видеть ☕🧁", "success");
        return { success: true, profile };
      }

      return { error: new Error("Пользователь не найден") };
    } catch (err: any) {
      addToast(err?.message || "Не удалось верифицировать код", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/update-password",
      });

      if (error) {
        addToast(`Ошибка восстановления пароля: ${error.message}`, "error");
        return { error };
      }

      addToast("Ссылка для смены пароля отправлена на ваш Email! ✉️🧁", "success");
      return { success: true };
    } catch (err: any) {
      addToast(err?.message || "Не удалось отправить запрос на восстановление", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const updateUserPassword = async (newPassword: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        addToast(`Ошибка обновления пароля: ${error.message}`, "error");
        return { error };
      }

      addToast("Новый пароль успешно сохранен! 🥧✨", "success");
      return { success: true };
    } catch (err: any) {
      addToast(err?.message || "Не удалось сохранить новый пароль", "error");
      return { error: err };
    } finally {
      setLoading(false);
    }
  };

  const logoutUser = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
      logout();
      addToast("Вы успешно вышли из кабинета", "info");
    } catch (err: any) {
      addToast("Ошибка при выходе", "error");
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    register,
    signIn,
    sendEmailOtp,
    sendPhoneOtp,
    verifyOtpCode,
    sendPasswordReset,
    updateUserPassword,
    logout: logoutUser,
  };
}
export default useAuth;
