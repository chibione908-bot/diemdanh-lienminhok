/**
 * DIEMDANH.JS - Minimalist Cyberpunk Attendance Display
 * Real-time Large Clock, Vietnamese Date, Top-Right Greeting
 * Background Scanner / Key Listener & Web Audio Feedback
 */

// --- AUDIO FEEDBACK (Synthesizer via Web Audio API) ---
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
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12); // G5
      osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.22); // C6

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

// --- TOAST NOTIFICATION ---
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

// --- REAL-TIME CLOCK & DYNAMIC GREETING ---
function startClock() {
  const clockEl = document.getElementById('realtime-clock');
  const dateEl = document.getElementById('realtime-date');
  const greetingEl = document.getElementById('user-greeting-text');

  const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  function update() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');

    if (clockEl) {
      clockEl.innerHTML = `${h}<span class="colon">:</span>${m}<span class="colon">:</span>${s}`;
    }

    const date = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();

    if (dateEl) {
      dateEl.innerHTML = `<strong>${date}</strong> / <strong>${month}</strong> / <strong>${year}</strong>`;
    }

    // Dynamic Greeting
    if (greetingEl) {
      const loggedUser = sessionStorage.getItem('staff_logged_in_user');
      if (loggedUser) {
        greetingEl.innerHTML = `Xin chào, <span>${escapeHtml(loggedUser)}</span>!`;
      } else {
        greetingEl.innerHTML = `ĐĂNG NHẬP <span>ĐIỂM DANH</span>`;
      }
    }
  }

  update();
  setInterval(update, 1000);
}

// --- DATA ACCESSORS ---
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem('users')) || [];
  } catch (e) {
    return [];
  }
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

// --- PROCESS ATTENDANCE (Supports Barcode/RFID scanner or external trigger) ---
function processAttendance(studentCodeOrName) {
  const rawVal = (studentCodeOrName || '').trim();
  if (!rawVal) return;

  const users = getUsers();
  const attendances = getAttendances();
  const todayStr = getTodayDateStr();
  const timeStr = getCurrentTimeStr();

  // Match registered user
  let matchedUser = users.find(u => {
    const un = (u.username || '').trim().toLowerCase();
    const sid = (u.studentId || '').trim().toLowerCase();
    const fn = (u.fullName || '').trim().toLowerCase();
    const target = rawVal.toLowerCase();
    return un === target || sid === target || fn === target;
  });

  let finalStudentId = '';
  let finalFullName = '';

  if (matchedUser) {
    finalStudentId = matchedUser.username || matchedUser.studentId;
    finalFullName = matchedUser.fullName || matchedUser.username;
  } else {
    finalStudentId = rawVal;
    finalFullName = rawVal;
  }

  // Check duplicate today
  const isAlreadyAttended = attendances.some(att => {
    const isSameDate = att.dateStr === todayStr;
    const existingName = (att.username || att.studentId || att.fullName || '').toLowerCase();
    return isSameDate && existingName === finalStudentId.toLowerCase();
  });

  if (isAlreadyAttended) {
    const existing = attendances.find(att => {
      const existingName = (att.username || att.studentId || att.fullName || '').toLowerCase();
      return att.dateStr === todayStr && existingName === finalStudentId.toLowerCase();
    });
    showToast(
      'ĐÃ ĐIỂM DANH',
      `Tài khoản "${existing.username || existing.studentId || existing.fullName}" đã điểm danh hôm nay lúc ${existing.timeStr}!`,
      'warning'
    );
    return;
  }

  // Save new record
  const newRecord = {
    id: Date.now() + Math.random().toString(36).substr(2, 4),
    username: finalStudentId,
    studentId: finalStudentId,
    fullName: finalFullName,
    timestamp: Date.now(),
    timeStr: timeStr,
    dateStr: todayStr
  };

  attendances.unshift(newRecord);
  saveAttendances(attendances);

  showToast(
    'ĐIỂM DANH THÀNH CÔNG',
    `Xác nhận: ${finalFullName} [${finalStudentId}] - Giờ vào: ${timeStr}`,
    'success'
  );

  // Update greeting with student's name
  const greetingEl = document.getElementById('user-greeting-text');
  if (greetingEl) {
    greetingEl.innerHTML = `Xin chào, <span>${escapeHtml(finalFullName)}</span>!`;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- BARCODE / RFID SCANNER KEYBOARD LISTENER ---
let scanBuffer = '';
let scanTimeout = null;

window.addEventListener('keydown', (e) => {
  // If target is an input (e.g. on modal), ignore
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
    return;
  }

  if (e.key === 'Enter') {
    if (scanBuffer.trim().length > 1) {
      processAttendance(scanBuffer.trim());
      scanBuffer = '';
    }
  } else if (e.key.length === 1) {
    scanBuffer += e.key;
    clearTimeout(scanTimeout);
    scanTimeout = setTimeout(() => {
      scanBuffer = '';
    }, 1200);
  }
});

// --- SAMPLE SEED DATA ---
function seedSampleUsersIfEmpty() {
  const users = getUsers();
  if (users.length === 0) {
    const sampleUsers = [
      { id: '1', username: 'sinhvien01', password: '123', studentId: 'sinhvien01', fullName: 'sinhvien01', createdAt: '2026-11-20' },
      { id: '2', username: 'sinhvien02', password: '123', studentId: 'sinhvien02', fullName: 'sinhvien02', createdAt: '2026-11-20' },
      { id: '3', username: 'sinhvien03', password: '123', studentId: 'sinhvien03', fullName: 'sinhvien03', createdAt: '2026-11-21' }
    ];
    localStorage.setItem('users', JSON.stringify(sampleUsers));
  }
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  seedSampleUsersIfEmpty();
  startClock();
});
