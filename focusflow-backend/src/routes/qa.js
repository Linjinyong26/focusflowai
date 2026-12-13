const router = require('express').Router();
const { Video, Segment, Question, Faq } = require('../models');
const { wrap, auth, getCourse } = require('../middleware');
const ai = require('../services/ai');
const { logEvent } = require('../services/usage');
router.use(auth);

const LIMIT = () => +process.env.DAILY_LIMIT || 5, MAXLEN = 50;
const link = (url, t) => (/youtu/.test(url || '') ? `${url}${url.includes('?') ? '&' : '?'}t=${Math.floor(t)}` : null);
const REFUSE = '資料不足以回答：課程影片中找不到相關內容。';

router.post('/:id/ask', wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id);
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  const q = String(req.body.question || '').trim();
  if (!q) return res.status(400).json({ error: 'EMPTY_QUESTION' });
  if (q.length > MAXLEN) return res.status(400).json({ error: 'QUESTION_TOO_LONG', max: MAXLEN });

  const isStudent = req.user.role === 'student';
  const dl = req.user.dailyLimit == null ? LIMIT() : req.user.dailyLimit;   // 管理員可為個別學生設定；-1 = 不限次數
  const limited = isStudent && dl >= 0;
  let used = 0;
  if (limited) {                                        // 每日提問上限（跨課程合併計算）
    const d = new Date(); d.setHours(0, 0, 0, 0);
    used = await Question.countDocuments({ user: req.user._id, createdAt: { $gte: d } });
    if (used >= dl) return res.status(429).json({ error: 'DAILY_LIMIT', limit: dl });
  }
  const done = async (status, answer, sources, cached) => {
    await Question.create({ user: req.user._id, course: c._id, question: q, status, answer, sources, cached: !!cached });
    logEvent('question', req.user._id, c._id);
    res.json({ status, answer, sources, cached: !!cached, remaining: limited ? dl - used - 1 : null });
  };
  // 課程裡找不到依據：預設拒答；開啟 ALLOW_GENERAL_ANSWER 時改用 AI 一般知識回答（標示為非教材，不進 FAQ 快取）
  const noEvidence = async () => {
    if (process.env.ALLOW_GENERAL_ANSWER === 'true' && ai.hasKey()) {
      const a = await ai.generalAnswer(q).catch(() => null);
      if (a) return done('general', a, []);
    }
    return done('refused', REFUSE, []);
  };

  const key = q.toLowerCase().replace(/[\s\p{P}]/gu, '');   // FAQ 快取
  const faq = req.body.history ? null : await Faq.findOne({ course: c._id, key });
  if (faq) return done('answered', faq.answer, faq.sources, true);

  const segs = await Segment.find({ course: c._id }).lean();
  const embSegs = ai.hasKey() ? segs.filter((s) => s.embedding && s.embedding.length) : [];
  const useEmb = embSegs.length > 0, pool = useEmb ? embSegs : segs;   // 不混用兩種分數
  if (!pool.length) return noEvidence();

  const qv = useEmb ? await ai.embed(q).catch(() => null) : null;
  if (useEmb && !qv) return res.status(503).json({ error: 'AI_UNAVAILABLE' });   // 不扣提問次數
  const th = useEmb ? +process.env.SIM_THRESHOLD || 0.6 : 0.34;
  const scored = pool.map((s) => ({ s, sc: useEmb ? ai.cosine(qv, s.embedding) : ai.lexical(q, s.text) })).sort((a, b) => b.sc - a.sc);
  if (process.env.DEBUG_QA) console.log(`[QA] "${q}" 門檻 ${th} 前3名分數：`, scored.slice(0, 3).map((h) => h.sc.toFixed(3)).join(', '));
  const top = scored.filter((h) => h.sc >= th).slice(0, 3);
  if (!top.length) return noEvidence();

  let answer = top[0].s.text;
  if (ai.hasKey()) {
    answer = await ai.generate(q, top.map((h) => h.s)).catch(() => top[0].s.text);
    if (answer === null) return noEvidence();
  }
  const vids = Object.fromEntries((await Video.find({ _id: { $in: top.map((h) => h.s.video) } })).map((v) => [String(v._id), v]));
  const sources = top.map((h) => { const v = vids[String(h.s.video)] || {}; return { video: h.s.video, title: v.title, start: h.s.start, end: h.s.end, text: h.s.text, link: link(v.youtubeUrl, h.s.start) }; });
  await Faq.updateOne({ course: c._id, key }, { answer, sources }, { upsert: true });
  return done('answered', answer, sources);
}));

// 學生看自己的提問；教師 / 管理員看課程所有提問，用來判斷哪段教材說明不夠清楚
router.get('/:id/questions', wrap(async (req, res) => {
  const c = await getCourse(req, req.params.id);
  if (!c) return res.status(403).json({ error: 'NO_ACCESS' });
  const f = { course: c._id }; if (req.user.role === 'student') f.user = req.user._id;
  res.json(await Question.find(f).sort('-createdAt').limit(100));
}));
module.exports = router;
