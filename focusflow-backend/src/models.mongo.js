const mongoose = require('mongoose');
const { Schema } = mongoose;
const oid = (ref) => ({ type: Schema.Types.ObjectId, ref, required: true });

const User = mongoose.model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  active: { type: Boolean, default: true },
  fails: { type: Number, default: 0 }, firstFailAt: Date, lockedUntil: Date,
  mustChange: { type: Boolean, default: false }, pwChangedAt: Date,
  resetCodeHash: String, resetExpires: Date, resetAttempts: { type: Number, default: 0 }, avatarType: String, avatarFile: String, dailyLimit: Number,
}, { timestamps: true }));

const Course = mongoose.model('Course', new Schema({
  name: { type: String, required: true }, description: String,
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  owner: oid('User'),
}, { timestamps: true }));

const Enrollment = mongoose.model('Enrollment', new Schema({
  course: oid('Course'), user: oid('User'),
  status: { type: String, enum: ['active', 'revoked'], default: 'active' },
}, { timestamps: true }).index({ course: 1, user: 1 }, { unique: true }));

const Video = mongoose.model('Video', new Schema({
  course: oid('Course'), title: { type: String, required: true }, youtubeUrl: String, transcript: String,
  status: { type: String, enum: ['queued', 'processing', 'completed', 'failed'], default: 'queued' },
  error: String,
}, { timestamps: true }));

const Segment = mongoose.model('Segment', new Schema({
  video: oid('Video'), course: oid('Course'), start: Number, end: Number, text: String, embedding: [Number],
}).index({ course: 1 }));

const Question = mongoose.model('Question', new Schema({
  user: oid('User'), course: oid('Course'), question: String,
  status: { type: String, enum: ['answered', 'refused', 'general'] }, answer: String, cached: Boolean,
  sources: [{ video: Schema.Types.ObjectId, title: String, start: Number, end: Number, text: String, link: String }],
}, { timestamps: true }).index({ user: 1, createdAt: -1 }));

const Faq = mongoose.model('Faq', new Schema({
  course: oid('Course'), key: String, answer: String, sources: Array,
}).index({ course: 1, key: 1 }, { unique: true }));

const Notification = mongoose.model('Notification', new Schema({
  user: oid('User'), type: { type: String, default: 'system' }, title: String, body: String, urgent: { type: Boolean, default: false },
  link: { kind: String, id: String }, read: { type: Boolean, default: false },
}, { timestamps: true }).index({ user: 1, createdAt: -1 }));

const Feedback = mongoose.model('Feedback', new Schema({
  user: oid('User'), role: String,
  category: { type: String, enum: ['login_account', 'course_video', 'ai_qa', 'line_bot', 'shorts', 'ui_operation', 'other'], required: true },
  severity: { type: String, enum: ['blocking', 'partial', 'minor'], required: true },
  description: { type: String, required: true, maxlength: 2000 }, pageContext: String, courseVideoName: String,
  attachments: [{ _id: false, name: String, type: String, size: Number, file: String }],
  status: { type: String, enum: ['pending', 'processing', 'resolved', 'closed'], default: 'pending' }, note: { type: String, default: '' },
}, { timestamps: true }));

const File = mongoose.model('File', new Schema({ kind: String, type: String, size: Number, data: String }, { timestamps: true }));   // 頭像與回報截圖（base64），避免依賴主機硬碟

const UsageLog = mongoose.model('UsageLog', new Schema({ type: String, user: { type: Schema.Types.ObjectId, ref: 'User' }, course: Schema.Types.ObjectId }, { timestamps: true }).index({ type: 1, createdAt: -1 }));

module.exports = { User, Course, Enrollment, Video, Segment, Question, Faq, Notification, Feedback, UsageLog, File };
