/**
 * ADMIN.JS - Management Panel Logic
 * Authentication (admin / admin123), User Management (Username & Password only),
 * Attendance Log Tracking, CSV Export, Data Reset via localStorage
 */

const ADMIN_USER = 'rich';
const ADMIN_PASS = 'rich251202';

// --- AUDIO FEEDBACK ---
class CyberSound {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }
  playSuccess() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {}
  }
  playWarning() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.setValueAtTime(220, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }
}

const cyberAudio = new CyberSound();

function showToast(title, message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;

  let icon = '⚡';
  if (type === 'success') {
    icon = '✓';
    cyberAudio.playSuccess();
  } else if (type === 'warning') {
    icon = '⚠';
    cyberAudio.playWarning();
  } else {
    icon = '✕';
    cyberAudio.playWarning();
  }

  toast.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-msg">${message}</div>
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 320);
  }, 3800);
}

// --- LOCALSTORAGE ACCESSORS ---
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem('users')) || [];
  } catch (e) {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

function getAttendances() {
  try {
    return JSON.parse(localStorage.getItem('attendances')) || [];
  } catch (e) {
    return [];
  }
}

function saveAttendances(data) {
  localStorage.setItem('attendances', JSON.stringify(data));
}

// --- AUTHENTICATION FLOW ---
function checkAuth() {
  const isAuth = sessionStorage.getItem('admin_authenticated') === 'true';
  const loginModal = document.getElementById('admin-login-modal');
  const adminContent = document.getElementById('admin-main-panel');

  if (isAuth) {
    if (loginModal) loginModal.style.display = 'none';
    if (adminContent) adminContent.style.display = 'flex';
    loadDashboard();
  } else {
    if (loginModal) loginModal.style.display = 'flex';
    if (adminContent) adminContent.style.display = 'none';
  }
}

function handleLogin(event) {
  event.preventDefault();
  const usernameInput = document.getElementById('admin-username');
  const passwordInput = document.getElementById('admin-password');

  const u = usernameInput.value.trim();
  const p = passwordInput.value.trim();

  if (u === ADMIN_USER && p === ADMIN_PASS) {
    sessionStorage.setItem('admin_authenticated', 'true');
    showToast('ĐĂNG NHẬP THÀNH CÔNG', 'Chào mừng Quản trị viên vào hệ thống!', 'success');
    usernameInput.value = '';
    passwordInput.value = '';
    checkAuth();
  } else {
    showToast('ĐĂNG NHẬP THẤT BẠI', 'Sai tài khoản hoặc mật khẩu! (Mặc định: admin / admin123)', 'error');
    passwordInput.value = '';
    passwordInput.focus();
  }
}

function handleLogout() {
  if (confirm('Bạn có chắc chắn muốn đăng xuất khỏi trang quản trị?')) {
    sessionStorage.removeItem('admin_authenticated');
    showToast('ĐÃ ĐĂNG XUẤT', 'Phiên làm việc quản trị đã kết thúc.', 'warning');
    checkAuth();
  }
}

// --- DASHBOARD DATA & COUNTS ---
function loadDashboard() {
  const users = getUsers();
  const attendances = getAttendances();

  const countUsersEl = document.getElementById('stat-total-users');
  const countAttEl = document.getElementById('stat-total-attendance');
  const badgeUsersEl = document.getElementById('badge-users-count');

  if (countUsersEl) countUsersEl.textContent = users.length;
  if (countAttEl) countAttEl.textContent = attendances.length;
  if (badgeUsersEl) badgeUsersEl.textContent = `${users.length} tài khoản`;

  renderUserTable();
  renderAttendanceTable();
}

// --- TẠO TÀI KHOẢN MỚI: CHỈ GỒM TÊN ĐĂNG NHẬP VÀ MẬT KHẨU ---
function handleCreateUser(event) {
  event.preventDefault();

  const userInput = document.getElementById('new-username');
  const passInput = document.getElementById('new-password');

  const username = userInput.value.trim();
  const password = passInput.value.trim();

  if (!username || !password) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng nhập cả Tên đăng nhập và Mật khẩu!', 'warning');
    return;
  }

  const users = getUsers();

  // Kiểm tra trùng lặp tên đăng nhập
  const exists = users.some(u => {
    const existingName = u.username || u.studentId || '';
    return existingName.toLowerCase() === username.toLowerCase();
  });

  if (exists) {
    showToast('TRÙNG TÀI KHOẢN', `Tên đăng nhập "${username}" đã tồn tại! Vui lòng chọn tên khác.`, 'error');
    userInput.focus();
    return;
  }

  const newUser = {
    id: Date.now().toString(),
    username: username,
    password: password,
    studentId: username, // Đồng bộ để trang điểm danh dễ nhận diện
    fullName: username,
    createdAt: new Date().toLocaleDateString('vi-VN')
  };

  users.unshift(newUser);
  saveUsers(users);

  showToast('TẠO THÀNH CÔNG', `Đã thêm tài khoản: "${username}"`, 'success');

  userInput.value = '';
  passInput.value = '';
  userInput.focus();

  loadDashboard();
}

// --- XOÁ TÀI KHOẢN ---
function deleteUser(userId) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return;

  const displayName = user.username || user.studentId || user.fullName || 'này';
  if (confirm(`Bạn có chắc muốn xoá tài khoản: "${displayName}"?`)) {
    const updated = users.filter(u => u.id !== userId);
    saveUsers(updated);
    showToast('ĐÃ XOÁ TÀI KHOẢN', `Tài khoản "${displayName}" đã được xoá.`, 'warning');
    loadDashboard();
  }
}

// --- BẢNG DANH SÁCH TÀI KHOẢN ĐÃ TẠO (CÓ NÚT XOÁ) ---
function renderUserTable() {
  const tbody = document.getElementById('user-table-body');
  if (!tbody) return;

  const users = getUsers();

  if (users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-placeholder">
          Chưa có tài khoản nào được tạo. Hãy tạo tài khoản mới ở trên.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = users.map((u, index) => {
    const displayName = u.username || u.studentId || u.fullName || '---';
    const displayPass = u.password || '---';
    const displayDate = u.createdAt || '---';

    return `
      <tr>
        <td class="mono">#${String(index + 1).padStart(2, '0')}</td>
        <td class="mono" style="font-weight: 700; color: var(--cyan-accent); font-size: 0.95rem;">${escapeHtml(displayName)}</td>
        <td class="mono" style="letter-spacing: 1.5px; color: #fff;">${escapeHtml(displayPass)}</td>
        <td class="mono" style="color: var(--text-muted);">${escapeHtml(displayDate)}</td>
        <td>
          <button class="admin-corner-link btn-danger btn-sm" onclick="deleteUser('${u.id}')" title="Xoá tài khoản này" style="cursor: pointer;">
            ✕ Xoá
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// --- BẢNG XEM LỊCH SỬ ĐIỂM DANH ---
function renderAttendanceTable() {
  const tbody = document.getElementById('admin-attendance-tbody');
  if (!tbody) return;

  const attendances = getAttendances();

  if (attendances.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-placeholder">
          Lịch sử điểm danh hiện đang trống.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = attendances.map((att, index) => {
    const displayName = att.username || att.studentId || att.fullName || 'Khách';
    return `
      <tr>
        <td class="mono">#${String(index + 1).padStart(2, '0')}</td>
        <td class="mono" style="font-weight: 700; color: var(--cyan-accent); font-size: 0.95rem;">${escapeHtml(displayName)}</td>
        <td class="mono">${escapeHtml(att.dateStr)}</td>
        <td class="mono" style="color: var(--blue-primary); font-weight: 700;">${escapeHtml(att.timeStr)}</td>
        <td><span class="badge-tag">ĐÃ ĐIỂM DANH</span></td>
      </tr>
    `;
  }).join('');
}

// --- RESET ĐIỂM DANH ---
function resetAttendanceHistory() {
  const attendances = getAttendances();
  if (attendances.length === 0) {
    showToast('THÔNG BÁO', 'Lịch sử điểm danh đang trống!', 'warning');
    return;
  }

  if (confirm(`CẢNH BÁO: Bạn có chắc chắn muốn xoá toàn bộ ${attendances.length} bản ghi điểm danh không?\n\nHành động này không thể hoàn tác!`)) {
    saveAttendances([]);
    showToast('ĐÃ RESET', 'Toàn bộ dữ liệu điểm danh đã được làm sạch!', 'success');
    loadDashboard();
  }
}

// --- XUẤT CSV (EXCEL) ---
function exportAttendanceCSV() {
  const attendances = getAttendances();
  if (attendances.length === 0) {
    showToast('KHÔNG CÓ DỮ LIỆU', 'Chưa có bản ghi điểm danh nào để xuất file!', 'warning');
    return;
  }

  let csvContent = '\uFEFF'; // UTF-8 BOM for Excel Vietnamese display
  csvContent += 'STT,Tài Khoản,Ngày Điểm Danh,Giờ Vào,Trạng Thái\r\n';

  attendances.forEach((item, index) => {
    const acc = item.username || item.studentId || item.fullName || '';
    const row = [
      index + 1,
      `"${acc.replace(/"/g, '""')}"`,
      `"${item.dateStr || ''}"`,
      `"${item.timeStr || ''}"`,
      `"Đã điểm danh"`
    ];
    csvContent += row.join(',') + '\r\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');

  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  downloadLink.href = url;
  downloadLink.setAttribute('download', `lich_su_diem_danh_${dateStr}.csv`);
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);

  showToast('XUẤT FILE THÀNH CÔNG', 'Đã tải xuống danh sách điểm danh (CSV)', 'success');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- TABS SWITCHER ---
function setupTabs() {
  const tabs = document.querySelectorAll('.admin-tab-btn, .tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      document.querySelectorAll('.admin-tab-btn, .tab-btn').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content-panel, .tab-pane').forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const pane = document.getElementById(targetId);
      if (pane) pane.classList.add('active');
    });
  });
}

// --- SAMPLE SEED USERS IF EMPTY ---
function seedSampleUsersIfEmpty() {
  const users = getUsers();
  if (users.length === 0) {
    const sampleUsers = [
      { id: '1', username: 'sinhvien01', password: '123', studentId: 'sinhvien01', fullName: 'sinhvien01', createdAt: '2026-11-20' },
      { id: '2', username: 'sinhvien02', password: '123', studentId: 'sinhvien02', fullName: 'sinhvien02', createdAt: '2026-11-20' },
      { id: '3', username: 'sinhvien03', password: '123', studentId: 'sinhvien03', fullName: 'sinhvien03', createdAt: '2026-11-21' }
    ];
    saveUsers(sampleUsers);
  }
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  seedSampleUsersIfEmpty();
  setupTabs();

  // Login form
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Create user form
  const createUserForm = document.getElementById('create-user-form');
  if (createUserForm) {
    createUserForm.addEventListener('submit', handleCreateUser);
  }

  // Logout button
  const logoutBtn = document.getElementById('btn-admin-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  // Reset button
  const resetBtn = document.getElementById('btn-reset-attendance');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetAttendanceHistory);
  }

  // Export CSV button
  const exportBtn = document.getElementById('btn-export-csv');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportAttendanceCSV);
  }

  checkAuth();

  // Storage listener for cross-tab sync
  window.addEventListener('storage', (e) => {
    if (e.key === 'attendances' || e.key === 'users') {
      loadDashboard();
    }
  });
});
