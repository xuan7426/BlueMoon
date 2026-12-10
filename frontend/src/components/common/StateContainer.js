import React from 'react';
import { AlertCircle, FolderOpen, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function StateContainer({
  loading = false,
  error = null,
  isEmpty = false,
  emptyTitle = 'Chưa có dữ liệu hiển thị',
  emptyDescription = 'Không tìm thấy bản ghi nào phù hợp với điều kiện lọc hiện tại.',
  onRetry,
  onResetEmpty,
  children,
}) {
  const { uiPreviewState, setUiPreviewState } = useApp();

  const effectiveLoading = loading || uiPreviewState === 'loading';
  const effectiveError = uiPreviewState === 'error' ? 'Không thể kết nối máy chủ hoặc tải dữ liệu (Demo trạng thái Error Mục 8.6).' : error;
  const effectiveEmpty = !effectiveLoading && !effectiveError && (isEmpty || uiPreviewState === 'empty');

  if (effectiveLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="space-y-3 pt-1">
            <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (effectiveError) {
    return (
      <div className="bg-white border border-red-200 rounded-[12px] py-14 px-6 flex flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-[#FEF2F2] border border-red-200 flex items-center justify-center text-[#DC2626] mb-3.5">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[#0F172A]">Có lỗi khi tải hoặc xử lý dữ liệu</h3>
        <p className="text-sm text-[#64748B] max-w-md mt-1">{effectiveError}</p>
        <button
          type="button"
          onClick={() => {
            if (uiPreviewState === 'error') setUiPreviewState('normal');
            if (onRetry) onRetry();
          }}
          className="mt-5 px-4 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center gap-2 transition"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  if (effectiveEmpty) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] py-16 px-6 flex flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488] mb-4">
          <FolderOpen className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[#0F172A]">{emptyTitle}</h3>
        <p className="text-sm text-[#64748B] max-w-md mt-1">{emptyDescription}</p>
        {(onResetEmpty || uiPreviewState === 'empty') && (
          <button
            type="button"
            onClick={() => {
              if (uiPreviewState === 'empty') setUiPreviewState('normal');
              if (onResetEmpty) onResetEmpty();
            }}
            className="mt-5 px-4 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] transition"
          >
            Quay lại danh sách
          </button>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
