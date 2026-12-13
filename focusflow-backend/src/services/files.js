// 檔案儲存（頭像、問題回報截圖）：存在 data/uploads/，只透過需要登入的 API 讀取
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'data', 'uploads');
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAGIC = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8, 'image/png': (b) => b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'image/webp': (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' };

// 驗證 base64 圖片：格式、大小、檔頭；失敗回傳 null
function decodeImage(type, data, maxBytes) {
  if (!TYPES[type] || typeof data !== 'string') return null;
  const buf = Buffer.from(data.replace(/^data:[^,]+,/, ''), 'base64');
  if (!buf.length || buf.length > maxBytes || !MAGIC[type](buf)) return null;
  return buf;
}
function save(sub, buf, ext) {
  const dir = path.join(ROOT, sub); fs.mkdirSync(dir, { recursive: true });
  const name = crypto.randomBytes(12).toString('hex') + '.' + ext; fs.writeFileSync(path.join(dir, name), buf);
  return path.join(sub, name);
}
const read = (rel) => { const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) ? fs.readFileSync(f) : null; };
const remove = (rel) => { try { fs.unlinkSync(path.join(ROOT, rel)); } catch {} };
module.exports = { TYPES, decodeImage, save, read, remove };
