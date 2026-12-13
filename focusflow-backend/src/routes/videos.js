const router = require('express').Router();
const { Video, Segment, Faq, Course } = require('../models');
const { notifyCourseStudents } = require('../services/notify');
const { wrap, auth, roles, getCourse } = require('../middleware');
const { parseTranscript } = require('../services/segmenter');
const { embedMany } = require('../services/ai');

// 影片處理狀態機：queued → processing → completed | failed（只有 failed 可重試）
async function ingest(video, segs, { notifyDone = true } = {}) {
  video.status = 'processing'; await video.save();
  try {
    if (!segs.length) throw new Error('NO_SEGMENTS');
    const embs = await embedMany(segs.map((s) => s.text));
    await Segment.deleteMany({ video: video._id });
    await Segment.insertMany(segs.map((s, i) => ({ video: video._id, course: video.course, start: s.start, end: s.end, text: s.text, embedding: embs ? embs[i] : [] })));
    video.status = 'completed'; video.error = undefined;
    await Faq.deleteMany({ course: video.course });     // 影片變動時清除 FAQ 快取（FR-16）
  } catch (e) { video.status = 'failed'; video.error = String(e.message).slice(0, 200); }
  await video.save();
  if (video.status === 'completed' && notifyDone) {       // FR-10：處理完成時通知修課學生（課程已發布才通知）
    const c = await Course.findById(video.course);
    if (c && c.status === 'published') await notifyCourseStudents(c._id, { type: 'video_ready', title: '新影片已可提問', body: `「${video.title}」已處理完成，可以開始提問`, link: { kind: 'course', id: String(c._id) } }).catch(() => {});
  }
}

router.get('/courses/:id/videos', auth, wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id);
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  const q = { course: c._id }; if (req.user.role === 'student') q.status = 'completed';
  res.json(await Video.find(q).select('-transcript').sort('createdAt'));
}));

router.post('/courses/:id/videos', auth, roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  const { title, youtubeUrl, transcript } = req.body || {};
  if (!title || !transcript) return res.status(400).json({ error: 'INVALID_INPUT' });
  if (youtubeUrl && await Video.findOne({ course: c._id, youtubeUrl })) return res.status(409).json({ error: 'DUPLICATE_VIDEO' });
  const segs = parseTranscript(transcript);
  if (!segs.length) return res.status(400).json({ error: 'NO_SEGMENTS' });   // 看不到時間碼就直接告知，不建立失敗影片
  const v = await Video.create({ course: c._id, title, youtubeUrl, transcript });
  ingest(v, segs);                // 背景處理，不阻塞回應
  res.status(202).json(v);
}));

// 更換 AI 設定（例如剛填入 Gemini 金鑰）後，重新為課程內所有影片建立索引
router.post('/courses/:id/reindex', auth, roles('teacher', 'admin'), wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id, { manage: true });
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  let n = 0;
  for (const v of await Video.find({ course: c._id })) if (v.transcript) { n++; ingest(v, parseTranscript(v.transcript), { notifyDone: false }); }
  res.status(202).json({ reindexing: n });
}));

router.post('/videos/:vid/retry', auth, roles('teacher', 'admin'), wrap(async (req, res) => {
  const v = await Video.findById(req.params.vid).catch(() => null);
  if (!v || !(await getCourse(req, v.course, { manage: true }))) return res.status(403).json({ error: 'NO_ACCESS' });
  if (v.status !== 'failed') return res.status(409).json({ error: 'NOT_FAILED' });
  ingest(v, parseTranscript(v.transcript)); res.status(202).json(v);
}));

router.delete('/videos/:vid', auth, roles('teacher', 'admin'), wrap(async (req, res) => {
  const v = await Video.findById(req.params.vid).catch(() => null);
  if (!v || !(await getCourse(req, v.course, { manage: true }))) return res.status(403).json({ error: 'NO_ACCESS' });
  await Promise.all([Segment.deleteMany({ video: v._id }), Faq.deleteMany({ course: v.course })]);
  await v.deleteOne(); res.json({ ok: true });
}));

// 給外部 Whisper AI Pipeline 回報用：以共享密鑰驗證，重複回報不覆蓋已完成結果（冪等）
router.post('/pipeline/videos/:vid/segments', wrap(async (req, res) => {
  if (!process.env.PIPELINE_SECRET || req.headers['x-pipeline-secret'] !== process.env.PIPELINE_SECRET) return res.status(401).json({ error: 'BAD_SECRET' });
  const v = await Video.findById(req.params.vid).catch(() => null);
  if (!v) return res.status(404).json({ error: 'NOT_FOUND' });
  if (v.status === 'completed') return res.json({ ok: true, duplicate: true });
  const segs = (req.body.segments || []).filter((s) => s.text).map((s) => ({ start: +s.start || 0, end: +s.end || 0, text: String(s.text) }));
  await ingest(v, segs); res.json({ ok: v.status === 'completed', status: v.status });
}));
module.exports = router;
