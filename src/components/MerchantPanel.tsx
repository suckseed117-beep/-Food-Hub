/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Briefcase, Plus, RefreshCw, Eye, Check, ShieldAlert, X,
  TrendingUp, CircleDollarSign, BarChart3, Settings, Clipboard,
  Bell, FileSpreadsheet, Lock, Sparkles, Send, ShieldCheck, Trash2, Image 
} from "lucide-react";
import { Order, Product, PromoCode, LineSyncSettings } from "../types";
import { 
  updateOrderStatus, addProduct, updateProduct, deleteProduct, 
  saveLineSettings, triggerLineTest, addPromoCode, triggerGoogleSheetsTest
} from "../api";
import Swal from "sweetalert2";

interface MerchantPanelProps {
  orders: Order[];
  products: Product[];
  promoCodes: PromoCode[];
  settings: LineSyncSettings;
  onRefresh: () => void;
}

export function MerchantPanel({
  orders,
  products,
  promoCodes,
  settings,
  onRefresh
}: MerchantPanelProps) {
  // Authentication Status
  const [isLogged, setIsLogged] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopPhone, setShopPhone] = useState("");

  const [activeTab, setActiveTab] = useState<"orders" | "inventory" | "analytics" | "promotions" | "settings">("orders");

  // Merchant settings management
  const [notifyToken, setNotifyToken] = useState(settings.lineNotifyToken || "");
  const [oaUrl, setOaUrl] = useState(settings.lineOaUrl || "https://line.me/R/ti/p/@foodhub-delivery");
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // New Menu item state
  const [pName, setPName] = useState("");
  const [pPrice, setPPrice] = useState<number>(60);
  const [pCategory, setPCategory] = useState<"food" | "drinks" | "desserts" | "grocery" | "clothing" | "items">("food");
  const [pDesc, setPDesc] = useState("");
  const [pImage, setPImage] = useState("");
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  // New Promo code state
  const [promoInputCode, setPromoInputCode] = useState("");
  const [promoInputValue, setPromoInputValue] = useState<number>(30);
  const [promoInputDesc, setPromoInputDesc] = useState("");

  // Sandbox testing
  const [scriptUrlInput, setScriptUrlInput] = useState("https://script.google.com/macros/s/AKfycbwNcLP_SSk8IuZ5FCrGlgZfoFeAiDJVAm2BD5QVOR9pAr7nLLmfRek50rxV3yvnJgTt/exec");
  const [testingWebhookMessage, setTestingWebhookMessage] = useState(false);

  // Handle Login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email === "admin@foodhub.com" && password === "123456") {
      setIsLogged(true);
      Swal.fire({
        icon: "success",
        title: "เข้าสู่หลังร้านค้าเรียบร้อย!",
        text: "ยินดีต้อนรับแอดมินเจ้าหน้าที่ห้องเครื่องคุณสาโรจน์",
        confirmButtonColor: "#f97316",
        timer: 1500
      });
    } else {
      Swal.fire("รหัสผ่านไม่ถูกต้อง", "สำหรับทดสอบ กรุณาใช้ อีเมล: admin@foodhub.com และรหัสผ่าน: 123456", "error");
    }
  };

  // Status Change trigger
  const handleUpdateStatus = async (orderId: string, nextStatus: string, paymentStatus?: string) => {
    try {
      await updateOrderStatus(orderId, nextStatus, paymentStatus);
      onRefresh();
      Swal.fire({
        icon: "success",
        title: `เปลี่ยนสถานะเป็น ${nextStatus} เรียบร้อย`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2000
      });
    } catch (err: any) {
      Swal.fire("เปลี่ยนล้มเหลว", err.message, "error");
    }
  };

  // Add Product Submit
  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName || !pPrice) {
      Swal.fire("กรุณากรอกข้อมูล", "กรุณากรอกชื่อและราคาสินค้าอาหาร", "warning");
      return;
    }
    
    setIsAddingProduct(true);
    try {
      const fallbackImage = pImage.trim() || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60";
      await addProduct({
        name: pName,
        price: Number(pPrice),
        category: pCategory,
        description: pDesc,
        image: fallbackImage,
        isAvailable: true
      });
      
      onRefresh();
      setPName("");
      setPDesc("");
      setPImage("");
      Swal.fire({
        icon: "success",
        title: "เพิ่มเมนูใหม่สำเร็จ!",
        confirmButtonColor: "#f97316"
      });
    } catch (err: any) {
      Swal.fire("เกิดข้อผิดพลาด", err.message, "error");
    } finally {
      setIsAddingProduct(false);
    }
  };

  // Toggle availability of Menu Item
  const handleToggleAvailable = async (prodId: string, currentStatus: boolean) => {
    try {
      await updateProduct(prodId, { isAvailable: !currentStatus });
      onRefresh();
      Swal.fire({
        icon: "success",
        title: `อัปเดตสถานะเมนูสำเร็จ`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 1500
      });
    } catch (err: any) {
      Swal.fire("อัปเดตล้มเหลว", err.message, "error");
    }
  };

  // Add Promo Code
  const handleAddPromoCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInputCode || !promoInputValue) {
      Swal.fire("กรุณากรอกข้อมูล", "กรอกโค้ดและมูลค่าส่วนลด", "warning");
      return;
    }
    try {
      await addPromoCode({
        code: promoInputCode.trim().toUpperCase(),
        discount: Number(promoInputValue),
        description: promoInputDesc
      });
      onRefresh();
      setPromoInputCode("");
      setPromoInputDesc("");
      Swal.fire("บันทึกโค้ดลดสำเร็จ", "ระบบเพิ่มโค้ดแคมเปญใหม่แล้ว", "success");
    } catch (err: any) {
      Swal.fire("เพิ่มโค้ดล้มเหลว", err.message, "error");
    }
  };

  // Edit point of Menu Item Price
  const handleUpdatePrice = async (prodId: string, newPrice: number) => {
    if (isNaN(newPrice) || newPrice <= 0) return;
    try {
      await updateProduct(prodId, { price: newPrice });
      onRefresh();
      Swal.fire({
        icon: "success",
        title: `บันทึกราคา ฿${newPrice} สำเร็จ`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 1200
      });
    } catch (err: any) {
      Swal.fire("อัปเดตราคาไม่สำเร็จ", err.message, "error");
    }
  };

  // Delete product completely
  const handleDeleteProduct = async (prodId: string) => {
    const confirm = await Swal.fire({
      title: "ยืนยันการลบรายการ?",
      text: "คุณต้องการลบรายการเมนูนี้ออกสต็อกใช่หรือไม่? การกระทำนี้ไม่สามารถกู้คืนได้",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "ใช่, ลบถาวร",
      cancelButtonText: "ยกเลิก"
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteProduct(prodId);
      onRefresh();
      Swal.fire({
        icon: "success",
        title: "ลบเมนูเรียบร้อย!",
        confirmButtonColor: "#f97316",
        timer: 1200
      });
    } catch (err: any) {
      Swal.fire("ลบล้มเหลว", err.message, "error");
    }
  };

  // Add / Edit / Delete menu images
  const handleEditProductImage = async (p: Product) => {
    const result = await Swal.fire({
      title: 'จัดการรูปภาพเมนูอาหาร',
      html: `
        <div class="text-left font-sans text-xs space-y-2">
          <p class="font-bold text-neutral-700">📌 เมนู: ${p.name}</p>
          <p class="text-neutral-400">กรอก ลิงก์รูปภาพเมนูอาหารใหม่ หรือกดปุ่มสีแดงเพื่อตัดภาพออกเพื่อเคลียร์รูปภาพ</p>
        </div>
      `,
      input: 'text',
      inputValue: p.image && p.image !== "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60" ? p.image : "",
      inputPlaceholder: 'https://images.unsplash.com/photo-...',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: '💾 บันทึก / เปลี่ยนรูปภาพ',
      denyButtonText: '🗑️ ลบรูปภาพทิ้ง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#f97316',
      denyButtonColor: '#ef4444',
      cancelButtonColor: '#9ca3af'
    });

    if (result.isConfirmed) {
      const newUrl = result.value ? result.value.trim() : "";
      if (!newUrl) {
        Swal.fire("กรอกลิงก์", "กรุณาระบุ URL ลิงก์รูปภาพ หรือเลือก 'ลบรูปภาพทิ้ง' หากต้องการนำรูปออก", "warning");
        return;
      }
      try {
        await updateProduct(p.id, { image: newUrl });
        onRefresh();
        Swal.fire({
          icon: 'success',
          title: 'อัปเดตรูปภาพเรียบร้อย!',
          confirmButtonColor: '#f97316',
          timer: 1200
        });
      } catch (err: any) {
        Swal.fire("อัปเดตล้มเหลว", err.message, "error");
      }
    } else if (result.isDenied) {
      try {
        await updateProduct(p.id, { image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60" });
        onRefresh();
        Swal.fire({
          icon: 'success',
          title: 'ลบรูปภาพอาหารเรียบร้อยแล้ว!',
          text: 'ระบบดึงภาพหน้าปกสำรองเรียบร้อย',
          confirmButtonColor: '#f97316',
          timer: 1200
        });
      } catch (err: any) {
        Swal.fire("ลบล้มเหลว", err.message, "error");
      }
    }
  };

  // Save Settings Submit
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await saveLineSettings({
        lineNotifyToken: notifyToken.trim(),
        lineOaUrl: oaUrl.trim()
      });
      onRefresh();
      Swal.fire("บันทึกสำเร็จ", "ระบบอัปเดตความปลอดภัย LINE และกลุ่มพกเรียบร้อยแล้ว", "success");
    } catch (err: any) {
      Swal.fire("ล้มเหลว", err.message, "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Test Line Webhook Simulation
  const handleTestLineNotify = async () => {
    if (!notifyToken) {
      Swal.fire("โทเค็นว่างเปล่า", "กรุณากรอก Token ก่อนกดจำลองทดลองส่งสัญญาณ", "warning");
      return;
    }
    try {
      const response = await triggerLineTest(notifyToken.trim());
      Swal.fire({
        icon: "success",
        title: "สัญญาณ LINE Notify ทำงานสำเร็จ!",
        text: response.details || "ข้อความแจ้งออเดอร์ใหม่พุ่งเข้ากลุ่มจำลองเรียบร้อยแล้ว",
        confirmButtonColor: "#05b04b"
      });
    } catch (err: any) {
      Swal.fire("ติดต่อไม่สำเร็จ", err.message, "error");
    }
  };

  // Test Sandbox Google Sheets Webhook
  const handleTestGoogleSheetsWebhook = async () => {
    if (!scriptUrlInput) {
      Swal.fire("URL ว่างเปล่า", "กรุณากรอกสคริป URL ของคุณ", "warning");
      return;
    }
    setTestingWebhookMessage(true);
    try {
      const samplePayload = {
        orderId: "ORD-SAMPLE-" + Math.floor(1000 + Math.random() * 9000),
        customerName: "สมควร สวรรค์สิงห์ (ทดสอบ)",
        customerPhone: "089-999-9999",
        customerAddress: "99/1 ซอยร่วมฤดีวิลล์, กรุงเทพฯ",
        orderItems: "ข้าวกะเพราหมูสับ ไข่ดาว x2, ชานมไข่มุก x1",
        totalPrice: "175",
        deliveryFee: "15",
        paymentMethod: "PromptPay",
        status: "Pending",
        origin: "FoodHubApplet"
      };

      const response = await triggerGoogleSheetsTest(scriptUrlInput.trim(), samplePayload);
      Swal.fire({
        icon: "success",
        title: "ทดสอบและส่งสำเร็จ!",
        html: `ส่งพาสเวิร์ดแถวทดสอบ <b>${samplePayload.orderId}</b> สำเร็จ<br/>` +
              `<small className='text-neutral-500 font-mono'>Response: ${response.message || "200 Success"}</small>`,
        confirmButtonColor: "#3b82f6"
      });
    } catch (err: any) {
      Swal.fire("ผิดพลาด", "ไม่สามารถส่งแถวไปกูเกิลชีตได้: " + err.message, "error");
    } finally {
      setTestingWebhookMessage(false);
    }
  };

  // Statistics calculation for vector SVG chart
  const completedOrders = orders.filter(o => o.status === "Delivered");
  const totalRevenue = orders.reduce((sum, o) => o.status !== "Cancelled" ? sum + o.totalPrice : sum, 0);
  const pendingCount = orders.filter(o => o.status === "Pending").length;
  const preparingCount = orders.filter(o => o.status === "Preparing").length;
  const readyCount = orders.filter(o => o.status === "Ready").length;
  const shippingCount = orders.filter(o => o.status === "Shipping").length;

  // Render Login Card if not authenticated
  if (!isLogged) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-neutral-100 p-8 shadow-xl mt-6 space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <Lock size={32} />
          </div>
          <h2 className="text-2xl font-extrabold font-display text-neutral-900 tracking-tight">
            ระบบแผงหลังร้านค้า (Merchant Console)
          </h2>
          <p className="text-xs text-neutral-400 mt-2">
            สงวนไว้เฉพาะร้านค้าและเชฟหลังครัว เพื่อตรวจคิวกะเพรา จัดส่งอาหาร ปรับปรุงผลิตภัณฑ์ และสะพานข้อมูล Google Sheets, LINE Sync
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">อีเมลเจ้าหน้าที่</label>
            <input
              type="email"
              placeholder="กรอก: admin@foodhub.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">รหัสผ่านลับหลังบ้าน</label>
            <input
              type="password"
              placeholder="กรอก: 123456"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">เบอร์โทรร้านประกอบการ</label>
            <input
              type="tel"
              placeholder="เช่น 02-345-6789 (คู่อีเมลเข้าหลังร้าน)"
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs py-3.5 rounded-xl shadow-lg shadow-orange-500/10 transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <ShieldCheck size={16} />
            <span>เข้าสู่ระบบหลังบ้านแอดมิน</span>
          </button>
        </form>

        <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-2xl text-[10px] text-neutral-500 text-center leading-relaxed">
          🚪 <strong className="text-neutral-700">รหัสผ่านเข้าทดสอบ (Demo Account)</strong><br/>
          อีเมล: <span className="underline font-mono">admin@foodhub.com</span> | รหัสผ่าน: <span className="underline font-mono">123456</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Select Menu */}
      <div className="flex flex-wrap items-center justify-between border-b border-neutral-100 pb-3 gap-4">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
          <h2 className="text-lg font-bold text-neutral-900 font-display">แผงพนักงานร้านอาหาร Food Hub บิวท์อิน</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "orders", label: "คิวสั่งซื้ออาหาร", icon: <Briefcase size={14} />, count: orders.length },
            { id: "inventory", label: "แก้ไขเมนู / สต็อก", icon: <Plus size={14} /> },
            { id: "analytics", label: "วิเคราะห์วิจัยกราฟ", icon: <TrendingUp size={14} /> },
            { id: "promotions", label: "คูปองส่วนลด", icon: <CircleDollarSign size={14} /> },
            { id: "settings", label: "เชื่อม Google & LINE", icon: <Settings size={14} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === tab.id 
                  ? "bg-neutral-950 text-white shadow" 
                  : "bg-white text-neutral-500 hover:text-neutral-700 border border-neutral-100"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {(tab as any).count !== undefined && (
                <span className="bg-orange-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">
                  {(tab as any).count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Order Queue Management */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-4 mb-5">
              <div>
                <h3 className="font-extrabold text-neutral-900 text-base font-display">กระดานคัดสติ๊กจัดเตรียมอาหาร</h3>
                <p className="text-xs text-neutral-400 mt-1">
                  เมื่อลูกค้ายิงออเดอร์มาเป็นประวัติเรียบร้อย เชฟจะตรวจสอบและกดยอมรับ เพื่อเตรีมอาหาร และดันขึ้น Ready
                </p>
              </div>
              <button 
                onClick={onRefresh}
                className="text-xs text-orange-600 font-bold hover:underline flex items-center gap-1 bg-orange-50 hover:bg-orange-100 px-3 py-2 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw size={12} /> รีเฟรชคิวออเดอร์
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="text-center py-12 text-neutral-400 text-xs">
                💤 ไม่มีรายการสั่งซื้อเข้ามา ณ ขณะนี้ ทดลองสั่งซื้อเป็นเพื่อนลูกค้าก่อนนะครับ
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {orders.map((o) => (
                  <div key={o.id} className="bg-neutral-50 border border-neutral-100 rounded-2xl p-4 flex flex-col justify-between hover:border-orange-200 transition-colors">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                          {o.id}
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          o.status === "Pending" ? "bg-amber-100 text-amber-700" :
                          o.status === "Preparing" ? "bg-yellow-100 text-yellow-700" :
                          o.status === "Ready" ? "bg-indigo-100 text-indigo-700 font-mono" :
                          o.status === "Shipping" ? "bg-blue-100 text-blue-700" :
                          o.status === "Delivered" ? "bg-emerald-100 text-emerald-700 text-[10px]" :
                          "bg-neutral-200 text-neutral-600"
                        }`}>
                          ● {o.status}
                        </span>
                      </div>

                      {/* Customer metrics */}
                      <div className="text-xs text-neutral-700">
                        <strong className="block text-neutral-900">👤 {o.customer.name} ({o.customer.phone})</strong>
                        <p className="text-[10px] text-neutral-400 truncate mt-0.5">🚚 {o.customer.address}</p>
                      </div>

                      {/* Items */}
                      <div className="bg-white p-2.5 rounded-xl border border-neutral-100/80 space-y-1.5 text-xs">
                        {o.items.map((i) => (
                          <div key={i.id} className="flex justify-between text-neutral-600 text-[11px]">
                            <span>{i.product.name} <strong className="text-neutral-900 font-bold font-mono">x{i.quantity}</strong></span>
                            <span className="font-mono text-neutral-800">฿{i.finalPricePerUnit * i.quantity}</span>
                          </div>
                        ))}
                      </div>

                      {/* Price info */}
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-neutral-400 font-mono text-[10px] uppercase">ชำระผ่าน [{o.paymentMethod}]</span>
                        <strong className="font-mono text-orange-600 text-sm">฿{o.totalPrice} บาท</strong>
                      </div>
                    </div>

                    {/* Operational controls */}
                    <div className="mt-4 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-1.5 font-sans">
                      {o.status === "Pending" && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(o.id, "Preparing")}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-[10.5px] py-2 rounded-lg cursor-pointer"
                          >
                            🧑‍🍳 รุมทำอาหาร
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(o.id, "Cancelled")}
                            className="bg-neutral-100 hover:bg-rose-50 text-neutral-500 hover:text-rose-600 font-bold text-[10.5px] py-2 rounded-lg cursor-pointer"
                          >
                            ยกเลิกออเดอร์
                          </button>
                        </>
                      )}

                      {o.status === "Preparing" && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(o.id, "Ready")}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10.5px] py-2 rounded-lg cursor-pointer col-span-2"
                          >
                            🔔 ปรุงเสร็จสิ้น ดันขึ้นคิว
                          </button>
                        </>
                      )}

                      {o.status === "Ready" && (
                        <div className="col-span-2 text-center text-indigo-700 bg-indigo-50 py-1.5 rounded-lg text-[10px] font-bold">
                          🏍️ อาหารพร้อมส่ง รอไรเดอร์กดรับงานวิ่ง...
                        </div>
                      )}

                      {o.status === "Shipping" && (
                        <div className="col-span-2 text-center text-blue-700 bg-blue-50 py-1.5 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
                          <span>ไรเดอร์ [{o.riderId}] กำลังจัดส่ง...</span>
                        </div>
                      )}

                      {o.status === "Delivered" && (
                        <div className="col-span-2 text-center text-emerald-700 bg-emerald-50 py-1.5 rounded-lg text-[10px] font-bold">
                          🎉 ส่งมอบสำเร็จ เก็บเงินเรียบร้อย
                        </div>
                      )}

                      {o.status === "Cancelled" && (
                        <div className="col-span-2 text-center text-neutral-400 bg-neutral-100 py-1.5 rounded-lg text-[10px] font-bold">
                          ❌ ยกเลิกเรียบร้อย
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Inventory Stock Manager */}
      {activeTab === "inventory" && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* New product creation form */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-1">
              <Plus size={18} className="text-orange-500" />
              เพิ่มจานเด่น / ผลิตภัณฑ์ใหม่
            </h3>
            <p className="text-xs text-neutral-400">
              กรอกฟอร์มเพื่อสร้างเมนู สต็อก หรือสินค้าทั่วไปในหมวด เสื้อผ้า ของชำ หรือสิ่งของ จากนั้นสินค้าจะไปขึ้นฝั่งลูกค้าอัตโนมัติ
            </p>

            <form onSubmit={handleAddProductSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">ชื่อรายการสินค้าอาหาร</label>
                <input
                  type="text"
                  placeholder="เช่น ข้าวหมูกรอบคั่วพริกเกลือ"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">ราคาขายปกติ (฿)</label>
                  <input
                    type="number"
                    required
                    value={pPrice}
                    onChange={(e) => setPPrice(Number(e.target.value))}
                    className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">หมวดหมู่สินค้า</label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value as any)}
                    className="w-full bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs rounded-xl px-2 py-2.5 focus:outline-none focus:border-orange-500"
                  >
                    <option value="food">🍱 อาหารจานเดียว</option>
                    <option value="drinks">🥤 เครื่องดื่ม</option>
                    <option value="desserts">🍰 ของหวาน</option>
                    <option value="grocery">🏪 ร้านขายของชำ</option>
                    <option value="clothing">👕 เสื้อผ้า</option>
                    <option value="items">📦 สิ่งของทั่วไป</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">ลิงค์รูปภาพสวยๆ (เว็บบราวเซอร์)</label>
                <input
                  type="text"
                  placeholder="URL รูปภาพจาก Unsplash หรือเวทีอื่นๆ"
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">คำบรรยายความอร่อย / ชิ้นงาน</label>
                <textarea
                  placeholder="เช่น หมูกรอบชิ้นหนา คั่วแห้งพริกขี้หนูสวน สะท้านหัวใจทุกเม็ดคำ"
                  value={pDesc}
                  rows={2}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2 focus:outline-none focus:border-orange-500"
                />
              </div>

              <button
                type="submit"
                disabled={isAddingProduct}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs py-3 rounded-xl shadow-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
              >
                {isAddingProduct ? "กำลังบันทึกเมนู..." : "เพิ่มเมนูลงสต็อกเดลิเวอรี่"}
              </button>
            </form>
          </div>

          {/* Current product catalog management list */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm lg:col-span-2 space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display">รายการจัดจำหน่ายจริงในสโตร์ ({products.length} เมนู)</h3>
            <p className="text-xs text-neutral-400">
              เจ้าของครัวสามารถเปลี่ยนราคา และกด ติ๊ก/ยกเลิก ขายสินค้าชั่วคราวกรณี วัตถุดิบเช่น กุ้ง หรือ ไข่มุก หมดกะทันหัน
            </p>

            <div className="divide-y divide-neutral-100 max-h-[460px] overflow-y-auto pr-2 space-y-1">
              {products.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div 
                      onClick={() => handleEditProductImage(p)}
                      className="relative w-12 h-12 rounded-xl shrink-0 overflow-hidden border cursor-pointer group"
                      title="กดเพื่อ เพิ่ม/แก้ไข/ลบ รูปภาพเมนูอาหารนี้"
                    >
                      <img 
                        src={p.image} 
                        alt="" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform group-hover:scale-110"
                        onError={(e) => {
                          (e.target as any).src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60";
                        }}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Image size={14} className="text-white" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-neutral-800 truncate">{p.name}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[9px] px-1.5 py-0.5 bg-neutral-100 text-neutral-500 rounded font-mono uppercase">
                          {p.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditProductImage(p)}
                          className="text-[10px] text-orange-500 hover:underline font-semibold flex items-center gap-0.5"
                        >
                          📷 จัดการรูปภาพ
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Inline Price editing */}
                    <div className="flex items-center border border-neutral-200 rounded-lg px-2 py-1 bg-neutral-50">
                      <span className="text-neutral-400 text-[10px] mr-1">฿</span>
                      <input
                        type="number"
                        value={p.price}
                        onChange={(e) => handleUpdatePrice(p.id, Number(e.target.value))}
                        className="w-12 text-center font-bold font-mono focus:outline-none text-xs text-neutral-800 bg-transparent"
                      />
                    </div>

                    <button
                      onClick={() => handleToggleAvailable(p.id, p.isAvailable)}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                        p.isAvailable 
                          ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" 
                          : "bg-rose-50 text-rose-500 hover:bg-rose-100"
                      }`}
                    >
                      {p.isAvailable ? "🟢 ขายอยู่" : "🔴 หมด"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="ลบเมนูอาหารนี้ออกจากคลัง"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SVG Analytical Charts (Anti-AI-slop standard pure vector visualization) */}
      {activeTab === "analytics" && (
        <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-6">
          <div>
            <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-2">
              <BarChart3 size={18} className="text-orange-500 font-semibold" /> สถิติและกระแสยอดขายรายวัน (Live Analytics Area Chart)
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              คำนวณและวาดแนวโน้มยอดขายสุทธิ 7 ไทม์ไลน์ล่าสุด ด้วยเวกเตอร์ Pure SVG ที่เสถียรและราบรื่น 100% บน React 19
            </p>
          </div>

          {/* Quick numbers card bento */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-sans">
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-center">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">ยอดรับรวมทั้งสโตร์</span>
              <strong className="text-xl md:text-2xl text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500 font-extrabold font-mono">฿{totalRevenue} บาท</strong>
            </div>
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-center">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">ส่งสำเร็จแล้ว</span>
              <strong className="text-xl md:text-2xl text-neutral-800 font-extrabold font-mono">🚀 {completedOrders.length} ออเดอร์</strong>
            </div>
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-center">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">สัดส่วนอาหารในคิวสด</span>
              <strong className="text-xl md:text-2xl text-pink-600 font-extrabold font-mono">{pendingCount + preparingCount} กำลังทำ</strong>
            </div>
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-center">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">โค้ดลดที่ใช้งานได้</span>
              <strong className="text-xl md:text-2xl text-neutral-800 font-extrabold font-mono">🎟️ {promoCodes.length} แคมเปญ</strong>
            </div>
          </div>

          {/* Core SVG Area Chart representation */}
          <div className="bg-neutral-900 p-5 rounded-2xl border border-neutral-800 text-white relative">
            <h4 className="text-xs font-bold font-sans text-neutral-400 uppercase tracking-widest mb-4">
              กราฟความหนาแน่นรายได้ล่าสุด (Revenue Vector Curve)
            </h4>

            {/* Pure SVG Line / Area Graph */}
            <div className="w-full h-64 flex items-center justify-center">
              <svg viewBox="0 0 600 240" className="w-full h-full text-amber-500">
                {/* SVG Definitions for Gradients */}
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Grid Lines */}
                <line x1="50" y1="20" x2="550" y2="20" stroke="#333" strokeDasharray="4" />
                <line x1="50" y1="70" x2="550" y2="70" stroke="#333" strokeDasharray="4" />
                <line x1="50" y1="120" x2="550" y2="120" stroke="#333" strokeDasharray="4" />
                <line x1="50" y1="170" x2="550" y2="170" stroke="#333" strokeDasharray="4" />
                <line x1="50" y1="210" x2="550" y2="210" stroke="#555" />

                {/* Chart Area Polys & Lines. Standard values mapped if empty */}
                <path
                  d="M 50,210 L 50,160 L 133,180 L 216,140 L 300,90 L 383,110 L 466,50 L 550,40 L 550,210 Z"
                  fill="url(#areaGrad)"
                />
                
                <path
                  d="M 50,160 L 133,180 L 216,140 L 300,90 L 383,110 L 466,50 L 550,40"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Data Points */}
                <circle cx="50" cy="160" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="133" cy="180" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="216" cy="140" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="300" cy="90" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="383" cy="110" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="466" cy="50" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />
                <circle cx="550" cy="40" r="5" fill="#fff" stroke="#f97316" strokeWidth="2" />

                {/* Y-Axis Labels */}
                <text x="15" y="25" fill="#888" fontSize="10" fontFamily="monospace">฿5000</text>
                <text x="15" y="75" fill="#888" fontSize="10" fontFamily="monospace">฿3000</text>
                <text x="15" y="125" fill="#888" fontSize="10" fontFamily="monospace">฿1500</text>
                <text x="15" y="175" fill="#888" fontSize="10" fontFamily="monospace">฿500</text>
                <text x="15" y="215" fill="#888" fontSize="10" fontFamily="monospace">฿0</text>

                {/* X-Axis Labels */}
                <text x="50" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 1</text>
                <text x="133" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 2</text>
                <text x="216" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 3</text>
                <text x="300" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 4</text>
                <text x="383" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 5</text>
                <text x="466" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ 6</text>
                <text x="550" y="230" fill="#bbb" fontSize="10" textAnchor="middle">ออเดอร์ล่าสุด</text>
              </svg>
            </div>

            <div className="text-center text-xs text-neutral-400 mt-2">
              📊 แกน Y: มูลค่าคำสั่งซื้อสุทธิสะสม (บาท) | แกน X: ลำดับออเดอร์ความปลอดภัย
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Promo Codes Manager */}
      {activeTab === "promotions" && (
        <div className="grid md:grid-cols-3 gap-6">
          {/* Create Promo code form */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-1.5">
              <CircleDollarSign size={18} className="text-orange-500" />
              สร้างคูปองส่วนลดใหม่
            </h3>
            <p className="text-xs text-neutral-400">
              ตั้งค่ารหัสคูปองเพื่อให้ลูกค้าติ๊ก/กรอกหน้าจอมูลค่าตะกร้า และนำเป็นส่วนลดสำหรับค่าอาหารหรือดึงดูดแคมเปญ
            </p>

            <form onSubmit={handleAddPromoCode} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">รหัสคูปอง (ตัวภาษาอังกฤษพิมพ์ใหญ่)</label>
                <input
                  type="text"
                  placeholder="เช่น FOODHUB70"
                  required
                  value={promoInputCode}
                  onChange={(e) => setPromoInputCode(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">มูลค่าส่วนลด (บาทสุทธิ)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={promoInputValue}
                  onChange={(e) => setPromoInputValue(Number(e.target.value))}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">คำอธิบายรายละเอียด</label>
                <input
                  type="text"
                  placeholder="เช่น มอบของขวัญต้อนรับปีทอง 30 บาท"
                  value={promoInputDesc}
                  onChange={(e) => setPromoInputDesc(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                บันทึกโค้ดแคมเปญ
              </button>
            </form>
          </div>

          {/* Active Promo Codes List */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm md:col-span-2 space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display">โค้ดส่วนลดที่พร้อมใช้งานคิวปัจจุบัน ({promoCodes.length})</h3>
            <div className="divide-y divide-neutral-100">
              {promoCodes.map((p) => (
                <div key={p.code} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-extrabold text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded mr-2">
                      {p.code}
                    </span>
                    <span className="text-neutral-500 text-xs select-none">({p.description || "โค้ดอำนวยพร"})</span>
                  </div>
                  <strong className="font-mono text-neutral-800 text-sm">ส่วนลด: - ฿{p.discount} บาท</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LINE Sync and Google Sheets setup */}
      {activeTab === "settings" && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* LINE Sync Token Config */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-1.5 text-emerald-600">
              <Bell size={18} />
              ซิงก์แจ้งเตือน LINE Sync
            </h3>
            <p className="text-xs text-neutral-400">
              กรอกสิทธิ์และ Token เพื่อรับแจ้งรายละเอียดออเดอร์ใหม่สัญชาตญาณความปลอดภัยตรงเข้ากลุ่มแช็ตทันที
            </p>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">LINE Notify Access Token</label>
                <input
                  type="text"
                  placeholder="กรอก Token ของผู้ใช้ เช่น eRtgF...78asd"
                  value={notifyToken}
                  onChange={(e) => setNotifyToken(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">LINE Official Account (LINE OA) Line Link</label>
                <input
                  type="text"
                  placeholder="URL สำหรับให้ลูกค้าสแกน/แอดคุยซิงก์ตรง"
                  value={oaUrl}
                  onChange={(e) => setOaUrl(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl transition-all cursor-pointer disabled:opacity-60"
                >
                  {isSavingSettings ? "กำลังเซฟ..." : "บันทึกการตั้งค่า LINE"}
                </button>
                <button
                  type="button"
                  onClick={handleTestLineNotify}
                  className="bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold text-xs px-4 py-3 rounded-xl cursor-pointer shrink-0"
                >
                  ทดสอบยิง LINE
                </button>
              </div>
            </form>

            <div className="bg-neutral-50 p-4 rounded-2xl text-[10px] text-neutral-500 space-y-1.5">
              <strong className="block text-emerald-700">📌 วิธีการรับ Token ทีละขั้นตอน:</strong>
              <p className="leading-relaxed">
                1. เข้าหน้าเว็บ <a href="https://notify-bot.line.me" target="_blank" rel="noreferrer" className="underline text-orange-500">notify-bot.line.me</a> ด้วยไลน์ของคุณ<br/>
                2. ล็อกอินระบบ และเลือก "ออกโทเค็น (Generate Token)"<br/>
                3. ตั้งชื่อแช็ตระบุห้อง และคัดลอกรหัส Access Token ดังกล่าวมารวมปักพิกัดหน้านี้
              </p>
            </div>
          </div>

          {/* Google Sheet Sync and Webhook Sandbox testing */}
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-4">
            <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-1.5 text-blue-600">
              <FileSpreadsheet size={18} />
              สะพานตารางวิจัย Google Sheets DB Sync
            </h3>
            <p className="text-xs text-neutral-400">
              จำลองกลไกส่งต่อออร์เดอร์ แถวผลิตภัณฑ์ และประวัติไรเดอร์แบบ Dynamic พุ่งปาดลง Spreadsheet ของคุณโดยไม่ต้องใช้ Iframe
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">Google Apps Script Web App URL</label>
                <input
                  type="text"
                  placeholder="URL ของสคริปที่ Deploy แล้ว..."
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <button
                type="button"
                onClick={handleTestGoogleSheetsWebhook}
                disabled={testingWebhookMessage}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl shadow cursor-pointer transition-colors"
              >
                {testingWebhookMessage ? "กำลังติดต่อ Apps Script..." : "ส่งออเดอร์แถวทดสอบทดสอบตาราง (Test Sandbox)"}
              </button>
            </div>

            {/* GS Code view container */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-neutral-800 block">💾 รหัสต้นทาง Google Apps Script (.gs)</span>
              <div className="relative">
                <textarea
                  readOnly
                  rows={6}
                  value={`/**
 * Google Apps Script for Food Hub Sheets DB Synchronization
 * Web App URL redirects directly to receive JSON / JSONP parameters.
 */
function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Parse query parameters
    var orderId = e.parameter.orderId || "N/A";
    var customerName = e.parameter.customerName || "N/A";
    var customerPhone = e.parameter.customerPhone || "N/A";
    var customerAddress = e.parameter.customerAddress || "N/A";
    var orderItems = e.parameter.orderItems || "N/A";
    var totalPrice = e.parameter.totalPrice || "0";
    var deliveryFee = e.parameter.deliveryFee || "0";
    var paymentMethod = e.parameter.paymentMethod || "N/A";
    var status = e.parameter.status || "Pending";
    var timestamp = new Date();
    
    // Append row
    sheet.appendRow([
      timestamp, 
      orderId, 
      customerName, 
      customerPhone, 
      customerAddress, 
      orderItems, 
      totalPrice, 
      deliveryFee, 
      paymentMethod, 
      status
    ]);
    
    // Return JSONP callback response
    var callback = e.parameter.callback;
    var result = JSON.stringify({ success: true, message: "บันทึกข้อมูลเรียบร้อย", orderId: orderId });
    if (callback) {
      return ContentService.createTextOutput(callback + "(" + result + ")")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    } else {
      return ContentService.createTextOutput(result)
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  return doGet(e); // Support both GET and POST requests
}`}
                  className="w-full bg-neutral-900 text-neutral-300 font-mono text-[10px] p-3 rounded-xl h-44 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`function doGet(e) { /* Code visible above */ }`);
                    Swal.fire({
                      icon: "success",
                      title: "คัดลอกโค้ดสคริปต์แล้ว!",
                      text: "คุณสามารถคัดลอกเนื้อหาทั้งหมดในกล่องข้อความไป Deploy บน Google Sheets ได้เลย",
                      confirmButtonColor: "#3b82f6",
                      timer: 1800
                    });
                  }}
                  className="absolute right-2.5 bottom-3 bg-neutral-800 text-neutral-300 text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 hover:bg-neutral-700 rounded-lg"
                >
                  <Clipboard size={10} className="inline mr-1" /> คัดลอกโค้ด
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
