const { Notification, Enrollment, User } = require('../models');
// 站內通知：單人、整門課的修課學生、全體啟用中的學生
async function notify(user, { type = 'system', title, body = '', link, urgent = false }) {
  return Notification.create({ user, type, title, body, link, urgent });
}
async function notifyCourseStudents(course, payload) {
  const es = await Enrollment.find({ course, status: 'active' });
  for (const e of es) await notify(e.user, payload);
  return es.length;
}
async function announceAll({ title, body, urgent }) {
  const students = await User.find({ role: 'student', active: true });
  for (const u of students) await notify(u._id, { type: 'announcement', title, body, urgent });
  return students.length;
}
module.exports = { notify, notifyCourseStudents, announceAll };
