/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: "food" | "drinks" | "desserts" | "grocery" | "clothing" | "items";
  description: string;
  isAvailable: boolean;
}

export interface Topping {
  name: string;
  price: number;
}

export interface CartOption {
  spiciness?: string; // e.g., 'ไม่เผ็ด' | 'เผ็ดน้อย' | 'เผ็ดกลาง' | 'เผ็ดพิเศษ'
  sweetness?: string; // e.g., 'ไม่หวาน' | 'หวานน้อย' | 'หวานปกติ' | 'หวานมาก'
  toppings: Topping[];
  note: string;
}

export interface CartItem {
  id: string; // Dynamic combination ID
  product: Product;
  quantity: number;
  options: CartOption;
  finalPricePerUnit: number;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  points: number;
  orderCount: number; // For free delivery every 5 orders
}

export type OrderStatus = "Pending" | "Preparing" | "Ready" | "Shipping" | "Delivered" | "Cancelled";

export interface Order {
  id: string;
  items: CartItem[];
  customer: CustomerProfile;
  itemsPrice: number;
  deliveryFee: number;
  discount: number;
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: "PromptPay" | "Cash";
  paymentStatus: "Pending" | "Paid";
  orderDate: string;
  riderId: string | null;
  lat: number; // Target lat
  lng: number; // Target lng
}

export interface PromoCode {
  code: string;
  discount: number;
  description: string;
}

export interface LineSyncSettings {
  lineNotifyToken: string;
  lineOaUrl: string;
}

export interface AppStore {
  products: Product[];
  orders: Order[];
  promoCodes: PromoCode[];
  settings: LineSyncSettings;
  customerProfiles: Record<string, CustomerProfile>; // Keyed by phone
}
