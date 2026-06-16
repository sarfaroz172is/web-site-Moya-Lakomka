import { motion } from "motion/react";

export function MarqueeStrip() {
  const words = [
    { text: "Ручная работа", icon: "🍰" },
    { text: "Свежий кофе", icon: "☕" },
    { text: "Доставка по Игриму", icon: "🚚" },
    { text: "Только натуральные ингредиенты", icon: "💝" },
    { text: "Торты на праздники", icon: "🎂" },
    { text: "Каждый день свежая выпечка", icon: "🥐" },
  ];

  // Repeat twice for infinite visual wrap
  const items = [...words, ...words, ...words, ...words];

  return (
    <div className="relative w-full overflow-hidden bg-primary py-3.5 border-y-2 border-pink-100/10 shadow-lg select-none z-10">
      {/* Decorative inner dotted border */}
      <div className="absolute inset-y-1.5 left-1 right-1 border-y border-dashed border-white/20 pointer-events-none" />

      <div className="flex w-max items-center animate-marquee whitespace-nowrap">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2.5 mx-8 font-sans font-extrabold text-sm text-white tracking-widest uppercase"
          >
            <span className="text-lg filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]">
              {item.icon}
            </span>
            <span>{item.text}</span>
            <span className="ml-6 text-white/30 text-xs">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}
