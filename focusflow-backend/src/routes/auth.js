const router = require('express').Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { wrap, auth } = require('../middleware');
const { sendMail } = require('../services/mail');
const files = require('../services/files');
const { logEvent } = require('../services/usage');
const { sign, pub, sha, same, validPw, validEmail, setPassword } = require('../services/account');

const MAX_FAILS = 5, WINDOW = 15 * 60e3;

router.post('/register', wrap(async (req, res) => {   // FR-01：只開放學生自助註冊
  const { name, email, password } = req.body || {};
  if (!String(name || '').trim() || !validEmail(email)) return res.status(400).json({ error: 'INVALID_INPUT' });
  if (!validPw(password)) return res.status(400).json({ error: 'WEAK_PASSWORD' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ error: 'EMAIL_EXISTS' });
  const u = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 10), role: 'student' });
  logEvent('login', u._id);
  res.status(201).json({ token: sign(u), user: pub(u) });
}));

// FR-02、FR-04：一般入口（學生／教師）與管理員入口分流；失敗鎖定與剩餘次數
const login = (entry) => wrap(async (req, res) => {
  const { email, password, role } = req.body || {};
  const u = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!u) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  const now = Date.now();
  if (u.lockedUntil && u.lockedUntil > now) return res.status(423).json({ error: 'LOCKED', until: u.lockedUntil });
  if (!u.active) return res.status(403).json({ error: 'ACCOUNT_DISABLED' });
  if (!(await bcrypt.compare(String(password || ''), u.passwordHash))) {
    u.fails = !u.firstFailAt || now - u.firstFailAt > WINDOW ? 1 : u.fails + 1;
    if (u.fails === 1) u.firstFailAt = new Date(now);
    let left = MAX_FAILS - u.fails;
    if (u.fails >= MAX_FAILS) { u.lockedUntil = new Date(now + WINDOW); u.fails = 0; u.firstFailAt = null; left = 0; }
    await u.save();
    return res.status(401).json({ error: 'INVALID_CREDENTIALS', attemptsLeft: left });
  }
  if (entry === 'admin' && u.role !== 'admin') return res.status(403).json({ error: 'ADMIN_ONLY' });
  if (entry !== 'admin' && u.role === 'admin') return res.status(403).json({ error: 'USE_ADMIN_ENTRY' });
  if (entry !== 'admin' && role && role !== u.role) return res.status(403).json({ error: 'ROLE_MISMATCH' });
  u.fails = 0; u.firstFailAt = null; u.lockedUntil = null; await u.save();
  logEvent('login', u._id);
  res.json({ token: sign(u), user: pub(u) });
});
router.post('/login', login('user'));
router.post('/admin-login', login('admin'));

router.get('/me', auth, (req, res) => res.json({ user: pub(req.user) }));

// FR-03：修改姓名、Email（變更 Email 須輸入目前密碼）
router.patch('/me', auth, wrap(async (req, res) => {
  const u = req.user, { name, email, currentPassword } = req.body || {};
  if (name !== undefined) { const n = String(name).trim(); if (!n || n.length > 50) return res.status(400).json({ error: 'INVALID_INPUT' }); u.name = n; }
  if (email !== undefined && String(email).toLowerCase().trim() !== u.email) {
    if (!validEmail(email)) return res.status(400).json({ error: 'INVALID_INPUT' });
    if (!(await bcrypt.compare(String(currentPassword || ''), u.passwordHash))) return res.status(401).json({ error: 'WRONG_PASSWORD' });
    if (await User.findOne({ email: String(email).toLowerCase().trim() })) return res.status(409).json({ error: 'EMAIL_EXISTS' });
    u.email = String(email).toLowerCase().trim();
  }
  await u.save(); res.json({ user: pub(u) });
}));

router.post('/change-password', auth, wrap(async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!(await bcrypt.compare(String(oldPassword || ''), req.user.passwordHash))) return res.status(401).json({ error: 'WRONG_PASSWORD' });
  if (!validPw(newPassword)) return res.status(400).json({ error: 'WEAK_PASSWORD' });
  if (newPassword === oldPassword) return res.status(400).json({ error: 'SAME_PASSWORD' });
  await setPassword(req.user, newPassword);
  res.json({ token: sign(req.user), user: pub(req.user) });   // 其他裝置的舊憑證失效，本機換發新憑證
}));

// 頭像：JPEG / PNG / WebP、1 MiB 以內，只有本人（登入後）讀得到
router.put('/me/avatar', auth, wrap(async (req, res) => {
  const { type, data } = req.body || {}, buf = files.decodeImage(type, data, 1024 * 1024);
  if (!buf) return res.status(400).json({ error: 'INVALID_IMAGE' });
  if (req.user.avatarFile) files.remove(req.user.avatarFile);
  req.user.avatarFile = files.save('avatars', buf, files.TYPES[type]); req.user.avatarType = type; await req.user.save();
  res.json({ user: pub(req.user) });
}));
router.get('/me/avatar', auth, wrap(async (req, res) => {
  const buf = req.user.avatarFile && files.read(req.user.avatarFile);
  if (!buf) return res.status(404).json({ error: 'NOT_FOUND' });
  res.set('Cache-Control', 'private, no-store'); res.type(req.user.avatarType).send(buf);
}));

// 忘記密碼：寄 6 位數驗證碼（10 分鐘有效、錯誤 5 次失效、同一 Email 重寄間隔 1 分鐘）
// 不論 Email 是否註冊都回同樣結果，避免被用來探測帳號
const lastSent = new Map();
router.post('/forgot-password', wrap(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  if (!validEmail(email)) return res.status(400).json({ error: 'INVALID_INPUT' });
  const now = Date.now();
  if (now - (lastSent.get(email) || 0) < 60e3) return res.status(429).json({ error: 'TOO_SOON' });
  if (lastSent.size > 5000) lastSent.clear();
  lastSent.set(email, now);
  const u = await User.findOne({ email });
  if (u && u.active) {
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    u.resetCodeHash = sha(u._id + ':' + code); u.resetExpires = new Date(now + 10 * 60e3); u.resetAttempts = 0; await u.save();
    sendMail(u.email, 'FocusFlow 密碼重設驗證碼', `${u.name} 您好，\n\n您的密碼重設驗證碼是：${code}\n\n驗證碼 10 分鐘內有效。若不是您本人申請，請忽略此信，密碼不會被更改。`)
      .catch((e) => console.error('寄信失敗：', e.message));
  }
  res.json({ ok: true, mailEnabled: !!process.env.SMTP_HOST });
}));

router.post('/reset-password', wrap(async (req, res) => {
  const { code, newPassword } = req.body || {}, email = String(req.body.email || '').toLowerCase().trim();
  if (!validPw(newPassword)) return res.status(400).json({ error: 'WEAK_PASSWORD' });
  const u = await User.findOne({ email });
  if (!u || !u.resetCodeHash || !u.resetExpires || u.resetExpires < new Date()) return res.status(400).json({ error: 'INVALID_OR_EXPIRED_CODE' });
  if (!same(sha(u._id + ':' + String(code || '').trim()), u.resetCodeHash)) {
    u.resetAttempts = (u.resetAttempts || 0) + 1;
    if (u.resetAttempts >= 5) { u.resetCodeHash = undefined; u.resetExpires = undefined; }
    await u.save();
    return res.status(400).json({ error: 'INVALID_OR_EXPIRED_CODE' });
  }
  await setPassword(u, newPassword);
  res.json({ ok: true });
}));
module.exports = router;
