import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Category } from "../../types";
import { getProxiedImageUrl } from "../../lib/config";

interface CategoriesSectionProps {
  categories: Category[];
}

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  // Use a generic count descriptor since we don't pass product array to this component
  const getProductCount = (slug: string) => {
    switch (slug) {
      case "cakes": return "С любовью";
      case "macarons": return "Франция";
      case "tarts": return "Хит сезона";
      case "chocolate": return "Бельгийский";
      case "drinks": return "100% Арабика";
      default: return "Вкусное";
    }
  };

  const getCategoryImage = (slug: string) => {
    switch (slug) {
      case "cakes": return "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&auto=format&fit=crop";
      case "macarons": return "https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=500&auto=format&fit=crop";
      case "tarts": return "https://images.unsplash.com/photo-1519869325930-281384150729?w=500&auto=format&fit=crop";
      case "chocolate": return "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500&auto=format&fit=crop";
      case "drinks": return "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&auto=format&fit=crop";
      default: return "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=500&auto=format&fit=crop";
    }
  };

  return (
    <section className="py-16 bg-white/40 border-y border-pink-100/20 px-4 md:px-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-10">
        
        {/* Title Block */}
        <div className="text-center flex flex-col gap-2">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-chocolate relative inline-block mx-auto">
            Свежие категории сладостей
            <span className="absolute bottom-[-10px] left-1/4 right-1/4 h-1 bg-primary rounded-full" />
          </h2>
          <p className="font-sans text-sm text-brown max-w-lg mx-auto mt-2">
            Каждое утро наши кондитеры выпекают самые свежие угощения, бережно отбирая для вас лучшие лесные ягоды и жирные молочные сливки.
          </p>
        </div>

        {/* Categories Grid (4-5 columns) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
            >
              <Link
                to={`/catalog?category=${cat.slug}`}
                className="group flex flex-col items-center bg-white p-4.5 rounded-3xl shadow-sm border border-pink-100/20 hover:shadow-xl hover:scale-[1.04] transition-all cursor-pointer relative overflow-hidden text-center"
              >
                {/* Image Container with floating mask */}
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden relative mb-4 bg-cream">
                  <img
                    src={getProxiedImageUrl(cat.imageUrl || getCategoryImage(cat.slug))}
                    alt={cat.name || ''}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-primary/5 group-hover:bg-transparent transition-colors" />
                </div>

                <div className="flex flex-col">
                  <span className="font-display font-bold text-base sm:text-lg text-chocolate group-hover:text-primary transition-colors">
                    {cat.name}
                  </span>
                  <span className="font-sans text-xs text-brown/70 font-semibold mt-0.5">
                    {getProductCount(cat.slug)}
                  </span>
                </div>

                {/* Micro visual shine decorative effect */}
                <span className="absolute top-1 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-primary text-sm font-semibold tracking-wide">
                  ✨
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
