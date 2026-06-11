/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppStore, Product, Order, PromoCode, LineSyncSettings } from "./types";

export async function fetchStoreState(): Promise<AppStore> {
  const res = await fetch("/api/store");
  if (!res.ok) throw new Error("Failed to load store state");
  return res.json();
}

export async function addProduct(product: Omit<Product, "id">): Promise<Product> {
  const res = await fetch("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  });
  if (!res.ok) throw new Error("Failed to add product");
  const data = await res.json();
  return data.product;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  const res = await fetch(`/api/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error("Failed to update product");
  const data = await res.json();
  return data.product;
}

export async function deleteProduct(id: string): Promise<Product> {
  const res = await fetch(`/api/products/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete product");
  const data = await res.json();
  return data.product;
}

export async function placeOrder(order: Omit<Order, "id" | "status" | "orderDate">): Promise<Order> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  if (!res.ok) throw new Error("Failed to place order");
  const data = await res.json();
  return data.order;
}

export async function updateOrderStatus(id: string, status: string, paymentStatus?: string): Promise<Order> {
  const res = await fetch(`/api/orders/${id}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, paymentStatus }),
  });
  if (!res.ok) throw new Error("Failed to update order status");
  const data = await res.json();
  return data.order;
}

export async function claimOrder(id: string, riderId: string): Promise<Order> {
  const res = await fetch(`/api/orders/${id}/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ riderId }),
  });
  if (!res.ok) throw new Error("Failed to claim order");
  const data = await res.json();
  return data.order;
}

export async function saveLineSettings(settings: LineSyncSettings): Promise<LineSyncSettings> {
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  if (!res.ok) throw new Error("Failed to save settings");
  const data = await res.json();
  return data.settings;
}

export async function triggerLineTest(token: string, message?: string) {
  const res = await fetch("/api/test-line", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, message }),
  });
  if (!res.ok) throw new Error("Failed to trigger line test");
  return res.json();
}

export async function addPromoCode(promo: PromoCode): Promise<PromoCode> {
  const res = await fetch("/api/promos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(promo),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || "Failed to add promo code");
  }
  const data = await res.json();
  return data.promo;
}

export async function triggerGoogleSheetsTest(scriptUrl: string, testData: any) {
  const res = await fetch("/api/test-google-sheets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scriptUrl, testData }),
  });
  if (!res.ok) throw new Error("Failed to send Google Sheet test");
  return res.json();
}
