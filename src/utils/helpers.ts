import { OrderStatus } from "../types";

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export interface StatusDetail {
  text: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  stepIndex: number;
}

export function getOrderStatusDetail(status: OrderStatus): StatusDetail {
  switch (status) {
    case "new":
      return {
        text: "Проверка платежа 💳",
        bgColor: "bg-amber-50",
        textColor: "text-amber-800",
        borderColor: "border-amber-200",
        stepIndex: 0,
      };
    case "cooking":
      return {
        text: "Принят и готовится 🧑‍🍳",
        bgColor: "bg-blue-50",
        textColor: "text-blue-800",
        borderColor: "border-blue-200",
        stepIndex: 1,
      };
    case "delivering":
      return {
        text: "В пути 🚚",
        bgColor: "bg-purple-50",
        textColor: "text-purple-800",
        borderColor: "border-purple-200",
        stepIndex: 2,
      };
    case "done":
      return {
        text: "Выполнен 🎉",
        bgColor: "bg-emerald-50",
        textColor: "text-emerald-800",
        borderColor: "border-emerald-200",
        stepIndex: 3,
      };
    case "cancelled":
      return {
        text: "Отклонён ❌",
        bgColor: "bg-red-50",
        textColor: "text-red-800",
        borderColor: "border-red-200",
        stepIndex: -1,
      };
    default:
      return {
        text: "Новый",
        bgColor: "bg-gray-50",
        textColor: "text-gray-800",
        borderColor: "border-gray-200",
        stepIndex: 0,
      };
  }
}
