import { motion } from "motion/react";
import { ShoppingBag, FileEdit, Truck, HelpCircle, Gift } from "lucide-react";

export function HowToOrderSection() {
  const steps = [
    {
      step: "01",
      title: "Выберите товар",
      description: "Пролистайте наш каталог и добавьте в корзину ваши любимые торты или пирожные.",
      icon: ShoppingBag,
      color: "bg-primary/10 text-primary border-primary/20",
    },
    {
      step: "02",
      title: "Оформите заказ",
      description: "Заполните контактные данные, выберите удобное время, самовывоз или доставку по Игриму.",
      icon: FileEdit,
      color: "bg-caramel/10 text-caramel border-caramel/20",
    },
    {
      step: "03",
      title: "Подтвердите заказ",
      description: "Наш администратор Марина свяжется с вами в Telegram или по телефону для согласования.",
      icon: Gift,
      color: "bg-blue-100/40 text-blue-800 border-blue-200/40",
    },
    {
      step: "04",
      title: "Получите лакомство",
      description: "Заберите свежеиспеченную радость сами или встретьте курьера с коробкой свежих сладостей!",
      icon: Truck,
      color: "bg-success/10 text-success border-success/20",
    },
  ];

  return (
    <section className="py-20 bg-white/40 px-4 md:px-8 border-y border-pink-100/10">
      <div className="max-w-7xl mx-auto flex flex-col gap-14">
        
        {/* Header Title */}
        <div className="text-center flex flex-col gap-2">
          <span className="font-accent text-primary text-xl font-bold">Очень легко и приятно</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-chocolate relative inline-block mx-auto">
            Как сделать заказ ко дню рождения или празднику?
            <span className="absolute bottom-[-10px] left-1/3 right-1/3 h-1 bg-primary rounded-full" />
          </h2>
        </div>

        {/* 4 Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, scale: 0.9, y: 35 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: idx * 0.15, type: "spring", stiffness: 90 }}
                className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100/15 flex flex-col items-center text-center relative hover:shadow-xl hover:scale-[1.03] transition-all"
              >
                {/* Step Index Circle Indicator */}
                <span className="absolute top-4 left-4 font-mono font-black text-xl text-chocolate/10 select-none">
                  {item.step}
                </span>

                {/* Animated Logo wrapper */}
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-6 shadow-xs ${item.color}`}>
                  <Icon className="w-6 h-6 stroke-[2.25]" />
                </div>

                <h3 className="font-display font-bold text-lg text-chocolate mb-2.5">
                  {item.title}
                </h3>

                <p className="font-sans text-xs sm:text-sm text-chocolate/75 leading-relaxed">
                  {item.description}
                </p>

                {/* Linking Line for desktops */}
                {idx < 3 && (
                  <div className="hidden lg:block absolute right-[-16px] top-1/2 -translate-y-1/2 z-10 text-primary/30 text-xl font-bold">
                    ➔
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
