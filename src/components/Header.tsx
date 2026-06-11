/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Bike, Briefcase, ShoppingBag, Terminal, ExternalLink } from "lucide-react";

interface HeaderProps {
  currentRole: "customer" | "merchant" | "rider";
  onRoleChange: (role: "customer" | "merchant" | "rider") => void;
  cartCount: number;
}

export function Header({
  currentRole,
  onRoleChange,
  cartCount
}: HeaderProps) {
  return (
    <header className="bg-white border-b border-neutral-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Core Logo Branding */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-tr from-orange-500 to-amber-500 rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-lg shadow-orange-500/20">
              FH
            </div>
            <div>
              <h1 className="text-lg font-black text-neutral-900 tracking-tight font-display flex items-center gap-1.5 leading-none">
                <span>Food Hub</span>
                <span className="text-[10px] uppercase font-mono font-bold bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">
                  DEMO PORTAL
                </span>
              </h1>
              <p className="text-[10px] text-neutral-400 mt-0.5 font-sans">
                แพลตฟอร์มฟู้ดเดลิเวอรี่ & ระบบบริหารจัดการหลังบ้านแอมิน
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Iframe Portal Quick-Swifter (Crucial for testing all three perspectives inside sandbox iframe!) */}
        <div className="flex flex-wrap items-center bg-neutral-100 p-1.5 rounded-2xl gap-1">
          <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono font-bold px-2.5 hidden md:inline select-none">
            บทบาทผู้ใช้งาน:
          </span>

          <button
            onClick={() => onRoleChange("customer")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              currentRole === "customer"
                ? "bg-white text-orange-600 shadow-sm shadow-orange-500/5 ring-1 ring-neutral-200/50"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            <ShoppingBag size={14} />
            <span>🧑‍💻 ลูกค้า</span>
            {cartCount > 0 && (
              <span className="bg-orange-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-mono animate-bounce">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onRoleChange("merchant")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              currentRole === "merchant"
                ? "bg-white text-orange-600 shadow-sm ring-1 ring-neutral-200/50"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            <Briefcase size={14} />
            <span>🍳 ร้านค้า / หลังครัว</span>
          </button>

          <button
            onClick={() => onRoleChange("rider")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              currentRole === "rider"
                ? "bg-white text-orange-600 shadow-sm ring-1 ring-neutral-200/50"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            <Bike size={14} />
            <span>🏍️ พี่ไรเดอร์จัดส่ง</span>
          </button>
        </div>
      </div>
    </header>
  );
}
