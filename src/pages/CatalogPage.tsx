import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Layout } from "../components/layout/Layout";
import { Card } from "../components/ui/Card";
import { Category, Product } from "../types";
import { Search, Filter, SlidersHorizontal, Info, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatPrice } from "../utils/helpers";
import { db } from "../lib/db";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 90,
      damping: 15,
    },
  },
};

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(3000);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState("popularity"); // popularity, priceAsc, priceDesc, new
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Sync with search parameter "?category=slug"
  useEffect(() => {
    const pCat = searchParams.get("category");
    if (pCat) {
      setSelectedCategory(pCat);
    } else {
      setSelectedCategory("all");
    }
  }, [searchParams]);

  useEffect(() => {
    async function loadCatalog() {
      try {
        await db.init();
        const [cats, prods] = await Promise.all([
          db.getCategories(),
          db.getProducts()
        ]);
        
        if (cats) setCategories(cats);
        if (prods) {
          setProducts(prods);
          if (prods.length > 0) {
            const prices = prods.map((p) => p.price);
            setMaxPrice(Math.max(...prices, 2000));
          }
        }
      } catch (err) {
        console.error("Error loading Catalog:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, []);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    if (slug === "all") {
      searchParams.delete("category");
    } else {
      searchParams.set("category", slug);
    }
    setSearchParams(searchParams);
  };

  // Filter & Sort core engine
  const filteredProducts = products.filter((prod) => {
    if (!prod) return false;
    const matchesSearch =
      (prod.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (prod.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (prod.ingredients || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" ||
      categories.find((c) => c.slug === selectedCategory)?.id === prod.categoryId;

    const matchesPrice = (prod.price || 0) >= minPrice && (prod.price || 0) <= maxPrice;
    const matchesAvailability = !onlyAvailable || prod.isAvailable;

    return matchesSearch && matchesCategory && matchesPrice && matchesAvailability;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "popularity") {
      return (b.isHit ? 1 : 0) - (a.isHit ? 1 : 0);
    }
    if (sortBy === "priceAsc") {
      return a.price - b.price;
    }
    if (sortBy === "priceDesc") {
      return b.price - a.price;
    }
    if (sortBy === "new") {
      return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
    }
    return 0;
  });

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setMinPrice(0);
    if (products.length) {
      const prices = products.map((p) => p.price);
      setMaxPrice(Math.max(...prices, 2000));
    }
    setOnlyAvailable(false);
    setSortBy("popularity");
    searchParams.delete("category");
    setSearchParams(searchParams);
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full flex-1 flex flex-col gap-8">
        
        {/* Banner header title */}
        <div className="flex flex-col gap-2 text-center md:text-left">
          <h1 className="font-display font-black text-3xl sm:text-4.5xl text-chocolate">
            Сладкий каталог Моей Лакомки
          </h1>
          <p className="font-sans text-xs sm:text-sm text-brown font-semibold leading-relaxed">
            Выберите свежеприготовленное лакомство. Все торты делаются вручную, поэтому при заказе в Игриме вы можете попросить Марину о любой памятной надписи!
          </p>
        </div>

        {/* Real-time search element bar & Sorting indicators */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white p-4 rounded-3xl shadow-sm border border-pink-100/10">
          
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-4 flex items-center text-chocolate/40 pointer-events-none">
              <Search className="w-5 h-5 stroke-[2.25]" />
            </span>
            <input
              type="text"
              placeholder="Поиск по названию или ингредиентам (ягоды, шоколад, сливки)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2.5xl bg-cream/40 border border-pink-100/15 focus:outline-hidden focus:border-primary/50 text-chocolate placeholder-chocolate/40 font-semibold text-sm transition-all"
            />
          </div>

          <div className="flex items-center gap-3.5">
            {/* Surprise me WOW feature */}
            <button
              onClick={() => {
                if (!products.length) return;
                const randomProduct = products[Math.floor(Math.random() * products.length)];
                setSearchQuery(randomProduct.name);
              }}
              className="px-4 py-2 bg-gradient-to-tr from-pink-500 to-primary text-white rounded-2xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg font-bold text-xs"
              title="Доверься случаю!"
            >
              <span className="animate-spin text-sm" style={{ animationDuration: '3s' }}>🧁</span>
              <span className="hidden sm:inline">Случайный десерт</span>
            </button>

            {/* Sorterm dropdown selection wrapper */}
            <div className="flex items-center gap-2 font-semibold text-xs text-chocolate shrink-0">
              <span>Сортировать:</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none bg-cream/40 border border-pink-100/15 pl-3.5 pr-8 py-2.5 rounded-2xl focus:outline-hidden font-bold text-chocolate text-xs cursor-pointer focus:border-primary/50 transition-colors"
                >
                  <option value="popularity">По популярности (Хиты)</option>
                  <option value="priceAsc">Сначала дешевле</option>
                  <option value="priceDesc">Сначала дороже</option>
                  <option value="new">Сначала новинки</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-chocolate/50 pointer-events-none" />
              </div>
            </div>

            {/* Mobile filters togglers */}
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden flex items-center justify-center p-3 rounded-2xl bg-primary text-white hover:bg-primary/95 shadow-sm active:scale-95 transition-all cursor-pointer text-xs font-bold gap-1.5"
            >
              <Filter className="w-4 h-4" />
              <span>Фильтры</span>
            </button>
          </div>

        </div>

        {/* Content Showcase Splitter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
          
          {/* 1. FILTER SIDEBAR (Desktop column 3/12) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-6 bg-white p-6 rounded-3.5xl shadow-sm border border-pink-100/10">
            
            <div className="flex items-center justify-between border-b border-pink-100/10 pb-3">
              <span className="font-display font-extrabold text-lg text-chocolate flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>Фильтры</span>
              </span>
              <button
                onClick={resetFilters}
                className="text-[11px] font-black text-primary/70 hover:text-primary transition-colors uppercase tracking-wider"
              >
                Сбросить
              </button>
            </div>

            {/* Categories sidebar navigation */}
            <div className="flex flex-col gap-3">
              <h4 className="font-display font-bold text-sm text-chocolate">Категория десертов</h4>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => handleCategorySelect("all")}
                  className={`text-left text-xs font-bold px-3.5 py-3 rounded-2xl transition-all flex items-center justify-between ${
                    selectedCategory === "all"
                      ? "bg-primary text-white"
                      : "text-chocolate/85 hover:bg-cream/50 hover:text-primary"
                  }`}
                >
                  <span>Все десерты</span>
                  <span className="font-mono text-[10px] opacity-70">
                    {products.length}
                  </span>
                </button>
                {categories.map((cat) => {
                  const count = products.filter((p) => p && p.categoryId === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat.slug)}
                      className={`text-left text-xs font-bold px-3.5 py-3 rounded-2xl transition-all flex items-center justify-between ${
                        selectedCategory === cat.slug
                          ? "bg-primary text-white"
                          : "text-chocolate/85 hover:bg-cream/50 hover:text-primary"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[10px] opacity-70">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Slide block values limits */}
            <div className="flex flex-col gap-3 border-t border-pink-100/5 pt-4">
              <h4 className="font-display font-bold text-sm text-chocolate">Ценовой диапазон</h4>
              <div className="flex items-center gap-2 font-mono text-xs text-chocolate/80">
                <div className="flex-1 bg-cream/50 border border-pink-100/10 p-2.5 rounded-xl text-center font-bold">
                  от {formatPrice(minPrice)}
                </div>
                <span>―</span>
                <div className="flex-1 bg-cream/50 border border-pink-100/10 p-2.5 rounded-xl text-center font-bold">
                  до {formatPrice(maxPrice)}
                </div>
              </div>
              
              {/* Simple range selection inputs */}
              <input
                type="range"
                min="0"
                max="3000"
                step="50"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-primary h-1.5 bg-pink-100 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[10px] text-brown font-semibold leading-none text-right">
                Макс: {formatPrice(3000)}
              </span>
            </div>

            {/* In stock availability selector */}
            <div className="flex items-center justify-between border-t border-pink-100/5 pt-4">
              <label htmlFor="available_only" className="font-display font-bold text-sm text-chocolate cursor-pointer">
                Только в наличии
              </label>
              <input
                id="available_only"
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-5 h-5 accent-primary rounded-lg border-pink-200 outline-none cursor-pointer"
              />
            </div>

            <div className="bg-primary/5 p-4 rounded-2.5xl border border-primary/10 flex gap-2.5 text-xs text-chocolate/85">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                Акция: введите промокод <strong className="text-primary italic">DETSTVO</strong> в корзине, чтобы получить скидку 15%!
              </span>
            </div>

          </aside>

          {/* 2. MAIN PRODUCTS GRID OR EXCEPTION BLOCK (9/12 Column) */}
          <main className="lg:col-span-9 flex-1 w-full">
            
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-3xl p-4 flex flex-col gap-4 animate-pulse border border-pink-100/10">
                    <div className="w-full aspect-[4/3] bg-pink-100/40 rounded-2xl" />
                    <div className="h-4 bg-pink-100/40 rounded-full w-2/3" />
                    <div className="h-3 bg-pink-100/40 rounded-full w-full" />
                    <div className="h-3 bg-pink-100/40 rounded-full w-5/6" />
                    <div className="flex items-center justify-between mt-4">
                      <div className="h-5 bg-pink-100/40 rounded-full w-14" />
                      <div className="h-9 bg-pink-100/40 rounded-xl w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedProducts.length === 0 ? (
              
              /* Clear match indicators */
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white/80 p-12 text-center rounded-3.5xl border border-pink-100/10 flex flex-col items-center gap-4 max-w-md mx-auto"
              >
                <span className="text-5xl">🧁❓</span>
                <h3 className="font-display font-bold text-chocolate text-xl mt-1">Ничего не найдено</h3>
                <p className="font-sans text-xs sm:text-sm text-chocolate/70 leading-relaxed">
                  По вашему поисковому запросу десерты отсутствуют. Попробуйте скорректировать фильтры или сбросить их для отображения всех сладостей.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-6 py-3 bg-primary text-white font-extrabold text-xs rounded-2xl shadow-md cursor-pointer transition-all active:scale-95 hover:bg-primary/95"
                >
                  Сбросить фильтры
                </button>
              </motion.div>

            ) : (
              
              /* Animate card placement changes with stagger scroll reveal effect */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence mode="popLayout">
                  {sortedProducts.map((prod, index) => (
                    <motion.div
                      key={prod.id}
                      initial={{ opacity: 0, y: 50 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-50px" }}
                      transition={{ 
                        type: "spring", 
                        stiffness: 85, 
                        damping: 14, 
                        delay: (index % 3) * 0.08 
                      }}
                      layout
                      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                    >
                      <Card product={prod} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

            )}

          </main>

        </div>
      </div>

      {/* 3. MOBILE MODAL SLIDING FILTERSDRAWER */}
      <AnimatePresence>
        {isMobileFilterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileFilterOpen(false)}
              className="fixed inset-0 bg-chocolate/30 z-50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: "15%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="fixed bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto bg-cream z-50 rounded-t-3.5xl p-6 shadow-2xl flex flex-col gap-6"
            >
              <div className="flex justify-between items-center border-b border-pink-100/10 pb-3">
                <span className="font-display font-extrabold text-lg text-chocolate">Фильтры</span>
                <button
                  onClick={() => {
                    resetFilters();
                    setIsMobileFilterOpen(false);
                  }}
                  className="text-xs font-bold text-primary uppercase"
                >
                  Сбросить все
                </button>
              </div>

              {/* Mobile categories list */}
              <div className="flex flex-col gap-2.5">
                <h4 className="font-display font-bold text-sm text-chocolate">Раздел</h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCategorySelect("all")}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      selectedCategory === "all"
                        ? "bg-primary text-white"
                        : "bg-white text-chocolate border border-pink-100/15"
                    }`}
                  >
                    Все ({products.length})
                  </button>
                  {categories.map((cat) => {
                    const count = products.filter((p) => p && p.categoryId === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => handleCategorySelect(cat.slug)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                          selectedCategory === cat.slug
                            ? "bg-primary text-white"
                            : "bg-white text-chocolate border border-pink-100/15"
                        }`}
                      >
                        {cat.name} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile price selector */}
              <div className="flex flex-col gap-2.5">
                <h4 className="font-display font-bold text-sm text-chocolate">Максимальная цена</h4>
                <div className="font-mono text-xs text-chocolate/80 bg-white p-3 rounded-xl border border-pink-101/10 text-center font-bold">
                  до {formatPrice(maxPrice)}
                </div>
                <input
                  type="range"
                  min="0"
                  max="3000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer mt-1"
                />
              </div>

              {/* Mobile available only */}
              <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-pink-100/15">
                <span className="font-display font-bold text-sm text-chocolate">Показывать только те, что в наличии</span>
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-5 h-5 accent-primary cursor-pointer"
                />
              </div>

              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full py-4 bg-primary text-white font-extrabold text-sm rounded-2xl shadow-xl mt-2 cursor-pointer"
              >
                Применить фильтры
              </button>

            </motion.div>
          </>
        )}
      </AnimatePresence>

    </Layout>
  );
}
