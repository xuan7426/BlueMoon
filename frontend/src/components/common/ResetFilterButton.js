import React from 'react';
import { RotateCcw } from 'lucide-react';

export default function ResetFilterButton({
  onClick,
  disabled = false,
  className = '',
  label = 'Đặt lại',
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-9 px-3 bg-white border border-[#E2E8F0] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-[#475569] rounded-[8px] flex items-center justify-center gap-1.5 transition shrink-0 ${className}`.trim()}
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}
