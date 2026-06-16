import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingCart, User, Menu, X, Shield, History, MapPin, Coffee, LogOut } from "lucide-react";

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const location = useLocation();
  const { totalItems, subtotal } = useCartStore();
  const { user, logout } = useAuthStore();

  const totalCount = totalItems();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Главная", path: "/" },
    { name: "Каталог", path: "/catalog" },
    { name: "О кондитерской", path: "/about" },
    { name: "Контакты", path: "/contacts" },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "glass-header py-3 shadow-md"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between">
          
          {/* Logo with Smooth Animations & Native JPG Reference */}
          <Link to="/" className="flex items-center gap-2 group">
            {!imgFailed ? (
              <img
                src="/image_b4ad20.png"
                alt="Моя Лакомка"
                onError={() => {
                  console.log("Image load failed, showing beautiful text fallback");
                  setImgFailed(true);
                }}
                className="h-16 md:h-20 object-contain hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <>
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, -5, 5, 0] }}
                  transition={{ duration: 0.5 }}
                  className="text-primary text-3xl font-display font-bold flex items-center"
                >
                  🍰
                </motion.div>
                <div className="flex flex-col">
                  <span className="font-display text-xl md:text-2xl font-bold text-chocolate tracking-tight group-hover:text-primary transition-colors">
                    Моя Лакомка
                  </span>
                  <span className="font-accent text-xs text-primary -mt-1 md:-mt-1.5 font-bold">
                    кофейня кондитерская
                  </span>
                </div>
              </>
            )}
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative text-sm font-semibold tracking-wide py-1.5 px-1 transition-colors ${
                    isActive ? "text-primary" : "text-chocolate/85 hover:text-primary"
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <motion.div
                      layoutId="activeNavLine"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Header Action Elements */}
          <div className="flex items-center gap-3 md:gap-5">
            
            {/* Cart Widget with Bounce Counter and Wiggle */}
            <Link id="header-cart-icon" to="/cart" className="relative group p-2">
              <motion.div
                key={totalCount}
                animate={
                  totalCount > 0
                    ? {
                        scale: [1, 1.35, 0.85, 1.15, 0.98, 1],
                        y: [0, -12, 3, -3, 1, 0],
                        rotate: [0, -15, 15, -8, 8, 0],
                      }
                    : {}
                }
                transition={{ duration: 0.65, ease: "easeInOut" }}
                className="text-chocolate hover:text-primary transition-colors flex items-center"
              >
                <ShoppingCart className="w-6 h-6 stroke-[2.25]" />
              </motion.div>

              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-cream shadow-sm pulse-badge">
                  {totalCount}
                </span>
              )}
            </Link>

            {/* Admin / Profile Link Wrapper */}
            <div className="hidden sm:flex items-center gap-2">
              {user ? (
                <div className="flex items-center gap-2">
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 bg-caramel/10 text-caramel border border-caramel/20 rounded-full hover:bg-caramel/20 transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Панель</span>
                    </Link>
                  )}
                  <Link
                    to="/profile"
                    className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-full hover:bg-primary/20 transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[80px]">{user.fullName.split(" ")[0]}</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="p-1.5 text-chocolate/50 hover:text-rose-600 transition-colors hover:bg-white rounded-full border border-transparent hover:border-gray-100"
                    title="Выйти"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-chocolate text-cream rounded-full hover:bg-chocolate/90 hover:scale-105 transition-all shadow-sm"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Вход</span>
                </Link>
              )}
            </div>

            {/* Mobile Hamburger Burger button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-chocolate hover:text-primary md:hidden flex items-center justify-center"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Side Drawer For Mobile Viewports */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-chocolate/30 z-40 md:hidden backdrop-blur-xs"
            />

            {/* Vertical Slider Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-72 bg-cream z-50 md:hidden shadow-2xl flex flex-col p-6 pointer-events-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl">🍰</span>
                  <span className="font-display font-bold text-chocolate text-base">Меню Лакомки</span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-chocolate/70 hover:text-chocolate rounded-full hover:bg-beige/40"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Drawer Menu Links */}
              <nav className="flex flex-col gap-4 mb-8">
                {navLinks.map((link) => {
                  const isActive = location.pathname === link.path;
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`text-lg font-bold p-2.5 rounded-xl transition-all ${
                        isActive
                          ? "bg-primary text-white"
                          : "text-chocolate/90 hover:bg-beige/40 hover:text-primary"
                      }`}
                    >
                      {link.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-chocolate/5 my-auto" />

              {/* User Drawer Actions */}
              <div className="flex flex-col gap-3 pt-6">
                {user ? (
                  <div className="flex flex-col gap-3">
                    <div className="px-3 py-1 font-semibold text-xs text-chocolate/50">
                      Вы вошли как: <strong className="text-chocolate">{user.fullName}</strong>
                    </div>

                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-center gap-1.5 border border-caramel/20 bg-caramel/5 text-caramel hover:bg-caramel/10 p-2.5 rounded-xl text-sm font-bold"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Панель Администратора</span>
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5 border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 p-2.5 rounded-xl text-sm font-bold"
                    >
                      <User className="w-4 h-4" />
                      <span>Личный Кабинет</span>
                    </Link>

                    <button
                      onClick={() => {
                        logout();
                        setIsMobileMenuOpen(false);
                      }}
                      className="flex items-center justify-center gap-1.5 border border-error/20 bg-error/5 text-error p-2.5 rounded-xl text-sm font-bold mt-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Выйти из аккаунта</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 bg-chocolate text-cream hover:bg-chocolate/90 p-3 rounded-xl text-sm font-extrabold shadow-md"
                  >
                    <User className="w-4 h-4" />
                    <span>Авторизоваться / Войти</span>
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
