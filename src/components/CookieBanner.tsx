/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Cookie, X, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export function CookieBanner() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("food_hub_cookie_consent");
    if (!consent) {
      // Show immediately if no consent set
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("food_hub_cookie_consent", "accepted");
    setIsOpen(false);
  };

  const handleDecline = () => {
    localStorage.setItem("food_hub_cookie_consent", "declined");
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-md"
        >
          <div className="bg-neutral-900 border border-neutral-800 text-white p-5 rounded-2xl shadow-2xl backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg shrink-0">
                <Cookie size={24} className="animate-spin-slow" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold font-sans tracking-tight text-neutral-100 flex items-center gap-1.5">
                    นโยบายความปลอดภัยและคุกกี้
                  </h4>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="text-neutral-400 hover:text-neutral-200 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
                  Food Hub ใช้ระบบจำลองคุ้มครองความปลอดภัยส่วนบุคคล (Cookie Awareness) 
                  เพื่อตรวจสอบและจดจำพิกัดจำลอง GPS, ข้อมูลตะกร้าสินค้าชั่วคราว, 
                  และข้อมูลล็อกอินให้สอดคล้องกับมาตรฐานความปลอดภัยระดับท้องถิ่น
                </p>
                <div className="flex items-center gap-2 mt-4 justify-end">
                  <button
                    onClick={handleDecline}
                    className="px-3 py-1.5 text-xs text-neutral-400 hover:text-neutral-200 transition-colors bg-neutral-800/50 hover:bg-neutral-800 rounded-lg"
                  >
                    ปฏิเสธคุกกี้
                  </button>
                  <button
                    onClick={handleAccept}
                    className="px-4 py-1.5 text-xs bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-medium rounded-lg shadow-lg hover:shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    ยอมรับความเป็นส่วนตัว
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
