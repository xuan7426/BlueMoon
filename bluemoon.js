tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
        },
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          900: '#0F172A',
        }
      }
    }
  }
};

// =====================================================
// UC18 - QUẢN LÝ BIẾN ĐỘNG NHÂN KHẨU
// Dùng chung residentsData và apartmentsData
// =====================================================


// 1. Đổ danh sách căn hộ từ hệ thống
function loadUC18Apartments() {
  const select = document.getElementById('uc18-apartment');

  if (!select) {
    console.error('Không tìm thấy select uc18-apartment');
    return;
  }

  // Kiểm tra dữ liệu căn hộ
  if (!Array.isArray(apartmentsData)) {
    console.error('apartmentsData không tồn tại hoặc không phải mảng');
    return;
  }

  // Xóa danh sách cũ
  select.innerHTML = '<option value="">-- Chọn căn hộ --</option>';

  // Đổ dữ liệu từ danh sách căn hộ có sẵn
  apartmentsData.forEach(apartment => {
    const option = document.createElement('option');

    option.value = apartment.code;
    option.textContent = apartment.code;

    select.appendChild(option);
  });

  console.log('Đã nạp danh sách căn hộ:', apartmentsData);
}

// 2. Lấy cư dân hiện tại theo căn hộ
// Hàm cập nhật số cư dân hiện tại
function updateUC18ResidentCount() {
    const apartmentCode = document.getElementById('uc18-apartment').value;
    const display = document.getElementById('uc18-current-count');

    if (!apartmentCode) {
        display.textContent = 'Vui lòng chọn căn hộ để xem số cư dân hiện tại.';
        return;
    }

    const currentResidents = residentsData.filter(r =>
        String(r.can_ho_id) === String(apartmentCode) &&
        r.trang_thai_cu_tru !== 'Đã rời đi'
    );

    display.textContent =
        `Số cư dân hiện tại: ${currentResidents.length} người`;
}

function getUC18Residents(apartmentCode) {
  if (!apartmentCode) {
    return [];
  }

  return residentsData.filter(resident =>
    String(resident.can_ho_id).trim() === String(apartmentCode).trim() &&
    resident.trang_thai_cu_tru === 'Đang cư trú'
  );
}
// 3. Hiển thị cư dân theo căn hộ



// 4. Thay đổi form theo loại biến động

window.updateUC18Form = function() {
    const type = document.getElementById('uc18-type').value;

    const existing = document.getElementById('uc18-existing-resident');
    const newResident = document.getElementById('uc18-new-resident');
    const newRelationship = document.getElementById('uc18-new-relationship');

    existing.classList.add('hidden');
    newResident.classList.add('hidden');
    newRelationship.classList.add('hidden');

    if (type === 'INCREASE') {
        newResident.classList.remove('hidden');

    } else if (type === 'DECREASE') {
        existing.classList.remove('hidden');
        loadUC18Residents();

    } else if (type === 'RELATIONSHIP_CHANGE') {
        existing.classList.remove('hidden');
        newRelationship.classList.remove('hidden');

        loadUC18Residents();
        showUC18OldRelationship();
    }
};


// 5. Hiển thị quan hệ cũ
function showUC18OldRelationship() {
  const residentId =
    document.getElementById('uc18-resident-select').value;

  const resident = residentsData.find(r =>
    r.cu_dan_id === residentId
  );

  const text = document.getElementById('uc18-old-relationship');

  text.textContent = resident
    ? 'Quan hệ hiện tại: ' + resident.quan_he_chu_ho
    : '';
}

// 6. Lưu biến động

window.saveResidentChange = function(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    // 1. Lấy thông tin chung
    const apartmentCode = document.getElementById('uc18-apartment').value;
    const type = document.getElementById('uc18-type').value;
    const changeDate = document.getElementById('uc18-date').value;
    const reason = document.getElementById('uc18-reason').value.trim();

    // 2. Kiểm tra thông tin bắt buộc
    if (!apartmentCode || !type || !changeDate || !reason) {
        showToast('Vui lòng nhập đầy đủ thông tin!', 'error');
        return;
    }

    // 3. Tìm căn hộ
    const apartment = apartmentsData.find(
        item => String(item.code) === String(apartmentCode)
    );

    if (!apartment) {
        showToast('Không tìm thấy căn hộ!', 'error');
        return;
    }

    let residentName = '';
    let residentId = '';

    // 4. Xử lý tăng nhân khẩu
    if (type === 'INCREASE') {
        const name = document.getElementById('uc18-name').value.trim();
        const dob = document.getElementById('uc18-dob').value;
        const gender = document.getElementById('uc18-gender').value;
        const cccd = document.getElementById('uc18-cccd').value.trim();
        const phone = document.getElementById('uc18-phone').value.trim();
        const relation = document.getElementById('uc18-relation').value;

        if (!name || !dob || !gender || !cccd || !relation) {
            showToast('Vui lòng nhập đầy đủ thông tin cư dân mới!', 'error');
            return;
        }

        // Kiểm tra số lượng cư dân tối đa
        const currentCount = residentsData.filter(
            r => String(r.can_ho_id) === String(apartmentCode)
        ).length;

        const maxResidents = Number(apartment.maxResidents) || 0;

        if (maxResidents > 0 && currentCount >= maxResidents) {
            showToast('Căn hộ đã đạt số nhân khẩu tối đa!', 'error');
            return;
        }

        // Kiểm tra CCCD trùng
        const duplicateCCCD = residentsData.some(
            r => String(r.so_cccd) === String(cccd)
        );

        if (duplicateCCCD) {
            showToast('Số CCCD đã tồn tại trong hệ thống!', 'error');
            return;
        }

        // Tạo cư dân mới
        residentId = 'CD' + Date.now();
        residentName = name;

        residentsData.push({
            cu_dan_id: residentId,
            ho_ten: name,
            ngay_sinh: dob,
            gioi_tinh: gender,
            so_cccd: cccd,
            so_dien_thoai: phone,
            can_ho_id: apartmentCode,
            quan_he_chu_ho: relation,
            dia_chi_lien_he: '',
            la_chu_so_huu: false,
            trang_thai_cu_tru: 'Đang cư trú'
        });

    } else {
        // 5. Xử lý giảm nhân khẩu hoặc thay đổi quan hệ
        residentId = document.getElementById('uc18-resident-select').value;

        const resident = residentsData.find(
            r => String(r.cu_dan_id) === String(residentId)
        );

        if (!resident) {
            showToast('Vui lòng chọn cư dân hợp lệ!', 'error');
            return;
        }

        residentName = resident.ho_ten;

        if (type === 'DECREASE') {
            resident.trang_thai_cu_tru = 'Đã rời đi';
        }

        if (type === 'RELATIONSHIP_CHANGE') {
            const newRelationship = document.getElementById('uc18-relationship').value;

            if (!newRelationship) {
                showToast('Vui lòng chọn quan hệ mới!', 'error');
                return;
            }

            resident.quan_he_chu_ho = newRelationship;
        }
    }

    // 6. Ghi nhận lịch sử biến động
    if (typeof residentChangesData === 'undefined') {
        window.residentChangesData = [];
    }

  residentChangesData.push({
    id: Date.now(),
    apartment: apartmentCode,
    resident: residentName,
    type: type,
    eventDate: changeDate,
    reason: reason,
    recordedBy: 'Admin',
    createdAt: new Date().toLocaleString('vi-VN')
});


    // 7. Cập nhật số nhân khẩu căn hộ
    apartment.residents = residentsData.filter(
        r => String(r.can_ho_id) === String(apartmentCode)
        && r.trang_thai_cu_tru !== 'Đã rời đi'
    ).length;
    updateUC18ResidentCount();

    // 8. Lưu dữ liệu và cập nhật giao diện
    saveDataToLocalStorage();

    if (typeof renderResidentsTable === 'function') {
        renderResidentsTable();
    }

    if (typeof renderUC18History === 'function') {
        renderUC18History();
    }

    showToast('Lưu biến động nhân khẩu thành công!', 'success');
    

    // 9. Làm mới biểu mẫu

resetUC18Form();

document.getElementById('uc18-apartment').value = apartmentCode;
loadUC18Residents();
updateUC18ResidentCount();

return false;
};
// 7. Hiển thị lịch sử
function renderUC18History() {
  const tbody = document.getElementById('uc18-history-body');

  const apartmentCode =
    document.getElementById('uc18-apartment').value;

  const history = residentChangesData.filter(item =>
    !apartmentCode || item.apartment === apartmentCode
  );

  if (history.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8"
          class="p-6 text-center text-slate-400">
          Chưa có lịch sử biến động
        </td>
      </tr>
    `;
    return;
  }

  const labels = {
    INCREASE: 'Tăng nhân khẩu',
    DECREASE: 'Giảm nhân khẩu',
    RELATIONSHIP_CHANGE: 'Thay đổi quan hệ'
  };

  tbody.innerHTML = history.map(item => `
    <tr class="border-t border-slate-100 hover:bg-slate-50">
      <td class="p-3 font-medium">${item.id}</td>
      <td class="p-3">${item.apartment}</td>
      <td class="p-3">${item.resident}</td>
      <td class="p-3">${labels[item.type]}</td>
      <td class="p-3">${item.eventDate}</td>
      <td class="p-3">${item.reason}</td>
      <td class="p-3">${item.recordedBy}</td>
      <td class="p-3">${item.createdAt}</td>
    </tr>
  `).join('');
};

// 8. Làm mới form
window.resetUC18Form = function() {
  document.getElementById('uc18-form').reset();

  document.getElementById('uc18-existing-resident').classList.add('hidden');
  document.getElementById('uc18-new-resident').classList.add('hidden');
  document.getElementById('uc18-new-relationship').classList.add('hidden');

  document.getElementById('uc18-old-relationship').textContent = '';

  // Nạp lại danh sách cư dân theo căn hộ đang chọn
  loadUC18Residents();

};

// 9. Khởi tạo màn hình
function initUC18() {
  loadUC18Apartments();

  document.getElementById('uc18-date').value =
    new Date().toISOString().slice(0, 10);

  renderUC18History();
}

// Khởi tạo khi tải trang
document.addEventListener('DOMContentLoaded', function() {
  initUC18();
});

    // --- MOCK DATA ---
    let apartmentsData = [
      { code: 'A101', floor: 1, area: 85.5, type: '2 Phòng ngủ', owner: 'Lê Hoàng Nam', residents: 3, status: 'IN_USE' },
      { code: 'A102', floor: 1, area: 72.0, type: '2 Phòng ngủ', owner: 'Trần Minh Tuấn', residents: 2, status: 'IN_USE' },
      { code: 'B205', floor: 2, area: 112.0, type: '3 Phòng ngủ', owner: 'Đỗ Thị Hồng Hạnh', residents: 4, status: 'IN_USE' },
      { code: 'B301', floor: 3, area: 68.5, type: '1 Phòng ngủ +', owner: '—', residents: 0, status: 'NOT_IN_USE' },
    ];

    const apartmentFeesMap = {
      'A101': {
        owner: 'Lê Hoàng Nam',
        fees: [
          { id: 'F-101', name: 'Phí quản lý chung cư (12/2026)', due: 598500, paid: 0, status: 'UNPAID' },
          { id: 'F-102', name: 'Phí Điện & Nước sinh hoạt (12/2026)', due: 300000, paid: 0, status: 'UNPAID' },
          { id: 'F-103', name: 'Phí gửi xe tháng (1 Ô tô + 1 Xe máy)', due: 1270000, paid: 1270000, status: 'PAID' }
        ]
      },
      'A102': {
        owner: 'Trần Minh Tuấn',
        fees: [
          { id: 'F-201', name: 'Phí quản lý & Dịch vụ (12/2026)', due: 624000, paid: 300000, status: 'PARTIALLY_PAID' },
          { id: 'F-202', name: 'Phí gửi xe máy 29B-00002 (12/2026)', due: 70000, paid: 0, status: 'UNPAID' }
        ]
      },
      'B205': {
        owner: 'Đỗ Thị Hồng Hạnh',
        fees: [
          { id: 'F-301', name: 'Phí quản lý chung cư 112m² (12/2026)', due: 784000, paid: 0, status: 'UNPAID' },
          { id: 'F-302', name: 'Phí gửi xe Ô tô 30H-88912 (12/2026)', due: 1200000, paid: 0, status: 'UNPAID' }
        ]
      }
    };

    const inspectionReports = [
      { id: 'BC-024', sender: 'Trần Thu Hà (admin02)', time: '08/12/2026 08:30', content: 'Báo cáo kiểm tra định kỳ tuần 1 tháng 12/2026.', status: 'PENDING' },
      { id: 'BC-023', sender: 'Vũ Quốc Bảo (admin03)', time: '01/12/2026 09:00', content: 'Xác nhận trạng thái hoạt động kỳ chốt sổ tháng 11.', status: 'CONFIRMED' },
    ];

    let currentPayApt = 'A101';
    let currentPayFeeId = 'F-101';
    let currentPayMethod = 'CASH';
    let sidebarCollapsed = false;

    const formatVND = (num) => new Intl.NumberFormat('vi-VN').format(num) + ' ₫';

    // --- NAVIGATION & SHELL ---
   function switchScreen( screenKey) {
      setSystemUIState('normal');
      document.querySelectorAll('.screen-section').forEach(el => el.classList.add('hidden'));
      document.getElementById(`screen-${screenKey}`).classList.remove('hidden');

      // Update Nav Active Style
      document.querySelectorAll('.nav-item').forEach(btn => {
        const isMatch = btn.dataset.nav === screenKey;
        if (isMatch) {
          btn.classList.add('bg-[#F0FDFA]', 'text-[#0D9488]', 'font-semibold');
          btn.classList.remove('text-[#475569]');
        } else {
          btn.classList.remove('bg-[#F0FDFA]', 'text-[#0D9488]', 'font-semibold');
          btn.classList.add('text-[#475569]');
        }
      });

      const titles = {
  'dashboard': 'Tổng quan & Thống kê (UC34)',
  'apartments': 'Quản lý căn hộ (UC12 – UC13)',
  'residents': 'Quản lý cư dân (UC16 – UC17)',
  'resident-changes': 'Biến động nhân khẩu (UC18)',
  'residence-records': 'Quản lý tạm trú, tạm vắng (UC19)',
  'fee-setup': 'Lập phí & Dịch vụ (UC23, UC28, UC31)',
  'payment': 'Ghi nhận thu phí (UC24)',
  'succession': 'Tài khoản & Kế nhiệm RootAdmin (UC08 – UC11)'
};
      document.getElementById('header-breadcrumb').textContent = titles[screenKey] || '';

// Khi mở màn hình UC18 thì nạp danh sách căn hộ
if (screenKey === 'resident-changes') {
  loadUC18Apartments();
  loadUC18Residents();
}
if (screenKey === 'residence-records') {
  loadUC19Residents();
  renderResidenceRecords();
}

lucide.createIcons();
    }

    function toggleSidebar() {
      sidebarCollapsed = !sidebarCollapsed;
      const sb = document.getElementById('sidebar');
      sb.style.width = sidebarCollapsed ? '72px' : '240px';
      document.querySelectorAll('.sidebar-label').forEach(el => {
        el.classList.toggle('hidden', sidebarCollapsed);
      });
    }

    function toggleUserMenu() {
      document.getElementById('user-dropdown').classList.toggle('hidden');
    }

    // --- LOGIN / LOGOUT (UC01 & UC02) ---
    function handleLogout() {
      document.getElementById('user-dropdown').classList.add('hidden');
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('login-view').classList.remove('hidden');
      document.getElementById('login-error-banner').classList.add('hidden');
      showToast('Đăng xuất thành công (UC02)', 'success');
      lucide.createIcons();
    }


const loginAccounts = {
  root_admin: {
    password: 'BlueMoon@2026',
    status: 'active',
    role: 'ROOT_ADMIN',
    cccd: '034706006234'
  },
  locked_admin: {
    password: 'BlueMoon@2026',
    status: 'locked',
    role: 'ADMIN',
    cccd: '034706006234'
  }
};


function showLoginError(titleText, descText) {
  const banner = document.getElementById('login-error-banner');
  const title = document.getElementById('login-error-title');
  const desc = document.getElementById('login-error-desc');

  if (!banner || !title || !desc) {
    console.error('Không tìm thấy khu vực thông báo đăng nhập!');
    return;
  }

  title.textContent = titleText;
  desc.textContent = descText;
  banner.classList.remove('hidden');
}

function clearLoginError() {
  document.getElementById('login-error-banner').classList.add('hidden');
}

function handleLogin(e) {
  e.preventDefault();

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  if (!username || !password) {
    showLoginError('Thiếu thông tin', 'Vui lòng nhập tên đăng nhập và mật khẩu.');
    return;
  }

  const account = loginAccounts[username];

  if (!account) {
    showLoginError('Đăng nhập thất bại', 'Tài khoản không tồn tại.');
    return;
  }

  if (account.status === 'locked') {
    showLoginError('Tài khoản bị khóa', 'Vui lòng liên hệ quản trị viên.');
    return;
  }

  if (account.password !== password) {
    showLoginError('Đăng nhập thất bại', 'Mật khẩu không chính xác.');
    return;
  }

  clearLoginError();
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  switchScreen('dashboard');
  showToast('Đăng nhập thành công với quyền ' + account.role, 'success');
}

function showForgotPassword() {
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('forgot-password-view').classList.remove('hidden');
}

function backToLogin() {
  document.getElementById('reset-password-view').classList.add('hidden');
  document.getElementById('forgot-password-view').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');
}

let resetUsername = '';

function resetPassword(e) {
  e.preventDefault();

  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-new-password').value;
  const error = document.getElementById('reset-password-error');

  if (newPassword !== confirmPassword) {
    error.textContent = 'Mật khẩu xác nhận không khớp.';
    error.classList.remove('hidden');
    return;
  }

  if (!newPassword.trim()) {
    error.textContent = 'Vui lòng nhập mật khẩu mới.';
    error.classList.remove('hidden');
    return;
  }

  if (!loginAccounts[resetUsername]) {
    error.textContent = 'Không tìm thấy tài khoản cần đặt lại mật khẩu.';
    error.classList.remove('hidden');
    return;
  }

  loginAccounts[resetUsername].password = newPassword;

  alert('Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.');

  document.getElementById('reset-password-view').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');

  document.getElementById('login-username').value = resetUsername;
  document.getElementById('login-password').value = '';
  document.getElementById('new-password').value = '';
  document.getElementById('confirm-new-password').value = '';
  error.classList.add('hidden');
}



function toggleNewPasswordVisibility(checkbox) {
  const type = checkbox.checked ? 'text' : 'password';
  document.getElementById('new-password').type = type;
  document.getElementById('confirm-new-password').type = type;
}



function verifyForgotPassword(e) {
  e.preventDefault();

  const username = document.getElementById('forgot-username').value.trim();
  const cccd = document.getElementById('forgot-cccd').value.trim();

  const account = loginAccounts[username];
  const error = document.getElementById('forgot-error');

  if (!account || account.cccd !== cccd) {
    error.textContent = 'Username hoặc CCCD không chính xác.';
    error.classList.remove('hidden');
    return;
  }

  error.classList.add('hidden');

  // Lưu tài khoản đang cần đặt lại mật khẩu
  resetUsername = username;

  // Chuyển sang giao diện đặt lại mật khẩu
  document.getElementById('forgot-password-view').classList.add('hidden');
  document.getElementById('reset-password-view').classList.remove('hidden');
}



function clearLoginError() {
  document.getElementById('login-error-banner').classList.add('hidden');
}

function togglePasswordVisibility() {
  const inp = document.getElementById('login-password');
  const icon = document.getElementById('eye-icon');

  if (inp.type === 'password') {
    inp.type = 'text';
    icon.setAttribute('data-lucide', 'eye-off');
  } else {
    inp.type = 'password';
    icon.setAttribute('data-lucide', 'eye');
  }

  lucide.createIcons();
}

    function triggerLoginError(type) {
      const banner = document.getElementById('login-error-banner');
      const title = document.getElementById('login-error-title');
      const desc = document.getElementById('login-error-desc');
      banner.classList.remove('hidden');
      if (type === 'locked') {
        title.textContent = 'Tài khoản bị khóa (LOCKED)';
        desc.textContent = 'Tài khoản đã bị khóa hoặc vô hiệu hóa. Vui lòng liên hệ RootAdmin hệ thống.';
      } else {
        title.textContent = 'Tài khoản hoặc mật khẩu không chính xác';
        desc.textContent = 'Vui lòng kiểm tra lại Username và Password trước khi thử lại.';
      }
    }

    // --- GLOBAL SEARCH (UC33) ---
    function handleGlobalSearch(val) {
      const dd = document.getElementById('global-search-dropdown');
      const q = val.trim().toLowerCase();
      if (!q) {
        dd.classList.add('hidden');
        return;
      }
      dd.classList.remove('hidden');
      dd.innerHTML = `
        <div class="px-2.5 py-1 text-[10px] font-semibold uppercase text-[#94A3B8]">Kết quả tra cứu nhanh (UC33)</div>
        <button onclick="switchScreen('apartments'); openApartmentDetail('A101'); document.getElementById('global-search-dropdown').classList.add('hidden')" class="w-full text-left px-2.5 py-2 rounded-[6px] hover:bg-[#F0FDFA] flex items-center justify-between">
          <span><strong class="text-[#0D9488]">Căn hộ A101</strong> • Lê Hoàng Nam</span>
          <span class="text-[11px] text-[#64748B]">Tầng 1 • 85.5m²</span>
        </button>
        <button onclick="switchScreen('apartments'); openApartmentDetail('A101'); switchAptTab('vehicles'); document.getElementById('global-search-dropdown').classList.add('hidden')" class="w-full text-left px-2.5 py-2 rounded-[6px] hover:bg-[#F0FDFA] flex items-center justify-between">
          <span><strong class="text-[#0F172A]">29A-00001</strong> (Ô tô Mazda CX-5)</span>
          <span class="text-[11px] text-[#64748B]">Căn A101</span>
        </button>
      `;
    }

    // --- UI STATES SWITCHER (Mục 8.6) ---
    function setSystemUIState(state) {
      document.querySelectorAll('.ui-state-btn').forEach(btn => {
        if (btn.dataset.uistate === state) {
          btn.classList.add('bg-[#0D9488]', 'text-white');
          btn.classList.remove('text-[#64748B]', 'hover:bg-slate-100');
        } else {
          btn.classList.remove('bg-[#0D9488]', 'text-white');
          btn.classList.add('text-[#64748B]', 'hover:bg-slate-100');
        }
      });

      const skel = document.getElementById('state-skeleton-view');
      const emp = document.getElementById('state-empty-view');
      const screens = document.querySelectorAll('.screen-section');

      skel.classList.add('hidden');
      emp.classList.add('hidden');

      if (state === 'loading') {
        screens.forEach(s => s.classList.add('hidden'));
        skel.classList.remove('hidden');
      } else if (state === 'empty') {
        screens.forEach(s => s.classList.add('hidden'));
        emp.classList.remove('hidden');
      } else {
        // Restore active nav screen
        const activeNav = document.querySelector('.nav-item.bg-\\[\\#F0FDFA\\]');
        const key = activeNav ? activeNav.dataset.nav : 'dashboard';
        screens.forEach(s => s.classList.add('hidden'));
        document.getElementById(`screen-${key}`).classList.remove('hidden');
      }
      lucide.createIcons();
    }

    // --- SCREEN 2: APARTMENTS & DETAIL (UC12 - UC15) ---
    function renderApartmentsTable(list) {
      const tbody = document.getElementById('apartments-tbody');
      tbody.innerHTML = list.map((apt, idx) => {
        const badge = apt.status === 'IN_USE'
          ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#059669]"><span class="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>IN_USE</span>`
          : `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]"><span class="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>NOT_IN_USE</span>`;
        return `
          <tr class="hover:bg-[#F0FDFA]/50 transition">
            <td class="py-3.5 px-5 text-center tabular-nums text-[#64748B]">${idx + 1}</td>
            <td class="py-3.5 px-4 font-semibold text-[#0F172A]">${apt.code}</td>
            <td class="py-3.5 px-4">${apt.name || '—'}</td>
            <td class="py-3.5 px-4 text-center tabular-nums">${apt.floor}</td>
            <td class="py-3.5 px-4 text-right tabular-nums">${apt.area.toFixed(1)}</td>
            <td class="py-3.5 px-4 text-[#475569]">${apt.type}</td>
            <td class="py-3.5 px-4 font-medium text-[#0F172A]">${apt.owner}</td>
            <td class="py-3.5 px-4 text-center tabular-nums">${apt.residents}</td>
            <td class="py-3.5 px-4 text-center">${badge}</td>
            <td class="py-3.5 px-5 text-right">
  <div class="flex justify-end gap-2">
    <button
      onclick="openApartmentDetail('${apt.code}')"
      class="px-3 py-1.5 rounded-[6px] bg-[#F0FDFA] hover:bg-teal-100 text-[#0D9488] text-xs font-medium transition">
      Xem chi tiết
    </button>

    <button
      onclick="openEditApartment('${apt.code}')"
      class="px-3 py-1.5 rounded-[6px] bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-medium transition">
      Sửa
    </button>
  </div>
</td>
          </tr>
        `;
      }).join('');
    }

    function filterApartments() {
      const q = document.getElementById('apt-filter-code').value.toLowerCase();
      const fl = document.getElementById('apt-filter-floor').value;
      const st = document.getElementById('apt-filter-status').value;
      const filtered = apartmentsData.filter(a => {
        const matchQ = a.code.toLowerCase().includes(q) || a.owner.toLowerCase().includes(q);
        const matchF = !fl || String(a.floor) === fl;
        const matchS = !st || a.status === st;
        return matchQ && matchF && matchS;
      });
      renderApartmentsTable(filtered);
    }
// ===============================
// QUẢN LÝ DỮ LIỆU CƯ DÂN
// ===============================
// ===============================
// QUẢN LÝ DỮ LIỆU CƯ DÂN
// ===============================



function saveDataToLocalStorage() {
  localStorage.setItem('residentsData', JSON.stringify(residentsData));
  localStorage.setItem('apartmentsData', JSON.stringify(apartmentsData));
  localStorage.setItem('residentChangesData', JSON.stringify(residentChangesData));
}

function loadDataFromLocalStorage() {
  const savedResidents = localStorage.getItem('residentsData');
  const savedApartments = localStorage.getItem('apartmentsData');
  const savedChanges = localStorage.getItem('residentChangesData');

  if (savedResidents) residentsData = JSON.parse(savedResidents);
  if (savedApartments) apartmentsData = JSON.parse(savedApartments);
  if (savedChanges) residentChangesData = JSON.parse(savedChanges);
}


// HÀM 1: LƯU DỮ LIỆU
function saveDataToLocalStorage() {
  localStorage.setItem('residentsData', JSON.stringify(residentsData));
  localStorage.setItem('apartmentsData', JSON.stringify(apartmentsData));
  localStorage.setItem('residentChangesData', JSON.stringify(residentChangesData));
}



// ===============================
// QUẢN LÝ DỮ LIỆU CƯ DÂN
// ===============================

// KHAI BÁO DỮ LIỆU

// ===============================
// QUẢN LÝ DỮ LIỆU CƯ DÂN
// ===============================

// 1. KHAI BÁO BIẾN TRƯỚC
let residentsData = [];
let residentChangesData = [];
let residenceRecordsData = JSON.parse(
  localStorage.getItem('residenceRecordsData') || '[]'
);

// apartmentsData đã được khai báo ở phần dữ liệu căn hộ mẫu.
// Không khai báo lại biến này.

// 2. HÀM LƯU DỮ LIỆU
function saveDataToLocalStorage() {
  localStorage.setItem('residentsData', JSON.stringify(residentsData));
  localStorage.setItem('apartmentsData', JSON.stringify(apartmentsData));
  localStorage.setItem('residentChangesData', JSON.stringify(residentChangesData));
}

// 3. HÀM TẢI DỮ LIỆU
function loadDataFromLocalStorage() {
  const savedResidents = localStorage.getItem('residentsData');
  const savedApartments = localStorage.getItem('apartmentsData');
  const savedChanges = localStorage.getItem('residentChangesData');

  if (savedResidents) residentsData = JSON.parse(savedResidents);
  if (savedApartments) {
    apartmentsData.splice(
      0,
      apartmentsData.length,
      ...JSON.parse(savedApartments)
    );
  }
  if (savedChanges) residentChangesData = JSON.parse(savedChanges);
}

// 4. GỌI HÀM SAU KHI ĐÃ KHAI BÁO BIẾN VÀ HÀM
loadDataFromLocalStorage();



function isResidentIdDuplicate(id) {
  const inputId = id.trim().toUpperCase();

  return residentsData.some(
    resident => resident.cu_dan_id.toUpperCase() === inputId
  );
}

function isResidentIdDuplicate(id) {
  const inputId = id.trim().toUpperCase();

  return residentsData.some(
    resident => resident.cu_dan_id.toUpperCase() === inputId
  );
}

    function resetApartmentFilter() {
      document.getElementById('apt-filter-code').value = '';
      document.getElementById('apt-filter-floor').value = '';
      document.getElementById('apt-filter-status').value = '';
      renderApartmentsTable(apartmentsData);
    }

// MỞ BIỂU MẪU THÊM CƯ DÂN

// MỞ BIỂU MẪU THÊM CƯ DÂN
function openAddResidentModal() {
  const modal = document.getElementById('modal-add-resident');

  document.getElementById('form-add-resident').reset();

  // Lấy danh sách căn hộ mới nhất
  loadResidentApartments();

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}


// ĐÓNG BIỂU MẪU
function closeModal(modalId) {
  const modal = document.getElementById(modalId);

  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// ===============================
// XỬ LÝ THÊM CƯ DÂN
// ===============================
function handleAddResident(event) {
  event.preventDefault();

  // Lấy dữ liệu từ biểu mẫu
  const residentId = document.getElementById('new-resident-id').value.trim();
  const name = document.getElementById('new-resident-name').value.trim();

  // Kiểm tra mã cư dân trùng
  if (isResidentIdDuplicate(residentId)) {
    alert('Mã cư dân đã tồn tại! Vui lòng nhập mã khác.');
    return;
  }

  // Tạo đối tượng cư dân mới
  const newResident = {
    cu_dan_id: residentId.toUpperCase(),
    ho_ten: name,
    ngay_sinh: document.getElementById('new-resident-dob').value,
    gioi_tinh: document.getElementById('new-resident-gender').value,
    so_cccd: document.getElementById('new-resident-cccd').value.trim(),
    so_dien_thoai: document.getElementById('new-resident-phone').value.trim(),
    can_ho_id: document.getElementById('new-resident-apartment').value,
    quan_he_chu_ho: document.getElementById('new-resident-relation').value,
    dia_chi_lien_he: document.getElementById('new-resident-address').value.trim(),
    la_chu_so_huu: document.getElementById('new-resident-owner').value === 'true',
    trang_thai_cu_tru: 'Đang cư trú'
  };

  // Thêm vào danh sách
  residentsData.push(newResident);
  saveDataToLocalStorage();

  // Cập nhật bảng và đóng biểu mẫu
  renderResidentsTable();
  closeModal('modal-add-resident');

  alert('Thêm cư dân thành công!');
}




function handleAddApartment(e) {
  e.preventDefault();

  // Lấy dữ liệu từ biểu mẫu
  const code = document.getElementById('new-apt-code').value.trim().toUpperCase();
  const name = document.getElementById('new-apt-name').value.trim();
  const owner = document.getElementById('new-apt-owner').value.trim();
  const residents = parseInt(
    document.getElementById('new-apt-residents').value, 10
  );
  const floor = parseInt(document.getElementById('new-apt-floor').value, 10);
  const area = parseFloat(document.getElementById('new-apt-area').value);
  const type = document.getElementById('new-apt-type').value;
  const status = document.getElementById('new-apt-status').value;

  // Kiểm tra mã căn hộ trùng
  const isDuplicate = apartmentsData.some(
    apt => apt.code.toUpperCase() === code
  );

  if (isDuplicate) {
    showToast('Mã căn hộ đã tồn tại!', 'error');
    return;
  }

 // Kiểm tra dữ liệu bắt buộc
if (
  !code ||
  !type ||
  !status ||
  !Number.isInteger(floor) ||
  floor < 1 ||
  !Number.isFinite(area) ||
  area <= 0 ||
  !Number.isInteger(residents) ||
  residents < 0
) {
  showToast('Vui lòng kiểm tra lại thông tin căn hộ!', 'error');
  return;
}
// Form thêm căn hộ hiện chưa có trường giới hạn số cư dân.
// Giá trị 0 nghĩa là chưa thiết lập giới hạn.
const maxResidents = 0;

  // Thêm căn hộ mới
 apartmentsData.unshift({
  code: code,
  name: name,
  floor: floor,
  area: area,
  type: type,
  owner: owner || '—',
  residents: residents,
  maxResidents: maxResidents,
  status: status
});
  // Lưu dữ liệu căn hộ
saveDataToLocalStorage();

  // Cập nhật bảng
  renderApartmentsTable(apartmentsData);

  // Đóng biểu mẫu và thông báo
  closeModal('modal-add-apartment');
  document.querySelector('#modal-add-apartment form').reset();

  showToast(`Đã thêm mới căn hộ ${code} thành công!`, 'success');
}

// ===============================
// HIỂN THỊ DANH SÁCH CƯ DÂN
// ===============================
function renderResidentsTable() {
  const tbody = document.getElementById('residents-table-body');
  const searchInput = document.getElementById('resident-search');

  if (!tbody) return;

  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : '';

  const filteredResidents = residentsData.filter(resident => {
    return (
      resident.cu_dan_id.toLowerCase().includes(keyword) ||
      resident.ho_ten.toLowerCase().includes(keyword) ||
      resident.so_cccd.toLowerCase().includes(keyword)
    );
  });

  if (filteredResidents.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" class="p-6 text-center text-slate-400">
          ${keyword ? 'Không tìm thấy cư dân phù hợp' : 'Chưa có dữ liệu cư dân'}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filteredResidents.map((resident, index) => `
    <tr class="border-t border-slate-100 hover:bg-slate-50">
      <td class="p-3">${index + 1}</td>
      <td class="p-3 font-medium">${resident.cu_dan_id}</td>
      <td class="p-3">${resident.ho_ten}</td>
      <td class="p-3">${resident.ngay_sinh}</td>
      <td class="p-3">${resident.gioi_tinh}</td>
      <td class="p-3">${resident.so_cccd}</td>
      <td class="p-3">${resident.so_dien_thoai}</td>
      <td class="p-3">${resident.can_ho_id}</td>
      <td class="p-3">${resident.quan_he_chu_ho}</td>
      <td class="p-3">
        <span class="px-2 py-1 rounded-full bg-green-50 text-green-700 text-xs">
          ${resident.trang_thai_cu_tru}
        </span>
      </td>
      <td class="p-3">-</td>
    </tr>
  `).join('');
}


    function openApartmentDetail(code) {
      const apt = apartmentsData.find(a => a.code === code) || apartmentsData[0];
      document.getElementById('apartment-list-view').classList.add('hidden');
      document.getElementById('apartment-detail-view').classList.remove('hidden');
      document.getElementById('detail-apt-title').textContent = `Căn hộ ${apt.code}`;
      document.getElementById('detail-apt-subtitle').textContent = `Tầng ${apt.floor} • Diện tích ${apt.area.toFixed(1)} m² • ${apt.type}`;
      document.getElementById('detail-info-code').textContent = apt.code;
      document.getElementById('detail-info-floor').textContent = `Tầng ${apt.floor}`;
      document.getElementById('detail-info-area').textContent = `${apt.area.toFixed(1)} m²`;
      document.getElementById('detail-info-type').textContent = apt.type;
      document.getElementById('detail-info-owner').textContent = apt.owner;
      switchAptTab('general');
    }

    function closeApartmentDetail() {
      document.getElementById('apartment-detail-view').classList.add('hidden');
      document.getElementById('apartment-list-view').classList.remove('hidden');
    }
    function openEditApartment(code) {
  const apt = apartmentsData.find(a => a.code === code);

  if (!apt) {
    showToast('Không tìm thấy căn hộ!', 'error');
    return;
  }

  document.getElementById('edit-apt-original-code').value = apt.code;
  document.getElementById('edit-apt-code').value = apt.code;
  document.getElementById('edit-apt-name').value = apt.name || '';
  document.getElementById('edit-apt-floor').value = apt.floor;
  document.getElementById('edit-apt-area').value = apt.area;
  document.getElementById('edit-apt-type').value = apt.type;
  document.getElementById('edit-apt-status').value = apt.status;
  document.getElementById('edit-apt-owner').value =
    apt.owner === '—' ? '' : (apt.owner || '');
  document.getElementById('edit-apt-residents').value = apt.residents ?? 0;

  openModal('modal-edit-apartment');
}
function handleEditApartment(e) {
  e.preventDefault();

  const originalCode = document.getElementById('edit-apt-original-code').value;
  const code = document.getElementById('edit-apt-code').value.trim().toUpperCase();
  const name = document.getElementById('edit-apt-name').value.trim();
  const floor = parseInt(document.getElementById('edit-apt-floor').value, 10);
  const area = parseFloat(document.getElementById('edit-apt-area').value);
  const type = document.getElementById('edit-apt-type').value;
  const status = document.getElementById('edit-apt-status').value;
  const owner = document.getElementById('edit-apt-owner').value.trim();
  const residents = parseInt(document.getElementById('edit-apt-residents').value, 10);

  const duplicate = apartmentsData.some(
    a => a.code !== originalCode && a.code.toUpperCase() === code
  );

  if (duplicate) {
    showToast('Mã căn hộ đã tồn tại!', 'error');
    return;
  }

  if (
    !code ||
    !type ||
    !status ||
    !Number.isInteger(floor) ||
    floor < 1 ||
    !Number.isFinite(area) ||
    area <= 0 ||
    !Number.isInteger(residents) ||
    residents < 0
  ) {
    showToast('Vui lòng kiểm tra lại thông tin căn hộ!', 'error');
    return;
  }

  const apt = apartmentsData.find(a => a.code === originalCode);

  if (!apt) {
    showToast('Không tìm thấy căn hộ!', 'error');
    return;
  }

  Object.assign(apt, {
    code,
    name,
    floor,
    area,
    type,
    status,
    owner: owner || '—',
    residents
  });

  renderApartmentsTable(apartmentsData);
  closeModal('modal-edit-apartment');
  document.querySelector('#modal-edit-apartment form').reset();

  showToast(`Đã cập nhật căn hộ ${code} thành công!`, 'success');
}

    function switchAptTab(tabKey) {
      document.querySelectorAll('.apt-tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`apt-tab-${tabKey}`).classList.remove('hidden');

      document.querySelectorAll('.apt-tab-btn').forEach(btn => {
        if (btn.dataset.apttab === tabKey) {
          btn.classList.add('font-semibold', 'text-[#0D9488]', 'border-[#0D9488]');
          btn.classList.remove('font-medium', 'text-[#64748B]', 'border-transparent');
        } else {
          btn.classList.remove('font-semibold', 'text-[#0D9488]', 'border-[#0D9488]');
          btn.classList.add('font-medium', 'text-[#64748B]', 'border-transparent');
        }
      });
    }

    // --- SCREEN 3: GENERATE FEE LIST (UC23, UC28, UC31) ---
    function renderGeneratedFeeTable() {
      const type = document.getElementById('fee-gen-type').value;
      const period = document.getElementById('fee-gen-period').value;
      const thead = document.getElementById('fee-gen-thead');
      const tbody = document.getElementById('fee-gen-tbody');

      if (type === 'utility') {
        document.getElementById('fee-gen-table-title').textContent = `Bảng kết quả tính phí Điện & Nước — Kỳ ${period}`;
        document.getElementById('gen-count').textContent = '4 bản ghi';
        document.getElementById('gen-total').textContent = '660.000 ₫';

        thead.innerHTML = `
          <tr class="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <th class="py-3 px-6">Căn hộ</th>
            <th class="py-3 px-4">Loại dịch vụ</th>
            <th class="py-3 px-4 text-right">Chỉ số đầu</th>
            <th class="py-3 px-4 text-right">Chỉ số cuối</th>
            <th class="py-3 px-4 text-right">Tiêu thụ</th>
            <th class="py-3 px-4 text-right">Đơn giá</th>
            <th class="py-3 px-4 text-right">Thành tiền</th>
            <th class="py-3 px-6 text-center">Trạng thái</th>
          </tr>
        `;
        tbody.innerHTML = `
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">A101</td>
            <td class="py-3.5 px-4">Điện sinh hoạt (kWh)</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">120</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">180</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-medium">60</td>
            <td class="py-3.5 px-4 text-right tabular-nums">3.000 ₫</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">180.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">A101</td>
            <td class="py-3.5 px-4">Nước sạch (m³)</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">20</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">28</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-medium">8</td>
            <td class="py-3.5 px-4 text-right tabular-nums">15.000 ₫</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">120.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">A102</td>
            <td class="py-3.5 px-4">Điện sinh hoạt (kWh)</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">310</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">390</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-medium">80</td>
            <td class="py-3.5 px-4 text-right tabular-nums">3.000 ₫</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">240.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">B205</td>
            <td class="py-3.5 px-4">Nước sạch (m³)</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">44</td>
            <td class="py-3.5 px-4 text-right tabular-nums text-[#64748B]">52</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-medium">8</td>
            <td class="py-3.5 px-4 text-right tabular-nums">15.000 ₫</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">120.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
        `;
      } else {
        document.getElementById('fee-gen-table-title').textContent = `Bảng kết quả tính phí gửi xe tháng — Kỳ ${period}`;
        document.getElementById('gen-count').textContent = '3 phương tiện ACTIVE';
        document.getElementById('gen-total').textContent = '2.470.000 ₫';

        thead.innerHTML = `
          <tr class="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <th class="py-3 px-6">Căn hộ</th>
            <th class="py-3 px-4">Biển số xe</th>
            <th class="py-3 px-4">Loại xe</th>
            <th class="py-3 px-4 text-right">Đơn giá / tháng</th>
            <th class="py-3 px-4 text-center">Kỳ thu</th>
            <th class="py-3 px-4 text-right">Thành tiền</th>
            <th class="py-3 px-6 text-center">Trạng thái</th>
          </tr>
        `;
        tbody.innerHTML = `
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">A101</td>
            <td class="py-3.5 px-4 tabular-nums font-medium">29A-00001</td>
            <td class="py-3.5 px-4">Ô tô (CAR)</td>
            <td class="py-3.5 px-4 text-right tabular-nums">1.200.000 ₫</td>
            <td class="py-3.5 px-4 text-center tabular-nums">${period}</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">1.200.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">A102</td>
            <td class="py-3.5 px-4 tabular-nums font-medium">29B-00002</td>
            <td class="py-3.5 px-4">Xe máy (MOTORBIKE)</td>
            <td class="py-3.5 px-4 text-right tabular-nums">70.000 ₫</td>
            <td class="py-3.5 px-4 text-center tabular-nums">${period}</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">70.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-semibold">B205</td>
            <td class="py-3.5 px-4 tabular-nums font-medium">30H-88912</td>
            <td class="py-3.5 px-4">Ô tô (CAR)</td>
            <td class="py-3.5 px-4 text-right tabular-nums">1.200.000 ₫</td>
            <td class="py-3.5 px-4 text-center tabular-nums">${period}</td>
            <td class="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">1.200.000 ₫</td>
            <td class="py-3.5 px-6 text-center"><span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span></td>
          </tr>
        `;
      }
    }

    function simulateFeeCalculation() {
      const loading = document.getElementById('fee-gen-loading');
      const tableWrap = document.getElementById('fee-gen-table-wrapper');
      loading.classList.remove('hidden');
      tableWrap.classList.add('hidden');
      setTimeout(() => {
        loading.classList.add('hidden');
        tableWrap.classList.remove('hidden');
        renderGeneratedFeeTable();
        showToast('Đã tính toán công nợ từ dữ liệu kỳ thu!', 'success');
      }, 450);
    }

    // --- SCREEN 4: PAYMENT COLLECTION & ELECTRONIC RECEIPT (UC24) ---
    function selectPaymentApartment(aptCode) {
      currentPayApt = aptCode;
      document.querySelectorAll('.pay-apt-btn').forEach(btn => {
        if (btn.dataset.payapt === aptCode) {
          btn.classList.add('border-[#0D9488]', 'bg-[#F0FDFA]');
          btn.classList.remove('border-[#E2E8F0]', 'bg-white');
        } else {
          btn.classList.remove('border-[#0D9488]', 'bg-[#F0FDFA]');
          btn.classList.add('border-[#E2E8F0]', 'bg-white');
        }
      });

      const data = apartmentFeesMap[aptCode];
      document.getElementById('pay-apt-owner-label').textContent = `Chủ hộ: ${data.owner}`;
      document.getElementById('pay-payer-input').value = data.owner;

      const firstUnpaid = data.fees.find(f => f.status !== 'PAID') || data.fees[0];
      currentPayFeeId = firstUnpaid.id;
      renderPaymentFeeList();
    }

    function renderPaymentFeeList() {
      const data = apartmentFeesMap[currentPayApt];
      const container = document.getElementById('payment-fee-list');

      container.innerHTML = data.fees.map(fee => {
        const remaining = fee.due - fee.paid;
        const isSelected = fee.id === currentPayFeeId;
        let badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF2F2] text-[#DC2626]">UNPAID</span>`;
        if (fee.status === 'PARTIALLY_PAID') badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FFFBEB] text-[#D97706]">PARTIALLY_PAID</span>`;
        if (fee.status === 'PAID') badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ECFDF5] text-[#059669]">PAID</span>`;

        return `
          <div onclick="selectFeeItem('${fee.id}')"
            class="p-4 rounded-[10px] border transition cursor-pointer ${isSelected ? 'border-[#0D9488] bg-[#F0FDFA]/60' : 'border-[#E2E8F0] bg-white hover:bg-slate-50'}">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <input type="radio" name="selected_fee" ${isSelected ? 'checked' : ''} class="accent-[#0D9488]" />
                <div>
                  <div class="text-sm font-semibold text-[#0F172A]">${fee.name}</div>
                  <div class="text-xs text-[#64748B] mt-0.5">Mã khoản phí: ${fee.id}</div>
                </div>
              </div>
              ${badge}
            </div>
            <div class="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-[#E2E8F0]/70 text-xs tabular-nums">
              <div><span class="text-[#64748B] block">Phải đóng</span><span class="font-medium text-[#0F172A]">${formatVND(fee.due)}</span></div>
              <div><span class="text-[#64748B] block">Đã đóng</span><span class="font-medium text-[#059669]">${formatVND(fee.paid)}</span></div>
              <div class="text-right"><span class="text-[#64748B] block">Còn thiếu</span><span class="font-semibold ${remaining > 0 ? 'text-[#DC2626]' : 'text-[#059669]'}">${formatVND(remaining)}</span></div>
            </div>
          </div>
        `;
      }).join('');

      updateSelectedFeeForm();
    }

    function selectFeeItem(feeId) {
      currentPayFeeId = feeId;
      renderPaymentFeeList();
    }

    function updateSelectedFeeForm() {
      const data = apartmentFeesMap[currentPayApt];
      const fee = data.fees.find(f => f.id === currentPayFeeId);
      if (!fee) return;
      const remaining = Math.max(0, fee.due - fee.paid);
      document.getElementById('pay-selected-fee-name').textContent = fee.name;
      document.getElementById('pay-remaining-display').textContent = formatVND(remaining);
      document.getElementById('pay-amount-input').value = remaining;
    }

    function fillFullRemaining() {
      const data = apartmentFeesMap[currentPayApt];
      const fee = data.fees.find(f => f.id === currentPayFeeId);
      if (fee) {
        document.getElementById('pay-amount-input').value = Math.max(0, fee.due - fee.paid);
      }
    }

    function setPaymentMethod(method) {
      currentPayMethod = method;
      const btnCash = document.getElementById('btn-method-cash');
      const btnBank = document.getElementById('btn-method-bank');
      const bankGroup = document.getElementById('bank-tx-group');

      if (method === 'CASH') {
        btnCash.className = 'py-2 text-xs font-semibold rounded-[6px] bg-white text-[#0D9488] border border-[#E2E8F0] transition';
        btnBank.className = 'py-2 text-xs font-medium rounded-[6px] text-[#64748B] hover:text-[#0F172A] transition';
        bankGroup.classList.add('hidden');
      } else {
        btnBank.className = 'py-2 text-xs font-semibold rounded-[6px] bg-white text-[#0D9488] border border-[#E2E8F0] transition';
        btnCash.className = 'py-2 text-xs font-medium rounded-[6px] text-[#64748B] hover:text-[#0F172A] transition';
        bankGroup.classList.remove('hidden');
      }
    }

    function submitPayment(e) {
      e.preventDefault();
      const amount = parseInt(document.getElementById('pay-amount-input').value, 10) || 0;
      const payer = document.getElementById('pay-payer-input').value;
      const bankRef = document.getElementById('pay-bank-ref').value || 'FT26342891024';

      const data = apartmentFeesMap[currentPayApt];
      const fee = data.fees.find(f => f.id === currentPayFeeId);
      const remaining = fee.due - fee.paid;

      if (amount <= 0) {
        showToast('Vui lòng nhập số tiền thanh toán hợp lệ!', 'error');
        return;
      }
      if (amount > remaining) {
        showToast('Số tiền thu không được vượt quá công nợ còn thiếu!', 'error');
        return;
      }

      // Update live state
      fee.paid += amount;
      fee.status = fee.paid >= fee.due ? 'PAID' : 'PARTIALLY_PAID';
      renderPaymentFeeList();

      // Populate Electronic Receipt Modal
      const randCode = 'BL-20261208-' + Math.floor(100 + Math.random() * 899);
      document.getElementById('rcpt-code').textContent = randCode;
      document.getElementById('rcpt-apt').textContent = currentPayApt;
      document.getElementById('rcpt-payer').textContent = payer;
      document.getElementById('rcpt-fee').textContent = fee.name;
      document.getElementById('rcpt-amount').textContent = formatVND(amount);
      document.getElementById('rcpt-method').textContent = currentPayMethod === 'CASH' ? 'TIỀN MẶT (CASH)' : 'CHUYỂN KHOẢN (BANK_TRANSFER)';

      const bankRow = document.getElementById('rcpt-bank-row');
      if (currentPayMethod === 'BANK_TRANSFER') {
        bankRow.classList.remove('hidden');
        document.getElementById('rcpt-bank-ref').textContent = bankRef;
      } else {
        bankRow.classList.add('hidden');
      }

      openModal('modal-receipt');
      showToast('Đã ghi nhận giao dịch thanh toán & tạo biên lai!', 'success');
    }

    // --- SCREEN 5: SUCCESSION & HEARTBEAT (UC08 - UC11) ---
    function confirmRootHeartbeat() {
      document.getElementById('countdown-label').textContent = 'Còn 7 ngày 00 giờ (Vừa xác nhận)';
      document.getElementById('last-confirmed-time').textContent = '08/12/2026 22:53';
      document.getElementById('main-heartbeat-bar').style.width = '100%';
      document.getElementById('sidebar-heartbeat-bar').style.width = '100%';
      showToast('Đã xác nhận hoạt động RootAdmin! Chu kỳ 7 ngày đã được làm mới (UC10).', 'success');
    }

    function saveSuccessor() {
      const selected = document.querySelector('input[name="successor_choice"]:checked');
      if (selected) {
        const [name, username, phone, initials] = selected.value.split('|');
        document.getElementById('successor-name').textContent = name;
        document.getElementById('successor-username').textContent = username;
        document.getElementById('successor-phone').textContent = phone;
        document.getElementById('successor-avatar').textContent = initials;
        closeModal('modal-successor');
        showToast(`Đã chỉ định ${name} (${username}) làm Admin kế nhiệm!`, 'success');
      }
    }

    function renderReportsTable() {
      const tbody = document.getElementById('reports-tbody');
      tbody.innerHTML = inspectionReports.map(r => {
        const isPending = r.status === 'PENDING';
        const badge = isPending
          ? `<span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#D97706]">PENDING</span>`
          : `<span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#059669]">CONFIRMED</span>`;
        const action = isPending
          ? `<button onclick="confirmReport('${r.id}')" class="px-3 py-1 rounded-[6px] bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium transition">Xác nhận hoạt động</button>`
          : `<span class="text-xs text-[#94A3B8]">Đã xác nhận</span>`;
        return `
          <tr class="hover:bg-[#F0FDFA]/50">
            <td class="py-3.5 px-6 font-medium tabular-nums">${r.id}</td>
            <td class="py-3.5 px-4 font-medium text-[#0F172A]">${r.sender}</td>
            <td class="py-3.5 px-4 tabular-nums text-[#64748B]">${r.time}</td>
            <td class="py-3.5 px-4 text-[#475569]">${r.content}</td>
            <td class="py-3.5 px-4 text-center">${badge}</td>
            <td class="py-3.5 px-6 text-right">${action}</td>
          </tr>
        `;
      }).join('');
    }

    function confirmReport(id) {
      const rep = inspectionReports.find(r => r.id === id);
      if (rep) rep.status = 'CONFIRMED';
      renderReportsTable();
      confirmRootHeartbeat();
    }

    function submitInspectionReport() {
      const content = document.getElementById('report-content-input').value;
      inspectionReports.unshift({
        id: 'BC-025',
        sender: 'Trần Thu Hà (admin02)',
        time: '08/12/2026 22:53',
        content,
        status: 'PENDING'
      });
      renderReportsTable();
      closeModal('modal-report-check');
      showToast('Đã gửi báo cáo kiểm tra tới RootAdmin (UC09)!', 'success');
    }

    function switchSuccessionTab(tab) {
      document.getElementById('succ-tab-reports').classList.toggle('hidden', tab !== 'reports');
      document.getElementById('succ-tab-history').classList.toggle('hidden', tab !== 'history');
      document.querySelectorAll('.succ-tab-btn').forEach(btn => {
        if (btn.dataset.succtab === tab) {
          btn.classList.add('font-semibold', 'text-[#0D9488]', 'border-[#0D9488]');
          btn.classList.remove('font-medium', 'text-[#64748B]', 'border-transparent');
        } else {
          btn.classList.remove('font-semibold', 'text-[#0D9488]', 'border-[#0D9488]');
          btn.classList.add('font-medium', 'text-[#64748B]', 'border-transparent');
        }
      });
    }

    // --- MODALS & TOAST HELPERS ---
    function openModal(id) {
      document.getElementById(id).classList.remove('hidden');
      lucide.createIcons();
    }

    function closeModal(id) {
      document.getElementById(id).classList.add('hidden');
    }

// TỰ ĐỘNG LẤY DANH SÁCH CĂN HỘ
function loadResidentApartments() {
  const select = document.getElementById('new-resident-apartment');

  select.innerHTML = '<option value="">-- Chọn căn hộ --</option>';

  apartmentsData.forEach(apartment => {
    const option = document.createElement('option');

    option.value = apartment.code;
    option.textContent = apartment.code;

    select.appendChild(option);
  });
}

    function showToast(message, type = 'success') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      const borderColor = type === 'error' ? 'border-l-[#DC2626]' : 'border-l-[#0D9488]';
      const iconColor = type === 'error' ? 'text-[#DC2626]' : 'text-[#0D9488]';
      const iconName = type === 'error' ? 'alert-circle' : 'check-circle-2';

      toast.className = `pointer-events-auto w-80 bg-white border border-[#E2E8F0] border-l-4 ${borderColor} rounded-[10px] shadow-lg p-3.5 flex items-start gap-2.5 text-xs text-[#0F172A] animate-fade-in`;
      toast.innerHTML = `
        <i data-lucide="${iconName}" class="w-4 h-4 ${iconColor} shrink-0 mt-0.5"></i>
        <div class="flex-1 font-medium leading-relaxed">${message}</div>
      `;
      container.appendChild(toast);
      lucide.createIcons();

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 250);
      }, 3200);
    }

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#global-search-input') && !e.target.closest('#global-search-dropdown')) {
        document.getElementById('global-search-dropdown').classList.add('hidden');
      }
    });

    // --- INITIALIZE ---
window.onload = function () {
  renderApartmentsTable(apartmentsData);
  renderGeneratedFeeTable();
  renderPaymentFeeList();
  renderReportsTable();

  switchScreen('dashboard');

  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');

  lucide.createIcons();
};
// UC18 - Nạp danh sách căn hộ
function loadUC18Apartments() {
  const select = document.getElementById('uc18-apartment');

  if (!select) {
    console.error('Không tìm thấy ô chọn căn hộ uc18-apartment');
    return;
  }

  if (typeof apartmentsData === 'undefined' ||
      !Array.isArray(apartmentsData)) {
    console.error('Không tìm thấy dữ liệu apartmentsData');
    return;
  }

  select.innerHTML = '<option value="">-- Chọn căn hộ --</option>';

  apartmentsData.forEach(apartment => {
    const option = document.createElement('option');
    option.value = apartment.code;
    option.textContent = apartment.code;
    select.appendChild(option);
  });

  console.log('UC18: Đã nạp', apartmentsData.length, 'căn hộ');
}
// UC18 - Lấy cư dân hiện tại theo căn hộ
function getUC18Residents() {
  const apartmentSelect =
    document.getElementById('uc18-apartment');

  if (!apartmentSelect) {
    console.error('Không tìm thấy ô chọn căn hộ');
    return [];
  }

  const apartmentCode = apartmentSelect.value;
if (!apartmentCode)
   {
    return [];
  }

  return residentsData.filter(resident =>
    String(resident.can_ho_id).trim() ===
      String(apartmentCode).trim() &&
    resident.trang_thai_cu_tru === 'Đang cư trú'
  );
}

// UC18 - Hiển thị danh sách cư dân hiện tại
window.loadUC18Residents = function() {
  const apartmentSelect =
    document.getElementById('uc18-apartment');

  const tbody =
    document.getElementById('uc18-residents-body');

  const residentSelect =
    document.getElementById('uc18-resident-select');

  if (!tbody) {
    console.error('Không tìm thấy bảng uc18-residents-body');
    return;
  }

  const apartmentCode = apartmentSelect?.value || '';

  // Chưa chọn căn hộ
  if (!apartmentCode) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6"
            class="p-6 text-center text-slate-400">
          Vui lòng chọn căn hộ
        </td>
      </tr>
    `;

    if (residentSelect) {
      residentSelect.innerHTML =
        '<option value="">-- Chọn cư dân --</option>';
    }

    return;
  }

  // Lấy cư dân thuộc căn hộ
  const residents = getUC18Residents();

  console.log('Căn hộ:', apartmentCode);
  console.log('Cư dân tìm được:', residents);

  // Hiển thị bảng
  if (residents.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6"
            class="p-6 text-center text-slate-400">
          Căn hộ chưa có cư dân đang cư trú
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = residents.map(r => `
      <tr class="border-t border-slate-100">
        <td class="p-3">${r.cu_dan_id}</td>
        <td class="p-3 font-medium">${r.ho_ten}</td>
        <td class="p-3">${r.ngay_sinh || '-'}</td>
        <td class="p-3">${r.so_cccd || '-'}</td>
        <td class="p-3">${r.quan_he_chu_ho || '-'}</td>
        <td class="p-3 text-green-600">
          ${r.trang_thai_cu_tru}
        </td>
      </tr>
    `).join('');
  }

  // Cập nhật dropdown chọn cư dân
  if (residentSelect) {
    residentSelect.innerHTML =
      '<option value="">-- Chọn cư dân --</option>';

    residents.forEach(r => {
      const option = document.createElement('option');
      option.value = r.cu_dan_id;
      option.textContent =
        r.cu_dan_id + ' - ' + r.ho_ten;

      residentSelect.appendChild(option);
    });
  }

 updateUC18ResidentCount();
};
// UC18 - Thay đổi form theo loại biến động
window.updateUC18Form = function() {
  const type = document.getElementById('uc18-type').value;

  const existing = document.getElementById('uc18-existing-resident');
  const newResident = document.getElementById('uc18-new-resident');
  const newRelationship = document.getElementById('uc18-new-relationship');

  existing.classList.add('hidden');
  newResident.classList.add('hidden');
  newRelationship.classList.add('hidden');

  if (type === 'INCREASE') {
    newResident.classList.remove('hidden');
  } else if (type === 'DECREASE') {
    existing.classList.remove('hidden');
  } else if (type === 'RELATIONSHIP_CHANGE') {
    existing.classList.remove('hidden');
    newRelationship.classList.remove('hidden');
    showUC18OldRelationship();
  }
};


  

// =====================================================
// UC19 - QUẢN LÝ TẠM TRÚ TẠM VẮNG
// Lưu dữ liệu trên localStorage
// =====================================================


function loadUC19Residents() {
  const select = document.getElementById('uc19-resident');
  if (!select) return;

  select.innerHTML = '<option value="">-- Chọn cư dân --</option>';

  residentsData
    .filter(r => r.trang_thai_cu_tru === 'Đang cư trú')
    .forEach(resident => {
      const option = document.createElement('option');
      option.value = resident.cu_dan_id;
      option.textContent = resident.ho_ten;
      select.appendChild(option);
    });

  select.onchange = function() {
    const resident = residentsData.find(
      r => String(r.cu_dan_id) === String(this.value)
    );

    document.getElementById('uc19-apartment').value =
      resident ? resident.can_ho_id : '';
  };
}


function saveResidenceRecords() {
  localStorage.setItem(
    'residenceRecordsData',
    JSON.stringify(residenceRecordsData)
  );
}

function getResidenceStatus(record) {
  if (record.status === 'CANCELLED') return 'CANCELLED';

  const today = new Date();
  const localToday = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);

  return record.endDate < localToday ? 'EXPIRED' : 'ACTIVE';
}

function formatUC19Date(date) {
  if (!date) return '';
  return new Date(date + 'T00:00:00').toLocaleDateString('vi-VN');
}

function escapeUC19(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// LƯU HỒ SƠ MỚI
function saveResidenceRecord(event) {
  event.preventDefault();

  const residentId = document.getElementById('uc19-resident').value;
  const type = document.getElementById('uc19-type').value;
  const startDate = document.getElementById('uc19-start').value;
  const endDate = document.getElementById('uc19-end').value;
  const reason = document.getElementById('uc19-reason').value.trim();

  const resident = residentsData.find(
    r => String(r.cu_dan_id) === String(residentId)
  );

  if (!resident) {
    showToast('Vui lòng chọn cư dân hợp lệ!', 'error');
    return false;
  }

  if (endDate < startDate) {
    showToast('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu!', 'error');
    return false;
  }

  if (!reason) {
    showToast('Vui lòng nhập lý do đăng ký!', 'error');
    return false;
  }

  const record = {
    id: 'TTTV-' + Date.now(),
    residentId: resident.cu_dan_id,
    residentName: resident.ho_ten,
    apartment: document.getElementById('uc19-apartment').value,
    type: type,
    startDate: startDate,
    endDate: endDate,
    reason: reason,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  };

  record.status = getResidenceStatus(record);
  residenceRecordsData.unshift(record);

  saveResidenceRecords();
  renderResidenceRecords();

  document.getElementById('uc19-form').reset();

  showToast('Lưu hồ sơ tạm trú/tạm vắng thành công!', 'success');
  return false;
}

// HIỂN THỊ DANH SÁCH HỒ SƠ
function renderResidenceRecords() {
  const tbody = document.getElementById('uc19-records-body');
  if (!tbody) return;

  const keyword = (
    document.getElementById('uc19-search')?.value || ''
  ).trim().toLowerCase();

  const filter = document.getElementById('uc19-filter')?.value || 'ALL';

  // Tự động cập nhật ACTIVE / EXPIRED, không ghi đè CANCELLED
  residenceRecordsData.forEach(record => {
    record.status = getResidenceStatus(record);
  });
  saveResidenceRecords();

  const records = residenceRecordsData.filter(record => {
    const matchKeyword =
      record.id.toLowerCase().includes(keyword) ||
      record.residentName.toLowerCase().includes(keyword);

    const matchStatus =
      filter === 'ALL' || record.status === filter;

    return matchKeyword && matchStatus;
  });

  if (records.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="p-6 text-center text-slate-400">
          Không có hồ sơ phù hợp
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = records.map(record => {
    const statusClass = {
      ACTIVE: 'bg-emerald-50 text-emerald-700',
      EXPIRED: 'bg-amber-50 text-amber-700',
      CANCELLED: 'bg-red-50 text-red-700'
    }[record.status];

    const typeLabel = record.type === 'TEMPORARY_RESIDENCE'
      ? 'Tạm trú'
      : 'Tạm vắng';

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3 font-medium">${escapeUC19(record.id)}</td>
        <td class="p-3">${escapeUC19(record.residentName)}</td>
        <td class="p-3">${escapeUC19(record.apartment)}</td>
        <td class="p-3">${typeLabel}</td>
        <td class="p-3">${formatUC19Date(record.startDate)}</td>
        <td class="p-3">${formatUC19Date(record.endDate)}</td>
        <td class="p-3 max-w-[220px]">${escapeUC19(record.reason)}</td>
        <td class="p-3">
          <span class="px-2 py-1 rounded-full text-xs font-medium ${statusClass}">
            ${record.status}
          </span>
        </td>
        <td class="p-3">
          <div class="flex flex-col gap-2 min-w-[130px]">
            <button type="button"
              onclick="viewResidenceRecord('${record.id}')"
              class="text-left text-teal-700 hover:underline">
              Xem chi tiết
            </button>
            <button type="button"
              onclick="editResidenceRecord('${record.id}')"
              class="text-left text-blue-600 hover:underline"
              ${record.status === 'CANCELLED' ? 'disabled' : ''}>
              Cập nhật thời gian
            </button>
            <button type="button"
              onclick="cancelResidenceRecord('${record.id}')"
              class="text-left text-red-600 hover:underline"
              ${record.status === 'CANCELLED' ? 'disabled' : ''}>
              Hủy hồ sơ
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

// XEM CHI TIẾT
function viewResidenceRecord(id) {
  const record = residenceRecordsData.find(r => r.id === id);
  if (!record) return;

  const typeLabel = record.type === 'TEMPORARY_RESIDENCE'
    ? 'Tạm trú'
    : 'Tạm vắng';

  alert(
    'CHI TIẾT HỒ SƠ\n\n' +
    'Mã hồ sơ: ' + record.id + '\n' +
    'Cư dân: ' + record.residentName + '\n' +
    'Căn hộ: ' + record.apartment + '\n' +
    'Loại đăng ký: ' + typeLabel + '\n' +
    'Ngày bắt đầu: ' + formatUC19Date(record.startDate) + '\n' +
    'Ngày kết thúc: ' + formatUC19Date(record.endDate) + '\n' +
    'Lý do: ' + record.reason + '\n' +
    'Trạng thái: ' + record.status
  );
}

// CẬP NHẬT THỜI GIAN
function editResidenceRecord(id) {
  const record = residenceRecordsData.find(r => r.id === id);
  if (!record || record.status === 'CANCELLED') return;

  const newStart = prompt(
    'Nhập ngày bắt đầu mới (YYYY-MM-DD):',
    record.startDate
  );
  if (newStart === null) return;

  const newEnd = prompt(
    'Nhập ngày kết thúc mới (YYYY-MM-DD):',
    record.endDate
  );
  if (newEnd === null) return;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(newStart) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(newEnd) ||
    newEnd < newStart
  ) {
    showToast('Ngày không hợp lệ. Vui lòng kiểm tra lại!', 'error');
    return;
  }

  record.startDate = newStart;
  record.endDate = newEnd;
  record.status = getResidenceStatus(record);

  saveResidenceRecords();
  renderResidenceRecords();
  showToast('Cập nhật thời gian thành công!', 'success');
}

// HỦY HỒ SƠ
function cancelResidenceRecord(id) {
  const record = residenceRecordsData.find(r => r.id === id);
  if (!record || record.status === 'CANCELLED') return;

  if (!confirm('Bạn có chắc chắn muốn hủy hồ sơ ' + id + '?')) {
    return;
  }

  record.status = 'CANCELLED';

  saveResidenceRecords();
  renderResidenceRecords();

  showToast('Đã hủy hồ sơ đăng ký!', 'success');
}
