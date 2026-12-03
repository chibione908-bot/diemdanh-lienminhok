/**
 * LOGIN.JS - Staff Attendance Login & Change Password Logic (Firebase)
 * Secure Authentication, Auto Check-in on Login, Change Password via Firebase
 */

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
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch (e) {}
  }
  playWarning() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(349.23, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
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
  }, 4000);
}

// --- FIREBASE DATA ACCESSORS ---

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

function updateUserPassword(key, newPassword) {
  return db.ref('users/' + key).update({
    password: newPassword,
    hasChangedPassword: true
  });
}

// --- HELPERS ---
function getTodayDateStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

function getCurrentTimeStr() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// --- CHECK LOGGED IN SESSION ---
function checkStaffSession() {
  const loggedUsername = sessionStorage.getItem('staff_logged_in_user');
  const loginBox = document.getElementById('staff-login-box');
  const dashBox = document.getElementById('staff-dashboard-box');

  if (loggedUsername) {
    // Verify user still exists in Firebase
    getUserByUsername(loggedUsername).then(user => {
      if (user) {
        if (loginBox) loginBox.style.display = 'none';
        if (dashBox) dashBox.style.display = 'block';
        loadStaffDashboard(user);
      } else {
        // User no longer exists
        sessionStorage.removeItem('staff_logged_in_user');
        if (loginBox) loginBox.style.display = 'block';
        if (dashBox) dashBox.style.display = 'none';
      }
    });
    return;
  }

  // Not logged in
  if (loginBox) loginBox.style.display = 'block';
  if (dashBox) dashBox.style.display = 'none';

  const lastUser = localStorage.getItem('last_staff_username');
  const userInput = document.getElementById('staff-username');
  const passInput = document.getElementById('staff-password');
  if (lastUser && userInput && !userInput.value) {
    userInput.value = lastUser;
    if (passInput) passInput.focus();
  }
}

// --- LOAD STAFF DASHBOARD ---
function loadStaffDashboard(user) {
  const username = user.username || '';

  // Set greeting
  const greetEl = document.getElementById('staff-username-display');
  if (greetEl) greetEl.textContent = username.toUpperCase();

  // Load attendance history for this user from Firebase
  db.ref('attendances').orderByChild('username').equalTo(username).once('value')
    .then(snap => {
      const val = snap.val();
      let records = [];
      if (val) {
        records = Object.values(val);
        records.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      }

      const historyEl = document.getElementById('staff-attendance-history');
      if (historyEl) {
        if (records.length === 0) {
          historyEl.innerHTML = '<p style="color: var(--text-muted); font-style: italic; font-size: 0.85rem;">Chưa có lượt điểm danh nào.</p>';
        } else {
          historyEl.innerHTML = records.map(r => `
            <div style="display: flex; justify-content: space-between; padding: 0.4rem 0;
                        border-bottom: 1px solid rgba(0,217,255,0.1); font-size: 0.82rem;">
              <span style="color: var(--text-muted);">${r.dateStr || ''}</span>
              <span style="color: var(--blue-primary); font-weight: 700; font-family: 'Orbitron', sans-serif;">${r.timeStr || ''}</span>
              <span class="badge-tag">ĐÃ ĐIỂM DANH</span>
            </div>
          `).join('');
        }
      }

      // Show/hide change password card (ẩn mặc định)
      const changePassCard = document.getElementById('change-password-card');
      if (changePassCard) changePassCard.style.display = 'none';
    });
}

// --- HANDLE STAFF LOGIN ---
function handleStaffLogin(event) {
  event.preventDefault();

  const usernameInput = document.getElementById('staff-username');
  const passwordInput = document.getElementById('staff-password');

  if (!usernameInput || !passwordInput) return;

  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !password) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng nhập đầy đủ tài khoản và mật khẩu!', 'warning');
    return;
  }

  // Hiện loading
  const submitBtn = event.target.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'ĐANG XÁC THỰC...';
  }

  getUserByUsername(username)
    .then(user => {
      if (!user) {
        showToast('TÀI KHOẢN KHÔNG TỒN TẠI', 'Tài khoản này chưa được đăng ký trong hệ thống!', 'error');
        passwordInput.value = '';
        passwordInput.focus();
        return;
      }

      if (String(user.password).trim() !== password) {
        showToast('MẬT KHẨU SAI', 'Mật khẩu không đúng! Vui lòng thử lại.', 'error');
        passwordInput.value = '';
        passwordInput.focus();
        return;
      }

      // Đăng nhập thành công → lưu session
      sessionStorage.setItem('staff_logged_in_user', username);
      localStorage.setItem('last_staff_username', username);

      // Ghi điểm danh lên Firebase
      const now = new Date();
      const record = {
        username: username,
        dateStr: getTodayDateStr(),
        timeStr: getCurrentTimeStr(),
        timestamp: now.getTime()
      };

      saveAttendanceRecord(record)
        .then(() => {
          showToast('ĐIỂM DANH THÀNH CÔNG', `Chào mừng ${username.toUpperCase()}! Đã ghi nhận điểm danh lúc ${record.timeStr}`, 'success');
          passwordInput.value = '';
          checkStaffSession();
        })
        .catch(err => {
          // Vẫn cho vào dashboard dù lưu điểm danh lỗi
          showToast('ĐĂNG NHẬP THÀNH CÔNG', `Chào ${username.toUpperCase()}! (Lưu điểm danh thất bại: ${err.message})`, 'warning');
          passwordInput.value = '';
          checkStaffSession();
        });
    })
    .catch(err => {
      showToast('LỖI KẾT NỐI', 'Không thể kết nối Firebase: ' + err.message, 'error');
    })
    .finally(() => {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'ĐĂNG NHẬP & ĐIỂM DANH';
      }
    });
}

// --- HANDLE CHANGE PASSWORD ---
function handleChangePassword(event) {
  event.preventDefault();

  const loggedUsername = sessionStorage.getItem('staff_logged_in_user');
  if (!loggedUsername) {
    showToast('LỖI', 'Bạn chưa đăng nhập!', 'error');
    return;
  }

  const currInput = document.getElementById('curr-password');
  const newInput = document.getElementById('new-pass');
  const confirmInput = document.getElementById('confirm-pass');

  const currPass = currInput.value.trim();
  const newPass = newInput.value.trim();
  const confirmPass = confirmInput.value.trim();

  if (!currPass || !newPass || !confirmPass) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng điền đầy đủ các ô mật khẩu!', 'warning');
    return;
  }

  if (newPass !== confirmPass) {
    showToast('KHÔNG TRÙNG KHỚP', 'Mật khẩu mới và xác nhận mật khẩu không khớp nhau!', 'error');
    confirmInput.focus();
    return;
  }

  if (newPass.length < 3) {
    showToast('MẬT KHẨU QUÁ NGẮN', 'Vui lòng đặt mật khẩu ít nhất 3 ký tự!', 'warning');
    newInput.focus();
    return;
  }

  getUserByUsername(loggedUsername).then(user => {
    if (!user) {
      showToast('LỖI', 'Không tìm thấy tài khoản người dùng!', 'error');
      return;
    }

    if (String(user.password).trim() !== currPass) {
      showToast('MẬT KHẨU SAI', 'Mật khẩu hiện tại không đúng!', 'error');
      currInput.value = '';
      currInput.focus();
      return;
    }

    updateUserPassword(user._key, newPass)
      .then(() => {
        // Ẩn form đổi mật khẩu sau khi đổi xong
        const changePassCard = document.getElementById('change-password-card');
        if (changePassCard) changePassCard.style.display = 'none';

        showToast('ĐỔI MẬT KHẨU THÀNH CÔNG', 'Mật khẩu mới đã được lưu! Từ lần sau bạn chỉ cần nhập mật khẩu mới này là đăng nhập được.', 'success');

        currInput.value = '';
        newInput.value = '';
        confirmInput.value = '';
      })
      .catch(err => {
        showToast('LỖI', 'Không thể cập nhật mật khẩu: ' + err.message, 'error');
      });
  });
}

// --- TOGGLE ĐỔI MẬT KHẨU ---
function setupChangePassToggle() {
  const toggleBtn = document.getElementById('btn-toggle-change-pass');
  const cancelBtn = document.getElementById('btn-cancel-change-pass');
  const changePassCard = document.getElementById('change-password-card');

  if (toggleBtn && changePassCard) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = changePassCard.style.display === 'none' || changePassCard.style.display === '';
      changePassCard.style.display = isHidden ? 'block' : 'none';
      if (isHidden) {
        const curr = document.getElementById('curr-password');
        if (curr) curr.focus();
      }
    });
  }

  if (cancelBtn && changePassCard) {
    cancelBtn.addEventListener('click', () => {
      changePassCard.style.display = 'none';
    });
  }
}

// --- HANDLE STAFF LOGOUT ---
function handleStaffLogout() {
  if (confirm('Bạn có chắc chắn muốn đăng xuất tài khoản?')) {
    sessionStorage.removeItem('staff_logged_in_user');
    showToast('ĐÃ ĐĂNG XUẤT', 'Bạn đã đăng xuất thành công.', 'warning');
    checkStaffSession();
  }
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  setupChangePassToggle();

  const loginForm = document.getElementById('staff-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleStaffLogin);
  }

  const changePassForm = document.getElementById('change-password-form');
  if (changePassForm) {
    changePassForm.addEventListener('submit', handleChangePassword);
  }

  const logoutBtn = document.getElementById('btn-staff-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleStaffLogout);
  }

  checkStaffSession();
});
