// 檔案儲存（頭像、問題回報截圖）：存進資料庫，所以部署在重啟就清空硬碟的主機也不會遺失。
// 只透過需要登入的 API 讀取。舊版存在 data/uploads/ 的檔案（路徑含斜線）仍可讀取。
const fs = require('fs'), path = require('path');
const { File } = require('../models');
const ROOT = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'data', 'uploads');
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAGIC = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8, 'image/png': (b) => b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'image/webp': (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' };
const legacy = (ref) => /[\\/]/.test(ref);

// 驗證 base64 圖片：格式、大小、檔頭；失敗回傳 null
function decodeImage(type, data, maxBytes) {
  if (!TYPES[type] || typeof data !== 'string') return null;
  const buf = Buffer.from(data.replace(/^data:[^,]+,/, ''), 'base64');
  if (!buf.length || buf.length > maxBytes || !MAGIC[type](buf)) return null;
  return buf;
}
async function save(kind, buf, type) { const f = await File.create({ kind, type, size: buf.length, data: buf.toString('base64') }); return String(f._id); }
async function read(ref) {
  if (!ref) return null;
  if (legacy(ref)) { const f = path.join(ROOT, ref); return f.startsWith(ROOT) && fs.existsSync(f) ? fs.readFileSync(f) : null; }
  const f = await File.findById(ref).catch(() => null);
  return f ? Buffer.from(f.data, 'base64') : null;
}
async function remove(ref) {
  if (!ref) return;
  if (legacy(ref)) { try { fs.unlinkSync(path.join(ROOT, ref)); } catch {} return; }
  const f = await File.findById(ref).catch(() => null); if (f) await f.deleteOne();
}
module.exports = { TYPES, decodeImage, save, read, remove };
