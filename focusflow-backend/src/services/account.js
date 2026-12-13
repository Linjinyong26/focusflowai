const crypto = require('crypto'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, mustChange: !!u.mustChange, hasAvatar: !!u.avatarFile });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// 密碼規則：至少 8 碼，且同時含英文字母與數字
const validPw = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
const validEmail = (e) => /^\S+@\S+\.\S+$/.test(e || '');
// 設定新密碼：清除鎖定與驗證碼，並讓舊登入憑證全部失效
async function setPassword(u, pw, mustChange = false) {
  u.passwordHash = await bcrypt.hash(pw, 10);
  u.pwChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  u.mustChange = mustChange;
  u.fails = 0; u.firstFailAt = null; u.lockedUntil = null; u.resetCodeHash = undefined; u.resetExpires = undefined; u.resetAttempts = 0;
  await u.save();
}
module.exports = { sign, pub, sha, same, validPw, validEmail, setPassword };
