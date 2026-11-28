/**
 * LOGIN.JS - Staff Attendance Login & Change Password Logic
 * Secure Authentication, Auto Check-in on Login, Change Password via localStorage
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
  }, 4000);
}

// --- LOCALSTORAGE DATA ACCESSORS ---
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
    const users = getUsers();
    const user = users.find(u => (u.username || u.studentId || '').toLowerCase() === loggedUsername.toLowerCase());

    if (user) {
      if (loginBox) loginBox.style.display = 'none';
      if (dashBox) dashBox.style.display = 'block';
      loadStaffDashboard(user);
      return;
    }
  }

  // If not logged in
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
  const username = user.username || user.studentId || user.fullName;
  const nameEl = document.getElementById('staff-display-name');
  const statusText = document.getElementById('attendance-status-text');
  const timeText = document.getElementById('attendance-time-text');
  const changePassCard = document.getElementById('change-password-card');

  if (nameEl) nameEl.textContent = username;

  // Form đổi mật khẩu luôn được ẩn khi đăng nhập
  if (changePassCard) {
    changePassCard.style.display = 'none';
  }

  const attendances = getAttendances();
  const todayStr = getTodayDateStr();

  // Tìm bản ghi điểm danh hôm nay
  const todayRecord = attendances.find(att => {
    const attName = (att.username || att.studentId || att.fullName || '').toLowerCase();
    return att.dateStr === todayStr && attName === username.toLowerCase();
  });

  if (todayRecord) {
    if (statusText) {
      statusText.textContent = '✓ ĐÃ ĐIỂM DANH THÀNH CÔNG HÔM NAY';
      statusText.style.color = '#05ffa1';
    }
    if (timeText) {
      timeText.textContent = `Giờ vào: ${todayRecord.timeStr} (Ngày ${todayRecord.dateStr})`;
    }
  } else {
    if (statusText) {
      statusText.textContent = '✓ ĐÃ XÁC THỰC THÀNH CÔNG';
      statusText.style.color = 'var(--cyan-accent)';
    }
    if (timeText) {
      timeText.textContent = `Sẵn sàng điểm danh cho ngày ${todayStr}`;
    }
  }
}

// --- HANDLE LOGIN & AUTO ATTENDANCE ---
function handleStaffLogin(event) {
  event.preventDefault();

  const userInput = document.getElementById('staff-username');
  const passInput = document.getElementById('staff-password');

  const username = userInput.value.trim();
  const password = passInput.value.trim();

  if (!username || !password) {
    showToast('THIẾU THÔNG TIN', 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!', 'warning');
    return;
  }

  const users = getUsers();
  const matchedUser = users.find(u => {
    const uName = (u.username || u.studentId || '').trim().toLowerCase();
    return uName === username.toLowerCase() && String(u.password).trim() === password;
  });

  if (!matchedUser) {
    showToast('ĐĂNG NHẬP THẤT BẠI', 'Tên đăng nhập hoặc mật khẩu không chính xác!', 'error');
    passInput.value = '';
    passInput.focus();
    return;
  }

  const finalUsername = matchedUser.username || matchedUser.studentId;
  sessionStorage.setItem('staff_logged_in_user', finalUsername);
  localStorage.setItem('last_staff_username', finalUsername);

  // TỰ ĐỘNG ĐIỂM DANH KHI ĐĂNG NHẬP
  const attendances = getAttendances();
  const todayStr = getTodayDateStr();
  const timeStr = getCurrentTimeStr();

  const isAlreadyAttended = attendances.some(att => {
    const attName = (att.username || att.studentId || att.fullName || '').toLowerCase();
    return att.dateStr === todayStr && attName === finalUsername.toLowerCase();
  });

  if (!isAlreadyAttended) {
    const newRecord = {
      id: Date.now() + Math.random().toString(36).substr(2, 4),
      username: finalUsername,
      studentId: finalUsername,
      fullName: finalUsername,
      timestamp: Date.now(),
      timeStr: timeStr,
      dateStr: todayStr
    };
    attendances.unshift(newRecord);
    saveAttendances(attendances);

    showToast(
      'ĐIỂM DANH THÀNH CÔNG',
      `Xin chào ${finalUsername}! Đã ghi nhận điểm danh lúc ${timeStr}`,
      'success'
    );
  } else {
    showToast(
      'ĐĂNG NHẬP THÀNH CÔNG',
      `Xin chào ${finalUsername}! Bạn đã điểm danh hôm nay rồi.`,
      'success'
    );
  }

  userInput.value = '';
  passInput.value = '';

  checkStaffSession();
}

// --- HANDLE CHANGE PASSWORD ---
function handleChangePassword(event) {
  event.preventDefault();

  const loggedUsername = sessionStorage.getItem('staff_logged_in_user');
  if (!loggedUsername) {
    showToast('PHIÊN HẾT HẠN', 'Vui lòng đăng nhập lại để thực hiện đổi mật khẩu!', 'error');
    checkStaffSession();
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

  const users = getUsers();
  const userIndex = users.findIndex(u => (u.username || u.studentId || '').toLowerCase() === loggedUsername.toLowerCase());

  if (userIndex === -1) {
    showToast('LỖI', 'Không tìm thấy tài khoản người dùng!', 'error');
    return;
  }

  const currentUser = users[userIndex];

  // Kiểm tra mật khẩu hiện tại
  if (String(currentUser.password).trim() !== currPass) {
    showToast('MẬT KHẨU SAI', 'Mật khẩu hiện tại không đúng!', 'error');
    currInput.value = '';
    currInput.focus();
    return;
  }

  // Kiểm tra mật khẩu mới và xác nhận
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

  // Cập nhật mật khẩu mới vào localStorage
  users[userIndex].password = newPass;
  users[userIndex].hasChangedPassword = true;
  saveUsers(users);
  localStorage.setItem('last_staff_username', loggedUsername);

  // ẨN NGAY FORM ĐỔI MẬT KHẨU SAU KHI ĐỔI XONG
  const changePassCard = document.getElementById('change-password-card');
  if (changePassCard) {
    changePassCard.style.display = 'none';
  }

  showToast('ĐỔI MẬT KHẨU THÀNH CÔNG', 'Mật khẩu mới đã được lưu! Từ lần sau bạn chỉ cần nhập mật khẩu mới này là đăng nhập được.', 'success');

  // Reset form inputs
  currInput.value = '';
  newInput.value = '';
  confirmInput.value = '';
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
