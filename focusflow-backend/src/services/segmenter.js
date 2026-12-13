// 解析逐字稿，支援四種貼法：
//  1) 每行「mm:ss 內容」（或 hh:mm:ss）
//  2) YouTube 轉錄稿：時間單獨一行，內容在下一行
//  3) SRT 字幕（00:00:01,000 --> 00:00:04,000）
//  4) WebVTT 字幕
// 解析後依 220 字 / 45 秒上限切成片段。
const T = String.raw`(?:(\d+):)?(\d+):(\d{2})(?:[.,]\d+)?`;
const CUE = new RegExp(`^\\[?${T}\\]?\\s*-->\\s*${T}`);
const TIME_ONLY = new RegExp(`^\\[?${T}\\]?$`);
const TIME_TEXT = new RegExp(`^\\[?${T}\\]?[\\s\\-–]+(.+)$`);
const sec = (h, m, s) => (+h || 0) * 3600 + +m * 60 + +s;
const CJK = /[\u3000-\u9fff\uff00-\uffef]/;
const join = (a, b) => (!a ? b : CJK.test(a.slice(-1)) || CJK.test(b[0]) ? a + b : a + ' ' + b);

function parseEntries(raw) {
  const lines = String(raw || '').replace(/\r/g, '').split('\n').map((l) => l.trim());
  const out = []; let cur = null;
  const push = () => { if (cur && cur.x) { const last = out[out.length - 1]; if (!last || last.x !== cur.x) out.push(cur); } cur = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if (!l) { if (cur && cur.cue) push(); continue; }
    if (/^(WEBVTT|NOTE|STYLE|Kind:|Language:)/.test(l)) continue;
    if ((m = l.match(CUE))) { push(); cur = { t: sec(m[1], m[2], m[3]), e: sec(m[4], m[5], m[6]), x: '', cue: true }; continue; }
    if (/^\d+$/.test(l)) { const nx = lines.slice(i + 1).find(Boolean); if (nx && CUE.test(nx)) continue; }
    if ((m = l.match(TIME_ONLY))) { push(); cur = { t: sec(m[1], m[2], m[3]), x: '' }; continue; }
    if ((m = l.match(TIME_TEXT))) { push(); cur = { t: sec(m[1], m[2], m[3]), x: m[4].replace(/<[^>]+>/g, '').trim() }; continue; }
    const text = l.replace(/<[^>]+>/g, '').trim();
    if (cur && text) cur.x = join(cur.x, text);        // 內容換行：併入目前這筆
  }
  push();
  return out;
}

function parseTranscript(raw) {
  const L = parseEntries(raw), segs = []; let cur = null;
  L.forEach((l, i) => {
    const end = i + 1 < L.length ? l.t + Math.min(Math.max(L[i + 1].t - l.t, 1), 60) : l.e || l.t + 30;   // 單筆最長 60 秒，避免長時間靜音拉長來源時間
    if (cur && (cur.text.length + l.x.length > 220 || end - cur.start > 45)) { segs.push(cur); cur = null; }
    if (!cur) cur = { start: l.t, end, text: l.x }; else { cur.end = end; cur.text = join(cur.text, l.x); }
  });
  if (cur) segs.push(cur);
  return segs;
}
module.exports = { parseTranscript };
