import { Product } from "../../types";
import { Card } from "../ui/Card";
import { Link } from "react-router-dom";
import { ChevronRight, Flame } from "lucide-react";
import { motion } from "motion/react";

interface HitsSectionProps {
  products: Product[];
}

export function HitsSection({ products }: HitsSectionProps) {
  // Filter top bestseller products
  const hits = products.filter((p) => p.isHit).slice(0, 4);

  return (
    <section className="py-16 px-4 md:px-8 max-w-7xl mx-auto flex flex-col gap-8 w-full">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Title container */}
        <div className="flex items-center gap-2 text-center sm:text-left self-center sm:self-auto">
          <div className="p-2 bg-caramel/10 text-caramel rounded-2xl">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-chocolate">
              Наши хиты продаж
            </h2>
            <p className="font-sans text-xs text-brown font-semibold mt-0.5">
              Самые заказываемые и обожаемые сладости наших гостей
            </p>
          </div>
        </div>

        <Link
          to="/catalog"
          className="flex items-center gap-1 text-sm font-extrabold text-primary hover:text-primary/85 transition-colors group"
        >
          <span>В весь каталог</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Grid displays */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {hits.map((prod, idx) => (
          <motion.div
            key={prod.id}
            initial={{ opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: idx * 0.1 }}
          >
            <Card product={prod} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
