/**
 * DIEMDANH.JS - Màn hình điểm danh chính (Firebase)
 * Hiện form đăng nhập trước → đăng nhập xong mới thấy đồng hồ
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
  let icon = type === 'success' ? '✔' : type === 'warning' ? '⚠' : '✕';
  if (type === 'success') cyberAudio.playSuccess(); else cyberAudio.playWarning();
  toast.innerHTML = `<div class="toast-icon">${icon}</div><div class="toast-content"><div class="toast-title">${title}</div><div class="toast-msg">${message}</div></div>`;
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
  return `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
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
    const h = String(now.getHours()).padStart(2,'0');
    const m = String(now.getMinutes()).padStart(2,'0');
    const s = String(now.getSeconds()).padStart(2,'0');
    if (clockEl) clockEl.innerHTML = `${h}<span class="colon">:</span>${m}<span class="colon">:</span>${s}`;

    const date = String(now.getDate()).padStart(2,'0');
    const month = String(now.getMonth()+1).padStart(2,'0');
    const year = now.getFullYear();
    if (dateEl) dateEl.innerHTML = `<strong>${date}</strong> / <strong>${month}</strong> / <strong>${year}</strong>`;
  }
  update();
  if (!clockInterval) clockInterval = setInterval(update, 1000);
}

// --- HIỆN MÀN HÌNH ĐỒNG HỒ ---
function showClockScreen(username, timeStr) {
  const overlay = document.getElementById('login-overlay');
  const clockScreen = document.getElementById('clock-screen');
  if (overlay) overlay.style.display = 'none';
  if (clockScreen) clockScreen.style.display = 'flex';

  // Greeting
  const greetEl = document.getElementById('user-greeting-text');
  if (greetEl) greetEl.innerHTML = `Xin chào, <span>${escapeHtml(username.toUpperCase())}</span>!`;

  // Thông tin điểm danh
  const infoEl = document.getElementById('attendance-info');
  if (infoEl) {
    if (timeStr) {
      infoEl.innerHTML = `✔ Đã điểm danh lúc <strong style="color:var(--cyan-accent)">${timeStr}</strong> — ${getTodayDateStr()}`;
    } else {
      infoEl.innerHTML = `Đã kết nối hệ thống — ${getTodayDateStr()}`;
    }
  }

  startClock();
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
    const record = {
      username: 'admin',
      dateStr: getTodayDateStr(),
      timeStr: timeStr,
      timestamp: Date.now()
    };
    saveAttendanceRecord(record).catch(() => {});
    showToast('ĐĂNG NHẬP THÀNH CÔNG', `Chào Quản trị viên! Đã ghi nhận lúc ${timeStr}`, 'success');
    showClockScreen('ADMIN', timeStr);
    return;
  }

  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'ĐANG XÁC THỰC...'; }

  getUserByUsername(username)
    .then(user => {
      if (!user) {
        showToast('TÀI KHOẢN KHÔNG TỒN TẠI', 'Tài khoản "' + username + '" chưa được tạo! Hãy dùng trang Admin để tạo tài khoản trước.', 'error');
        passwordInput.value = ''; passwordInput.focus();
        return;
      }

      if (String(user.password).trim() !== password) {
        showToast('MẬT KHẨU SAI', 'Mật khẩu không đúng! Vui lòng kiểm tra lại.', 'error');
        passwordInput.value = ''; passwordInput.focus();
        return;
      }

      // Đăng nhập thành công
      const displayName = user.username || username;
      sessionStorage.setItem('staff_logged_in_user', displayName);
      localStorage.setItem('last_staff_username', displayName);

      const timeStr = getCurrentTimeStr();

      // Ghi điểm danh lên Firebase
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
    // Đã đăng nhập → hiện đồng hồ luôn
    showClockScreen(loggedUser, null);
    return;
  }

  // Chưa đăng nhập → hiện form đăng nhập
  const overlay = document.getElementById('login-overlay');
  if (overlay) overlay.style.display = 'flex';
  const clockScreen = document.getElementById('clock-screen');
  if (clockScreen) clockScreen.style.display = 'none';

  // Điền sẵn tên đăng nhập lần trước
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
  // Login form
  const loginForm = document.getElementById('staff-login-form');
  if (loginForm) loginForm.addEventListener('submit', handleStaffLogin);

  // Logout button
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

  checkSession();
});
