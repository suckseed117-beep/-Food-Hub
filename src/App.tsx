/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { CustomerPanel } from "./components/CustomerPanel";
import { MerchantPanel } from "./components/MerchantPanel";
import { RiderPanel } from "./components/RiderPanel";
import { CookieBanner } from "./components/CookieBanner";
import { AppStore, Order, CustomerProfile, Product, PromoCode, LineSyncSettings } from "./types";
import { fetchStoreState } from "./api";
import { 
  Clock, CheckCircle2, ChevronRight, MapPin, Bike, ShoppingBag, 
  HelpCircle, AlertTriangle 
} from "lucide-react";
import Swal from "sweetalert2";

export default function App() {
  // Main Store state loaded from Express Server
  const [store, setStore] = useState<AppStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active Role State
  const [currentRole, setCurrentRole] = useState<"customer" | "merchant" | "rider">("customer");

  // Track the logged-in customer's profile session
  const [activeProfile, setActiveProfile] = useState<CustomerProfile | null>(null);

  // Load backend store state
  const loadState = async (showLoadingOverlay = false) => {
    try {
      const data = await fetchStoreState();
      setStore(data);
      setErrorMsg(null);

      // Keep active customer profile state sync'd if logged in
      if (activeProfile && data.customerProfiles[activeProfile.phone]) {
        setActiveProfile(data.customerProfiles[activeProfile.phone]);
      }
    } catch (err: any) {
      console.error("Failed to load store state", err);
      setErrorMsg("ไม่สามารถเชื่อมต่อฐานข้อมูล Express Server ได้");
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadState(true);
  }, []);

  // Automated Real-time queue status updates pooling (every 4 seconds)
  useEffect(() => {
    const pollInterval = setInterval(() => {
      loadState(false);
    }, 4000);
    return () => clearInterval(pollInterval);
  }, [activeProfile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-neutral-500 font-sans font-semibold">กำลังเชื่อมต่อฐานข้อมูล Food Hub Server...</p>
        </div>
      </div>
    );
  }

  const products: Product[] = store?.products || [];
  const orders: Order[] = store?.orders || [];
  const promoCodes: PromoCode[] = store?.promoCodes || [];
  const settings: LineSyncSettings = store?.settings || { lineNotifyToken: "", lineOaUrl: "" };
  const mockProfiles: Record<string, CustomerProfile> = store?.customerProfiles || {};

  // For Tracking Order inside customer role: Find the newest active order corresponding to this customer
  const activeCustomerOrder = activeProfile 
    ? [...orders]
        .reverse()
        .find(o => o.customer.phone === activeProfile.phone && o.status !== "Delivered" && o.status !== "Cancelled")
    : null;

  return (
    <div className="min-h-screen bg-neutral-50/70 font-sans selection:bg-orange-200">
      {/* 2. Top Navigation Bar */}
      <Header 
        currentRole={currentRole} 
        onRoleChange={(role) => setCurrentRole(role)}
        cartCount={0} 
      />

      {/* Main Container Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Error notification banner if api falls off */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-2xl mb-6 text-xs flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>{errorMsg} (กำลังรีไทรอัตโนมัติ...)</span>
          </div>
        )}

        {/* 3. Immersive Customer Order Active Tracking Section (If they placed an order and are looking at customer portal!) */}
        {currentRole === "customer" && activeCustomerOrder && (
          <div className="mb-8 bg-neutral-900 text-white rounded-3xl p-5 md:p-6 shadow-xl border border-neutral-800 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-neutral-800/80">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                <div>
                  <h3 className="font-extrabold text-white text-sm font-display tracking-tight flex items-center gap-1.5 animate-pulse-slow">
                    🔔 ออเดอร์ของคุณกำลังนำส่งแบบเรียลไทม์
                  </h3>
                  <span className="text-[10px] text-neutral-400 font-mono">หมายเลขคำสั่งซื้อ: {activeCustomerOrder.id}</span>
                </div>
              </div>
              <span className="text-xs bg-orange-600 font-bold px-3 py-1 rounded-full uppercase tracking-widest font-mono">
                {activeCustomerOrder.status}
              </span>
            </div>

            {/* Tracking Milestones progress */}
            <div className="grid grid-cols-5 gap-1 text-center text-[10px] relative pt-2">
              {[
                { status: "Pending", label: "รอการบันทึก" },
                { status: "Preparing", label: "กำลังทำอาหาร" },
                { status: "Ready", label: "ปรุงเสร็จแล้ว" },
                { status: "Shipping", label: "ไรเดอร์กำลังส่ง" },
                { status: "Delivered", label: "ถึงมือคุณแล้ว" },
              ].map((step, idx) => {
                const orderSteps = ["Pending", "Preparing", "Ready", "Shipping", "Delivered"];
                const currentIdx = orderSteps.indexOf(activeCustomerOrder.status);
                const isCleared = currentIdx >= idx;
                const isCurrent = activeCustomerOrder.status === step.status;

                return (
                  <div key={idx} className="space-y-2 flex flex-col items-center">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-neutral-900 transition-all ${
                      isCurrent ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20 scale-110" :
                      isCleared ? "bg-emerald-500 text-white" : "bg-neutral-800 text-neutral-600"
                    }`}>
                      {isCleared ? "✓" : idx + 1}
                    </div>
                    <span className={`font-bold block ${isCurrent ? "text-orange-400" : isCleared ? "text-neutral-300" : "text-neutral-600"}`}>
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Live routing / Rider metadata callback */}
            <div className="bg-neutral-800/50 p-3 rounded-2xl flex items-center justify-between text-xs font-mono">
              <span className="flex items-center gap-1.5 text-neutral-400 text-[10.5px]">
                <Clock size={13} className="text-orange-500" />
                <span>สถานะจัดส่ง: {
                  activeCustomerOrder.status === "Pending" ? "รอนายครัวยืนรับรับคิวสลิป..." :
                  activeCustomerOrder.status === "Preparing" ? "กระพริบแกงเตาถ่านควันกรุ่น..." :
                  activeCustomerOrder.status === "Ready" ? "เชฟเคาะจานเรียบร้อย กำลังสัญจรหาไรเดอร์..." :
                  activeCustomerOrder.status === "Shipping" ? `ไรเดอร์ [${activeCustomerOrder.riderId}] บิดรถด่วนตามหมุดแผนโค้ง...` :
                  "ส่งมอบประดับพอร์ตร่วมยินดีเรียบร้อย!"
                }</span>
              </span>
              <strong className="text-orange-400">มูลค่า ฿{activeCustomerOrder.totalPrice} บิล</strong>
            </div>
          </div>
        )}

        {/* 4. Panels router components conditional rendering */}
        <div className="font-sans">
          {currentRole === "customer" && (
            <CustomerPanel 
              products={products}
              currentOrder={activeCustomerOrder}
              onOrderPlaced={() => loadState(false)}
              mockProfiles={mockProfiles}
              activeProfile={activeProfile}
              onSetProfile={(profile) => setActiveProfile(profile)}
            />
          )}

          {currentRole === "merchant" && (
            <MerchantPanel 
              orders={orders}
              products={products}
              promoCodes={promoCodes}
              settings={settings}
              onRefresh={() => loadState(false)}
            />
          )}

          {currentRole === "rider" && (
            <RiderPanel 
              orders={orders}
              onRefresh={() => loadState(false)}
            />
          )}
        </div>
      </main>

      {/* 5. Cookie Notification Banner capability */}
      <CookieBanner />
    </div>
  );
}
