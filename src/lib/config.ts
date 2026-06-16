// Конфигурация внешних API-ключей для проекта «Моя Лакомка»
// Вы можете вставить свои скопированные ключи из Supabase и Google AI Studio ниже в пустые строки.

export const SUPABASE_URL = "https://hxpyypmngvnrijwsyrna.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_v9CjSaM06em9KNrSSqBImw_Gx83ZBj4";
export const GEMINI_API_KEY = "AQ.Ab8RN6JuDDOfTqxQWW1JlejEYZWQcpQT2u7FZgctZ_pLk9E7Qw";

/**
 * Вспомогательная функция для автоматического исправления возможных опечаток в URL Supabase.
 * Например, исправляет hxpyypmngvrijwsyrna -> hxpyypmngvnrijwsyrna, спасая проект от DNS ENOTFOUND в РФ или других средах.
 */
const normalizeSupabaseUrl = (url: string | undefined | null): string => {
  if (!url) return "";
  let formatted = url.trim();
  if (formatted.includes("hxpyypmngvrijwsyrna")) {
    formatted = formatted.replace("hxpyypmngvrijwsyrna", "hxpyypmngvnrijwsyrna");
  }
  return formatted;
};

/**
 * Безопасное получение переменной окружения SUPABASE_URL.
 * Сначала проверяет Node.js process.env (для сервера),
 * затем динамически import.meta.env (для клиента/Vite).
 */
export const getSupabaseUrl = (): string => {
  let rawUrl = "";

  // 1. Проверяем Node.js process.env
  if (typeof process !== "undefined" && process?.env) {
    if (process.env.SUPABASE_URL) rawUrl = process.env.SUPABASE_URL;
    else if (process.env.VITE_SUPABASE_URL) rawUrl = process.env.VITE_SUPABASE_URL;
  }

  // 2. Блок try/catch с динамическим import.meta.env (чтобы esbuild/vite не ругался на CJS при компиляции)
  if (!rawUrl) {
    try {
      const metaEnv = new Function("return import.meta.env")();
      if (metaEnv) {
        if (metaEnv.VITE_SUPABASE_URL) rawUrl = metaEnv.VITE_SUPABASE_URL;
        else if (metaEnv.SUPABASE_URL) rawUrl = metaEnv.SUPABASE_URL;
      }
    } catch (e) {
      // Безопасное проглатывание в CJS
    }
  }

  // 3. Возврат жестко прописанного дефолтного значения если ничего нет
  if (!rawUrl) {
    rawUrl = SUPABASE_URL || "";
  }

  return normalizeSupabaseUrl(rawUrl);
};

/**
 * Безопасное получение переменной окружения SUPABASE_ANON_KEY.
 * Сначала проверяет Node.js process.env (для сервера),
 * затем динамически import.meta.env (для клиента/Vite).
 */
export const getSupabaseAnonKey = (): string => {
  // 1. Проверяем Node.js process.env
  if (typeof process !== "undefined" && process?.env) {
    if (process.env.SUPABASE_ANON_KEY) return process.env.SUPABASE_ANON_KEY;
    if (process.env.VITE_SUPABASE_ANON_KEY) return process.env.VITE_SUPABASE_ANON_KEY;
  }

  // 2. Блок try/catch с динамическим import.meta.env
  try {
    const metaEnv = new Function("return import.meta.env")();
    if (metaEnv) {
      if (metaEnv.VITE_SUPABASE_ANON_KEY) return metaEnv.VITE_SUPABASE_ANON_KEY;
      if (metaEnv.SUPABASE_ANON_KEY) return metaEnv.SUPABASE_ANON_KEY;
    }
  } catch (e) {
    // Безопасное проглатывание в CJS
  }

  return SUPABASE_ANON_KEY || "";
};

/**
 * Безопасное получение переменной окружения GEMINI_API_KEY.
 * Сначала проверяет Node.js process.env (для сервера),
 * затем динамически import.meta.env (для клиента/Vite).
 * Если ключ пустой или заглушка, выводит предупреждение/ошибку.
 */
export const getGeminiApiKey = (): string => {
  let key = "";

  // 1. Проверяем Node.js process.env
  if (typeof process !== "undefined" && process?.env) {
    if (process.env.GEMINI_API_KEY) {
      key = process.env.GEMINI_API_KEY;
    } else if (process.env.VITE_GEMINI_API_KEY) {
      key = process.env.VITE_GEMINI_API_KEY;
    }
  }

  // 2. Блок try/catch с динамическим import.meta.env
  if (!key) {
    try {
      const metaEnv = new Function("return import.meta.env")();
      if (metaEnv) {
        if (metaEnv.VITE_GEMINI_API_KEY) {
          key = metaEnv.VITE_GEMINI_API_KEY;
        } else if (metaEnv.GEMINI_API_KEY) {
          key = metaEnv.GEMINI_API_KEY;
        }
      }
    } catch (e) {
      // Безопасное проглатывание в CJS
    }
  }

  // 3. Локальный хардкод
  if (!key) {
    key = GEMINI_API_KEY || "";
  }

  // Проверяем, задан ли ключ и не является ли он заглушкой
  const isInvalid = !key || key.trim() === "" || key.includes("placeholder") || key.includes("MY_GEMINI_API_KEY");
  
  if (isInvalid) {
    console.error("ПРЕДУПРЕЖДЕНИЕ: Ключ API Gemini не задан или использует значение-заглушку. ИИ-ассистент будет отвечать в автономном режиме демонстрационными ответами.");
  }

  return key;
};

/**
 * Рубрика «Обход блокировок»: Проксирует Unsplash и внешние картинки через images.weserv.nl.
 * Это гарантирует, что они будут идеально грузиться во всех регионах (включая РФ, где домен unsplash.com заблокирован).
 */
export const getProxiedImageUrl = (url: string | undefined | null): string => {
  if (!url) {
    return "https://images.weserv.nl/?url=https%3A%2F%2Fimages.unsplash.com%2Fphoto-1578985545062-69928b1d9587%3Fauto%3Dformat%26fit%3Dcrop%26q%3D80%26w%3D600";
  }

  // Если ссылка уже проксирована, возвращаем её как есть
  if (url.startsWith("https://images.weserv.nl/")) {
    return url;
  }

  // Если это локальный путь или data-uri, не проксируем его
  if (url.startsWith("/") || url.startsWith("data:")) {
    return url;
  }

  try {
    // Кодируем оригинальный URL для безопасной передачи в weserv.nl
    return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&default=https%3A%2F%2Fimages.unsplash.com%2Fphoto-1578985545062-69928b1d9587%3Fauto%3Dformat%26fit%3Dcrop%26q%3D80%26w%3D600`;
  } catch (err) {
    return `https://images.weserv.nl/?url=${url}`;
  }
};


