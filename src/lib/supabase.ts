import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl, getSupabaseAnonKey } from "./config";

const supabaseUrl = getSupabaseUrl();
const supabaseAnonKey = getSupabaseAnonKey();

// Инициализируем клиент Supabase
// Если URL и анон-ключ не заполнены пользователем, мы используем безопасные заглушки, 
// чтобы приложение не падало при сборке и запуске.
export const supabase = createClient(
  supabaseUrl || "https://xxxplaceholderproject.supabase.co",
  supabaseAnonKey || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder"
);
