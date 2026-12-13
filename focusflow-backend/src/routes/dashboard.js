const router = require('express').Router();
const { Course, Enrollment, Video, Question } = require('../models');
const { wrap, auth, roles } = require('../middleware');
router.use(auth);

// FR-19：學生與教師的儀表板資料（管理員用 /api/admin/stats）
router.get('/', roles('student', 'teacher'), wrap(async (req, res) => {
  const u = req.user, week = new Date(Date.now() - 7 * 864e5);
  if (u.role === 'student') {
    const n = (f) => Question.countDocuments({ user: u._id, ...f });
    const [weekQuestions, totalQuestions, answered] = await Promise.all([n({ createdAt: { $gte: week } }), n({}), n({ status: 'answered' })]);
    const recent = await Question.find({ user: u._id }).sort('-createdAt').limit(5);
    const names = Object.fromEntries((await Course.find({ _id: { $in: recent.map((q) => q.course) } })).map((c) => [String(c._id), c.name]));
    return res.json({ weekQuestions, totalQuestions, hitRate: totalQuestions ? Math.round((answered / totalQuestions) * 100) : 0,
      recent: recent.map((q) => ({ question: q.question, status: q.status, createdAt: q.createdAt, courseName: names[String(q.course)] || '（已刪除）' })) });
  }
  const cs = await Course.find({ owner: u._id }), ids = cs.map((c) => c._id);
  const [videos, students, weekQuestions] = await Promise.all([
    Video.countDocuments({ course: { $in: ids } }), Enrollment.countDocuments({ course: { $in: ids }, status: 'active' }), Question.countDocuments({ course: { $in: ids }, createdAt: { $gte: week } })]);
  res.json({ courses: cs.length, published: cs.filter((c) => c.status === 'published').length, videos, students, weekQuestions });
}));
module.exports = router;
