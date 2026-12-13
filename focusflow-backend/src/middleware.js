const jwt = require('jsonwebtoken');
const { User, Course, Enrollment } = require('./models');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const auth = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'UNAUTHENTICATED' });
  let p;
  try { p = jwt.verify(h.slice(7), process.env.JWT_SECRET); } catch { return res.status(401).json({ error: 'INVALID_TOKEN' }); }
  const u = await User.findById(p.id);
  if (!u || !u.active) return res.status(401).json({ error: 'ACCOUNT_DISABLED' });
  if (u.pwChangedAt && p.iat * 1000 < u.pwChangedAt.getTime()) return res.status(401).json({ error: 'INVALID_TOKEN' });
  if (u.mustChange && !/^\/api\/auth\/(me|change-password)/.test(req.originalUrl)) return res.status(403).json({ error: 'MUST_CHANGE_PASSWORD' });
  req.user = u; next();
});

const roles = (...r) => (req, res, next) => (r.includes(req.user.role) ? next() : res.status(403).json({ error: 'FORBIDDEN' }));

// 所有授權都在後端判斷：admin 全部；teacher 只能自己的課程；student 需有效修課且課程已發布
async function getCourse(req, courseId, { manage = false } = {}) {
  const c = await Course.findById(courseId).catch(() => null);
  if (!c) return null;
  const u = req.user;
  if (u.role === 'admin') return c;
  if (u.role === 'teacher') return String(c.owner) === String(u._id) ? c : null;
  if (manage || c.status !== 'published') return null;
  const e = await Enrollment.findOne({ course: c._id, user: u._id, status: 'active' });
  return e ? c : null;
}

module.exports = { wrap, auth, roles, getCourse };
