// วางค่า Firebase Web App Config ของโครงการคุณที่นี่
// ถ้ายังไม่ใส่ค่า แอปจะเปิดใน "โหมดทดลอง" ซึ่งบันทึกเฉพาะอุปกรณ์นั้น
// ใช้ตัวแปร global เพื่อให้เปิด index.html โดยตรงและเปิดผ่าน LINE WebView ได้
window.firebaseConfig = {
  apiKey: "REPLACE_WITH_FIREBASE_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT.firebaseapp.com",
  projectId: "REPLACE_WITH_PROJECT_ID",
  storageBucket: "REPLACE_WITH_PROJECT.firebasestorage.app",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};
