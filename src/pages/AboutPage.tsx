import { Layout } from "../components/layout/Layout";
import { Sparkles, Heart, Coffee, Medal, Users2, Compass } from "lucide-react";
import { motion } from "motion/react";

export function AboutPage() {
  const highlights = [
    {
      icon: Heart,
      title: "Выпечка «с душой»",
      desc: "Для нас торты — не просто сладости, а способ поделиться частью тепла, заботы и уюта с нашими гостями.",
      color: "text-primary bg-primary/10",
    },
    {
      icon: Medal,
      title: "Натуральность ГОСТ",
      desc: "Никаких заменителей молочных жиров, пальмового масла или сухих порошков. Только натуральное сливочное масло 82.5%, жирные сливки и ягоды.",
      color: "text-caramel bg-caramel/10",
    },
    {
      icon: Coffee,
      title: "Зёрна свежей обжарки",
      desc: "Наш кофе готовится на 100% арабике свежего помола, идеально дополняя сочные десерты.",
      color: "text-blue-600 bg-blue-100/40",
    },
    {
      icon: Users2,
      title: "Команда посёлка",
      desc: "Рады быть центром притяжения жителей Игрима. Марина лично контролирует любой замес кулинарной глазури.",
      color: "text-emerald-700 bg-emerald-50",
    },
  ];

  const milestones = [
    {
      year: "Детство",
      title: "Первые бабушкины рецепты",
      desc: "Марина часами наблюдала, как бабушка заводит пушистое тесто на молоке и печет медовики в чугунной печке. Те самые рецепты и легли в основу меню кофейни.",
    },
    {
      year: "2023",
      title: "Официальный запуск в Игриме",
      desc: "После нескольких лет домашней выпечки под заказ мы решились на открытие полноценной уютной кондитерской на улице Кооперативной.",
    },
    {
      year: "2024",
      title: "Сердца наших гостей",
      desc: "Число постоянных клиентов превзошло все ожидания. Мы стали излюбленным местом празднования детских дней рождений и покупки свадебных тортов.",
    },
    {
      year: "2026",
      title: "Современность и традиции",
      desc: "Сегодня «Моя Лакомка» — это сплочённая команда профессионалов, современное оборудование, но всё та же теплая домашняя атмосфера.",
    },
  ];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 w-full flex-1 flex flex-col gap-16">
        
        {/* Section 1: Intro header text */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5 text-center lg:text-left">
            <span className="self-center lg:self-start flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary border border-primary/15 rounded-full text-[10px] font-black uppercase tracking-widest leading-none">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Создаем шедевры с 2023 года</span>
            </span>

            <h1 className="font-display font-black text-3.5xl sm:text-4.5xl text-chocolate leading-tight">
              Наша история, <br />
              Впитавшая <span className="text-primary italic">гармонию вкуса детства</span>
            </h1>

            <p className="font-sans text-sm sm:text-base text-chocolate/85 leading-relaxed">
              Приветствуем вас в кондитерской <strong>«Моя Лакомка»</strong>. Меня зовут Марина, и я рада, что вы заглянули к нам на огонёк! Из самого детства я помню этот божественный запах свежих ватрушек, доносящийся из кухни, когда на траве еще лежала прозрачная роса. 
            </p>
            <p className="font-sans text-sm sm:text-base text-chocolate/85 leading-relaxed">
              Став кондитером, я поставила перед собой главную цель: доказать, что даже в век химических загустителей и искусственного сахара можно делать настоящие, чистые, тающие во рту сладости. Мы никогда не экономим на здоровье наших клиентов — покупаем только премиальное сырье и спелые ягоды!
            </p>
          </div>

          <div className="lg:col-span-1 border-r border-dashed border-chocolate/5 h-20 hidden lg:block" />

          {/* Large display mockup photo */}
          <div className="lg:col-span-4 flex justify-center">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="relative rounded-3.5xl overflow-hidden border-8 border-white shadow-xl aspect-4/5 w-72 max-w-sm group"
            >
              <img
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=60"
                alt="Кулинарное ремесло Марины"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </motion.div>
          </div>
        </section>

        {/* Section 2: Values Cards */}
        <section className="flex flex-col gap-10">
          <div className="text-center flex flex-col gap-2">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-chocolate">Четыре опоры нашего качества</h2>
            <p className="font-sans text-xs sm:text-sm text-brown max-w-md mx-auto">
              Почему коренные жители пгт. Игрим возвращаются к нам семьями каждую неделю?
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {highlights.map((h, idx) => {
              const Icon = h.icon;
              return (
                <div key={idx} className="bg-white p-6 rounded-3.5xl border border-pink-101/5 shadow-3xs hover:shadow-md transition-all text-center flex flex-col items-center">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${h.color}`}>
                    <Icon className="w-6 h-6 stroke-[2.25]" />
                  </div>
                  <h3 className="font-display font-bold text-base text-chocolate mb-2">{h.title}</h3>
                  <p className="font-sans text-xs text-chocolate/70 leading-relaxed">{h.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: History Timeline */}
        <section className="flex flex-col gap-12 pt-8">
          <div className="text-center flex flex-col gap-3">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="mx-auto w-16 h-16 bg-cream rounded-full border border-pink-101 flex items-center justify-center shadow-sm"
            >
              <Compass className="w-8 h-8 text-primary" />
            </motion.div>
            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
              className="font-display font-extrabold text-3xl sm:text-4xl text-chocolate"
            >
              Наш кулинарный путь
            </motion.h2>
          </div>

          <div className="relative mx-auto w-full max-w-3xl py-4 md:py-8 pl-12 md:pl-16">
            {/* The continuous vertical line strictly on the left */}
            <div className="absolute top-0 bottom-0 left-[24px] md:left-[32px] w-0.5 bg-gradient-to-b from-transparent via-pink-200 to-transparent" />

            <div className="flex flex-col gap-10 md:gap-12">
              {milestones.map((mi, idx) => (
                <div key={idx} className="relative group">
                  {/* Point indicator on the line */}
                  <motion.div 
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: idx * 0.1 }}
                    className="absolute -left-[38px] md:-left-[46px] top-4 w-7 h-7 rounded-full border-4 border-white bg-primary shadow-sm flex items-center justify-center group-hover:scale-125 transition-transform duration-300"
                  >
                    <div className="w-1.5 h-1.5 bg-white rounded-full" />
                  </motion.div>

                  {/* Information Card */}
                  <motion.div
                    initial={{ opacity: 0, x: 20, y: 0 }}
                    whileInView={{ opacity: 1, x: 0, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5, delay: idx * 0.1 + 0.1 }}
                    className="bg-white/90 backdrop-blur p-6 sm:p-8 rounded-3xl border border-pink-101/20 shadow-sm hover:shadow-lg hover:border-primary/20 transition-all cursor-default w-full"
                  >
                    <span className="inline-block py-1 px-3 bg-primary/10 text-primary font-black uppercase text-[11px] tracking-widest rounded-lg mb-3">
                      {mi.year}
                    </span>
                    <h4 className="font-display font-extrabold text-xl sm:text-2xl text-chocolate mb-3 group-hover:text-primary transition-colors">
                      {mi.title}
                    </h4>
                    <p className="font-sans text-sm sm:text-base text-chocolate/80 leading-relaxed">
                      {mi.desc}
                    </p>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </Layout>
  );
}
