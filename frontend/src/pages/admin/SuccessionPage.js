import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, FileCheck, HeartPulse, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { adminSuccessionService } from '../../services/adminSuccessionService';
import { formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

const formatRemaining = (ms) => {
  if (!ms || ms <= 0) return 'Đã quá hạn 7 ngày';
  const totalHours = Math.floor(ms / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `Còn ${days} ngày ${hours} giờ`;
};

export default function SuccessionPage() {
  const { showToast, currentUser } = useApp();
  const isRootAdmin = currentUser?.role === 'ADMIN_ROOT';

  const [statusData, setStatusData] = useState(null);
  const [reports, setReports] = useState([]);
  const [reportPagination, setReportPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [reportFilterStatus, setReportFilterStatus] = useState('');
  const [reportPage, setReportPage] = useState(0);
  const [transferHistory, setTransferHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('reports'); // 'reports' | 'history'

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modals
  const [successorModalOpen, setSuccessorModalOpen] = useState(false);
  const [eligibleAdmins, setEligibleAdmins] = useState([]);
  const [selectedSuccessorId, setSelectedSuccessorId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportContent, setReportContent] = useState(
    'Kiểm tra định kỳ trạng thái hoạt động hệ thống BlueMoon. Đề nghị RootAdmin xác nhận hoạt động.'
  );
  const [detailReport, setDetailReport] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [st, repRes, hist] = await Promise.all([
        adminSuccessionService.getSuccessionStatus(),
        adminSuccessionService.listInspectionReports({
          status: reportFilterStatus,
          page: reportPage,
          size: PAGE_SIZE,
        }),
        isRootAdmin ? adminSuccessionService.getTransferHistory() : Promise.resolve([]),
      ]);
      setStatusData(st);
      setReports(repRes.content || []);
      setReportPagination({
        page: repRes.page || 0,
        size: repRes.size || PAGE_SIZE,
        totalElements: repRes.totalElements || 0,
        totalPages: repRes.totalPages || 1,
      });
      setTransferHistory(hist || []);
    } catch (err) {
      setError(err.message || 'Không thể tải thông tin kế nhiệm và giám sát.');
    } finally {
      setLoading(false);
    }
  }, [reportFilterStatus, reportPage, isRootAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!isRootAdmin && activeTab === 'history') {
      setActiveTab('reports');
    }
  }, [isRootAdmin, activeTab]);

  const openSuccessorModal = async () => {
    try {
      const [eligible, current] = await Promise.all([
        adminSuccessionService.getEligibleAdmins(),
        adminSuccessionService.getCurrentSuccession(),
      ]);
      setEligibleAdmins(eligible || []);
      setSelectedSuccessorId(current?.successor?.id || eligible?.[0]?.id || '');
      setSuccessorModalOpen(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveSuccessor = async () => {
    if (!selectedSuccessorId) {
      showToast('Vui lòng chọn một Admin đủ điều kiện kế nhiệm.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await adminSuccessionService.designateSuccessor(selectedSuccessorId);
      showToast(`Đã chỉ định ${updated.fullName} (${updated.username}) làm Admin kế nhiệm!`);
      setSuccessorModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminSuccessionService.submitInspectionReport(reportContent);
      showToast('Đã gửi báo cáo kiểm tra tới RootAdmin!');
      setReportModalOpen(false);
      setReportPage(0);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewReportDetail = async (reportId) => {
    try {
      const detail = await adminSuccessionService.getInspectionReportDetail(reportId);
      setDetailReport(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmReport = async (reportId) => {
    setSubmitting(true);
    try {
      await adminSuccessionService.confirmInspectionReport(reportId);
      showToast('Đã xác nhận hoạt động RootAdmin! Chu kỳ 7 ngày đã được làm mới.');
      setDetailReport(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
            Phân quyền & Cơ chế kế nhiệm RootAdmin
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Giám sát chu kỳ xác nhận hoạt động 7 ngày, báo cáo kiểm tra và lịch sử chuyển quyền tự động
          </p>
        </div>

        {!isRootAdmin && (
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="h-10 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center gap-2 transition self-start"
          >
            <FileCheck className="w-4 h-4" />
            <span>Gửi báo cáo kiểm tra RootAdmin</span>
          </button>
        )}
      </div>

      <StateContainer loading={loading} error={error} isEmpty={!statusData} onRetry={loadAll}>
        {statusData && (
          <div className="space-y-6">
            {/* Top 2 Status Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Card: RootAdmin Heartbeat Status */}
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
                      ADMIN_ROOT HIỆN TẠI
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusData.heartbeatStatus === 'Quá hạn'
                          ? 'bg-[#FEF2F2] text-[#DC2626]'
                          : statusData.heartbeatStatus === 'Chờ xác nhận'
                            ? 'bg-[#FFFBEB] text-[#D97706]'
                            : 'bg-[#ECFDF5] text-[#059669]'
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${statusData.heartbeatStatus === 'Quá hạn'
                            ? 'bg-[#DC2626]'
                            : statusData.heartbeatStatus === 'Chờ xác nhận'
                              ? 'bg-[#D97706]'
                              : 'bg-[#059669]'
                          }`}
                      />
                      {statusData.heartbeatStatus}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#0D9488] text-white font-semibold flex items-center justify-center text-base">
                      {statusData.rootAdmin?.fullName?.slice(0, 2).toUpperCase() || 'RA'}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-[#0F172A]">
                        {statusData.rootAdmin?.fullName || '—'}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Username: <span className="font-medium text-[#0F172A]">{statusData.rootAdmin?.username}</span> •
                        Vai trò: <span className="font-medium text-[#0D9488]">{statusData.rootAdmin?.role}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Thời hạn quy tắc 7 ngày:</span>
                      <span className="font-semibold text-[#0D9488] tabular-nums">
                        {formatRemaining(statusData.remainingMs)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0D9488] rounded-full transition-all duration-500"
                        style={{ width: `${statusData.progressPercent}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-[#64748B]">
                      <div>
                        <span className="block">Lần xác nhận gần nhất:</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">
                          {formatDateTime(statusData.lastConfirmedAt)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block">Mốc cần xác nhận tiếp:</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">
                          {formatDateTime(statusData.nextConfirmDueAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {isRootAdmin && (
                  <div className="pt-1">
                    {reports.some((r) => r.status === 'PENDING') ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          const pending = reports.find((r) => r.status === 'PENDING');
                          if (pending) handleConfirmReport(pending.id);
                        }}
                        className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center justify-center gap-2 transition disabled:opacity-60"
                      >
                        <HeartPulse className="w-4 h-4" />
                        <span>Xác nhận hoạt động từ báo cáo chờ</span>
                      </button>
                    ) : (
                      <div className="text-xs text-[#64748B] text-center py-2 bg-[#F8FAFC] rounded-[8px] border border-[#E2E8F0]">
                        Hiện không có báo cáo kiểm tra nào đang chờ xác nhận.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Card: Role-Filtered (ADMIN_ROOT sees Successor; ADMIN sees policy only!) */}
              {isRootAdmin ? (
                <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#475569]">
                        ADMIN KẾ NHIỆM ĐƯỢC CHỈ ĐỊNH
                      </span>
                      {statusData.successor && <StatusBadge status={statusData.successor.status} />}
                    </div>

                    {statusData.successor ? (
                      <>
                        <div className="mt-4 flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] font-semibold flex items-center justify-center text-base">
                            {statusData.successor.fullName?.slice(0, 2).toUpperCase() || 'KN'}
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-[#0F172A]">{statusData.successor.fullName}</h3>
                            <p className="text-xs text-[#64748B]">
                              Username:{' '}
                              <span className="font-medium text-[#0F172A]">{statusData.successor.username}</span> • SĐT:{' '}
                              <span className="tabular-nums">{statusData.successor.phone || '—'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#64748B]">Trạng thái kế nhiệm:</span>
                            <span className="font-semibold text-[#0D9488]">Sẵn sàng tiếp nhận (Đủ điều kiện)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#64748B]">Thời điểm chỉ định:</span>
                            <span className="tabular-nums text-[#0F172A]">{formatDateTime(statusData.designatedAt)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#64748B]">Người thực hiện chỉ định:</span>
                            <span className="text-[#0F172A]">{statusData.designatedBy || '—'}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="mt-6 p-5 rounded-[10px] bg-[#FFFBEB] border border-amber-200 text-xs text-[#D97706]">
                        Chưa có Admin kế nhiệm nào được chỉ định. Vui lòng chọn một Admin đang hoạt động làm người kế
                        nhiệm.
                      </div>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={openSuccessorModal}
                      className="w-full h-10 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-sm font-medium rounded-[8px] flex items-center justify-center gap-2 transition"
                    >
                      <UserCheck className="w-4 h-4 text-[#0D9488]" />
                      <span>Chỉ định / Thay đổi người kế nhiệm</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-[8px] bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <h3 className="text-base font-semibold text-[#0F172A]">Quy trình kiểm tra & kế nhiệm tự động</h3>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      Tài khoản Admin có thể gửi báo cáo kiểm tra hoạt động định kỳ tới RootAdmin. Khi RootAdmin xác
                      nhận báo cáo, mốc thời hạn 7 ngày sẽ được làm mới.
                    </p>
                    <div className="p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-1.5">
                      <div>• Nếu quá hạn 7 ngày không có xác nhận hoạt động, hệ thống Scheduler sẽ tự động chuyển quyền RootAdmin cho người kế nhiệm hợp lệ.</div>
                      <div>• Thông tin chi tiết danh tính người kế nhiệm được bảo mật, chỉ hiển thị với RootAdmin hiện tại.</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center justify-center gap-2 transition"
                  >
                    <FileCheck className="w-4 h-4" />
                    <span>Gửi báo cáo kiểm tra ngay</span>
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Tabs: Inspection Reports & Auto Transfer History */}
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
              <div className="px-6 pt-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
                <div className="flex gap-6 text-sm">
                  <button
                    type="button"
                    onClick={() => setActiveTab('reports')}
                    className={`pb-3 transition border-b-2 ${activeTab === 'reports'
                        ? 'font-semibold text-[#0D9488] border-[#0D9488]'
                        : 'font-medium text-[#64748B] hover:text-[#0F172A] border-transparent'
                      }`}
                  >
                    Báo cáo kiểm tra hoạt động
                  </button>
                  {isRootAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className={`pb-3 transition border-b-2 ${activeTab === 'history'
                        ? 'font-semibold text-[#0D9488] border-[#0D9488]'
                        : 'font-medium text-[#64748B] hover:text-[#0F172A] border-transparent'
                      }`}
                  >
                    Lịch sử chuyển quyền tự động
                  </button>
                  )}
                </div>

                {activeTab === 'reports' && (
                  <div className="pb-2 flex items-center gap-2">
                    <select
                      value={reportFilterStatus}
                      onChange={(e) => {
                        setReportFilterStatus(e.target.value);
                        setReportPage(0);
                      }}
                      className="h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px]"
                    >
                      <option value="">Tất cả trạng thái</option>
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>
                    <ResetFilterButton
                      onClick={() => {
                        setReportFilterStatus('');
                        setReportPage(0);
                      }}
                      disabled={!reportFilterStatus}
                    />
                  </div>
                )}
              </div>

              {activeTab === 'reports' ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          <th className="py-3 px-6">Mã báo cáo</th>
                          <th className="py-3 px-4">Người gửi</th>
                          <th className="py-3 px-4">RootAdmin được kiểm tra</th>
                          <th className="py-3 px-4">Thời gian gửi</th>
                          <th className="py-3 px-4">Nội dung</th>
                          <th className="py-3 px-4 text-center">Trạng thái</th>
                          <th className="py-3 px-6 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {reports.map((r) => (
                          <tr key={r.id} className="hover:bg-[#F0FDFA]/50">
                            <td className="py-3.5 px-6 font-medium tabular-nums">{r.id}</td>
                            <td className="py-3.5 px-4 font-medium text-[#0F172A]">{r.senderName}</td>
                            <td className="py-3.5 px-4 text-[#475569]">{r.rootAdminName}</td>
                            <td className="py-3.5 px-4 tabular-nums text-xs text-[#64748B]">
                              {formatDateTime(r.sentAt)}
                            </td>
                            <td className="py-3.5 px-4 text-[#475569] max-w-[260px] truncate" title={r.content}>
                              {r.content}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <StatusBadge status={r.status} />
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleViewReportDetail(r.id)}
                                  title="Xem nội dung"
                                  className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA]"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {isRootAdmin && r.status === 'PENDING' && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => handleConfirmReport(r.id)}
                                    className="px-3 py-1 rounded-[6px] bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium inline-flex items-center gap-1 transition"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Xác nhận hoạt động</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {reports.length === 0 && (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-sm text-[#64748B]">
                              Chưa có báo cáo kiểm tra nào phù hợp.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    page={reportPagination.page}
                    size={reportPagination.size}
                    totalElements={reportPagination.totalElements}
                    totalPages={reportPagination.totalPages}
                    onPageChange={(p) => setReportPage(p)}
                  />
                </>
              ) : (
                <div className="p-6">
                  <div className="relative pl-6 border-l-2 border-[#CCFBF1] space-y-6">
                    {transferHistory.map((item, idx) => (
                      <div key={item.id} className="relative">
                        <span
                          className={`w-3 h-3 rounded-full ring-4 ring-white absolute -left-[31px] top-1 ${idx === 0 ? 'bg-[#0D9488]' : 'bg-slate-300'
                            }`}
                        />
                        <div className="text-xs text-[#64748B] tabular-nums">
                          {formatDateTime(item.transferredAt)} • {item.triggerType}
                        </div>
                        <div className="text-sm font-semibold text-[#0F172A] mt-0.5">
                          {item.fromUser} → <span className="text-[#0D9488]">{item.toUser}</span>
                        </div>
                        <p className="text-xs text-[#475569] mt-1">{item.reason}</p>
                      </div>
                    ))}
                    {transferHistory.length === 0 && (
                      <p className="text-sm text-[#64748B]">Chưa có lịch sử chuyển quyền tự động.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </StateContainer>

      {/* Modal Designate Successor (ADMIN_ROOT) */}
      <Modal
        open={successorModalOpen}
        title="Chỉ định Admin kế nhiệm"
        subtitle="Chỉ các tài khoản vai trò ADMIN đang ở trạng thái ACTIVE mới đủ điều kiện kế nhiệm."
        maxWidth="max-w-[460px]"
        onClose={() => setSuccessorModalOpen(false)}
      >
        <div className="space-y-2.5 max-h-72 overflow-y-auto">
          {eligibleAdmins.map((adm) => {
            const selected = selectedSuccessorId === adm.id;
            return (
              <label
                key={adm.id}
                className={`flex items-center justify-between p-3 rounded-[8px] border cursor-pointer transition ${selected
                    ? 'border-[#0D9488] bg-[#F0FDFA]'
                    : 'border-[#E2E8F0] hover:bg-slate-50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="successor_choice"
                    checked={selected}
                    onChange={() => setSelectedSuccessorId(adm.id)}
                    className="accent-[#0D9488]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">
                      {adm.fullName} ({adm.username})
                    </div>
                    <div className="text-xs text-[#64748B]">SĐT: {adm.phone || '—'}</div>
                  </div>
                </div>
                <StatusBadge status={adm.status} />
              </label>
            );
          })}
          {eligibleAdmins.length === 0 && (
            <p className="text-xs text-[#64748B] py-4 text-center">
              Không có tài khoản ADMIN nào đang ở trạng thái ACTIVE.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setSuccessorModalOpen(false)}
            className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={submitting || !selectedSuccessorId}
            onClick={handleSaveSuccessor}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
          >
            {submitting ? 'Đang lưu...' : 'Xác nhận chỉ định'}
          </button>
        </div>
      </Modal>

      {/* Modal Send Inspection Report (ADMIN) */}
      <Modal
        open={reportModalOpen}
        title="Gửi báo cáo kiểm tra RootAdmin"
        subtitle={`RootAdmin được kiểm tra: ${statusData?.rootAdmin?.fullName || ''} (${statusData?.rootAdmin?.username || ''})`}
        maxWidth="max-w-[460px]"
        onClose={() => setReportModalOpen(false)}
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#0F172A] mb-1.5">
              Nội dung báo cáo xác minh hoạt động <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={reportContent}
              onChange={(e) => setReportContent(e.target.value)}
              className="w-full p-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
            >
              {submitting ? 'Đang gửi...' : 'Gửi báo cáo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Report Detail */}
      <Modal
        open={Boolean(detailReport)}
        title={`Chi tiết báo cáo ${detailReport?.id || ''}`}
        onClose={() => setDetailReport(null)}
      >
        {detailReport && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Người gửi:</span>
                <span className="font-semibold text-[#0F172A]">{detailReport.senderName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">RootAdmin được kiểm tra:</span>
                <span className="font-medium text-[#0F172A]">{detailReport.rootAdminName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Thời gian gửi:</span>
                <span className="tabular-nums">{formatDateTime(detailReport.sentAt)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">Trạng thái:</span>
                <StatusBadge status={detailReport.status} />
              </div>
              {detailReport.confirmedAt && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Thời gian xác nhận:</span>
                  <span className="tabular-nums text-[#059669]">{formatDateTime(detailReport.confirmedAt)}</span>
                </div>
              )}
            </div>
            <div>
              <span className="text-[#64748B] block mb-1">Nội dung báo cáo:</span>
              <p className="p-3 rounded-[8px] border border-[#E2E8F0] text-sm text-[#0F172A]">{detailReport.content}</p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDetailReport(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Đóng
              </button>
              {isRootAdmin && detailReport.status === 'PENDING' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleConfirmReport(detailReport.id)}
                  className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px]"
                >
                  Xác nhận hoạt động
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
