/**
 * FIREBASE CONFIG - LIEN MINH OK
 * Diemdanh-lienminhok project
 */

const firebaseConfig = {
  apiKey: "AIzaSyB06Z8cgqdJ17_8_ohQ-JqOWKD9rEhsERo",
  authDomain: "diemdanh-lienminhok.firebaseapp.com",
  databaseURL: "https://diemdanh-lienminhok-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "diemdanh-lienminhok",
  storageBucket: "diemdanh-lienminhok.firebasestorage.app",
  messagingSenderId: "139275328469",
  appId: "1:139275328469:web:3290bcafda7de1c4ea7b5c",
  measurementId: "G-V3HGPSJ7PV"
};

// Khoi tao Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

console.log('[Firebase] Ket noi thanh cong - LIEN MINH OK!');
