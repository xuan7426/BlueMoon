import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page = 0, size = 10, totalElements = 0, totalPages = 1, onPageChange }) {
  const start = totalElements === 0 ? 0 : page * size + 1;
  const end = Math.min((page + 1) * size, totalElements);

  const pages = [];
  for (let i = 0; i < totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <div className="h-14 px-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] bg-white">
      <div>
        Hiển thị <span className="font-semibold text-[#0F172A] tabular-nums">{start}–{end}</span> trên tổng số{' '}
        <span className="font-semibold text-[#0F172A] tabular-nums">{totalElements}</span> bản ghi
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          className="w-7 h-7 rounded-[6px] border border-[#E2E8F0] flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          title="Trang trước"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`w-7 h-7 rounded-[6px] font-medium tabular-nums transition ${
              p === page
                ? 'bg-[#0D9488] text-white'
                : 'border border-[#E2E8F0] text-[#475569] hover:bg-slate-50'
            }`}
          >
            {p + 1}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
          className="w-7 h-7 rounded-[6px] border border-[#E2E8F0] flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          title="Trang sau"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
