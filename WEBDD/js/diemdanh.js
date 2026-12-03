/**
 * DIEMDANH.JS - Giao diện Điểm Danh trực tuyến (Firebase)
 * Hiện form đăng nhập trước -> đăng nhập thành công hiện giao diện Sidebar trái + Đồng hồ nền xanh
 */

// --- AUDIO FEEDBACK ---
class CyberSound {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }
  playSuccess() {
    try {
      this.init(); if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.38);
    } catch (e) {}
  }
  playWarning() {
    try {
      this.init(); if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(349.23, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.3);
    } catch (e) {}
  }
}

const cyberAudio = new CyberSound();

function showToast(title, message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
  const icon = type === 'success' ? '✔' : type === 'warning' ? '⚠' : '✕';
  if (type === 'success') cyberAudio.playSuccess(); else cyberAudio.playWarning();
  toast.innerHTML = `<div class="toast-icon">${icon}</div><div class="toast-content"><div class="toast-title">${escapeHtml(title)}</div><div class="toast-msg">${escapeHtml(message)}</div></div>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 320);
  }, 4000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// --- HELPERS ---
function getTodayDateStr() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2,'0')}-${String(now.getMonth()+1).padStart(2,'0')}-${now.getFullYear()}`;
}

function getCurrentTimeStr() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
}

// --- FIREBASE ACCESSORS ---
function getUserByUsername(username) {
  return db.ref('users').once('value')
    .then(snap => {
      const val = snap.val();
      if (!val) return null;
      const cleanUser = (username || '').trim().toLowerCase();
      for (const key in val) {
        const u = val[key];
        if ((u.username || '').trim().toLowerCase() === cleanUser) {
          return { ...u, _key: key };
        }
      }
      return null;
    });
}

function saveAttendanceRecord(record) {
  return db.ref('attendances').push(record);
}

// --- ĐỒNG HỒ ---
let clockInterval = null;
function startClock() {
  const clockEl = document.getElementById('realtime-clock');
  const dateEl = document.getElementById('realtime-date');

  function update() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    if (clockEl) clockEl.textContent = `${h}:${m}:${s}`;

    const date = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    if (dateEl) dateEl.textContent = `${date}-${month}-${year}`;
  }
  update();
  if (!clockInterval) clockInterval = setInterval(update, 1000);
}

// --- HIỆN MÀN HÌNH CHÍNH (SIDEBAR + ĐỒNG HỒ) ---
function showClockScreen(username, timeStr) {
  const overlay = document.getElementById('login-overlay');
  const clockScreen = document.getElementById('clock-screen');
  if (overlay) overlay.style.display = 'none';
  if (clockScreen) clockScreen.style.display = 'flex';

  const displayUpper = username.toUpperCase();
  const heroUserEl = document.getElementById('hero-username');
  if (heroUserEl) heroUserEl.textContent = displayUpper;

  const welcomeUserEl = document.getElementById('welcome-username');
  if (welcomeUserEl) welcomeUserEl.textContent = displayUpper;

  const accUserEl = document.getElementById('account-username');
  if (accUserEl) accUserEl.textContent = username;

  const welcomeStatusEl = document.getElementById('welcome-status');
  if (welcomeStatusEl && timeStr) {
    welcomeStatusEl.textContent = `✔ Đã điểm danh lúc ${timeStr} ngày ${getTodayDateStr()}`;
  }

  startClock();
  loadUserHistory(username);
  loadUserLeaves(username);
}

// --- TẢI LỊCH SỬ ĐIỂM DANH CÁ NHÂN ---
function loadUserHistory(username) {
  const tbody = document.getElementById('user-history-tbody');
  const countEl = document.getElementById('user-att-count');
  if (!tbody) return;

  db.ref('attendances').once('value').then(snap => {
    const val = snap.val();
    let list = [];
    if (val) {
      const target = username.trim().toLowerCase();
      list = Object.values(val)
        .filter(item => (item.username || '').trim().toLowerCase() === target)
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    if (countEl) countEl.textContent = `${list.length} lượt`;
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-dim);">Chưa có dữ liệu điểm danh.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(item.dateStr || '')}</td>
        <td style="font-weight:700; color:#93c5fd;">${escapeHtml(item.timeStr || '')}</td>
        <td><span class="badge-tag">ĐÃ ĐIỂM DANH</span></td>
      </tr>
    `).join('');
  }).catch(() => {});
}

// --- NGHỈ PHÉP ---
function loadUserLeaves(username) {
  const box = document.getElementById('leave-list-box');
  if (!box) return;
  db.ref('leaves').once('value').then(snap => {
    const val = snap.val();
    if (!val) {
      box.innerHTML = '<span style="color: var(--text-dim);">Chưa có đơn nghỉ phép nào.</span>';
      return;
    }
    const target = username.trim().toLowerCase();
    const list = Object.values(val)
      .filter(item => (item.username || '').trim().toLowerCase() === target)
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (list.length === 0) {
      box.innerHTML = '<span style="color: var(--text-dim);">Chưa có đơn nghỉ phép nào.</span>';
      return;
    }
    box.innerHTML = '<div style="font-weight:700; margin-bottom:0.5rem; color:#93c5fd;">Đơn đã gửi:</div>' +
      list.slice(0, 5).map(l => `<div style="padding:0.35rem 0; border-bottom:1px solid rgba(147,197,253,0.12);">• ${escapeHtml(l.date)} — ${escapeHtml(l.reason)}</div>`).join('');
  }).catch(() => {});
}

function handleLeaveSubmit(event) {
  event.preventDefault();
  const username = sessionStorage.getItem('staff_logged_in_user');
  if (!username) return;
  const dateInput = document.getElementById('leave-date');
  const reasonInput = document.getElementById('leave-reason');
  const dateVal = dateInput.value;
  const reasonVal = reasonInput.value.trim();
  if (!dateVal || !reasonVal) return;

  db.ref('leaves').push({
    username: username,
    date: dateVal,
    reason: reasonVal,
    timestamp: Date.now()
  }).then(() => {
    showToast('GỬI ĐƠN THÀNH CÔNG', `Đã ghi nhận đơn nghỉ phép ngày ${dateVal}`, 'success');
    reasonInput.value = '';
    loadUserLeaves(username);
  }).catch(err => {
    showToast('LỖI', 'Không thể gửi đơn: ' + err.message, 'error');
  });
}

// --- ĐỔI MẬT KHẨU ---
function handleChangePassword(event) {
  event.preventDefault();
  const loggedUsername = sessionStorage.getItem('staff_logged_in_user');
  if (!loggedUsername) return;
  if (loggedUsername.toLowerCase() === 'admin') {
    showToast('THÔNG BÁO', 'Tài khoản Admin quản trị mặc định không đổi tại đây.', 'warning');
    return;
  }

  const currInput = document.getElementById('curr-password');
  const newInput = document.getElementById('new-pass');
  const confirmInput = document.getElementById('confirm-pass');
  const currPass = currInput.value.trim();
  const newPass = newInput.value.trim();
  const confirmPass = confirmInput.value.trim();

  if (!currPass || !newPass || !confirmPass) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng nhập đầy đủ các ô mật khẩu!', 'warning');
    return;
  }
  if (newPass !== confirmPass) {
    showToast('KHÔNG KHỚP', 'Mật khẩu mới và xác nhận mật khẩu không trùng nhau!', 'error');
    confirmInput.focus();
    return;
  }
  if (newPass.length < 3) {
    showToast('QUÁ NGẮN', 'Mật khẩu mới phải từ 3 ký tự trở lên!', 'warning');
    newInput.focus();
    return;
  }

  getUserByUsername(loggedUsername).then(user => {
    if (!user) {
      showToast('LỖI', 'Không tìm thấy tài khoản!', 'error');
      return;
    }
    if (String(user.password).trim() !== currPass) {
      showToast('SAI MẬT KHẨU', 'Mật khẩu hiện tại không đúng!', 'error');
      currInput.value = ''; currInput.focus();
      return;
    }
    db.ref('users/' + user._key).update({
      password: newPass,
      hasChangedPassword: true
    }).then(() => {
      showToast('THÀNH CÔNG', 'Đã đổi mật khẩu thành công!', 'success');
      currInput.value = '';
      newInput.value = '';
      confirmInput.value = '';
    }).catch(err => {
      showToast('LỖI', 'Không thể đổi mật khẩu: ' + err.message, 'error');
    });
  });
}

// --- XỬ LÝ ĐĂNG NHẬP ---
function handleStaffLogin(event) {
  event.preventDefault();

  const usernameInput = document.getElementById('staff-username');
  const passwordInput = document.getElementById('staff-password');
  const submitBtn = document.getElementById('btn-login-submit');

  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !password) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng nhập đầy đủ tài khoản và mật khẩu!', 'warning');
    return;
  }

  // Hỗ trợ Admin đăng nhập trực tiếp
  if (username.toLowerCase() === 'admin' && password === 'nhi251202') {
    sessionStorage.setItem('staff_logged_in_user', 'admin');
    localStorage.setItem('last_staff_username', 'admin');
    const timeStr = getCurrentTimeStr();
    saveAttendanceRecord({
      username: 'admin',
      dateStr: getTodayDateStr(),
      timeStr: timeStr,
      timestamp: Date.now()
    }).catch(() => {});
    showToast('ĐĂNG NHẬP THÀNH CÔNG', `Chào Quản trị viên! Đã ghi nhận lúc ${timeStr}`, 'success');
    showClockScreen('ADMIN', timeStr);
    return;
  }

  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'ĐANG XÁC THỰC...'; }

  getUserByUsername(username)
    .then(user => {
      if (!user) {
        showToast('TÀI KHOẢN KHÔNG TỒN TẠI', `Tài khoản "${username}" chưa được tạo! Hãy dùng trang Admin để tạo tài khoản trước.`, 'error');
        passwordInput.value = ''; passwordInput.focus();
        return;
      }

      if (String(user.password).trim() !== password) {
        showToast('MẬT KHẨU SAI', 'Mật khẩu không đúng! Vui lòng kiểm tra lại.', 'error');
        passwordInput.value = ''; passwordInput.focus();
        return;
      }

      const displayName = user.username || username;
      sessionStorage.setItem('staff_logged_in_user', displayName);
      localStorage.setItem('last_staff_username', displayName);

      const timeStr = getCurrentTimeStr();
      const record = {
        username: displayName,
        dateStr: getTodayDateStr(),
        timeStr: timeStr,
        timestamp: Date.now()
      };

      saveAttendanceRecord(record)
        .then(() => {
          showToast('ĐIỂM DANH THÀNH CÔNG', `Chào ${displayName.toUpperCase()}! Đã ghi nhận lúc ${timeStr}`, 'success');
          showClockScreen(displayName, timeStr);
        })
        .catch(err => {
          showToast('ĐĂNG NHẬP THÀNH CÔNG', `Chào ${displayName.toUpperCase()}! (Lưu điểm danh lỗi: ${err.message})`, 'warning');
          showClockScreen(displayName, timeStr);
        });
    })
    .catch(err => {
      console.error(err);
      if (err.message && err.message.includes('PERMISSION_DENIED')) {
        alert('CẢNH BÁO FIREBASE:\nQuyền truy cập bị từ chối (PERMISSION_DENIED)!\nBạn cần vào Firebase Console -> Realtime Database -> Rules và đổi .read và .write thành true rồi bấm Publish.');
      }
      showToast('LỖI KẾT NỐI', 'Không thể kết nối Firebase: ' + err.message, 'error');
    })
    .finally(() => {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'ĐĂNG NHẬP & ĐIỂM DANH'; }
    });
}

// --- SIDEBAR NAVIGATION ---
function setupSidebarNav() {
  const navButtons = document.querySelectorAll('.sidebar-item[data-view]');
  const views = document.querySelectorAll('.stage-view');
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const mobileBtn = document.getElementById('mobile-menu-btn');

  function closeMobileMenu() {
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.view;
      navButtons.forEach(b => b.classList.remove('active'));
      views.forEach(v => v.classList.remove('active'));

      btn.classList.add('active');
      const targetView = document.getElementById(targetId);
      if (targetView) targetView.classList.add('active');

      closeMobileMenu();
    });
  });

  if (mobileBtn && sidebar && backdrop) {
    mobileBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      backdrop.classList.toggle('open');
    });
    backdrop.addEventListener('click', closeMobileMenu);
  }
}

// --- ĐĂNG XUẤT ---
function handleLogout() {
  if (confirm('Bạn có muốn đăng xuất không?')) {
    sessionStorage.removeItem('staff_logged_in_user');
    location.reload();
  }
}

// --- KIỂM TRA SESSION ---
function checkSession() {
  const loggedUser = sessionStorage.getItem('staff_logged_in_user');
  if (loggedUser) {
    showClockScreen(loggedUser, null);
    return;
  }

  const overlay = document.getElementById('login-overlay');
  if (overlay) overlay.style.display = 'flex';
  const clockScreen = document.getElementById('clock-screen');
  if (clockScreen) clockScreen.style.display = 'none';

  const lastUser = localStorage.getItem('last_staff_username');
  const userInput = document.getElementById('staff-username');
  if (lastUser && userInput && !userInput.value) {
    userInput.value = lastUser;
    const passInput = document.getElementById('staff-password');
    if (passInput) passInput.focus();
  }
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  setupSidebarNav();

  const loginForm = document.getElementById('staff-login-form');
  if (loginForm) loginForm.addEventListener('submit', handleStaffLogin);

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

  const changePassForm = document.getElementById('change-password-form');
  if (changePassForm) changePassForm.addEventListener('submit', handleChangePassword);

  const leaveForm = document.getElementById('leave-request-form');
  if (leaveForm) leaveForm.addEventListener('submit', handleLeaveSubmit);

  checkSession();
});
