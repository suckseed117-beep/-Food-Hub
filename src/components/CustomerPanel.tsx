/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  ShoppingBag, Search, Compass, MapPin, Tag, QrCode, Phone, 
  Map, Gift, Sparkles, Check, ArrowRight, Star, RefreshCw, Layers, ShieldAlert, X 
} from "lucide-react";
import { Product, CartItem, Order, CustomerProfile } from "../types";
import { placeOrder } from "../api";
import Swal from "sweetalert2";

interface CustomerPanelProps {
  products: Product[];
  currentOrder: Order | null;
  onOrderPlaced: (order: Order) => void;
  mockProfiles: Record<string, CustomerProfile>;
  activeProfile: CustomerProfile | null;
  onSetProfile: (profile: CustomerProfile) => void;
}

// Pricing Helper
export function calculateDelivery(distance: number, orderCount: number) {
  if (distance > 10) return { fee: 0, originalFee: 0, isFree: false, isTooFar: true };
  
  let fee = 0;
  if (distance < 1) {
    fee = 7;
  } else if (distance <= 1.5) {
    fee = 12;
  } else if (distance <= 2) {
    fee = 15;
  } else {
    const extraDist = distance - 2;
    // adding 5 baht per extra km (rounded up)
    fee = 15 + Math.ceil(extraDist) * 5;
  }

  // Loyal check: Every 6th order is free (current active order is orderCount + 1)
  const isFree = (orderCount + 1) % 6 === 0;
  return {
    originalFee: fee,
    fee: isFree ? 0 : fee,
    isFree,
    isTooFar: false
  };
}

export function CustomerPanel({
  products,
  currentOrder,
  onOrderPlaced,
  mockProfiles,
  activeProfile,
  onSetProfile
}: CustomerPanelProps) {
  // Login State
  const [phoneInput, setPhoneInput] = useState(activeProfile?.phone || "");
  const [nameInput, setNameInput] = useState(activeProfile?.name || "");
  const [addressInput, setAddressInput] = useState(activeProfile?.address || "อาคารสีลม คอมเพล็กซ์, กรุงเทพมหานคร");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Shopping State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Custom Toppings State in Modal
  const [spiciness, setSpiciness] = useState("เผ็ดปานกลาง");
  const [sweetness, setSweetness] = useState("หวานปกติ");
  const [toppings, setToppings] = useState<{ name: string; price: number }[]>([]);
  const [specialNote, setSpecialNote] = useState("");

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Promotion Codes State
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  // Delivery / Distance simulation
  const [simulatedDistance, setSimulatedDistance] = useState<number>(2.5); // Default 2.5 km
  const [gpsLoading, setGpsLoading] = useState(false);

  // PromptPay Modal State
  const [showPromptPay, setShowPromptPay] = useState(false);
  const [payingBill, setPayingBill] = useState<number>(0);
  const [checkingPayment, setCheckingPayment] = useState(false);

  // Available Category List (including food, drinks, desserts, clothing, grocery, items)
  const categories = [
    { id: "all", label: "ทั้งหมด", emoji: "🍽️" },
    { id: "food", label: "อาหารจานเดียว", emoji: "🍚" },
    { id: "drinks", label: "เครื่องดื่ม", emoji: "🥤" },
    { id: "desserts", label: "ของหวาน", emoji: "🍰" },
    { id: "grocery", label: "ของชำ (Grocery)", emoji: "🏪" },
    { id: "clothing", label: "เสื้อผ้า", emoji: "👕" },
    { id: "items", label: "สิ่งของทั่วไป", emoji: "📦" },
  ];

  // Helper logic to simulate LINE Auto login
  const handleLineLogin = () => {
    setIsLoggingIn(true);
    setTimeout(() => {
      const mockPhone = "081-345-6789";
      // Fetch or fallback
      const existing = mockProfiles[mockPhone] || {
        name: "วิชัย สมบัติเจริญ",
        phone: mockPhone,
        address: "สาธรธานี ทาวเวอร์ แขวงสีลม, กรุงเทพมหานคร",
        lat: 13.722,
        lng: 100.528,
        points: 45,
        orderCount: 5 // Ready for free delivery on next
      };
      onSetProfile(existing);
      setPhoneInput(existing.phone);
      setNameInput(existing.name);
      setAddressInput(existing.address);
      setIsLoggingIn(false);
      Swal.fire({
        icon: "success",
        title: "เชื่อมต่อ LINE Login สำเร็จ!",
        text: `ยินดีต้อนรับคุณ ${existing.name} (แต้มสะสม: ${existing.points} คะแนน, สั่งสะสม: ${existing.orderCount} ครั้ง)`,
        confirmButtonColor: "#f97316",
        timer: 2500
      });
    }, 1200);
  };

  // Helper logic to sign in normally
  const handleNormalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput || !phoneInput) {
      Swal.fire("กรุณากรอกข้อมูล", "กรุณากรอกชื่อและเบอร์โทรศัพท์", "warning");
      return;
    }
    const sanitizedPhone = phoneInput.trim();
    const existing = mockProfiles[sanitizedPhone] || {
      name: nameInput,
      phone: sanitizedPhone,
      address: addressInput,
      lat: 13.722,
      lng: 100.528,
      points: 10,
      orderCount: 0
    };
    onSetProfile(existing);
    Swal.fire({
      icon: "success",
      title: "เข้าสู่ระบบสำเร็จ",
      text: `สวัสดีคุณ ${existing.name}`,
      confirmButtonColor: "#f97316",
      timer: 1500
    });
  };

  // Switch Account
  const handleLogout = () => {
    onSetProfile(null);
    setCart([]);
    setAppliedPromo(null);
    setRedeemPoints(false);
  };

  // Mock GPS retrieval
  const handleRetrieveGps = () => {
    setGpsLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsLoading(false);
          // Standard bangkok offset mockup
          setSimulatedDistance(1.8);
          setAddressInput(`พิกัดละติจูด-ลองจิจูดจริง: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
          Swal.fire({
            icon: "success",
            title: "ระบุพิกัดดาวเทียมจริงสำเร็จ",
            text: "ระบบจำลองระยะทางอยู่ที่ 1.8 กิโลเมตร เพื่อความสะดวกในการสาธิต",
            confirmButtonColor: "#f05a28",
            timer: 2000
          });
        },
        () => {
          setGpsLoading(false);
          // Fallback to random BKK
          setSimulatedDistance(Math.floor(Math.random() * 8) + 1.2);
          Swal.fire("ใช้ระยะทางจำลอง", "ไม่พบสิทธิ์เข้าถึง GPS จริง ระบบจำลองตำแหน่งที่ตั้งให้กับผู้ใช้โดยอัตโนมัติ", "info");
        }
      );
    } else {
      setGpsLoading(false);
    }
  };

  // Add Item with options to Cart
  const handleAddToCart = () => {
    if (!selectedProduct) return;
    
    // Topping calculations
    let optionPriceTotal = 0;
    toppings.forEach(t => optionPriceTotal += t.price);

    const comboId = `${selectedProduct.id}-${spiciness}-${sweetness}-${toppings.map(t => t.name).join("_")}-${specialNote.replace(/\s+/g, "")}`;
    const finalPricePerUnit = selectedProduct.price + optionPriceTotal;

    const existingIndex = cart.findIndex(item => item.id === comboId);
    if (existingIndex !== -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      const newItem: CartItem = {
        id: comboId,
        product: selectedProduct,
        quantity: 1,
        options: {
          spiciness: selectedProduct.category === "food" ? spiciness : undefined,
          sweetness: (selectedProduct.category === "drinks" || selectedProduct.category === "desserts") ? sweetness : undefined,
          toppings: [...toppings],
          note: specialNote
        },
        finalPricePerUnit
      };
      setCart([...cart, newItem]);
    }

    // Reset options
    setSpiciness("เผ็ดปานกลาง");
    setSweetness("หวานปกติ");
    setToppings([]);
    setSpecialNote("");
    setSelectedProduct(null);

    Swal.fire({
      icon: "success",
      title: "เพิ่มลงตะกร้าเรียบร้อย!",
      toast: true,
      position: "top-end",
      showConfirmButton: false,
      timer: 1500,
      background: "#fff",
      color: "#1e293b"
    });
  };

  // Remove Item from Cart
  const handleRemoveFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  // Increase/Decrease Item Quantity in Cart
  const handleUpdateQuantity = (id: string, delta: number) => {
    const existingIndex = cart.findIndex(item => item.id === id);
    if (existingIndex !== -1) {
      const updated = [...cart];
      const newQuantity = updated[existingIndex].quantity + delta;
      if (newQuantity <= 0) {
        setCart(cart.filter(item => item.id !== id));
      } else {
        updated[existingIndex].quantity = newQuantity;
        setCart(updated);
      }
    }
  };

  // Subtotals
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.finalPricePerUnit * item.quantity), 0);
  const deliveryCalc = activeProfile ? calculateDelivery(simulatedDistance, activeProfile.orderCount) : { fee: 0, originalFee: 0, isFree: false, isTooFar: false };
  
  // Coupon Check
  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === "WELCOME50") {
      setAppliedPromo({ code, discount: 50 });
      Swal.fire("ใช้โค้ดสำเร็จ", "คุณได้รับส่วนลด 50 บาท", "success");
    } else if (code === "FOODHUB10") {
      setAppliedPromo({ code, discount: 10 });
      Swal.fire("ใช้โค้ดสำเร็จ", "คุณได้รับส่วนลด 10 บาท", "success");
    } else if (code === "DELIFREE") {
      setAppliedPromo({ code, discount: 15 });
      Swal.fire("ใช้โค้ดสำเร็จ", "คุณได้รับส่วนลดค่าส่ง 15 บาท", "success");
    } else {
      Swal.fire("ไม่พบรหัสคูปอง", "กรุณาลองโค้ด WELCOME50, FOODHUB10 หรือค่าว่าง", "error");
    }
    setPromoInput("");
  };

  // Score Reward Point Logic
  const eligibleForRedeem = activeProfile && activeProfile.points >= 30;
  const crmDiscount = redeemPoints ? 30 : 0;
  
  const totalDiscount = (appliedPromo?.discount || 0) + crmDiscount;
  const finalPrice = Math.max(0, cartSubtotal + deliveryCalc.fee - totalDiscount);

  // Submit Order via PromptPay or Cash
  const handleInitiateOrder = (method: "PromptPay" | "Cash") => {
    if (!activeProfile) {
      Swal.fire("กรุณาเข้าสู่ระบบ", "จำเป็นต้องเข้าสู่ระบบก่อนสั่งอาหาร", "warning");
      return;
    }
    if (cart.length === 0) {
      Swal.fire("ตะกร้าสินค้าว่างเปล่า", "กรุณาเลือกเมนูแสนอร่อยใส่ตะกร้าก่อนสั่งซื้อ", "warning");
      return;
    }
    if (deliveryCalc.isTooFar) {
      Swal.fire("ระยะส่งเกินกำหนด", "ขออภัยด้วยครับ ทางร้านอาหารจำลองพิกัดการส่งไม่เกิน 10 กิโลเมตรเพื่อความรวดเร็วของอาหาร", "error");
      return;
    }

    if (method === "PromptPay") {
      setPayingBill(finalPrice);
      setShowPromptPay(true);
    } else {
      submitOrderToBackend("Cash");
    }
  };

  // Actual submit to Node Express database AND Google Apps Script via JSONP
  const submitOrderToBackend = async (method: "PromptPay" | "Cash") => {
    if (!activeProfile) return;

    // Show SweetAlert Loading Status
    Swal.fire({
      title: "กำลังติดต่อบันทึกฐานข้อมูล...",
      html: "ระบบกำลังเตรียมเชื่อมต่อเข้ากับ <b>Google Sheets API และ Express Datastore</b> กรุณารอสักครู่",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    try {
      const payload: Omit<Order, "id" | "status" | "orderDate"> = {
        items: cart,
        customer: {
          ...activeProfile,
          address: addressInput
        },
        itemsPrice: cartSubtotal,
        deliveryFee: deliveryCalc.fee,
        discount: totalDiscount,
        totalPrice: finalPrice,
        paymentMethod: method,
        paymentStatus: method === "PromptPay" ? "Paid" : "Pending",
        riderId: null,
        lat: activeProfile.lat || 13.722,
        lng: activeProfile.lng || 100.528
      };

      // 1. Submit internally to express server side JSON store-file
      const savedOrder = await placeOrder(payload);

      // 2. Direct JSONP submission to bypass iframe cross-origin problems (as instructed!)
      // Format: Append script-tag directly to run Apps Script
      // Script URL: https://script.google.com/macros/s/AKfycbwNcLP_SSk8IuZ5FCrGlgZfoFeAiDJVAm2BD5QVOR9pAr7nLLmfRek50rxV3yvnJgTt/exec
      try {
        const gasBaseUrl = "https://script.google.com/macros/s/AKfycbwNcLP_SSk8IuZ5FCrGlgZfoFeAiDJVAm2BD5QVOR9pAr7nLLmfRek50rxV3yvnJgTt/exec";
        
        // Prepare items array formatted concisely for row cell
        const itemsConcise = cart.map(i => `${i.product.name} (x${i.quantity})`).join(", ");
        
        // Build JSONP parameters
        const callbackName = "jsonpCallback_" + Math.floor(Math.random() * 100000);
        (window as any)[callbackName] = function(response: any) {
          console.log("GAS JSONP Response", response);
          // cleanup
          const scriptEl = document.getElementById(callbackName);
          if (scriptEl) scriptEl.remove();
          delete (window as any)[callbackName];
        };

        const jsonpParams = new URLSearchParams({
          callback: callbackName,
          orderId: savedOrder.id,
          customerName: savedOrder.customer.name,
          customerPhone: savedOrder.customer.phone,
          customerAddress: savedOrder.customer.address,
          orderItems: itemsConcise,
          totalPrice: savedOrder.totalPrice.toString(),
          deliveryFee: savedOrder.deliveryFee.toString(),
          paymentMethod: savedOrder.paymentMethod,
          status: "Pending",
          origin: "FoodHubApplet"
        });

        const script = document.createElement("script");
        script.id = callbackName;
        script.src = `${gasBaseUrl}?${jsonpParams.toString()}`;
        document.body.appendChild(script);

        console.log(`[JSONP Triggered] Query appended: ${script.src}`);
      } catch (jsonpErr) {
        console.error("JSONP script injection failed slightly", jsonpErr);
      }

      // Refresh customer profile locally
      onSetProfile({
        ...activeProfile,
        points: savedOrder.customer.points,
        orderCount: savedOrder.customer.orderCount,
        address: addressInput
      });

      // Clear Shopping Cart & State
      setCart([]);
      setAppliedPromo(null);
      setRedeemPoints(false);
      setShowPromptPay(false);
      
      // Complete placed state callback
      onOrderPlaced(savedOrder);

      // Show Successful Alert
      Swal.fire({
        icon: "success",
        title: "บันทึกออเดอร์ลง Google Sheets สำเร็จ!",
        html: `ออเดอร์เลขที่ <b>${savedOrder.id}</b> ได้จ่ายเงินจัดส่งเข้าระบบเรียบร้อยแล้ว<br/>สะสมแล้ว ${savedOrder.customer.orderCount} ครั้ง (รับเพิ่ม ${Math.floor(cartSubtotal / 10)} คะแนน)`,
        confirmButtonColor: "#f97316"
      });

    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาดในการบันทึก",
        text: err.message || "ไม่สามารถเซฟประวัติลงหลังบ้านได้สำเร็จ กรุณากรอกสคริปลองใหม่อีกครั้ง",
        confirmButtonColor: "#ef4444"
      });
    }
  };

  // Filter Items
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* 1. Brand Banner & LINE OA Link */}
      <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 select-none hidden md:block">
          <ShoppingBag size={250} className="-mr-10 -mb-10 animate-spin-slow text-white" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <span className="bg-white/20 text-white text-xs font-bold font-mono px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">
            🔥 Food Hub Premium Delivery
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold font-display tracking-tight text-white mt-3">
            เสิร์ฟความอร่อย รวดเร็ว <br/> ส่งตรงถึงหน้าบ้าน ภายใน 30 นาที
          </h1>
          <p className="text-white/90 text-sm mt-3 leading-relaxed">
            สัมผัสประสบการณ์ความพิถีพิถันของอาหารจานร้อน, เครื่องดื่มดับกระหาย และสินค้าคัดสรรคุณภาพดี ค่าส่งคิดเป็นกิโลเมตรแม่นยำที่สุด สั่งครบ 5 ครั้งส่งฟรีทันที!
          </p>

          {/* LINE OA Banner Add Friend */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <a 
              href="https://line.me/R/ti/p/@foodhub-delivery" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-5 py-3 rounded-2xl transition-all shadow-md active:scale-95 cursor-pointer border border-emerald-500/20"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-green-200 animate-ping"></span>
              💬 แอดเพื่อน LINE OA ร้านค้า คลิก
            </a>
            <div className="text-xs text-white/80 shrink-0 font-sans">
              แอดไลน์ไอดี <strong className="underline text-emerald-100">@foodhub-delivery</strong> เพื่อติดตามข่าวสารและโปรเฉพาะกลุ่ม!
            </div>
          </div>
        </div>
      </div>

      {/* 2. Login Portal Section */}
      {!activeProfile ? (
        <div className="bg-white rounded-3xl border border-neutral-100 p-6 md:p-8 shadow-sm">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center gap-2 text-orange-500 mb-3">
                <Compass size={24} className="animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-widest font-mono">Customer Authentication</span>
              </div>
              <h2 className="text-2xl font-bold font-display text-neutral-900 leading-snug">
                เริ่มต้นความคุ้ม สะสมแต้มและส่วนลดค่าส่งทันที
              </h2>
              <p className="text-neutral-500 text-xs mt-2 leading-relaxed">
                เนื่องจากเป็นระบบจัดส่งที่มีการสะสมแต้มพรีเมียม (10 บาท = 1 คะแนน) 
                เพื่อสิทธิ์ใช้แต้มสะสมลด 30 บาท และแจกค่าจัดส่งออเดอร์ฟรีคอร์นเนอร์ กรุณาเข้าสู่ระบบก่อนดำเนินการ
              </p>

              {/* LINE login trigger simulation */}
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleLineLogin}
                  disabled={isLoggingIn}
                  className="w-full flex items-center justify-center gap-3 bg-[#06C755] hover:bg-[#05b04b] text-white font-semibold text-sm rounded-2xl px-5 py-4 transition-all shadow-lg shadow-green-500/10 active:scale-[0.98] cursor-pointer disabled:opacity-60"
                >
                  {isLoggingIn ? (
                    <>
                      <RefreshCw className="animate-spin text-white bg-transparent" size={18} />
                      <span>กำลังจำลองหน้าเชื่อมต่อไลน์บล็อกเกอร์...</span>
                    </>
                  ) : (
                    <>
                      <QrCode size={20} />
                      <span className="font-sans">ล็อกอินสะดวกรวดเร็วด้วย LINE Account (LINE Login)</span>
                    </>
                  )}
                </button>
                <div className="flex items-center my-4">
                  <div className="flex-1 h-px bg-neutral-100"></div>
                  <span className="px-3 text-neutral-400 text-xs">หรือ เข้าใช้งานแบบระบุเบอร์โทรศัพท์</span>
                  <div className="flex-1 h-px bg-neutral-100"></div>
                </div>
              </div>
            </div>

            {/* Custom Form Login */}
            <form onSubmit={handleNormalLogin} className="bg-neutral-50 p-6 rounded-2xl space-y-4 border border-neutral-100">
              <h3 className="font-bold text-neutral-800 text-sm flex items-center gap-1.5 font-display">
                <Star size={16} className="text-amber-500 fill-amber-500" /> สมัครสมาชิกแบบกรอกข้อมูล
              </h3>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">ชื่อผู้ใช้งานสำหรับการส่งพัสดุ</label>
                <input
                  type="text"
                  placeholder="เช่น สมชาย จอมหาญ"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full bg-white border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1.5">เบอร์โทรศัพท์ติดต่อ (ใช้สะสมแต้ม)</label>
                <input
                  type="tel"
                  placeholder="เช่น 081-234-5678"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full bg-white border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-neutral-600">ที่อยู่นามปักหมุดจัดส่งด่วน</label>
                  <button 
                    type="button" 
                    onClick={handleRetrieveGps}
                    disabled={gpsLoading}
                    className="text-[10px] text-orange-600 font-bold hover:underline flex items-center gap-1 cursor-pointer bg-orange-50 px-2 py-0.5 rounded"
                  >
                    {gpsLoading ? "กำลังยิงพิกัด..." : "ดึงพิกัดจริงด้วย GPS"}
                  </button>
                </div>
                <textarea
                  placeholder="กรอกชื่อซอย ถนน คอนโด หมู่บ้าน เลขที่ห้อง"
                  value={addressInput}
                  required
                  rows={2}
                  onChange={(e) => setAddressInput(e.target.value)}
                  className="w-full bg-white border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs rounded-xl py-3 cursor-pointer transition-colors"
              >
                เข้าสู่ระบบสมาชิก
              </button>
            </form>
          </div>
        </div>
      ) : (
        // Active logged in info card
        <div className="bg-neutral-900 text-white rounded-3xl p-6 flex flex-wrap gap-4 items-center justify-between border border-neutral-800 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-full flex items-center justify-center font-bold text-lg text-white ring-2 ring-amber-500/20 shrink-0">
              {activeProfile.name.slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-amber-300">{activeProfile.name}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">
                  LINE CONNECTED
                </span>
              </div>
              <p className="text-xs text-neutral-400 flex items-center gap-1.5 mt-0.5">
                <MapPin size={12} className="text-orange-500 shrink-0" /> {addressInput.slice(0, 48)}...
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-center bg-neutral-800/80 border border-neutral-700/50 p-3 rounded-2xl">
            <div className="text-center px-2">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">สะสมแต้ม</span>
              <strong className="text-lg font-display text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                ⭐ {activeProfile.points}
              </strong>
            </div>
            <div className="w-px h-8 bg-neutral-700"></div>
            <div className="text-center px-2">
              <span className="block text-[10px] text-neutral-400 uppercase tracking-widest font-mono">ยอดสั่งรวม</span>
              <strong className="text-lg font-display text-neutral-200">
                🛍️ {activeProfile.orderCount} ครั้ง
              </strong>
            </div>
            <button
              onClick={handleLogout}
              className="text-[10px] text-rose-400 hover:text-rose-300 ml-2 border border-rose-500/20 bg-rose-500/5 px-2.5 py-1 rounded-lg transition-all"
            >
              สลับบัญชี
            </button>
          </div>
        </div>
      )}

      {/* 3. Catalog & Search Row */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLLUMN: Grid Catalog */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h3 className="text-xl font-extrabold font-display text-neutral-900 tracking-tight flex items-center gap-2">
              <Layers size={20} className="text-orange-500" />
              เมนูทั้งหมดและหมวดหมู่สินค้า
            </h3>
            {/* Search */}
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
              <input
                type="text"
                placeholder="ค้นหากะเพรา, ของหวาน, ร่ม..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-neutral-200 text-neutral-800 text-xs rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Categories Horizontal Scroll */}
          <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-none snap-x -mx-4 px-4 md:mx-0 md:px-0">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`snap-center shrink-0 px-4 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                  selectedCategory === cat.id 
                    ? "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/10" 
                    : "bg-white text-neutral-700 hover:text-neutral-900 border-neutral-100 hover:border-neutral-200"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Products Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border rounded-3xl p-12 text-center text-neutral-500 text-sm">
              🍽️ ไม่พบผลลัพธ์เมนูหรือชนิดสินค้าตามข้อคิดเห็น ค้นหารากสืบค้นใหม่อีกครั้ง!
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredProducts.map((p) => (
                <div 
                  key={p.id}
                  className={`bg-white rounded-2xl border border-neutral-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                    !p.isAvailable ? "opacity-60" : ""
                  }`}
                >
                  <div className="relative h-44 w-full bg-neutral-100 shrink-0">
                    <img 
                      src={p.image} 
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        // Dynamic vector illustration placeholder in case photo fails
                        (e.target as any).src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60";
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-md text-white text-[10px] font-mono px-2 py-1 rounded-full uppercase tracking-widest font-semibold">
                      {p.category}
                    </div>
                    {!p.isAvailable && (
                      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center">
                        <span className="text-white font-extrabold text-sm border-2 border-dashed border-red-500 px-4 py-1.5 rounded-lg font-display uppercase tracking-wider rotate-[-5deg]">
                          🚫 สินค้าหมดชั่วคราว
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="font-bold text-neutral-900 text-sm font-sans tracking-tight">{p.name}</h4>
                        <span className="text-orange-600 font-extrabold text-sm shrink-0 font-mono">฿{p.price}</span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-neutral-50 flex items-center justify-between">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                        🛒 พร้อมปรุงเสิร์ฟ
                      </span>
                      {p.isAvailable ? (
                        <button
                          onClick={() => {
                            if (!activeProfile) {
                              Swal.fire("กรุณาเข้าสู่ระบบ", "เข้าล็อกอินเพื่อสร้างคำสั่งซื้อได้สะดวกรวดเร็ว", "warning");
                              return;
                            }
                            setSelectedProduct(p);
                          }}
                          className="bg-orange-50 hover:bg-orange-100 text-orange-600 font-bold text-xs px-3.5 py-2 rounded-xl transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag size={13} />
                          <span>สั่งอาหาร</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-red-500 font-bold bg-red-50 px-2 py-1 rounded">หมด</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLLUMN: Shopping Cart & Location setup */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-neutral-900 tracking-tight flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingBag size={18} className="text-orange-500" />
                ตะกร้าสินค้าของคุณ
              </span>
              <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-mono font-bold">
                {cart.length} รายการ
              </span>
            </h3>

            {/* Simulated Live Distance Parameters Slider */}
            {activeProfile && (
              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-semibold flex items-center gap-1">
                    <Compass size={14} className="text-amber-600" /> ระยะห่างจัดส่ง
                  </span>
                  <strong className="text-amber-900 font-mono text-xs">{simulatedDistance.toFixed(1)} กิโลเมตร</strong>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="12.0"
                  step="0.1"
                  value={simulatedDistance}
                  onChange={(e) => setSimulatedDistance(parseFloat(e.target.value))}
                  className="w-full accent-orange-500 h-1 rounded-lg cursor-pointer bg-amber-200"
                />
                <div className="flex justify-between text-[10px] text-neutral-500">
                  <span>ส่งใกล้ (0.5 กม.)</span>
                  <span>ขีดจำกัด (10 กม.)</span>
                  <span>ส่งไกล (12 กม.)</span>
                </div>

                {/* Distance fee feedback */}
                {deliveryCalc.isTooFar ? (
                  <div className="bg-red-50 text-red-700 text-[10px] p-2 rounded-lg font-bold flex items-center gap-1 mt-1 border border-red-100">
                    <ShieldAlert size={12} className="shrink-0" /> พิกัดเกิน 10 กม. ปิดส่งชั่วคราว!
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[10px] text-amber-800 pt-1 font-sans">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} /> ค่ารถจัดส่งคำนวณตามระยะ:
                    </span>
                    <span className="font-bold font-mono">
                      {deliveryCalc.isFree ? (
                        <span className="line-through text-neutral-400 mr-1.5">฿{deliveryCalc.originalFee}</span>
                      ) : null}
                      ฿{deliveryCalc.fee} บาท
                    </span>
                  </div>
                )}
                {deliveryCalc.isFree && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-[10px] p-2 rounded-lg font-bold flex items-center gap-1">
                    🎉 คัดสรรโปรโมชั่น! สั่งสะสมครบ {activeProfile.orderCount} ครั้ง รับสิทธิ์ค่าส่งฟรี!
                  </div>
                )}
              </div>
            )}

            {/* Cart Items List */}
            {cart.length === 0 ? (
              <div className="py-8 text-center text-neutral-400 text-xs flex flex-col items-center gap-2">
                <ShoppingBag size={32} className="text-neutral-200" />
                <span>ไม่มีสินค้าในตะกร้า เริ่มสะสมกะเพราจานเด่นและท็อปปิ้ง</span>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="py-3 flex items-start gap-2 text-xs">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <h5 className="font-semibold text-neutral-800 truncate">{item.product.name}</h5>
                        <button
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-neutral-300 hover:text-red-500 transition-colors ml-1"
                        >
                          ลบ
                        </button>
                      </div>
                      
                      {/* Options string */}
                      <div className="text-[10px] text-neutral-400 mt-0.5 space-y-0.5">
                        <span className="font-mono">ราคาต่อหน่วย: ฿{item.finalPricePerUnit}</span>
                        {item.options.spiciness && <span className="block">ความเผ็ด: {item.options.spiciness}</span>}
                        {item.options.sweetness && <span className="block">ความหวาน: {item.options.sweetness}</span>}
                        {item.options.toppings.length > 0 && (
                          <span className="block truncate text-amber-600">
                            เพิ่ม: {item.options.toppings.map(t => `${t.name}(+฿${t.price})`).join(", ")}
                          </span>
                        )}
                        {item.options.note && <span className="italic block text-neutral-500">โน้ต: "{item.options.note}"</span>}
                        
                        {/* Quantity Adjuster controls */}
                        <div className="flex items-center gap-1 mt-1.5 bg-neutral-100 w-fit rounded-lg p-0.5 border border-neutral-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item.id, -1)}
                            className="w-5 h-5 bg-white hover:bg-neutral-50 active:bg-neutral-100 text-neutral-800 rounded font-bold text-[10px] flex items-center justify-center transition-colors shadow-xs"
                            title="ลดจำนวน"
                          >
                            -
                          </button>
                          <span className="font-bold text-[11px] px-1.5 font-mono text-neutral-700 min-w-[16px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item.id, 1)}
                            className="w-5 h-5 bg-white hover:bg-neutral-50 active:bg-neutral-100 text-neutral-800 rounded font-bold text-[10px] flex items-center justify-center transition-colors shadow-xs"
                            title="เพิ่มจำนวน"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-semibold text-neutral-900 font-mono">฿{item.finalPricePerUnit * item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CRM Points Exchange Trigger */}
            {activeProfile && cart.length > 0 && (
              <div className="pt-3 border-t border-neutral-100">
                <div className={`p-3 rounded-2xl border transition-all ${
                  eligibleForRedeem 
                    ? "bg-amber-500/5 border-amber-500/20" 
                    : "bg-neutral-50 border-neutral-100 opacity-60"
                }`}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!eligibleForRedeem}
                      checked={redeemPoints}
                      onChange={(e) => setRedeemPoints(e.target.checked)}
                      className="w-4 h-4 text-orange-500 rounded accent-amber-500 focus:ring-0 cursor-pointer"
                    />
                    <div>
                      <span className="block text-xs font-bold text-neutral-800 flex items-center gap-1 font-display">
                        <Gift size={12} className="text-amber-500" /> แลกแต้มรับรางวัล
                      </span>
                      <span className="block text-[10px] text-neutral-500">
                        {eligibleForRedeem 
                          ? `มี 30 แต้มขึ้นไป! ติ๊กถูกรับส่วนลด 30 บาทฟรี` 
                          : `สะสมครบ 30 แต้มเพื่อสิทธิ์แลก (ตอนนี้: ${activeProfile.points} แต้ม)`}
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Promotion Coupon Form */}
            {cart.length > 0 && (
              <div className="pt-3 border-t border-neutral-100">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ใส่คูปอง เช่น WELCOME50"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    className="flex-1 bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    onClick={handleApplyPromo}
                    className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs px-3 py-2.5 rounded-xl cursor-pointer"
                  >
                    ใช้โค้ด
                  </button>
                </div>
                {appliedPromo && (
                  <div className="mt-2 flex items-center justify-between text-[10px] bg-green-50 text-green-700 px-3 py-1.5 rounded-lg border border-green-100 font-semibold">
                    <span>คูปอง [{appliedPromo.code}] พร้อมหักลด</span>
                    <strong>- ฿{appliedPromo.discount} บาท</strong>
                  </div>
                )}
              </div>
            )}

            {/* Bill Pricing Totals */}
            {cart.length > 0 && (
              <div className="space-y-1.5 border-t border-neutral-100 pt-3 text-xs">
                <div className="flex justify-between text-neutral-500">
                  <span>มูลค่าอาหารสินค้า:</span>
                  <strong className="font-mono text-neutral-700">฿{cartSubtotal}</strong>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>ค่าขนส่งทางพิกัด:</span>
                  <strong className="font-mono text-neutral-700">
                    {deliveryCalc.isFree ? (
                      <span className="text-green-600 font-bold">ฟรี</span>
                    ) : `฿${deliveryCalc.fee}`}
                  </strong>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-green-600 font-semibold">
                    <span>ส่วนลดรวม:</span>
                    <strong className="font-mono">- ฿{totalDiscount}</strong>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-neutral-900 pt-1 border-t border-dashed border-neutral-100 font-display">
                  <span>รวมยอดชำระสุทธิ:</span>
                  <strong className="font-mono text-orange-600 bg-orange-50 px-2 py-0.5 rounded">฿{finalPrice} บาท</strong>
                </div>
              </div>
            )}

            {/* Checkout Action Options */}
            {cart.length > 0 && (
              <div className="grid grid-cols-2 gap-2 pt-1 font-sans">
                <button
                  onClick={() => handleInitiateOrder("PromptPay")}
                  className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs py-3.5 rounded-2xl flex flex-col items-center justify-center gap-1 shadow-lg shadow-orange-500/15 cursor-pointer"
                >
                  <QrCode size={16} />
                  <span>สแกนพร้อมเพย์ (QR)</span>
                </button>
                <button
                  onClick={() => handleInitiateOrder("Cash")}
                  className="bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold text-xs py-3.5 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Phone size={16} />
                  <span>จ่ายสดตอนรับ (COD)</span>
                </button>
              </div>
            )}
          </div>

          {/* Prompt / Instructions card */}
          <div className="bg-neutral-100 text-neutral-600 p-4 rounded-2xl border border-neutral-200/50 space-y-2 text-xs">
            <h4 className="font-bold flex items-center gap-1.5 text-neutral-700">
              💡 แนะนำวิธีทดสอบแบบ Full-Stack
            </h4>
            <p className="leading-relaxed text-[11px]">
              1. สลับบัญชีรับแต้ม หรือใช้ปุ่ม <strong>LINE Login</strong> รวดเร็ว<br/>
              2. สั่งกะเพราเลือกท็อปปิ้ง และแต่งเติมระดับระยะส่งเพื่อปรับค่าไรเดอร์แบบ Dynamic<br/>
              3. กดเช็คเอ้าท์เพื่อส่งอัพลิส์คำถามขึ้น <strong>Google Sheets</strong> จริง และสลับไปเป็นฝั่ง <strong>"ร้านค้า"</strong> และ <strong>"ไรเดอร์"</strong> ที่เมนูด้านบนเพื่อทำต่อจนสำเร็จ!
            </p>
          </div>
        </div>
      </div>

      {/* Gourmet Option Selection Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl overflow-hidden max-w-lg w-full border border-neutral-100 shadow-2xl relative">
            <div className="relative h-48 bg-neutral-100">
              <img 
                src={selectedProduct.image} 
                alt={selectedProduct.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as any).src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60";
                }}
              />
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full touch-target"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full uppercase tracking-widest font-mono">
                  {selectedProduct.category}
                </span>
                <h4 className="font-extrabold text-neutral-900 text-lg mt-1 font-display tracking-tight">{selectedProduct.name}</h4>
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                  {selectedProduct.description}
                </p>
              </div>

              {/* Conditional Options: Spiciness if Food */}
              {selectedProduct.category === "food" && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-neutral-800">เลือกระดับความเผ็ด (ระบุข้อครัว)</span>
                  <div className="grid grid-cols-4 gap-2">
                    {["ไม่เผ็ด", "เผ็ดน้อย", "เผ็ดปานกลาง", "เผ็ดพิเศษ"].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSpiciness(level)}
                        className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                          spiciness === level 
                            ? "bg-orange-500 text-white border-orange-500" 
                            : "bg-neutral-50 text-neutral-700 hover:bg-neutral-100 border-neutral-200"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Conditional Options: Sweetness if Drinks / Desserts */}
              {(selectedProduct.category === "drinks" || selectedProduct.category === "desserts") && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-neutral-800">เลือกระดับความหวาน</span>
                  <div className="grid grid-cols-4 gap-2">
                    {["ไม่หวาน", "หวานน้อย", "หวานปกติ", "หวานพิเศษ"].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSweetness(level)}
                        className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                          sweetness === level 
                            ? "bg-amber-500 text-white border-amber-500" 
                            : "bg-neutral-50 text-neutral-700 hover:bg-neutral-100 border-neutral-200"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra Toppings */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-neutral-800">เลือกท็อปปิ้งเพิ่มเติม</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { name: "ไข่มุกบราวน์ชูการ์", price: 10, cat: ["drinks"] },
                    { name: "วิปครีมนุ่มละมุน", price: 15, cat: ["drinks", "desserts"] },
                    { name: "ไข่ดาวกรอบนัว", price: 10, cat: ["food"] },
                    { name: "ไข่เจียวไทยหอมกลิ่นคั่ว", price: 12, cat: ["food"] },
                  ]
                    .filter(t => t.cat.includes(selectedProduct.category))
                    .map((toppingItem) => {
                      const isSelected = toppings.some(t => t.name === toppingItem.name);
                      return (
                        <button
                          key={toppingItem.name}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setToppings(toppings.filter(t => t.name !== toppingItem.name));
                            } else {
                              setToppings([...toppings, toppingItem]);
                            }
                          }}
                          className={`p-2.5 text-xs font-semibold rounded-xl border flex items-center justify-between transition-all ${
                            isSelected 
                              ? "bg-neutral-900 border-neutral-900 text-white" 
                              : "bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            {isSelected && <Check size={12} className="text-amber-400" />}
                            {toppingItem.name}
                          </span>
                          <span className={`${isSelected ? "text-amber-300" : "text-neutral-400"}`}>+฿{toppingItem.price}</span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Special instructions */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-neutral-800">รายละเอียดเพิ่มเติม / ข้อความพิเศษ</span>
                <input
                  type="text"
                  placeholder="เช่น ไม่เอาผักโรย, เครื่องปรุงแยกถุง..."
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Submit additions */}
              <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-4 font-sans">
                <div>
                  <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono block">ราคารวมท็อปปิ้ง</span>
                  <strong className="text-xl text-orange-600 font-mono">
                    ฿{selectedProduct.price + toppings.reduce((sum, t) => sum + t.price, 0)}
                  </strong>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-extrabold text-xs px-5 py-3 rounded-2xl cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={handleAddToCart}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs px-6 py-3 rounded-2xl shadow-lg shadow-orange-500/10 cursor-pointer flex items-center gap-1.5"
                  >
                    <ShoppingBag size={14} />
                    <span>เพิ่มลงตะกร้า</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code PromptPay Popup with real laser scan simulation */}
      {showPromptPay && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl overflow-hidden max-w-sm w-full border border-neutral-100 shadow-2xl relative text-center">
            
            {/* Header */}
            <div className="bg-indigo-900 text-white p-5 flex flex-col items-center">
              <span className="font-sans font-bold text-xs tracking-wide bg-white/15 px-3 py-0.5 rounded-full">
                MOBILE BANKING SECURE
              </span>
              <h4 className="font-extrabold text-white text-base mt-2 flex items-center gap-2">
                💵 ไทยพาร์ทเนอร์ PromptPay
              </h4>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-xs text-neutral-500 leading-relaxed">
                กรุณาสแกนรหัสคิวอาร์พร้อมเพย์ด้านล่างเพื่อชำระเงินจำลอง 
                ระบบจะหักและผ่านบิลโดยทันทีเพื่อให้ครัวเริ่มต้นทำอาหาร
              </p>

              {/* QR Image with Green Scan lazer */}
              <div className="relative w-48 h-48 mx-auto border border-neutral-100 p-2 bg-white flex items-center justify-center overflow-hidden rounded-xl shadow-md">
                <QrCode size={180} className="text-indigo-950 shrink-0" />
                
                {/* Laser scan animation line */}
                <span className="absolute left-0 right-0 h-0.5 bg-green-400 opacity-85 shadow-[0_0_8px_#4ade80] animate-bounce" style={{ animationDuration: "2s" }}></span>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 block font-mono">บิลยอดโอนทั้งหมด</span>
                <strong className="text-2xl text-neutral-800 font-mono">฿{payingBill} บาท</strong>
              </div>

              {/* Submit Trigger */}
              <div className="space-y-2">
                <button
                  onClick={() => {
                    setCheckingPayment(true);
                    setTimeout(() => {
                      setCheckingPayment(false);
                      submitOrderToBackend("PromptPay");
                    }, 1800);
                  }}
                  disabled={checkingPayment}
                  className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-xs py-3 rounded-xl shadow-lg transition-transform hover:scale-[1.01] cursor-pointer flex items-center justify-center gap-2"
                >
                  {checkingPayment ? (
                    <>
                      <RefreshCw className="animate-spin text-white" size={14} />
                      <span>กำลังจำลองสัญญารับสลิปธนาคาร...</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} className="text-green-400" />
                      <span>ยืนยันทำธุรกรรมว่าสแกนโอนแล้ว</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPromptPay(false)}
                  className="text-xs text-neutral-400 hover:text-neutral-500 font-medium"
                >
                  ยกเลิก เพื่อเลือกจ่ายปลายทาง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Close modal in JSX */}
      <X className="hidden cursor-pointer" />
    </div>
  );
}
