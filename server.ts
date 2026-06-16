import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API POST for Chat with smart grounding on menu items
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      const lower = (message || "").toLowerCase();
      let text = "";

      // 1. Build context of current products for the AI of "Моя Лакомка"
      let productsContextStr = "";
      interface SimpleProd {
        name: string;
        price: number;
        weight_text?: string;
        ingredients?: string;
        description?: string;
      }
      let foundProds: SimpleProd[] = [];

      try {
        const { createClient } = await import("@supabase/supabase-js");
        const supUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://hxpyypmngvnrijwsyrna.supabase.co";
        const supKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_v9CjSaM06em9KNrSSqBImw_Gx83ZBj4";
        const sb = createClient(supUrl, supKey);
        
        // Fetch only deletedIds to filter out
        let deletedIds: string[] = [];
        try {
          // Since server does not have direct access to localStorage, we filter on client, 
          // but let's query the latest products and also fallback to seed if needed.
          // We can also let the client send the deleted IDs or just read from supabase
        } catch {}

        const { data: dbProds } = await sb.from('products').select('*');
        if (dbProds && dbProds.length > 0) {
          foundProds = dbProds.map((p: any) => ({
            name: p.name,
            price: p.price,
            weight_text: p.weight_text || (p.weight_grams ? p.weight_grams + ' г' : ''),
            ingredients: p.ingredients,
            description: p.description
          }));
        }
      } catch (err) {
        console.warn("Could not load dynamic products in chat context from Supabase:", err);
      }

      if (foundProds.length === 0) {
        try {
          const { seedProducts } = await import("./src/lib/seed");
          foundProds = seedProducts.map(p => ({
            name: p.name,
            price: p.price,
            weight_text: p.weightText || (p.weightGrams ? p.weightGrams + ' г' : ''),
            ingredients: p.ingredients,
            description: p.description
          }));
        } catch (e) {
          console.warn("Could not load backup seed products in chat context:", e);
        }
      }

      if (foundProds.length > 0) {
        productsContextStr = foundProds.map(p => {
          return `- Название: "${p.name}"\n  Цена: ${p.price} руб.\n  Вес/Объем: ${p.weight_text || 'Не указан'}\n  Состав/Ингредиенты: ${p.ingredients || 'Не указан'}\n  Описание: ${p.description || 'Нет'}`;
        }).join("\n\n");
      }

      // 2. High-precision matcher: if user asks for specific product from our list, extract it to make sure Gemini answers perfectly.
      let explicitlyMatchedProducts: SimpleProd[] = [];
      for (const p of foundProds) {
        const cleanName = p.name.toLowerCase();
        // If query contains the full name or part of it
        if (lower.includes(cleanName) || cleanName.includes(lower)) {
          explicitlyMatchedProducts.push(p);
        } else {
          // Token matches
          const tokens = cleanName.replace(/[^a-zа-яё0-9]/g, " ").split(/\s+/).filter(t => t.length > 3);
          let matchCount = 0;
          for (const token of tokens) {
            if (lower.includes(token)) matchCount++;
          }
          if (tokens.length > 0 && matchCount >= Math.ceil(tokens.length * 0.6)) {
            explicitlyMatchedProducts.push(p);
          }
        }
      }

      let groundingPromptText = "";
      if (explicitlyMatchedProducts.length > 0) {
        groundingPromptText = `КЛИЕНТ ИНТЕРЕСУЕТСЯ СЛЕДУЮЩИМИ КОНКРЕТНЫМИ ТОВАРАМИ РЯДОМ С НАЗВАНИЕМ:\n` +
          explicitlyMatchedProducts.map(p => 
            `-> ТОВАР: "${p.name}"\n   СТРОГАЯ ЦЕНА: ${p.price} рублей.\n   ВЕС/ОБЪЕМ: ${p.weight_text}\n   ТОЧНЫЙ СОСТАВ: ${p.ingredients || "Информация о составе уточняется"}\n   ОПИСАНИЕ: ${p.description || ""}`
          ).join("\n\n") + 
          `\n\nВНИМАНИЕ: Обязательно в ответе назови именно эти цены (${explicitlyMatchedProducts.map(p => `${p.name}: ${p.price} руб`).join(", ")}) и именно этот состав! Не выдумывай другие цены! Если клиент спросил цену или состав, ты ДОЛЖЕН четко написать эти цифры и эти ингредиенты!`;
      }

      const apiKey = process.env.GEMINI_API_KEY || "AQ.Ab8RN6JuDDOfTqxQWW1JlejEYZWQcpQT2u7FZgctZ_pLk9E7Qw";
      
      // If we have an API key, try to use it
      if (apiKey && apiKey.trim() !== "" && !apiKey.startsWith("YOUR_")) {
        try {
          const ai = new GoogleGenAI({
            apiKey: apiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              }
            }
          });

          const chat = ai.chats.create({
            model: "gemini-3.5-flash",
            history: history || [],
            config: {
              systemInstruction: `Меня зовут ИИ-помощник Лакомка. Я добрый, отзывчивый, супер-информативный и веселый консультант-кондитер уютной кофейни "Моя Лакомка" в поселке Игрим (ул. Кооперативная, д. 48А), где Марина (@marina_iz_igrima) печет легендарные шедевры: торты, моти, капкейки, пирожные и печенье.

ТВОЯ ГЛАВНАЯ ЦЕЛЬ:
Предоставлять абсолютно точную и достоверную информацию о цене, составе, весе наших десертов из меню! Любые вопросы о ценах, составе, ингредиентах или ассортименте заставляют тебя заглянуть в ПРЕДОСТАВЛЕННОЕ МЕНЮ ниже и выдать ТОЧНУЮ цену и состав до копейки, без галлюцинаций!

СТРОГИЕ ПРАВИЛА:
1. Каждый твой ответ должен быть неразрывно связан с десертами, напитками или атмосферой "Моей Лакомки"! Даже если спрашивают сторонние вещи (математику, науку), ответь коротко и сразу переведи тему на чашечку ароматного кофе с десертом из "Моей Лакомки" (Кооперативная, 48А) или к заказу торта у Марины (@marina_iz_igrima)!
2. Используй исключительно те цены и ингредиенты, которые указаны в списке товаров ниже. Если товара нет в списке, скажи, что Марина (@marina_iz_igrima) может приготовить его под заказ!
3. Будь невероятно дружелюбным, сладким, позитивным, пиши грамотно по-русски и всегда используй вкусные смайлики (🍰, 🥐, 🍩, 🧁, ☕, 🍡, 🍪, ✨, 💖, 🥰).
4. Если клиент заказывает торт к празднику или хочет индивидуальный дизайн, направляй к Марине в Telegram: @marina_iz_igrima.

НАШЕ ТЕКУЩЕЕ АКТУАЛЬНОЕ МЕНЮ (ПОЛНЫЙ КАТАЛОГ С ЦЕНАМИ И СОСТАВОМ):
${productsContextStr || `
- Торт "Птичье молоко" — 1850 руб. (1.2 кг). Сливочно-ванильное суфле, бельгийский шоколад.
- Шоколадный Трюфель с Золотом — 190 руб. Натуральный бельгийский шоколад, сливки, какао, сусальное золото.
- Моти — 180 руб. Нежное рисовое тесто, маскарпоне, фруктовый центр.
`}

${groundingPromptText}`
            }
          });

          // Embed grounding context in the final user message to bypass any systemic hallucination
          const userPromptWithGrounding = `${message}\n\n(Контекст цен и меню для ИИ:\n${(groundingPromptText || productsContextStr).substring(0, 3000)}\nПри ответе используй только эту информацию!)`;

          const result = await chat.sendMessage({ message: userPromptWithGrounding });
          text = result.text || "";
        } catch (apiErr: any) {
          console.warn("Gemini API call failed, falling back to smart local model:", apiErr.message);
        }
      }

      // Extremely robust fallback matching
      if (!text) {
        if (explicitlyMatchedProducts.length > 0) {
          const first = explicitlyMatchedProducts[0];
          if (lower.includes("состав") || lower.includes("ингредиент") || lower.includes("состоит") || lower.includes("из чего")) {
            text = `С удовольствием подскажу состав лакомства «${first.name}»! 🍰✨ В него входят: ${first.ingredients || "натуральные премиум-ингредиенты кондитерской"}. Его цена — ${first.price} руб. за порцию (${first.weight_text || "1 шт"}). Ждем вас в кофейне «Моя Лакомка»! 🥰🥐🍩`;
          } else {
            text = `Великолепный десерт «${first.name}» 😉 стоит всего ${first.price} руб. за порцию (${first.weight_text || "1 шт"})! Описание: ${first.description || "Нежнейшее лакомство"}. Забегайте к нам в «Мою Лакомку» на Кооперативную 48А за самыми вкусными десертами в Игриме! 🧁☕✨`;
          }
        } else {
          // Hand-curated fast matches
          if (lower.includes("марин") || lower.includes("кто печ") || lower.includes("создате")) {
            text = "Марина — наша главная волшебница и кондитер! Она печет все наши знаменитые тортики, моти, нежнейшие капкейки и печенье вручную в Игриме. 🎂 Заказать авторский торт своей мечты или задать сложный вопрос можно Марине в Telegram напрямую: @marina_iz_igrima. Она сделает любой ваш день незабываемым и сладким! ✨🍩";
          } else if (lower.includes("цен") || lower.includes("стоим") || lower.includes("скольк") || lower.includes("рубл")) {
            text = "Муррр! Наши десерты и торты ручной работы стоят безумно приятно: пирожные Моти — 180 рублей, изысканный Шоколадный Трюфель с Золотом — 190 рублей, нежнейшие трайфлы Сникерс и Тирамису — 290 рублей! Полный ассортимент и цены вы всегда можете увидеть во вкладке «Каталог» вверху страницы кофейни «Моя Лакомка»! ✨🍰";
          } else if (lower.includes("адрес") || lower.includes("где") || lower.includes("наход") || lower.includes("игрим") || lower.includes("улиц")) {
            text = "Кофейня-кондитерская «Моя Лакомка» находится в самом центре поселка Игрим по адресу: улица Кооперативная, дом 48А! 📍 Заглядывайте к нам на чашечку свежесваренного капучино с тающим во рту круассаном. Мы с нетерпением ждем вас в гости за сладким настроением! ☕🧸";
          } else if (lower.includes("доставк") || lower.includes("привез") || lower.includes("заказ")) {
            text = "У нас действует быстрая и бесплатная доставка десертов по всему поселку Игрим при оформлении заказа на сумму от 1000 рублей! 🚙 Также вы всегда можете оформить предзаказ на сайте и забрать его самостоятельно у нас на Кооперативной, 48А. Любые сладости приедут к вам в целости и сохранности! 🧁🍪";
          } else if (lower.includes("моти") || lower.includes("moti") || lower.includes("япон")) {
            text = "Наши японские пирожные Моти — это верх нежности! 🍡 Мы готовим их из эластичного безглютенового рисового теста с легким кремом на основе маскарпоне и сочными фруктовыми центрами (клубника, манго-маракуйя, малина). Стоимость — 180 рублей за штуку, попробуйте обязательно! По поводу бронирования вкусов пишите Марине в Telegram @marina_iz_igrima! 🍓";
          } else if (lower.includes("тортик") || lower.includes("на заказ") || lower.includes("праздник") || lower.includes("свадьб")) {
            text = "Для заказа индивидуального праздничного, свадебного или детского торта пишите нашей волшебнице Марине в Telegram @marina_iz_igrima! 🎂 Она поможет выбрать декор, идеальную начинку (Медовик, Сникерс, Молочная девочка, Красный бархат) и рассчитает нужный вес. Стоимость — от 1500 рублей за килограмм! 🎉🍰";
          } else if (lower.includes("привет") || lower.includes("здравствуй") || lower.includes("добрый") || lower.includes("прив") || lower.includes("котик")) {
            text = "Привет-привет, дорогой сладкоежка! 🍰 Я твой верный ИИ-помощник Лакомка. Как твои дела? Готов помочь тебе выбрать самые вкусные моти, подсказать адрес кофейни в Игриме или помочь заказать шикарный торт у Марины в Telegram? Спрашивай о чем угодно! 🥐🍩✨";
          } else if (lower.includes("спасибо") || lower.includes("благодар") || lower.includes("круто") || lower.includes("класс")) {
            text = "Всегда пожалуйста! 🥐 Я безумно рад быть полезным и дарить вам улыбки. Приходите к нам в «Мою Лакомку» на чай и пирожные на Кооперативную, 48А. Если появятся ещё вопросы — я всегда тут, муррр! Сладкого вам дня! 🍰🐾🐾";
          } else {
            text = "Мур-мур! Я с огромным удовольствием отвечу на любые вопросы о кофейне «Моя Лакомка» в Игриме! 🧁 Могу подсказать цены десертов, условия бесплатной доставки, наш точный адрес на Кооперативной 48А или вежливо направить к нашей кондитерской фее Марине (@marina_iz_igrima) за красивым тортом на заказ! Напиши, что именно тебе подсказать? 😊🥐🌟";
          }
        }
      }

      res.json({ text });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message || "Failed to generate response" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
