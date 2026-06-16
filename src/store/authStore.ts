import { create } from "zustand";
import { UserProfile } from "../types";
import { supabase } from "../lib/supabase";

interface AuthState {
  user: UserProfile | null;
  registrationEmail: string | null;
  isAwaitingVerification: boolean;
  login: (user: UserProfile) => void;
  logout: () => void;
  updateUser: (updatedUser: Partial<UserProfile>) => void;
  setRegistrationEmail: (email: string | null) => void;
  setIsAwaitingVerification: (value: boolean) => void;
}

const getProfileFromUser = (sbUser: any): UserProfile | null => {
  if (!sbUser) return null;
  const userEmail = (sbUser.email || "").trim().toLowerCase();
  return {
    id: sbUser.id,
    fullName: sbUser.user_metadata?.fullName || sbUser.user_metadata?.full_name || "Гость",
    phone: sbUser.user_metadata?.phone || "",
    email: sbUser.email || "",
    role: userEmail === "sarfaroz038@gmail.com" ? "admin" : "customer",
    createdAt: sbUser.created_at || new Date().toISOString(),
    notificationsEnabled: sbUser.user_metadata?.notificationsEnabled ?? true,
    promoCode: sbUser.user_metadata?.promoCode,
    bonusPoints: sbUser.user_metadata?.bonusPoints || 0,
    friendsInvited: sbUser.user_metadata?.friendsInvited || 0
  };
};

export const useAuthStore = create<AuthState>((set) => {
  // Настраиваем мгновенное слушание событий авторизации Supabase
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      const profile = getProfileFromUser(session.user);
      set({ user: profile });
      if (profile) {
        localStorage.setItem("lakomka_user", JSON.stringify(profile));
      }
    } else {
      // ПРОВЕРКА: Если локально сохранен админский bypass, не затираем его при инициализации
      try {
        const saved = localStorage.getItem("lakomka_user");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.email === "sarfaroz038@gmail.com" && parsed.id === "sarfaroz-bypass-id-12345") {
            // Это наш админ-байпас, не трогаем его!
            return;
          }
        }
      } catch (err) {
        console.error("Error reading saved user bypass in listener", err);
      }

      set({ user: null });
      localStorage.removeItem("lakomka_user");
    }
  });

  const getInitialUser = (): UserProfile | null => {
    try {
      const saved = localStorage.getItem("lakomka_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  };

  return {
    user: getInitialUser(),
    registrationEmail: null,
    isAwaitingVerification: false,
    setRegistrationEmail: (email) => set({ registrationEmail: email }),
    setIsAwaitingVerification: (value) => set({ isAwaitingVerification: value }),
    login: (user) => {
      localStorage.setItem("lakomka_user", JSON.stringify(user));
      set({ user });
    },
    logout: () => {
      supabase.auth.signOut().catch(console.error);
      localStorage.removeItem("lakomka_user");
      set({ user: null });
    },
    updateUser: (updatedUser) => {
      set((state) => {
        if (!state.user) return {};
        const newUser = { ...state.user, ...updatedUser };
        localStorage.setItem("lakomka_user", JSON.stringify(newUser));

        // Также обновляем пользовательские метаданные в Supabase Auth
        supabase.auth.updateUser({
          data: {
            fullName: newUser.fullName,
            phone: newUser.phone,
            notificationsEnabled: newUser.notificationsEnabled,
            promoCode: newUser.promoCode,
            bonusPoints: newUser.bonusPoints,
            friendsInvited: newUser.friendsInvited
          }
        }).catch(console.error);

        return { user: newUser };
      });
    },
  };
});

