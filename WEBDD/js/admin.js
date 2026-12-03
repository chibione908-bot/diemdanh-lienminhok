/**
 * ADMIN.JS - Management Panel Logic (Firebase Realtime Database)
 * Authentication (admin / admin123), User Management, Attendance Log Tracking,
 * CSV Export, Data Reset via Firebase Realtime Database
 */

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'nhi251202';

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
    icon = '✔';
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

// --- FIREBASE DATA ACCESSORS ---

function getUsers() {
  return db.ref('users').once('value').then(snap => {
    const val = snap.val();
    if (!val) return [];
    return Object.entries(val).map(([key, data]) => ({ ...data, _key: key }));
  });
}

function getAttendances() {
  return db.ref('attendances').once('value').then(snap => {
    const val = snap.val();
    if (!val) return [];
    return Object.entries(val).map(([key, data]) => ({ ...data, _key: key }));
  });
}

function saveNewUser(userData) {
  return db.ref('users').push(userData);
}

function deleteUserByKey(key) {
  return db.ref('users/' + key).remove();
}

function resetAllAttendances() {
  return db.ref('attendances').remove();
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
    showToast('ĐÃ ĐĂNG XUẤT', 'Phiên làm việc đã kết thúc.', 'warning');
    setTimeout(() => { checkAuth(); }, 1200);
  }
}

// --- DASHBOARD LOADER ---
let attendanceListener = null;
let userListener = null;

function loadDashboard() {
  // Realtime users listener
  if (userListener) {
    db.ref('users').off('value', userListener);
  }
  userListener = db.ref('users').on('value', snap => {
    const val = snap.val();
    let users = [];
    if (val) {
      users = Object.entries(val).map(([key, data]) => ({ ...data, _key: key }));
      users.reverse();
    }
    const statUsers = document.getElementById('stat-total-users');
    if (statUsers) statUsers.textContent = users.length;
    const badge = document.getElementById('badge-users-count');
    if (badge) badge.textContent = `${users.length} tài khoản`;
    renderUsersTable(users);
  });

  // Realtime attendance listener
  if (attendanceListener) {
    db.ref('attendances').off('value', attendanceListener);
  }
  attendanceListener = db.ref('attendances').on('value', snap => {
    const val = snap.val();
    let attendances = [];
    if (val) {
      attendances = Object.entries(val).map(([key, data]) => ({ ...data, _key: key }));
      // Sort newest first
      attendances.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    const statAtt = document.getElementById('stat-total-attendance');
    if (statAtt) statAtt.textContent = attendances.length;
    renderAttendanceTable(attendances);
  });
}

// --- RENDER USERS TABLE ---
function renderUsersTable(users) {
  const tbody = document.getElementById('user-table-body') || document.getElementById('users-table-body');
  if (!tbody) return;

  if (!users || users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center; color: var(--text-muted); padding: 2rem; font-style: italic;">
          Chưa có tài khoản nào. Hãy tạo tài khoản cho nhân viên!
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = users.map((user, index) => `
    <tr>
      <td style="color: var(--text-muted); font-size: 0.8rem;">${index + 1}</td>
      <td style="font-family: 'Orbitron', sans-serif; font-size: 0.85rem; color: var(--cyan-accent); font-weight: 700;">${escapeHtml(user.username || '')}</td>
      <td style="font-family: monospace; font-size: 0.85rem; color: #ffd700;">${escapeHtml(user.password || '')}</td>
      <td style="color: var(--text-muted); font-size: 0.8rem;">${escapeHtml(user.createdAt || '')}</td>
      <td>
        <button class="btn-delete-user" onclick="confirmDeleteUser('${escapeHtml(user._key)}', '${escapeHtml(user.username || '')}')"
          style="background: rgba(255,60,60,0.15); border: 1px solid rgba(255,60,60,0.5); color: #ff6b6b;
                 padding: 0.3rem 0.7rem; border-radius: 4px; cursor: pointer; font-size: 0.75rem; font-family: 'Orbitron', sans-serif;">
          XÓA
        </button>
      </td>
    </tr>
  `).join('');
}

// --- CONFIRM & DELETE USER ---
function confirmDeleteUser(key, username) {
  if (confirm(`Bạn có chắc chắn muốn XÓA tài khoản "${username}" không?\nHành động này không thể hoàn tác!`)) {
    deleteUserByKey(key)
      .then(() => {
        showToast('ĐÃ XÓA TÀI KHOẢN', `Tài khoản "${username}" đã được xóa thành công!`, 'success');
        loadDashboard();
      })
      .catch(err => {
        showToast('LỖI', 'Không thể xóa tài khoản: ' + err.message, 'error');
      });
  }
}

// --- CREATE USER FORM ---
function handleCreateUser(event) {
  event.preventDefault();

  const usernameInput = document.getElementById('new-username');
  const passwordInput = document.getElementById('new-password');

  if (!usernameInput || !passwordInput) return;

  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !password) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng điền đầy đủ Tên đăng nhập và Mật khẩu!', 'warning');
    return;
  }

  if (username.length < 3) {
    showToast('TÊN QUÁ NGẮN', 'Tên đăng nhập phải ít nhất 3 ký tự!', 'warning');
    usernameInput.focus();
    return;
  }

  if (password.length < 3) {
    showToast('MẬT KHẨU QUÁ NGẮN', 'Mật khẩu phải ít nhất 3 ký tự!', 'warning');
    passwordInput.focus();
    return;
  }

  // Kiểm tra username đã tồn tại chưa
  getUsers().then(users => {
    const exists = users.some(u => (u.username || '').toLowerCase() === username.toLowerCase());
    if (exists) {
      showToast('TÀI KHOẢN ĐÃ TỒN TẠI', `Tên đăng nhập "${username}" đã được sử dụng!`, 'error');
      usernameInput.focus();
      return;
    }

    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;

    const newUser = {
      username: username,
      password: password,
      createdAt: dateStr,
      hasChangedPassword: false
    };

    saveNewUser(newUser)
      .then(() => {
        showToast('TẠO TÀI KHOẢN THÀNH CÔNG', `Đã tạo tài khoản "${username}" cho nhân viên!`, 'success');
        usernameInput.value = '';
        passwordInput.value = '';
        usernameInput.focus();
        loadDashboard();
      })
      .catch(err => {
        showToast('LỖI KẾT NỐI', 'Không thể lưu lên Firebase: ' + err.message, 'error');
      });
  });
}

// --- RENDER ATTENDANCE TABLE ---
function renderAttendanceTable(attendances) {
  const tbody = document.getElementById('admin-attendance-tbody') || document.getElementById('attendance-table-body');
  if (!tbody) return;

  if (!attendances || attendances.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center; color: var(--text-muted); padding: 2rem; font-style: italic;">
          Chưa có lượt điểm danh nào hôm nay.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = attendances.map((att, index) => `
    <tr>
      <td style="color: var(--text-muted); font-size: 0.8rem;">${index + 1}</td>
      <td style="font-family: 'Orbitron', sans-serif; font-size: 0.85rem; color: var(--cyan-accent); font-weight: 700;">${escapeHtml(att.username || '')}</td>
      <td style="color: var(--text-muted); font-size: 0.8rem;">${escapeHtml(att.dateStr || '')}</td>
      <td style="color: var(--blue-primary); font-weight: 700;">${escapeHtml(att.timeStr || '')}</td>
      <td><span class="badge-tag">ĐÃ ĐIỂM DANH</span></td>
    </tr>
  `).join('');
}

// --- RESET ĐIỂM DANH ---
function resetAttendanceHistory() {
  getAttendances().then(attendances => {
    if (attendances.length === 0) {
      showToast('THÔNG BÁO', 'Lịch sử điểm danh đang trống!', 'warning');
      return;
    }

    if (confirm(`CẢNH BÁO: Bạn có chắc chắn muốn xoá toàn bộ ${attendances.length} bản ghi điểm danh không?\n\nHành động này không thể hoàn tác!`)) {
      resetAllAttendances()
        .then(() => {
          showToast('ĐÃ RESET', 'Toàn bộ dữ liệu điểm danh đã được làm sạch!', 'success');
        })
        .catch(err => {
          showToast('LỖI', 'Không thể reset dữ liệu: ' + err.message, 'error');
        });
    }
  });
}

// --- XUẤT CSV (EXCEL) ---
function exportAttendanceCSV() {
  getAttendances().then(attendances => {
    if (attendances.length === 0) {
      showToast('KHÔNG CÓ DỮ LIỆU', 'Chưa có bản ghi điểm danh nào để xuất file!', 'warning');
      return;
    }

    // Sort by timestamp
    attendances.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

    let csvContent = '\uFEFF'; // UTF-8 BOM for Excel Vietnamese display
    csvContent += 'STT,Tài Khoản,Ngày Điểm Danh,Giờ Vào,Trạng Thái\r\n';

    attendances.forEach((item, index) => {
      const acc = item.username || '';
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
  });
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

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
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
});
