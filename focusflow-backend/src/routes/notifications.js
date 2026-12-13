const router = require('express').Router();
const { Notification } = require('../models');
const { wrap, auth } = require('../middleware');
router.use(auth);

// FR-18：通知列表（以時間游標載入更多）、未讀數、標記已讀
router.get('/', wrap(async (req, res) => {
  const limit = Math.min(+req.query.limit || 20, 50), f = { user: req.user._id };
  if (req.query.before) { const d = new Date(req.query.before); if (!isNaN(d)) f.createdAt = { $lt: d }; }
  const rows = await Notification.find(f).sort('-createdAt').limit(limit + 1);
  const more = rows.length > limit, items = rows.slice(0, limit);
  res.json({ items, unread: await Notification.countDocuments({ user: req.user._id, read: false }), nextCursor: more ? items[items.length - 1].createdAt : null });
}));
router.post('/read-all', wrap(async (req, res) => { await Notification.updateMany({ user: req.user._id, read: false }, { read: true }); res.json({ ok: true }); }));
router.post('/:id/read', wrap(async (req, res) => {
  const n = await Notification.findOne({ _id: req.params.id, user: req.user._id }).catch(() => null);
  if (!n) return res.status(404).json({ error: 'NOT_FOUND' });
  n.read = true; await n.save(); res.json({ ok: true });
}));
module.exports = router;
