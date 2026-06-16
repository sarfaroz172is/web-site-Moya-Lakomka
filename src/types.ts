export interface Category {
  id: string;
  name: string;      // e.g. 'Торты', 'Пирожные'
  slug: string;      // e.g. 'torty', 'pirozhnye'
  imageUrl?: string;
  sortOrder: number;
  createdAt?: string;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients: string;
  weightGrams?: number;
  weightText?: string; // e.g. '1 кг', '150 г', '350 мл'
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isNew: boolean;
  isHit: boolean;
  sortOrder?: number;
  createdAt?: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: 'customer' | 'admin';
  createdAt: string;
  notificationsEnabled?: boolean;
  promoCode?: string;
  bonusPoints?: number;
  friendsInvited?: number;
}

export interface UserAddress {
  id: string;
  userId: string;
  address: string;
  isDefault: boolean;
}

export type OrderStatus = 'new' | 'cooking' | 'delivering' | 'done' | 'cancelled';

export interface Order {
  id: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: string;
  deliveryDate: string; // ISO String or Date
  paymentMethod: 'cash' | 'online';
  status: OrderStatus;
  totalAmount: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  paymentStatus?: string;
  paymentComment?: string;
  cakeInscription?: string | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  productPrice: number;
  quantity: number;
  subtotal: number;
  imageUrl?: string;
}

export interface Review {
  id: string;
  name: string;
  rating: number; // 1-5
  text: string;
  date: string;
}

export interface Feedback {
  id: string;
  name: string;
  contact: string;
  message: string;
  createdAt: string;
}

export interface AdminStats {
  newOrdersToday: number;
  revenueToday: number;
  revenueWeek: number;
  revenueMonth: number;
  topProducts: { name: string; sales: number; revenue: number }[];
  salesByDay: { date: string; amount: number }[];
}
