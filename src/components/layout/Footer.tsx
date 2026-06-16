import { Link } from "react-router-dom";
import { MessageSquare, Clock, MapPin, Send, MessageCircle } from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-chocolate text-beige pt-14 pb-8 relative overflow-hidden mt-auto">
      {/* Visual top border chocolate frosting drip imitation */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-primary opacity-90" />

      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Brand Information Column */}
        <div className="md:col-span-1.5 flex flex-col gap-3">
          <Link to="/" className="flex items-center gap-1.5">
            <span className="text-3xl">🍰</span>
            <span className="font-display font-bold text-2xl text-white tracking-wide">Моя Лакомка</span>
          </Link>
          <p className="font-sans text-sm text-beige/80 leading-relaxed max-w-sm">
            Уютная кофейня-кондитерская в сердце Игрима. Создаем изысканные торты и десерты ручной работы из натуральных продуктов. Тепло, ностальгия и неповторимый вкус родом из лучшего детства.
          </p>
          <div className="flex gap-3 mt-4">
            <a
              href="https://t.me/marina_iz_igrima"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-full bg-cream/10 hover:bg-primary hover:text-white text-beige transition-all shadow-sm"
              title="Написать Марине в Telegram"
            >
              <Send className="w-5 h-5" />
            </a>
            <a
              href="https://vk.ru/moya_lakomka"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-full bg-cream/10 hover:bg-primary hover:text-white text-beige transition-all shadow-sm flex items-center justify-center min-w-[40px]"
              title="Мы в ВКонтакте"
            >
              <span className="font-extrabold text-sm px-1 font-display">ВК</span>
            </a>
            <a
              href="https://max.ru/"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-full bg-cream/10 hover:bg-primary hover:text-white text-beige transition-all shadow-sm flex items-center justify-center min-w-[40px]"
              title="Мы в MAX"
            >
              <span className="font-extrabold text-sm px-1 font-display">MAX</span>
            </a>
          </div>
        </div>

        {/* Cafe contacts */}
        <div className="flex flex-col gap-4">
          <h3 className="font-display font-bold text-lg text-white tracking-wide border-b border-white/10 pb-2">Контакты</h3>
          <ul className="flex flex-col gap-3.5 text-sm text-beige/90">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <span>
                Россия, ХМАО-Югра,
                <br />
                пгт. Игрим, ул. Кооперативная, 48А
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-primary shrink-0" />
              <span>Ежедневно с 10:00 до 20:00</span>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-primary shrink-0" />
              <span>
                Телефон:{" "}
                <a
                  href="tel:+79825926697"
                  className="hover:text-primary transition-colors hover:underline font-bold"
                >
                  +7 (982) 592-66-97
                </a>
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="w-5 h-5 text-primary shrink-0" />
              <span>
                Telegram:{" "}
                <a
                  href="https://t.me/marina_iz_igrima"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors hover:underline font-bold"
                >
                  @marina_iz_igrima
                </a>
              </span>
            </li>
          </ul>
        </div>

        {/* Quick Menu */}
        <div className="flex flex-col gap-4">
          <h3 className="font-display font-bold text-lg text-white tracking-wide border-b border-white/10 pb-2">Меню сайта</h3>
          <ul className="flex flex-col gap-2.5 text-sm font-semibold">
            <li>
              <Link to="/" className="hover:text-primary transition-colors">Главная страница</Link>
            </li>
            <li>
              <Link to="/catalog" className="hover:text-primary transition-colors">Каталог сладостей</Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-primary transition-colors">История кондитерской</Link>
            </li>
            <li>
              <Link to="/contacts" className="hover:text-primary transition-colors">Контакты и Карта</Link>
            </li>
          </ul>
        </div>

        {/* Sweet message */}
        <div className="flex flex-col gap-4">
          <h3 className="font-display font-bold text-lg text-white tracking-wide border-b border-white/10 pb-2">Для заказов</h3>
          <p className="text-sm leading-relaxed text-beige/85">
            Хотите индивидуальный дизайн торта или десерты на праздник? Закажите через каталог или свяжитесь с Мариной напрямую!
          </p>
          <div className="bg-cream/5 p-4 rounded-xl border border-cream/10 flex flex-col gap-2 mt-1">
            <span className="font-accent text-primary text-lg font-bold">«Вкус теплых воспоминаний»</span>
            <span className="text-xs text-beige/60">Звонки и сообщения принимаются ежедневно.</span>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 border-t border-white/15 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-beige/60">
        <div>
          © {currentYear} Кофейня-кондитерская «Моя Лакомка». Все права защищены.
        </div>
        <div className="flex items-center gap-1.5 font-sans">
          Сделано с любовью и вкусом детства в пгт. Игрим ❤️
        </div>
      </div>
    </footer>
  );
}
