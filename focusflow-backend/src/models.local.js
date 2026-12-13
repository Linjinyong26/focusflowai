const { model } = require('./localdb');
module.exports = {
  User: model('User', { defaults: { role: 'student', active: true, fails: 0, mustChange: false }, unique: [['email']], normalize: (r) => { if (r.email) r.email = String(r.email).toLowerCase().trim(); } }),
  Course: model('Course', { defaults: { status: 'draft' }, refs: { owner: 'User' } }),
  Enrollment: model('Enrollment', { defaults: { status: 'active' }, unique: [['course', 'user']], refs: { user: 'User', course: 'Course' } }),
  Video: model('Video', { defaults: { status: 'queued' } }),
  Segment: model('Segment', { defaults: { embedding: [] } }),
  Question: model('Question'),
  File: model('File'),
  Faq: model('Faq', { unique: [['course', 'key']] }),
  Notification: model('Notification', { defaults: { read: false, type: 'system', urgent: false } }),
  Feedback: model('Feedback', { defaults: { status: 'pending', note: '', attachments: [] }, refs: { user: 'User' } }),
  UsageLog: model('UsageLog', { refs: { user: 'User' } }),
};
