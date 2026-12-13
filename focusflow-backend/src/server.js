require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { User, useMongo } = require('./models');

if (!process.env.JWT_SECRET) {   // 本機模式：自動產生並保存登入金鑰；雲端模式必須自己設定
  if (useMongo) { console.error('使用 MongoDB 時必須在 .env 設定 JWT_SECRET'); process.exit(1); }
  const f = path.join(__dirname, '..', 'data', '.jwt_secret');
  try { process.env.JWT_SECRET = fs.readFileSync(f, 'utf8').trim(); }
  catch { fs.mkdirSync(path.dirname(f), { recursive: true }); process.env.JWT_SECRET = require('crypto').randomBytes(32).toString('hex'); fs.writeFileSync(f, process.env.JWT_SECRET); }
}

const app = express();
app.set('trust proxy', 1);
// YouTube 內嵌播放器要求頁面送出 Referer；helmet 預設的 no-referrer 會造成「錯誤 153」
app.use(helmet({ contentSecurityPolicy: false, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use('/api/feedback', express.json({ limit: '45mb' }));   // 截圖以 base64 傳送，必須在全域 json 之前
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60e3, max: 100 }));
app.use(['/api/auth/forgot-password', '/api/auth/reset-password'], rateLimit({ windowMs: 15 * 60e3, max: 10 }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/config', (req, res) => res.json({ feedbackUrl: process.env.FEEDBACK_URL || '', mailEnabled: !!process.env.SMTP_HOST }));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/courses', require('./routes/qa'));
app.use('/api', require('./routes/videos'));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));   // 管理員獨立入口   // 前端放 public/
app.use('/api', (req, res) => res.status(404).json({ error: 'NOT_FOUND' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'SERVER_ERROR' }); });

(async () => {
  if (useMongo && process.env.ADMIN_PASSWORD === 'ChangeMe123') { console.error('正式環境請先在環境變數把 ADMIN_PASSWORD 改成自己的強密碼（不能使用範例密碼）'); process.exit(1); }
  if (useMongo) await mongoose.connect(process.env.MONGODB_URI);
  else console.log('使用本機檔案資料庫：data/focusflow.json');
  const { ADMIN_EMAIL: e, ADMIN_PASSWORD: p } = process.env;
  if (e && p && !(await User.findOne({ email: e.toLowerCase() })))
    await User.create({ name: '系統管理員', email: e, passwordHash: await bcrypt.hash(p, 10), role: 'admin', mustChange: p === 'ChangeMe123' });   // 沿用範例密碼時，首次登入強制改密碼
  app.listen(process.env.PORT || 3000, () => console.log('FocusFlow API 已啟動'));
})().catch((e) => { console.error(e); process.exit(1); });
