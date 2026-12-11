import React from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, title, subtitle, onClose, maxWidth = 'max-w-[500px]', children }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-start justify-center pt-6 sm:pt-10 px-4 pb-8 overflow-y-auto">
      <div
        className={`w-full ${maxWidth} bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4 animate-fade-in shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#0F172A] p-1 rounded-[6px] hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
