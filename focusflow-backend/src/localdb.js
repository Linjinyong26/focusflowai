// 本機檔案資料庫：不需要安裝 MongoDB。資料存在 data/focusflow.json（記憶體運作，變更後自動存檔）。
// 只實作本專案用到的 mongoose 語法子集；適合單機測試與小規模使用。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'focusflow.json');
const DATE_KEYS = ['createdAt', 'updatedAt', 'lockedUntil', 'firstFailAt', 'pwChangedAt', 'resetExpires', 'resetSentAt'];
const db = {};

try {
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const [n, rows] of Object.entries(raw)) db[n] = new Map(rows.map((r) => { DATE_KEYS.forEach((k) => { if (r[k]) r[k] = new Date(r[k]); }); return [r._id, r]; }));
} catch (e) { if (e.code !== 'ENOENT') throw new Error('資料檔讀取失敗（' + FILE + '）：' + e.message); }

let timer = null;
function flush() {
  clearTimeout(timer); timer = null;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const out = {}; for (const [n, m] of Object.entries(db)) out[n] = [...m.values()];
  const data = JSON.stringify(out), tmp = FILE + '.tmp';
  try { fs.writeFileSync(tmp, data); fs.renameSync(tmp, FILE); } catch { fs.writeFileSync(FILE, data); }
}
const dirty = () => { if (!timer) timer = setTimeout(flush, 300); };
process.on('exit', () => { if (timer) flush(); });
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => process.exit(0)));

const norm = (v) => (v instanceof Date ? v.getTime() : v);
function test(val, cond) {
  if (cond instanceof RegExp) return typeof val === 'string' && cond.test(val);
  if (cond && typeof cond === 'object' && !(cond instanceof Date) && !Array.isArray(cond)) {
    return Object.entries(cond).every(([op, x]) => {
      const a = norm(val), b = Array.isArray(x) ? x.map(norm) : norm(x);
      switch (op) {
        case '$in': return b.some((y) => String(y) === String(a));
        case '$gt': return a > b; case '$gte': return a >= b; case '$lt': return a < b; case '$lte': return a <= b;
        case '$ne': return String(a) !== String(b);
        default: throw new Error('不支援的查詢運算子 ' + op);
      }
    });
  }
  const a = norm(val), b = norm(cond);
  return a === b || (a != null && b != null && String(a) === String(b));
}
const matches = (doc, f = {}) => Object.entries(f).every(([k, c]) => (k === '$or' ? c.some((s) => matches(doc, s)) : test(doc[k], c)));
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

function model(name, { defaults = {}, refs = {}, unique = [], normalize = () => {} } = {}) {
  const col = () => db[name] || (db[name] = new Map());
  const all = () => [...col().values()];
  const checkUnique = (row) => unique.forEach((keys) => {
    if (all().some((o) => o._id !== row._id && keys.every((k) => String(o[k]) === String(row[k])))) throw new Error('E11000 duplicate key: ' + keys.join(','));
  });

  class Doc {
    constructor(d) { Object.assign(this, d); Object.defineProperty(this, '__orig', { value: { ...d }, writable: true, enumerable: false }); }
    // 與 mongoose 相同：只寫入「有變動的欄位」，避免同時進行的請求互相覆蓋
    async save() {
      const row = { ...(col().get(this._id) || this) }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      for (const k of new Set([...Object.keys(this), ...Object.keys(this.__orig)])) {
        if (k === '_id') continue;
        if (this[k] === undefined) { if (k in this.__orig) delete row[k]; } else if (!(k in this.__orig) || !same(this[k], this.__orig[k])) row[k] = this[k];
      }
      row.updatedAt = new Date(); normalize(row); checkUnique(row);
      col().set(row._id, row); Object.keys(this).forEach((k) => { if (this[k] === undefined) delete this[k]; });
      this.updatedAt = row.updatedAt; this.__orig = { ...this }; dirty(); return this;
    }
    async deleteOne() { col().delete(this._id); dirty(); }
  }

  class Query {
    constructor(run, one = false) { this._run = run; this._one = one; }
    select(s) { this._sel = s; return this; }
    sort(s) { this._sort = s; return this; }
    limit(n) { this._lim = n; return this; }
    populate(p, f) { this._pop = [p, f]; return this; }
    lean() { this._lean = true; return this; }
    async exec() {
      let rows = this._run();
      if (this._sort) { const d = this._sort[0] === '-' ? -1 : 1, k = this._sort.replace(/^-/, ''); rows = [...rows].sort((a, b) => { const x = norm(a[k]), y = norm(b[k]); return (x > y ? 1 : x < y ? -1 : 0) * d; }); }
      if (this._one) rows = rows.slice(0, 1);
      if (this._lim != null) rows = rows.slice(0, this._lim);
      let out = rows.map((r) => ({ ...r }));
      if (this._pop) {
        const [p, f] = this._pop, keep = f ? f.split(/\s+/) : null;
        out = out.map((r) => { const t = db[refs[p]] && db[refs[p]].get(r[p]); if (!t) return { ...r, [p]: null };
          return { ...r, [p]: keep ? Object.fromEntries([['_id', t._id], ...keep.map((k) => [k, t[k]])]) : { ...t } }; });
      }
      if (this._sel) {
        const f = this._sel.split(/\s+/).filter(Boolean);
        out = f[0].startsWith('-') ? out.map((r) => { const o = { ...r }; f.forEach((k) => delete o[k.slice(1)]); return o; })
          : out.map((r) => Object.fromEntries([['_id', r._id], ...f.filter((k) => k in r).map((k) => [k, r[k]])]));
      }
      const plain = this._lean || this._sel || this._pop;
      if (!plain) out = out.map((r) => new Doc(r));
      return this._one ? out[0] || null : out;
    }
    then(a, b) { return this.exec().then(a, b); }
    catch(f) { return this.exec().catch(f); }
  }

  const M = {
    find: (f = {}) => new Query(() => all().filter((r) => matches(r, f))),
    findOne: (f = {}) => new Query(() => all().filter((r) => matches(r, f)), true),
    findById: (id) => new Query(() => { const r = id == null ? null : col().get(String(id)); return r ? [r] : []; }, true),
    async create(data) {
      const now = new Date(), row = { _id: crypto.randomBytes(12).toString('hex'), ...structuredClone(defaults), ...clean(data), createdAt: now, updatedAt: now };
      normalize(row); checkUnique(row); col().set(row._id, { ...row }); dirty(); return new Doc(row);
    },
    async insertMany(arr) { const out = []; for (const d of arr) out.push(await M.create(d)); return out; },
    async deleteMany(f = {}) { for (const r of all()) if (matches(r, f)) col().delete(r._id); dirty(); },
    async countDocuments(f = {}) { return all().filter((r) => matches(r, f)).length; },
    async updateOne(f, update, { upsert } = {}) {
      const u = update.$set || update, r = all().find((x) => matches(x, f));
      if (r) { Object.assign(r, clean(u), { updatedAt: new Date() }); dirty(); return { matchedCount: 1 }; }
      if (upsert) {
        const base = {}; Object.entries(f).forEach(([k, v]) => { if (!k.startsWith('$') && (v === null || typeof v !== 'object' || v instanceof Date)) base[k] = v; });
        await M.create({ ...base, ...u }); return { upsertedCount: 1 };
      }
      return { matchedCount: 0 };
    },
  };
  M.updateMany = async (f, update) => { const u = update.$set || update; let n = 0; for (const r of all()) if (matches(r, f)) { Object.assign(r, clean(u), { updatedAt: new Date() }); n++; } dirty(); return { modifiedCount: n }; };
  M.findOneAndUpdate = M.updateOne;
  return M;
}
module.exports = { model };
