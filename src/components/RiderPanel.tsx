/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Bike, Check, MapPin, Compass, Briefcase, RefreshCw, Unplug, Sparkles 
} from "lucide-react";
import { Order } from "../types";
import { claimOrder, updateOrderStatus } from "../api";
import Swal from "sweetalert2";

interface RiderPanelProps {
  orders: Order[];
  onRefresh: () => void;
}

export function RiderPanel({
  orders,
  onRefresh
}: RiderPanelProps) {
  // Rider profile state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [riderName, setRiderName] = useState("พี่ภักดี (Pukty123)");
  const [vehicle, setVehicle] = useState("มอเตอร์ไซค์บิ๊กไบค์");
  const [activeRiderId, setActiveRiderId] = useState<string | null>(null);

  // Authentication trigger
  const handleRiderLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() !== "Pukty123" || password !== "Pukty1234") {
      Swal.fire({
        icon: "error",
        title: "ข้อมูลการเข้าสู่ระบบไม่ถูกต้อง",
        text: "กรุณาใช้บัญชี Username: Pukty123 | Password: Pukty1234",
        confirmButtonColor: "#ef4444"
      });
      return;
    }
    const tempId = "RD-Pukty";
    setActiveRiderId(tempId);
    Swal.fire({
      icon: "success",
      title: "ลงทะเบียนไรเดอร์ระบบสำเร็จ!",
      text: `สวัสดีคุณ ${riderName} (${vehicle}) พร้อมรับเคสสะสมส่วนแบ่งค่าส่งด่วนแล้ว`,
      confirmButtonColor: "#f97316",
      timer: 1800
    });
  };

  const handleLogout = () => {
    setActiveRiderId(null);
    setUsername("");
    setPassword("");
  };

  // Claim Order
  const handleClaimJob = async (orderId: string) => {
    if (!activeRiderId) return;
    try {
      await claimOrder(orderId, activeRiderId);
      onRefresh();
      Swal.fire({
        icon: "success",
        title: "รับงานสอยสิทธิ์สำเร็จ!",
        text: "กรุณาเช็ดพิกัดเส้นทางจัดเตรียม และหยิบวิถีชีวิตนำส่งด่วน",
        confirmButtonColor: "#3b82f6",
        timer: 1800
      });
    } catch (err: any) {
      Swal.fire("สอยงานล้มเหลว", err.message, "error");
    }
  };

  // Handover status
  const handleCompleteDelivery = async (orderId: string) => {
    try {
      await updateOrderStatus(orderId, "Delivered", "Paid");
      onRefresh();
      Swal.fire({
        icon: "success",
        title: "ส่งมอบอาหารสำเร็จเรียบร้อย! 🎉",
        text: "บันทึกข้อมูลและประดับรายได้เข้ากระเป๋าของคุณแล้ว ขับขี่ด้วยความปลอดภัย!",
        confirmButtonColor: "#10b981",
        timer: 2000
      });
    } catch (err: any) {
      Swal.fire("ผิดพลาด", err.message, "error");
    }
  };

  // Find assigned orders or available ones
  const availableOrders = orders.filter(o => o.status === "Ready");
  const activeDelivery = orders.find(o => o.status === "Shipping" && o.riderId === activeRiderId);

  // Default login view
  if (!activeRiderId) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-neutral-100 p-8 shadow-xl mt-6 space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <Bike size={32} />
          </div>
          <h2 className="text-2xl font-extrabold font-display text-neutral-900 tracking-tight">
            พิกัดรับงานไรเดอร์ (Rider Console)
          </h2>
          <p className="text-xs text-neutral-400 mt-2">
            ลงทะเบียนสัญฉรณ์พาหนะเพื่อรับส่วนแบ่งกำไรจากการขนส่งของกินด่วน และวาดจำลองหมุดนำทางแบบเส้นโค้งด่วน
          </p>
        </div>

        <form onSubmit={handleRiderLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">ชื่อผู้ใช้งานไรเดอร์ (Username)</label>
            <input
              type="text"
              placeholder="กรอก: Pukty123"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">รหัสผ่านไรเดอร์ (Password)</label>
            <input
              type="password"
              placeholder="กรอกรหัสผ่านไรเดอร์ 10 หลัก"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1.5">ยานพาหนะคู่ใจ</label>
            <select
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              className="w-full bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs rounded-xl px-3 py-3 focus:outline-none focus:border-blue-500"
            >
              <option value="มอเตอร์ไซค์บิ๊กไบค์">🏍️ มอเตอร์ไซค์บิ๊กไบค์ (300cc)</option>
              <option value="สกู๊ตเตอร์ไฟฟ้าด่วน">🛵 สกู๊ตเตอร์ไฟฟ้าด่วนรักษ์โลก</option>
              <option value="รถจักรยานปั่นเร็ว">🚲 รถจักรยานปั่นเร็วแรง</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold text-xs py-3.5 rounded-xl transition-colors cursor-pointer"
          >
            ลงชื่อเข้าใช้งานไรเดอร์
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Rider card status */}
      <div className="bg-neutral-900 text-white rounded-3xl p-5 md:p-6 border border-neutral-800 flex flex-wrap gap-4 items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center font-bold text-white shrink-0">
            <Bike size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-blue-300 font-display text-sm">คุณ {riderName} [{activeRiderId}]</span>
              <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                {vehicle}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1">
              🟢 พร้อมสอยงานรับค่าส่งอาหารด่วน
            </p>
          </div>
        </div>

        <button 
          onClick={handleLogout}
          className="text-xs text-rose-400 hover:text-rose-300 pointer-events-auto border border-rose-500/20 bg-rose-500/5 px-3 py-1.5 rounded-xl"
        >
          สิ้นสุดกะการทำงาน
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Claim pipeline */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-neutral-900 text-base font-display flex items-center gap-1.5">
                <Briefcase size={18} className="text-blue-500" />
                ออเดอร์พร้อมบริการขนส่ง ({availableOrders.length})
              </h3>
              <button 
                onClick={onRefresh} 
                className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 bg-blue-50 px-2 py-1 rounded"
              >
                <RefreshCw size={10} /> รีเฟรชรอบงาน
              </button>
            </div>

            {availableOrders.length === 0 ? (
              <div className="py-12 text-center text-neutral-400 text-xs">
                💤 ไม่มีออเดอร์ที่ห้องเครื่องปรุงเสร็จเรียบร้อยขณะนี้ กลับไปกระดานแอดมิน เพื่อเตรียมอาหาร หรือสั่งซื้อใหม่
              </div>
            ) : (
              <div className="space-y-3">
                {availableOrders.map((o) => (
                  <div key={o.id} className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex flex-col justify-between gap-3">
                    <div className="text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-blue-600 font-mono font-bold text-xs">{o.id}</strong>
                        <span className="font-bold text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-mono">
                          ค่าส่ง ฿{o.deliveryFee}
                        </span>
                      </div>
                      <p className="font-semibold text-neutral-800 mt-1">👤 คุณ {o.customer.name}</p>
                      <p className="text-neutral-500 italic mt-0.5">{o.customer.address}</p>
                    </div>

                    <button
                      onClick={() => handleClaimJob(o.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-2.5 rounded-xl text-center cursor-pointer transition-all active:scale-[0.98]"
                    >
                      👍 สอยงานนี้ด่วน (รับรายได้ ฿{o.deliveryFee} บาท)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Active tracking map routing visual */}
        <div className="lg:col-span-7">
          {activeDelivery ? (
            <div className="bg-white rounded-3xl border border-neutral-100 p-5 md:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-neutral-100">
                <div>
                  <h3 className="font-extrabold text-neutral-900 text-base font-display">📍 ออเดอร์กำลังจัดส่งนำทางคิว</h3>
                  <span className="text-[10px] text-neutral-400 font-bold uppercase font-mono tracking-wider">
                    รหัสออเดอร์: {activeDelivery.id} | ลูกค้า: {activeDelivery.customer.name}
                  </span>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-1 rounded-full font-semibold">
                  🚚 กำลาด่วนที่สุด
                </div>
              </div>

              {/* Vector path map pure SVG */}
              <div className="bg-neutral-900 rounded-2xl relative overflow-hidden h-72 border border-neutral-800 text-white flex flex-col justify-between p-4 shadow-inner">
                {/* Simulated Bangkok Street Lines Map */}
                <svg className="absolute inset-0 w-full h-full opacity-15" stroke="currentColor" strokeWidth="1" fill="none">
                  <path d="M 0 50 Q 150 70 300 50 T 600 50" />
                  <path d="M 0 120 L 600 120" />
                  <path d="M 0 180 Q 200 150 400 190 T 600 180" />
                  <path d="M 120 0 L 120 300" />
                  <path d="M 300 0 L 300 300" strokeWidth="2" strokeDasharray="3" />
                  <path d="M 480 0 L 480 300" />
                </svg>

                {/* Animation route connection line curve */}
                <svg className="absolute inset-0 w-full h-full" stroke="#3b82f6" strokeWidth="4" fill="none" strokeLinecap="round">
                  {/* Glowing orange route */}
                  <path d="M 80 140 C 200 60 300 240 440 120" className="opacity-90" stroke="#f97316" strokeDasharray="6" style={{ animation: "dash 4s linear infinite" }} />
                </svg>

                <style>{`
                  @keyframes dash {
                    to {
                      stroke-dashoffset: -40;
                    }
                  }
                  @keyframes blink {
                    50% { opacity: 0.4; }
                  }
                  .animate-blink {
                    animation: blink 1.2s infinite;
                  }
                `}</style>

                {/* Node Kitchen (Silom) Marker */}
                <div className="absolute left-[65px] top-[125px] transform -translate-x-1/2 -translate-y-1/2 text-center select-none">
                  <div className="w-8 h-8 rounded-full bg-orange-600 border-2 border-white flex items-center justify-center shadow-lg text-white font-extrabold text-[9px] font-sans">
                    HUB
                  </div>
                  <span className="text-[9px] bg-black/60 px-1.5 py-0.5 rounded mt-1 block tracking-wider font-semibold">ห้องเครื่อง</span>
                </div>

                {/* Animated Rider indicator dot */}
                <div className="absolute left-[240px] top-[135px] transform -translate-x-1/2 -translate-y-1/2 text-center select-none z-10 animate-pulse-slow">
                  <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center border-2 border-white shadow-xl">
                    🏍️
                  </div>
                </div>

                {/* Customer Location Pin */}
                <div className="absolute left-[415px] top-[105px] transform -translate-x-1/2 -translate-y-1/2 text-center select-none">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 border-2 border-white flex items-center justify-center shadow-lg text-white font-extrabold text-[9px]">
                    HOME
                  </div>
                  <span className="text-[9px] bg-black/60 px-1.5 py-0.5 rounded mt-1 block tracking-wider font-semibold">บ้านลูกค้า</span>
                </div>

                {/* Footer GPS details inside map */}
                <div className="relative z-10 mt-auto bg-black/75 p-3 rounded-xl backdrop-blur-sm border border-white/5 flex items-center justify-between text-xs font-mono">
                  <div className="text-[10px] text-neutral-300 flex items-center gap-1">
                    <Compass size={12} className="text-amber-500 shrink-0" />
                    <span>ระยะทางจำลอง: หมุดเชื่อม</span>
                  </div>
                  <span className="text-amber-400 font-bold">พาดทาง Silom 📍 กรุงเทพฯ</span>
                </div>
              </div>

              {/* Delivery Complete Submission button and Proof of Delivery */}
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex flex-col md:flex-row items-center justify-between gap-4 font-sans">
                <div>
                  <h4 className="font-bold text-emerald-800 text-sm">เข้าจุดหมายปลายทางแล้ว?</h4>
                  <p className="text-xs text-emerald-600 mt-0.5">
                    เมื่อขับทางออเดอร์มาถึงบ้านลูกค้าและส่งมอบอาหารร้อนเรียบร้อยแล้ว กดปุ่มยืนยันด้านขวาเพื่อปิดงาน
                  </p>
                </div>
                <button
                  onClick={() => handleCompleteDelivery(activeDelivery.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-3 rounded-xl shadow-lg shadow-emerald-600/10 transition-transform active:scale-95 cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Check size={14} />
                  <span>ส่งของสำเร็จ (POD-Confirm)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-neutral-50 rounded-3xl border-2 border-dashed border-neutral-200 p-12 text-center text-neutral-400 text-xs flex flex-col items-center justify-center gap-2">
              <Compass size={40} className="text-neutral-300 stroke-1" />
              <span>ขณะนี้คุณยังไม่ได้รับงานจัดส่งใดๆ ค้นหาออเดอร์ในกระดานด้านซ้ายและกด รับงาน เพื่อเริ่มปักหมุดโค้งนำทาง</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
