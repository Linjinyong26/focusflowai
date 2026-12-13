const router = require('express').Router();
const { Feedback } = require('../models');
const { wrap, auth } = require('../middleware');
const files = require('../services/files');
router.use(auth);

const CATS = ['login_account', 'course_video', 'ai_qa', 'line_bot', 'shorts', 'ui_operation', 'other'], SEVS = ['blocking', 'partial', 'minor'];

// FR-23：學生與教師提交問題回報（最多 3 張截圖、每張 10 MiB 內）
router.post('/', wrap(async (req, res) => {
  if (req.user.role === 'admin') return res.status(403).json({ error: 'FORBIDDEN' });
  const b = req.body || {}, desc = String(b.description || '').trim();
  if (!CATS.includes(b.category) || !SEVS.includes(b.severity) || !desc || desc.length > 2000) return res.status(400).json({ error: 'INVALID_INPUT' });
  const atts = Array.isArray(b.attachments) ? b.attachments : [];
  if (atts.length > 3) return res.status(400).json({ error: 'TOO_MANY_ATTACHMENTS' });
  const bufs = atts.map((a) => files.decodeImage(a && a.type, a && a.data, 10 * 1024 * 1024));
  if (bufs.some((x) => !x)) return res.status(400).json({ error: 'INVALID_ATTACHMENT' });
  const attachments = await Promise.all(bufs.map(async (buf, i) => ({ name: String(atts[i].name || 'screenshot').slice(0, 100), type: atts[i].type, size: buf.length, file: await files.save('feedback', buf, atts[i].type) })));
  const f = await Feedback.create({ user: req.user._id, role: req.user.role, category: b.category, severity: b.severity, description: desc,
    pageContext: String(b.pageContext || '').slice(0, 200), courseVideoName: String(b.courseVideoName || '').slice(0, 200), attachments });
  res.status(201).json({ id: f._id, status: f.status });
}));
router.get('/mine', wrap(async (req, res) => res.json(await Feedback.find({ user: req.user._id }).sort('-createdAt').limit(50))));
// 附件只有回報者本人或管理員能讀
router.get('/:id/attachments/:n', wrap(async (req, res) => {
  const f = await Feedback.findById(req.params.id).catch(() => null), a = f && f.attachments[+req.params.n];
  if (!f || !a || (req.user.role !== 'admin' && String(f.user) !== String(req.user._id))) return res.status(404).json({ error: 'NOT_FOUND' });
  const buf = await files.read(a.file); if (!buf) return res.status(404).json({ error: 'NOT_FOUND' });
  res.set('Cache-Control', 'private, no-store'); res.type(a.type).send(buf);
}));
module.exports = router;
