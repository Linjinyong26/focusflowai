const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User, Course, Enrollment, Video, Segment, Faq } = require('../models');
const { wrap, auth, roles, getCourse } = require('../middleware');
router.use(auth);

router.get('/', wrap(async (req, res) => {             // 依角色列出可見課程（FR-07）
  const u = req.user;
  if (u.role === 'admin') return res.json(await Course.find().sort('-createdAt'));
  if (u.role === 'teacher') return res.json(await Course.find({ owner: u._id }).sort('-createdAt'));
  const ids = (await Enrollment.find({ user: u._id, status: 'active' })).map((e) => e.course);
  res.json(await Course.find({ _id: { $in: ids }, status: 'published' }));
}));

router.post('/', roles('teacher', 'admin'), wrap(async (req, res) => {
  const { name, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'INVALID_INPUT' });
  let owner = req.user._id;
  if (req.user.role === 'admin' && req.body.owner) { const t = await User.findById(req.body.owner).catch(() => null); if (!t || t.role !== 'teacher') return res.status(400).json({ error: 'INVALID_OWNER' }); owner = t._id; }
  res.status(201).json(await Course.create({ name, description, owner }));
}));

router.patch('/:id', roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  ['name', 'description'].forEach((k) => { if (req.body[k] !== undefined) c[k] = req.body[k]; });
  if (['draft', 'published', 'archived'].includes(req.body.status)) c.status = req.body.status;
  if (req.user.role === 'admin' && req.body.owner) { const t = await User.findById(req.body.owner).catch(() => null); if (!t || t.role !== 'teacher') return res.status(400).json({ error: 'INVALID_OWNER' }); c.owner = t._id; }
  await c.save(); res.json(c);
}));

router.delete('/:id/faq', roles('teacher', 'admin'), wrap(async (req, res) => {   // FR-16：手動清除課程 FAQ 快取
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  await Faq.deleteMany({ course: c._id }); res.json({ ok: true });
}));

router.delete('/:id', roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  await Promise.all([Segment.deleteMany({ course: c._id }), Video.deleteMany({ course: c._id }), Faq.deleteMany({ course: c._id }), Enrollment.deleteMany({ course: c._id })]);
  await c.deleteOne(); res.json({ ok: true });
}));

// FR-06：匯入修課名單（單次最多 200 筆；新帳號以學號作為初始密碼；不合格列逐筆回報）
router.post('/:id/enrollments', roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  const out = { enrolled: 0, created: 0, skipped: [] };
  for (const row of (req.body.students || []).slice(0, 200)) {
    const email = String(row.email || '').toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { out.skipped.push({ email, reason: 'EMAIL_INVALID' }); continue; }
    let u = await User.findOne({ email });
    if (!u) {
      if (!row.studentId) { out.skipped.push({ email, reason: 'NO_STUDENT_ID' }); continue; }
      u = await User.create({ name: row.name || email.split('@')[0], email, passwordHash: await bcrypt.hash(String(row.studentId), 10), role: 'student', mustChange: true });
      out.created++;
    }
    if (u.role !== 'student') { out.skipped.push({ email, reason: 'NOT_STUDENT' }); continue; }
    await Enrollment.findOneAndUpdate({ course: c._id, user: u._id }, { status: 'active' }, { upsert: true });
    out.enrolled++;
  }
  res.json(out);
}));
router.get('/:id/enrollments', roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  res.json(await Enrollment.find({ course: c._id }).populate('user', 'name email'));
}));
router.delete('/:id/enrollments/:userId', roles('teacher', 'admin'), wrap(async (req, res) => {  // 撤銷保留歷史
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  await Enrollment.updateOne({ course: c._id, user: req.params.userId }, { status: 'revoked' });
  res.json({ ok: true });
}));
module.exports = router;
