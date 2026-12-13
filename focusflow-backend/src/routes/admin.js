const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User, Course, Enrollment, Video, Segment, Question, Feedback, UsageLog } = require('../models');
const { wrap, auth, roles } = require('../middleware');
const { pub, validPw, validEmail, setPassword } = require('../services/account');
const { announceAll } = require('../services/notify');
const ai = require('../services/ai');
router.use(auth, roles('admin'));

const esc = (q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bad = (res, error = 'INVALID_INPUT') => res.status(400).json({ error });

// ---- 使用者管理（FR-19）
router.get('/users', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim(), f = {};
  if (q) f.$or = [{ name: new RegExp(esc(q), 'i') }, { email: new RegExp(esc(q), 'i') }];
  if (['student', 'teacher', 'admin'].includes(req.query.role)) f.role = req.query.role;
  const us = await User.find(f).select('name email role active dailyLimit createdAt').sort('-createdAt').limit(200).lean();
  for (const u of us) { u.courses = await Enrollment.countDocuments({ user: u._id, status: 'active' }); u.questions = await Question.countDocuments({ user: u._id }); }
  res.json(us);
}));
router.post('/users', wrap(async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!String(name || '').trim() || !validEmail(email) || !['student', 'teacher', 'admin'].includes(role)) return bad(res);
  if (!validPw(password)) return bad(res, 'WEAK_PASSWORD');
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ error: 'EMAIL_EXISTS' });
  res.status(201).json({ user: pub(await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 10), role, mustChange: true })) });
}));
router.patch('/users/:id', wrap(async (req, res) => {
  const u = await User.findById(req.params.id).catch(() => null), b = req.body || {};
  if (!u) return res.status(404).json({ error: 'NOT_FOUND' });
  if (String(u._id) === String(req.user._id) && (b.active === false || (b.role && b.role !== 'admin'))) return bad(res, 'CANNOT_CHANGE_SELF');
  if (b.name !== undefined) { if (!String(b.name).trim()) return bad(res); u.name = String(b.name).trim(); }
  if (b.role !== undefined) { if (!['student', 'teacher', 'admin'].includes(b.role)) return bad(res); u.role = b.role; }
  if (b.active !== undefined) u.active = !!b.active;
  if ('dailyLimit' in b) {                    // null = 跟隨全站預設；-1 = 不限次數；正整數 = 自訂次數（僅學生）
    const v = b.dailyLimit;
    if (v === null) u.dailyLimit = undefined; else if (Number.isInteger(v) && (v === -1 || v >= 1)) u.dailyLimit = v; else return bad(res);
  }
  await u.save(); res.json({ user: { ...pub(u), active: u.active, dailyLimit: u.dailyLimit } });
}));
router.post('/users/:id/reset-password', wrap(async (req, res) => {   // 設臨時密碼，對方下次登入須先改密碼
  const u = await User.findById(req.params.id).catch(() => null);
  if (!u) return res.status(404).json({ error: 'NOT_FOUND' });
  if (!validPw(req.body.newPassword)) return bad(res, 'WEAK_PASSWORD');
  await setPassword(u, req.body.newPassword, true); res.json({ ok: true });
}));

// ---- 總覽與使用統計
router.get('/stats', wrap(async (req, res) => {
  const n = (m, f) => m.countDocuments(f);
  const [students, teachers, admins, courses, videos, segments, questions, refused, general, openFeedback] = await Promise.all([
    n(User, { role: 'student' }), n(User, { role: 'teacher' }), n(User, { role: 'admin' }), n(Course), n(Video), n(Segment), n(Question),
    n(Question, { status: 'refused' }), n(Question, { status: 'general' }), n(Feedback, { status: 'pending' })]);
  const st = (ok) => (ok ? 'ok' : 'not_configured');
  res.json({ users: students + teachers + admins, students, teachers, admins, courses, videos, segments, questions, refused, general, openFeedback,
    services: { database: 'ok', ai: st(ai.hasKey()), line: st(process.env.LINE_CHANNEL_SECRET), pipeline: st(process.env.PIPELINE_SECRET), youtube: st(process.env.YOUTUBE_CLIENT_ID) } });
}));
router.get('/usage', wrap(async (req, res) => {
  const d = new Date(); const from = new Date(d.getFullYear(), d.getMonth(), 1), month = {};
  for (const t of ['login', 'video_open', 'question', 'short_view']) month[t] = await UsageLog.countDocuments({ type: t, createdAt: { $gte: from } });
  const recent = await UsageLog.find().sort('-createdAt').limit(50).populate('user', 'name email');
  const cs = Object.fromEntries((await Course.find({ _id: { $in: recent.map((r) => r.course).filter(Boolean) } })).map((c) => [String(c._id), c.name]));
  res.json({ month, recent: recent.map((r) => ({ type: r.type, user: r.user, course: r.course ? cs[String(r.course)] || '（已刪除）' : null, at: r.createdAt })) });
}));

// ---- 課程、影片總覽
router.get('/courses', wrap(async (req, res) => {
  const cs = await Course.find().sort('-createdAt').populate('owner', 'name email').lean();
  const out = [];
  for (const c of cs) out.push({ ...c, students: await Enrollment.countDocuments({ course: c._id, status: 'active' }), videos: await Video.countDocuments({ course: c._id }) });
  res.json(out);
}));
router.get('/videos', wrap(async (req, res) => {
  const vs = await Video.find().select('-transcript').sort('-createdAt').limit(300).lean(), out = [];
  for (const v of vs) { const c = await Course.findById(v.course).populate('owner', 'name').lean(); out.push({ ...v, course: c ? { _id: c._id, name: c.name } : null, teacher: c && c.owner ? c.owner.name : null, segments: await Segment.countDocuments({ video: v._id }) }); }
  res.json(out);
}));

// ---- 系統公告（送給所有啟用中的學生）
router.post('/announcements', wrap(async (req, res) => {
  const title = String((req.body || {}).title || '').trim(), body = String((req.body || {}).body || '').trim();
  if (!title || !body || title.length > 100 || body.length > 1000) return bad(res);
  res.json({ delivered: await announceAll({ title, body, urgent: !!req.body.urgent }) });
}));

// ---- 問題回報處理
router.get('/feedback', wrap(async (req, res) => {
  const f = {}; ['category', 'severity', 'status'].forEach((k) => { if (req.query[k]) f[k] = String(req.query[k]); });
  res.json(await Feedback.find(f).sort('-createdAt').limit(200).populate('user', 'name email'));
}));
router.patch('/feedback/:id', wrap(async (req, res) => {
  const f = await Feedback.findById(req.params.id).catch(() => null), b = req.body || {};
  if (!f) return res.status(404).json({ error: 'NOT_FOUND' });
  if (b.status !== undefined) { if (!['pending', 'processing', 'resolved', 'closed'].includes(b.status)) return bad(res); f.status = b.status; }
  if (b.note !== undefined) f.note = String(b.note).slice(0, 1000);
  await f.save(); res.json(f);
}));
module.exports = router;
