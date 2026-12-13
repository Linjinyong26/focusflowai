const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const hasKey = () => !!process.env.GEMINI_API_KEY;

async function gem(model, method, body) {
  const r = await fetch(`${API}/${model}:${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`GEMINI_${method}_${r.status}`);
  return r.json();
}
async function embed(text) {
  const j = await gem(process.env.GEMINI_EMBED_MODEL || 'gemini-embedding-001', 'embedContent', { content: { parts: [{ text }] }, ...(process.env.EMBED_DIMS ? { outputDimensionality: +process.env.EMBED_DIMS } : {}) });
  return j.embedding.values;
}
async function embedMany(texts) {
  if (!hasKey()) return null;
  const out = []; for (const t of texts) out.push(await embed(t)); return out;
}
function cosine(a, b) {
  let d = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return x && y ? d / Math.sqrt(x * y) : 0;
}
const STOP = /是什麼|什麼是|什麼|請問|如何|怎麼樣|怎麼|有哪些|哪些|是否|嗎|呢|的/g;  // 去掉問句贅詞，避免稀釋比對分數
const grams = (t) => { const c = t.replace(STOP, '').replace(/[\s\p{P}]/gu, ''), g = new Set(); for (let i = 0; i < c.length - 1; i++) g.add(c.slice(i, i + 2)); return g; };
function lexical(q, t) { const a = grams(q), b = grams(t); if (!a.size) return 0; let n = 0; a.forEach((x) => b.has(x) && n++); return n / a.size; }

const textOf = (j) => (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
// 只依提供的片段回答；片段不足時回傳 null
async function generate(question, segs) {
  const ctx = segs.map((s, i) => `[${i + 1}] ${s.text}`).join('\n');
  const prompt = `你是課程助教。只能根據下列課程影片片段，用繁體中文簡潔回答問題。若片段無法回答，只回覆 INSUFFICIENT。\n\n片段：\n${ctx}\n\n問題：${question}`;
  const j = await gem(process.env.GEMINI_MODEL || 'gemini-2.5-flash', 'generateContent', { contents: [{ parts: [{ text: prompt }] }] });
  const t = textOf(j);
  return !t || t.includes('INSUFFICIENT') ? null : t;
}
// 課程影片找不到依據時的「一般知識」回答（需 ALLOW_GENERAL_ANSWER=true，回答會被標示為非教材內容）
async function generalAnswer(question) {
  const prompt = `你是大學課程的學習助教。請用繁體中文簡潔回答下列問題（約 200 字內）。不確定的地方請誠實說明，不要編造。\n\n問題：${question}`;
  const j = await gem(process.env.GEMINI_MODEL || 'gemini-2.5-flash', 'generateContent', { contents: [{ parts: [{ text: prompt }] }] });
  return textOf(j) || null;
}
module.exports = { hasKey, embed, embedMany, cosine, lexical, generate, generalAnswer };
