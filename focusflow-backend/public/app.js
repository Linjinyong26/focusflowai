'use strict';
/* ========== 基礎工具 ========== */
const $ = (s) => document.querySelector(s);
const ICON = {
  logo: '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#1e3a5f"/><path d="M11 9h11M11 16h8M11 23h5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="23.5" cy="21.5" r="3.2" fill="#f28c38"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  ft: {
    qa: '<path d="M5 6h14v9H9l-4 3z"/><path d="M9 10h6"/>',
    time: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    shield: '<path d="M12 4l7 3v5c0 4.5-3 7.5-7 8-4-.5-7-3.5-7-8V7z"/><path d="M9 12l2 2 4-4"/>',
    teach: '<path d="M4 7l8-3 8 3-8 3z"/><path d="M7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>',
    chart: '<path d="M5 19V9M12 19V5M19 19v-7"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  },
};
const ftIcon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.ft[k]}</svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const val = (id) => { const e = document.getElementById(id); return e ? e.value : ''; };
const fdt = (d) => (d ? new Date(d).toLocaleString('zh-TW', { hour12: false }) : '—');
const fmt = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
const ROLE = { student: '學生', teacher: '教師', admin: '管理員' };
const CST = { draft: '草稿', published: '已發布', archived: '已封存' };
const VST = { queued: '待處理', processing: '處理中', completed: '完成', failed: '失敗' };
const QST = { answered: '有依據', general: '一般回答（非教材）', refused: '資料不足' };
const CAT = { login_account: '登入／帳號', course_video: '課程或影片', ai_qa: 'AI 問答', line_bot: 'LINE Bot', shorts: '教學短片', ui_operation: '畫面操作', other: '其他' };
const SEV = { blocking: '完全卡住', partial: '部分受影響', minor: '小問題或建議' };
const FST = { pending: '待處理', processing: '處理中', resolved: '已解決', closed: '已結案' };
const ERR = {
  NETWORK: '無法連線伺服器', INVALID_CREDENTIALS: '帳號或密碼錯誤', LOCKED: '登入失敗次數過多，請 15 分鐘後再試', ACCOUNT_DISABLED: '帳號已停用',
  ROLE_MISMATCH: '選擇的身分與帳號不符，請改選正確身分', ADMIN_ONLY: '此入口僅供管理員使用', USE_ADMIN_ENTRY: '管理員請由 /admin 入口登入',
  EMAIL_EXISTS: '此 Email 已被使用', INVALID_INPUT: '輸入資料不完整或格式不符', WEAK_PASSWORD: '密碼至少 8 碼，且需同時包含英文字母與數字',
  WRONG_PASSWORD: '目前密碼錯誤', SAME_PASSWORD: '新密碼不能與目前密碼相同', INVALID_OR_EXPIRED_CODE: '驗證碼錯誤或已過期，請重新確認或重新寄送', TOO_SOON: '兩次寄送需間隔 1 分鐘',
  MUST_CHANGE_PASSWORD: '請先設定新密碼', UNAUTHENTICATED: '請先登入', NO_ACCESS: '沒有權限', FORBIDDEN: '沒有權限', NOT_FOUND: '資料不存在',
  DAILY_LIMIT: '今日提問次數已達上限', QUESTION_TOO_LONG: '問題最多 50 字', EMPTY_QUESTION: '請輸入問題', AI_UNAVAILABLE: 'AI 服務暫時無法使用，請稍後再試',
  NO_SEGMENTS: '逐字稿裡找不到時間碼，請確認格式', DUPLICATE_VIDEO: '這支影片已加入過', NOT_FAILED: '只有失敗的影片可以重試', CANNOT_CHANGE_SELF: '不能停用或降級自己的帳號',
  INVALID_IMAGE: '圖片格式不符（限 JPEG、PNG、WebP，且大小需在限制內）', INVALID_ATTACHMENT: '附件格式不符（限 JPEG、PNG、WebP，單張 10 MB 內）', TOO_MANY_ATTACHMENTS: '附件最多 3 張', INVALID_OWNER: '請選擇授課教師',
};
const msg = (e) => ERR[e] || (typeof e === 'string' && !/^[A-Z_]+$/.test(e) ? e : '操作失敗，請稍後再試');
const S = { token: ls.get('ff_token'), user: null, cfg: {}, page: null, params: {}, avatar: null, unread: 0, mode: 'home', loginRole: 'student', rv: 0, cv: null, notif: null };
const ADMIN_PATH = location.pathname.replace(/\/$/, '') === '/admin';
if (ADMIN_PATH) S.mode = 'login';

async function raw(path, method = 'GET', body) {
  try { return await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch (e) { throw 'NETWORK'; }
}
async function api(path, method, body) {
  const r = await raw(path, method, body); let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && S.token && !/^\/auth\/(login|admin-login|change-password)/.test(path) && j.error !== 'WRONG_PASSWORD') logout();
    if (j.error === 'MUST_CHANGE_PASSWORD' && S.user) { S.user.mustChange = true; go('profile'); }
    api.last = j; throw j.error || 'SERVER_ERROR';
  }
  return j;
}
async function blobUrl(path) { const r = await raw(path); if (!r.ok) throw 'NOT_FOUND'; return URL.createObjectURL(await r.blob()); }
async function act(fn) {
  const b = document.activeElement && document.activeElement.tagName === 'BUTTON' && !document.activeElement.disabled ? document.activeElement : null;
  if (b) { b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true'); }
  try { await fn(); } catch (e) { toast(msg(e), true); }
  finally { if (b && b.isConnected) { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); } }
}
let toastT;
function toast(t, bad) { $('#toast').innerHTML = `<div class="${bad ? 'bad' : 'good'}" role="status">${esc(t)}</div>`; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').innerHTML = ''; }, 3600); }
function modal(title, html) { $('#modal').innerHTML = `<div class="ov" onmousedown="if(event.target===this)closeModal()"><div class="dlg"><h2>${title}</h2>${html}</div></div>`; }
function closeModal() { $('#modal').innerHTML = ''; }
function confirmBox(text, onYes) { window.__yes = onYes; modal('請確認', `<p>${text}</p><div class="row"><button class="p d" onclick="closeModal();window.__yes()">確認</button><button onclick="closeModal()">取消</button></div>`); }
const avatarHtml = (big) => `<span class="av" ${big ? 'style="width:72px;height:72px;font-size:28px"' : ''}>${S.avatar ? `<img src="${S.avatar}" alt="">` : esc((S.user?.name || '?').slice(0, 1))}</span>`;
async function loadAvatar() { S.avatar = null; if (S.user?.hasAvatar) try { S.avatar = await blobUrl('/auth/me/avatar'); } catch (e) {} }

/* ========== 登入、註冊、忘記密碼 ========== */
function authView() {
  const box = (t, body) => `<div class="auth-wrap"><div class="auth"><div class="card"><div class="brand brand-lg">${ICON.logo}<span>FocusFlow AI</span></div><h2>${t}</h2>${body}<div id="note" class="er mu"></div></div>${ADMIN_PATH ? '' : `<button class="link auth-back" onclick="S.mode='home';render()">← 回到首頁</button>`}</div></div>`;
  if (S.mode === 'home' && !ADMIN_PATH) return landingView();
  if (S.mode === 'register') return box('學生註冊', `<label>姓名</label><input type="text" id="nm"><label>Email</label><input type="email" id="em"><label>密碼（至少 8 碼，含英文與數字）</label><input type="password" id="pw"><label>再輸入一次密碼</label><input type="password" id="pw2" onkeydown="if(event.key==='Enter')doRegister()"><div class="row"><button class="p" onclick="doRegister()">建立帳號</button><button onclick="S.mode='login';render()">返回登入</button></div><div class="mu">教師與管理員帳號不開放自行註冊，需由系統管理員建立。</div>`);
  if (S.mode === 'forgot') {
    const two = S.fStep === 2;
    return box('忘記密碼', !two ? `<div class="mu">輸入註冊時使用的 Email，我們會寄出 6 位數驗證碼（10 分鐘內有效）。</div><label>Email</label><input type="email" id="em" value="${esc(S.fEmail || '')}" onkeydown="if(event.key==='Enter')doForgot()"><div class="row"><button class="p" onclick="doForgot()">寄送驗證碼</button><button onclick="S.mode='login';render()">回到登入</button></div>`
      : `<div class="mu">若此 Email 已註冊，驗證碼已寄至 ${esc(S.fEmail)}（也請查看垃圾信件匣）。${S.cfg.mailEnabled ? '' : '<br><b class="wa">系統尚未開啟寄信功能，驗證碼不會寄出，請聯絡授課教師或管理員協助重設密碼。</b>'}</div><label>6 位數驗證碼</label><input type="text" id="code" maxlength="6" inputmode="numeric"><label>新密碼（至少 8 碼，含英文與數字）</label><input type="password" id="pw"><label>再輸入一次新密碼</label><input type="password" id="pw2" onkeydown="if(event.key==='Enter')doReset()"><div class="row"><button class="p" onclick="doReset()">設定新密碼</button><button onclick="resend()">重新寄送</button><button onclick="S.mode='login';S.fStep=1;render()">回到登入</button></div>`);
  }
  const admin = ADMIN_PATH;
  return box(admin ? '管理員登入' : '登入', `${admin ? '' : `<div class="tabs"><button class="${S.loginRole === 'student' ? 'on' : ''}" onclick="S.loginRole='student';render()">學生</button><button class="${S.loginRole === 'teacher' ? 'on' : ''}" onclick="S.loginRole='teacher';render()">教師</button></div>`}<label>Email</label><input type="email" id="em"><label>密碼</label><input type="password" id="pw" onkeydown="if(event.key==='Enter')doLogin()"><div class="row"><button class="p" onclick="doLogin()">${admin ? '登入管理後台' : '登入系統'}</button>${admin ? '' : `<button class="link" onclick="S.mode='forgot';S.fStep=1;render()">忘記密碼？</button><button class="link" onclick="S.mode='register';render()">立即註冊</button>`}</div>`);
}
const say = (t) => { const e = $('#note'); if (e) e.textContent = t; };
function afterAuth(r) { S.token = r.token; S.user = r.user; ls.set('ff_token', S.token); return start(); }
function doLogin() { act(async () => { try { await afterAuth(await api(ADMIN_PATH ? '/auth/admin-login' : '/auth/login', 'POST', { email: val('em'), password: val('pw'), role: ADMIN_PATH ? undefined : S.loginRole })); }
  catch (e) { if (e === 'INVALID_CREDENTIALS' && api.last && api.last.attemptsLeft != null) throw `帳號或密碼錯誤，剩餘可嘗試次數 ${api.last.attemptsLeft} 次`; throw e; } }); }
function doRegister() { act(async () => { if (val('pw') !== val('pw2')) throw '兩次輸入的密碼不一致'; await afterAuth(await api('/auth/register', 'POST', { name: val('nm'), email: val('em'), password: val('pw') })); }); }
function doForgot() { act(async () => { S.fEmail = val('em').trim(); await api('/auth/forgot-password', 'POST', { email: S.fEmail }); S.fStep = 2; S.fSent = Date.now(); render(); }); }
function resend() { act(async () => { if (Date.now() - S.fSent < 60000) throw '兩次寄送需間隔 1 分鐘，請稍候'; await api('/auth/forgot-password', 'POST', { email: S.fEmail }); S.fSent = Date.now(); toast('已重新寄送'); }); }
function doReset() { act(async () => { if (val('pw') !== val('pw2')) throw '兩次輸入的密碼不一致'; await api('/auth/reset-password', 'POST', { email: S.fEmail, code: val('code'), newPassword: val('pw') }); S.mode = 'login'; S.fStep = 1; render(); toast('密碼已重設，請用新密碼登入'); }); }
function logout(silent) { S.token = null; S.user = null; S.avatar = null; S.page = null; S.cv = null; S.mode = ADMIN_PATH ? 'login' : 'home'; ls.set('ff_token', null); render(); if (silent === true) toast('登入已失效，請重新登入', true); }

/* ========== 外框：側邊欄、鈴鐺、頁面切換 ========== */
const NAV = {
  student: [['dash', '總覽'], ['courses', '我的課程']],
  teacher: [['dash', '總覽'], ['tcourses', '課程管理'], ['upload', '上傳影片'], ['tqs', '提問紀錄']],
  admin: [['adash', '系統總覽'], ['ausers', '使用者'], ['acourses', '課程'], ['avideos', '影片'], ['afeedback', '問題回報'], ['ausage', '使用統計']],
};
async function start() {
  if (ADMIN_PATH && S.user.role !== 'admin') { toast('此入口僅供管理員使用', true); logout(); return; }
  if (!ADMIN_PATH && S.user.role === 'admin') { location.replace('/admin'); return; }
  await loadAvatar(); refreshUnread();
  S.enter = true; S.page = S.user.mustChange ? 'profile' : NAV[S.user.role][0][0]; S.params = {}; render();
}
function go(page, params) { S.enter = true; S.page = page; S.params = params || {}; closeModal(); if (S.notif) S.notif.open = false; render(); }
function render() {
  if (!S.user) { $('#root').innerHTML = authView(); afterRender(); return; }
  const u = S.user, locked = u.mustChange, nav = (NAV[u.role] || []);
  $('#root').innerHTML = `<div class="app"><aside><div class="brand">${ICON.logo}<span>FocusFlow AI</span></div><div class="nav">${nav.map(([k, n]) => `<button class="${S.page === k ? 'on' : ''}" ${locked ? 'disabled' : ''} onclick="go('${k}')">${n}</button>`).join('')}</div>
    <div class="side-extra">${u.role !== 'admin' ? `<button style="width:100%;margin-bottom:6px" onclick="reportModal()">回報問題</button>${S.cfg.feedbackUrl ? `<a href="${esc(S.cfg.feedbackUrl)}" target="_blank" rel="noopener"><button style="width:100%;margin-bottom:6px">意見回饋</button></a>` : ''}` : ''}</div>
    <div class="me" onclick="${locked ? '' : "go('profile')"}">${avatarHtml()}<div style="min-width:0"><b>${esc(u.name)}</b><span class="mu">${ROLE[u.role]}</span></div></div>
    <button style="margin-top:6px" onclick="logout()">登出</button></aside>
    <div class="main"><div class="top"><b id="ptitle"></b><div class="row" style="margin:0"><div class="bell"><button onclick="toggleBell()" ${locked ? 'disabled' : ''} aria-label="通知">${ICON.bell}${S.unread ? `<span class="dot">${S.unread > 99 ? '99+' : S.unread}</span>` : ''}</button><div id="panel"></div></div><span onclick="${locked ? '' : "go('profile')"}" style="cursor:pointer">${avatarHtml()}</span></div></div>
    <div class="page" id="page"><div class="sk"><i style="width:38%;height:28px"></i><i></i><i></i><i style="width:70%"></i></div></div></div></div>`;
  if (S.notif && S.notif.open) drawPanel();
  show();
}
const TITLE = { dash: '總覽', courses: '我的課程', course: '課程內容', tcourses: '課程管理', upload: '上傳影片', tqs: '提問紀錄', profile: '個人資料', adash: '系統總覽', ausers: '使用者', acourses: '課程', avideos: '影片', afeedback: '問題回報', ausage: '使用統計' };
const PDESC = { courses: '選擇課程，開始邊看邊問', tcourses: '建立課程並管理修課名單', upload: '加入教學影片與逐字稿，建立 AI 可搜尋的索引', tqs: '找出學生常問、卻答不出來的內容', profile: '管理你的帳號資料與密碼', adash: '系統使用狀況一覽', ausers: '建立與管理所有帳號', acourses: '管理全站課程', avideos: '檢查影片處理狀態與索引片段', afeedback: '處理使用者回報的問題', ausage: '查看提問與系統使用紀錄' };
function pageHead() {
  if (S.page === 'course') return '';
  const u = S.user || {}; let t = TITLE[S.page] || '', d = PDESC[S.page] || '';
  if (S.page === 'dash') { t = `你好，${u.name || ''}`; d = u.role === 'student' ? '這是你的提問紀錄與學習概況' : '掌握課程與學生提問的整體狀況'; }
  return `<div class="ph"><h1>${esc(t)}</h1>${d ? `<p>${esc(d)}</p>` : ''}</div>`;
}
async function show() {
  const rv = ++S.rv, el = $('#page'); if (!el) return;
  $('#ptitle').textContent = TITLE[S.page] || '';
  try { const html = await PAGES[S.page](); if (rv === S.rv && $('#page')) { $('#page').innerHTML = pageHead() + html; fxPage(); } }
  catch (e) { if (rv === S.rv && $('#page')) $('#page').innerHTML = `<div class="card er">${esc(msg(e))}　<button onclick="show()">重試</button></div>`; }
}

/* ========== 通知（含管理員系統公告） ========== */
async function refreshUnread() { try { S.unread = (await api('/notifications?limit=1')).unread; updateDot(); } catch (e) {} }
function toggleBell() { if (S.notif && S.notif.open) { S.notif.open = false; $('#panel').innerHTML = ''; return; } S.notif = { open: true, items: [], next: null, loading: true }; drawPanel(); loadNotifs(true); }
async function loadNotifs(first) {
  const n = S.notif; if (!n) return;
  const r = await api('/notifications?limit=15' + (!first && n.next ? '&before=' + encodeURIComponent(new Date(n.next).toISOString()) : ''));
  n.items = first ? r.items : n.items.concat(r.items); n.next = r.nextCursor; S.unread = r.unread; n.loading = false; drawPanel(); updateDot();
}
function updateDot() { const b = document.querySelector('.bell > button'); if (b) b.innerHTML = ICON.bell + (S.unread ? `<span class="dot">${S.unread > 99 ? '99+' : S.unread}</span>` : ''); }
function drawPanel() {
  const n = S.notif, el = $('#panel'); if (!el) return; if (!n || !n.open) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="panel"><div class="row" style="margin-top:0"><b>通知</b><span class="sp"></span><button class="link" onclick="readAll()">全部標為已讀</button></div>
   ${S.user.role === 'admin' ? `<div class="card" style="padding:10px"><b>發送系統公告</b><input type="text" id="at" placeholder="標題" maxlength="100" style="margin-top:6px"><textarea id="ab" placeholder="內容" maxlength="1000" style="margin-top:6px;min-height:60px"></textarea><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="au"> 緊急公告</label><button class="p" onclick="sendAnn()">發送</button></div>` : ''}
   ${n.loading ? '<div class="mu">載入中…</div>' : n.items.length ? n.items.map((x) => `<div class="ni ${x.read ? '' : 'un'} ${x.urgent ? 'urg' : ''}" onclick="openNotif('${x._id}')">${x.urgent ? '<span class="b er">緊急</span> ' : ''}<b>${esc(x.title)}</b><div class="mu">${esc(x.body)}</div><div class="mu">${fdt(x.createdAt)}</div></div>`).join('') : '<div class="mu">沒有通知</div>'}
   ${n.next ? '<div class="row"><button onclick="act(()=>loadNotifs(false))">載入更多</button></div>' : ''}</div>`;
}
function openNotif(id) { act(async () => { const x = S.notif.items.find((i) => i._id === id); if (x && !x.read) { await api('/notifications/' + id + '/read', 'POST'); x.read = true; S.unread = Math.max(0, S.unread - 1); updateDot(); } if (x && x.link && x.link.kind === 'course' && S.user.role === 'student') { S.notif.open = false; openCourse(x.link.id); } else drawPanel(); }); }
function readAll() { act(async () => { await api('/notifications/read-all', 'POST'); S.notif.items.forEach((x) => { x.read = true; }); S.unread = 0; drawPanel(); updateDot(); }); }
function sendAnn() { act(async () => { const r = await api('/admin/announcements', 'POST', { title: val('at'), body: val('ab'), urgent: $('#au').checked }); toast(`公告已送達 ${r.delivered} 位學生`); $('#at').value = ''; $('#ab').value = ''; }); }

/* ========== 個人資料、回報問題 ========== */
const PAGES = {};
PAGES.profile = async () => {
  const u = S.user;
  return `<div class="narrow">${u.mustChange ? '<div class="card wa">為了帳號安全，請先設定新密碼才能繼續使用。</div>' : ''}
  <div class="card"><h2>個人資料</h2><div class="row">${avatarHtml(true)}<div><button onclick="document.getElementById('avf').click()">上傳頭像</button><input type="file" id="avf" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="uploadAvatar(this)"><div class="mu">JPEG、PNG、WebP，1 MB 以內，僅本人可見</div></div></div>
  <label>姓名</label><input type="text" id="pn" value="${esc(u.name)}" maxlength="50"><label>Email（變更 Email 須輸入目前密碼）</label><input type="email" id="pe" value="${esc(u.email)}"><label>目前密碼（僅變更 Email 時需要）</label><input type="password" id="pcp"><div class="row"><button class="p" onclick="saveProfile()">儲存</button></div></div>
  <div class="card"><h2>變更密碼</h2><label>目前密碼</label><input type="password" id="op"><label>新密碼（至少 8 碼，含英文與數字）</label><input type="password" id="np"><label>再輸入一次新密碼</label><input type="password" id="np2"><div class="row"><button class="p" onclick="changePw()">變更密碼</button></div></div>
  <div class="row"><button onclick="logout()">登出</button></div></div>`;
};
function saveProfile() { act(async () => { const b = { name: val('pn') }; if (val('pe').trim().toLowerCase() !== S.user.email) { b.email = val('pe'); b.currentPassword = val('pcp'); } const r = await api('/auth/me', 'PATCH', b); S.user = { ...S.user, ...r.user }; toast('已儲存'); render(); }); }
function changePw() { act(async () => { if (val('np') !== val('np2')) throw '兩次輸入的新密碼不一致'; const r = await api('/auth/change-password', 'POST', { oldPassword: val('op'), newPassword: val('np') }); S.token = r.token; ls.set('ff_token', S.token); const was = S.user.mustChange; S.user = r.user; toast('密碼已更新'); if (was) { S.page = NAV[S.user.role][0][0]; refreshUnread(); } render(); }); }
function uploadAvatar(inp) {
  const f = inp.files[0]; if (!f) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 1048576) { toast('頭像需為 JPEG、PNG 或 WebP，且 1 MB 以內', true); return; }
  const rd = new FileReader(); rd.onload = () => act(async () => { const r = await api('/auth/me/avatar', 'PUT', { type: f.type, data: String(rd.result).split(',')[1] }); S.user = r.user; await loadAvatar(); toast('頭像已更新'); render(); }); rd.readAsDataURL(f);
}
function reportModal() {
  modal('回報問題', `<label>問題類型</label><select id="rc">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><label>影響程度</label><select id="rs">${Object.entries(SEV).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
   <label>描述（最多 2000 字）</label><textarea id="rd" maxlength="2000"></textarea><label>相關課程或影片名稱（選填）</label><input type="text" id="rn" maxlength="200"><label>截圖（最多 3 張，JPEG／PNG／WebP，每張 10 MB 內）</label><input type="file" id="rf" accept="image/jpeg,image/png,image/webp" multiple>
   <div class="row"><button class="p" onclick="sendReport()">送出</button><button onclick="closeModal()">取消</button></div>`);
}
const readB64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ name: f.name, type: f.type, data: String(r.result).split(',')[1] }); r.onerror = no; r.readAsDataURL(f); });
function sendReport() { act(async () => {
  const fs = [...$('#rf').files]; if (fs.length > 3) throw 'TOO_MANY_ATTACHMENTS'; if (fs.some((f) => f.size > 10485760 || !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) throw 'INVALID_ATTACHMENT';
  await api('/feedback', 'POST', { category: val('rc'), severity: val('rs'), description: val('rd'), courseVideoName: val('rn'), pageContext: TITLE[S.page] || '', attachments: await Promise.all(fs.map(readB64)) });
  closeModal(); toast('已送出，管理員會在後台看到你的回報');
}); }

/* ========== 學生：總覽、我的課程、課程內容與 AI 問答 ========== */
const stat = (label, v, tip) => `<div class="stat" ${tip ? `title="${esc(tip)}"` : ''}><span class="mu">${label}</span><b>${v}</b></div>`;
const courseSel = (cs, cur, fn) => `<select onchange="${fn}(this.value)">${cs.map((c) => `<option value="${c._id}" ${c._id === cur ? 'selected' : ''}>${esc(c.name)}（${CST[c.status]}）</option>`).join('')}</select>`;
function pickCourse(id) { S.params.cid = id; show(); }
PAGES.dash = async () => {
  const d = await api('/dashboard');
  if (S.user.role === 'student') {
    return `<div class="grid">${stat('本週提問次數', d.weekQuestions, '最近 7 天的提問數（網頁與 LINE 合併）')}${stat('累計提問次數', d.totalQuestions)}${stat('回答命中率', d.hitRate + '%', '有依據回答的提問佔全部提問的比例')}</div>
    <div class="card"><h2>最近提問</h2>${d.recent.length ? d.recent.map((q) => `<div class="row li"><span class="sp">${esc(q.question)}<div class="mu">${esc(q.courseName)}・${fdt(q.createdAt)}</div></span><span class="b ${q.status === 'answered' ? 'ok' : 'wa'}">${QST[q.status]}</span></div>`).join('') : '<div class="empty"><b>還沒有提問紀錄</b><p>到「我的課程」選一門課，問問看吧。</p><button class="p" onclick="go(\'courses\')">前往我的課程</button></div>'}</div>
    <div class="card mu">若課程清單是空的，請聯絡授課教師確認修課名單，且課程需已發布。</div>`;
  }
  return `<div class="grid">${stat('授課課程', `${d.courses}<span class="mu" style="font-size:13px">（已發布 ${d.published}）</span>`)}${stat('影片總數', d.videos)}${stat('修課人次', d.students)}${stat('近 7 天學生提問', d.weekQuestions)}</div>
  <div class="card"><h2>快速開始</h2><div class="row"><button class="p" onclick="go('tcourses')">管理課程與修課名單</button><button onclick="go('upload')">上傳影片</button><button onclick="go('tqs')">查看學生提問</button></div></div>`;
};
PAGES.courses = async () => {
  const cs = await api('/courses');
  return cs.length ? `<div class="cgrid">${cs.map((c) => `<article class="card ccard"><div class="cic">${ICON.play}</div><h2>${esc(c.name)}</h2><p class="mu">${esc(c.description || '尚無課程說明')}</p><button class="p" onclick="openCourse('${c._id}')">進入課程</button></article>`).join('')}</div>` : '<div class="card empty"><b>目前沒有可用的課程</b><p>請聯絡授課教師確認修課名單，且課程需已發布。</p></div>';
};
function openCourse(id) { act(async () => {
  const cs = await api('/courses'), c = cs.find((x) => x._id === id); if (!c) throw 'NO_ACCESS';
  const videos = await api(`/courses/${id}/videos`); S.cv = { id, name: c.name, videos, cur: videos[0] ? videos[0]._id : null, start: 0, msgs: [], busy: false, remaining: undefined };
  go('course');
}); }
const ytId = (u) => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : null; };
function playSrc(vid, start) { const cv = S.cv; if (!cv.videos.find((v) => v._id === vid)) { toast('此影片已下架，無法播放', true); return; } cv.cur = vid; cv.start = start; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
function pickVideo(vid) { S.cv.cur = vid; S.cv.start = 0; show(); }
function newChat() { S.cv.msgs = []; show(); }
const SUGGEST = ['這支影片的重點是什麼？', '請用白話解釋影片中的核心概念', '有哪些名詞需要特別記住？'];
function toggleQa() { const cv = S.cv; cv.qaOpen = cv.qaOpen === false; show(); }
PAGES.course = async () => {
  const cv = S.cv; if (!cv) return PAGES.courses();
  const cur = cv.videos.find((v) => v._id === cv.cur), id = cur && ytId(cur.youtubeUrl), open = cv.qaOpen !== false;
  const player = cur ? (id ? `<iframe class="player" src="https://www.youtube.com/embed/${id}?start=${Math.floor(cv.start)}&autoplay=${cv.start ? 1 : 0}&rel=0" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : '<div class="cp-note">這支影片沒有提供播放連結，請依來源片段的時間點自行對照影片。</div>') : '<div class="cp-note">這門課還沒有處理完成的影片。</div>';
  const msgs = cv.msgs.map((m, i) => `<div class="cp-u">${esc(m.q)}</div>` + (m.pending ? '<div class="cp-a"><div class="cp-typing" role="status" aria-label="AI 正在回答"><i></i><i></i><i></i></div><div class="cp-hint">AI 正在搜尋課程片段並整理答案…（約 10 到 20 秒，請不要重複送出）</div></div>'
    : m.err ? `<div class="cp-a cp-err">${esc(msg(m.err))} <button class="cp-ghost" onclick="retryQ(${i})">重新嘗試</button></div>`
    : `<div class="cp-a">${m.r.status === 'general' ? '<div class="cp-warn">課程影片中找不到相關內容，以下是 AI 的一般知識回答，不是老師教學的內容，請自行查證。</div>' : ''}<div class="cp-ans ${m.r.status === 'answered' ? '' : 'weak'}">${esc(m.r.answer)}</div>${m.r.cached ? '<span class="cp-tag">常見問題快取</span>' : ''}
      ${m.r.sources.length ? '<div class="cp-hint">參考課程片段，點選可跳到影片對應時間</div>' : ''}${m.r.sources.map((s) => `<button class="cp-src" onclick="playSrc('${s.video}',${Math.floor(s.start)})"><span class="tm">${fmt(s.start)}–${fmt(s.end)}</span><span class="tt">${esc(s.title || '影片')}</span><span class="tx">${esc(s.text)}</span></button>`).join('')}</div>`)).join('');
  const empty = `<div class="cp-empty"><h3>從這裡開始提問</h3><p>針對這門課的影片內容提問，AI 只會根據這門課回答。</p>${SUGGEST.map((q, i) => `<button class="cp-sug" ${cv.busy ? 'disabled' : ''} onclick="askText(SUGGEST[${i}])">${esc(q)}</button>`).join('')}</div>`;
  const left = cv.remaining === undefined ? '' : cv.remaining === null ? '提問次數不限' : `今日剩餘 ${cv.remaining} 次`;
  return `<div class="cp">
  <div class="cp-head"><button class="cp-ghost" onclick="go('courses')">← 返回課程</button><h1>${esc(cv.name)}</h1></div>
  <div class="cp-grid">
    <div class="cp-main">${player}
      ${cur ? `<h2 class="cp-vt">${esc(cur.title)}</h2>` : ''}
      <h3 class="cp-sec">章節時間軸</h3>
      <ol class="cp-tl">${cv.videos.map((v, i) => `<li class="${v._id === cv.cur ? 'is-cur' : ''}"><button onclick="pickVideo('${v._id}')"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(v.title)}</span></button></li>`).join('') || '<li class="cp-hint">尚無影片</li>'}</ol>
    </div>
    <div class="cp-qa ${open ? '' : 'shut'}">
      <div class="cp-qa-h"><div><h2>AI 問答</h2><span class="cp-hint">每則最多 50 字${left ? '・' + left : ''}</span></div>
        <div class="acts"><button class="cp-ghost" onclick="newChat()">新對話</button><button class="cp-ghost cp-tg" onclick="toggleQa()" aria-expanded="${open}">${open ? '收合' : '展開'}</button></div></div>
      <div class="cp-qa-b"><div class="cp-scroll"><div class="cp-msgs">${msgs || empty}</div></div>
        <div class="cp-in"><input type="text" id="q" maxlength="50" placeholder="輸入問題，按 Enter 送出" onkeydown="if(event.key==='Enter')ask()"><button class="cp-send" ${cv.busy ? 'disabled' : ''} onclick="ask()">送出</button></div></div>
    </div>
  </div></div>`;
};
function ask() { askText(val('q').trim()); }
function retryQ(i) { const q = S.cv.msgs[i].q; S.cv.msgs.splice(i, 1); askText(q); }
function askText(q) { act(async () => {
  const cv = S.cv; if (!q || cv.busy) return; cv.busy = true; const m = { q, pending: true }; cv.msgs.push(m); show();
  try { m.r = await api(`/courses/${cv.id}/ask`, 'POST', { question: q }); cv.remaining = m.r.remaining; } catch (e) { m.err = e; if (e === 'DAILY_LIMIT') cv.remaining = 0; }
  m.pending = false; cv.busy = false; show();
}); }

/* ========== 教師：課程管理、上傳影片、提問紀錄 ========== */
const D = {};   // 頁面資料快取（供彈出視窗使用）
PAGES.tcourses = async () => {
  const cs = D.courses = await api('/courses');
  return `<div class="row"><button class="p" onclick="courseModal()">＋ 新增課程</button></div>
  <div class="card tw"><table><tr><th>課程</th><th>狀態</th><th>操作</th></tr>${cs.map((c) => `<tr><td><b>${esc(c.name)}</b><div class="mu">${esc(c.description || '')}</div></td><td>${CST[c.status]}</td><td><button onclick="studentsModal('${c._id}')">修課學生</button> <button onclick="courseModal('${c._id}')">編輯</button> <button class="d" onclick="delCourse('${c._id}')">刪除</button></td></tr>`).join('') || '<tr><td colspan="3" class="mu">尚無課程，按「新增課程」開始。</td></tr>'}</table></div>`;
};
function courseModal(id, teachers) {
  act(async () => {
    const admin = S.user.role === 'admin', c = id ? (D.courses || []).find((x) => x._id === id) : null;
    if (admin && !teachers) teachers = (await api('/admin/users?role=teacher')).filter((t) => t.active);
    const ownerId = c && c.owner ? (c.owner._id || c.owner) : '';
    modal(c ? '編輯課程' : '新增課程', `<label>課程名稱</label><input type="text" id="cn" value="${esc(c ? c.name : '')}"><label>課程描述</label><textarea id="cd">${esc(c ? c.description || '' : '')}</textarea>
      ${c ? `<label>狀態</label><select id="cs">${Object.entries(CST).map(([k, v]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}
      ${admin ? `<label>授課教師</label><select id="co"><option value="">請選擇</option>${teachers.map((t) => `<option value="${t._id}" ${t._id === ownerId ? 'selected' : ''}>${esc(t.name)}（${esc(t.email)}）</option>`).join('')}</select>` : ''}
      <div class="row"><button class="p" onclick="saveCourse('${id || ''}')">${c ? '儲存修改' : '建立'}</button><button onclick="closeModal()">取消</button></div>`);
  });
}
function saveCourse(id) { act(async () => {
  const b = { name: val('cn').trim(), description: val('cd') }; if (!b.name) throw '請輸入課程名稱';
  if (id) b.status = val('cs'); if ($('#co')) { if (!val('co')) throw 'INVALID_OWNER'; b.owner = val('co'); }
  await api(id ? '/courses/' + id : '/courses', id ? 'PATCH' : 'POST', b); closeModal(); toast(id ? '已儲存' : '課程已建立'); show();
}); }
function delCourse(id) { confirmBox('刪除課程後，其所有影片、AI 索引片段與選課紀錄都會永久刪除，無法復原。', () => act(async () => { await api('/courses/' + id, 'DELETE'); toast('課程已刪除'); show(); })); }
function studentsModal(cid) { act(async () => {
  const es = await api(`/courses/${cid}/enrollments`), act_ = es.filter((e) => e.status === 'active');
  modal('修課學生', `<div class="mu">每行：email,學號,姓名（尚無帳號者以學號作為初始密碼建立，單次最多 200 筆）</div><textarea id="ro" placeholder="s11246000@example.com,11246000,王小明"></textarea><div class="row"><button class="p" onclick="doImport('${cid}')">匯入</button><button onclick="closeModal()">關閉</button></div><div id="impres" class="mu"></div>
    <h3>目前修課（${act_.length}）</h3>${act_.map((e) => `<div class="row">${esc(e.user ? e.user.name : '—')} <span class="mu sp">${esc(e.user ? e.user.email : '')}</span><button class="d" onclick="revoke('${cid}','${e.user ? e.user._id : ''}')">撤銷</button></div>`).join('') || '<div class="mu">尚無學生</div>'}`);
}); }
function doImport(cid) { act(async () => {
  const students = val('ro').split('\n').map((l) => l.split(',').map((x) => x.trim())).filter((a) => a[0]).map(([email, studentId, name]) => ({ email, studentId, name }));
  const r = await api(`/courses/${cid}/enrollments`, 'POST', { students }); studentsModal(cid);
  setTimeout(() => { const el = $('#impres'); if (el) el.textContent = `已加入 ${r.enrolled} 人（新建帳號 ${r.created}），略過 ${r.skipped.length} 筆` + (r.skipped.length ? '：' + r.skipped.map((s) => `${s.email || '（空白）'} ${s.reason}`).join('、') : ''); }, 60);
}); }
function revoke(cid, uid) { act(async () => { await api(`/courses/${cid}/enrollments/${uid}`, 'DELETE'); studentsModal(cid); }); }

PAGES.upload = async () => {
  const cs = D.courses = await api('/courses'); if (!cs.length) return '<div class="card">請先到「課程管理」建立課程。</div>';
  if (!cs.find((c) => c._id === S.params.cid)) S.params.cid = cs[0]._id;
  const vs = await api(`/courses/${S.params.cid}/videos`);
  if (vs.some((v) => v.status === 'queued' || v.status === 'processing')) setTimeout(() => { if (S.page === 'upload') show(); }, 2500);
  return `<div class="row">課程 ${courseSel(cs, S.params.cid, 'pickCourse')}</div>
  <div class="card"><h2>加入影片</h2><label>影片標題</label><input type="text" id="vt"><label>YouTube 連結（選填，學生可由來源片段跳到對應時間）</label><input type="text" id="vu">
   <label>逐字稿（必須含時間碼）：可直接貼 YouTube 轉錄稿、SRT／VTT 字幕，或每行「mm:ss 內容」</label><textarea id="vr"></textarea><div class="row"><button class="p" onclick="addVideo()">加入並處理</button></div></div>
  <div class="card"><div class="row" style="margin-top:0"><h2 class="sp" style="margin:0">影片與處理狀態</h2><button onclick="reindex()">重新建立索引</button><button onclick="clearFaq()">清除常見問題快取</button></div><div class="mu">更換 AI 設定後，按「重新建立索引」讓既有影片改用新設定。</div>
   ${vs.map((v) => `<div class="row li"><b>${esc(v.title)}</b><span class="b ${v.status === 'completed' ? 'ok' : v.status === 'failed' ? 'er' : 'wa'}">${VST[v.status]}</span>${v.error ? `<span class="mu er">${esc(msg(v.error))}</span>` : ''}<span class="sp"></span>${v.status === 'failed' ? `<button onclick="vact('/videos/${v._id}/retry','POST')">重試</button>` : ''}<button class="d" onclick="delVideo('${v._id}')">刪除</button></div>`).join('') || '<div class="empty"><b>尚無影片</b><p>在上方貼上標題與逐字稿，按「加入並處理」。</p></div>'}</div>`;
};
function addVideo() { act(async () => { await api(`/courses/${S.params.cid}/videos`, 'POST', { title: val('vt').trim(), youtubeUrl: val('vu').trim() || undefined, transcript: val('vr') }); toast('已加入，系統處理中'); show(); }); }
function vact(p, m) { act(async () => { await api(p, m); show(); }); }
function reindex() { act(async () => { const r = await api(`/courses/${S.params.cid}/reindex`, 'POST'); toast(`已重新處理 ${r.reindexing} 支影片`); show(); }); }
function clearFaq() { act(async () => { await api(`/courses/${S.params.cid}/faq`, 'DELETE'); toast('已清除常見問題快取'); }); }
function delVideo(id) { confirmBox('刪除影片會一併移除它的 AI 索引片段與該課程的常見問題快取。', () => vact('/videos/' + id, 'DELETE')); }
PAGES.tqs = async () => {
  const cs = D.courses = await api('/courses'); if (!cs.length) return '<div class="card">尚無課程。</div>';
  if (!cs.find((c) => c._id === S.params.cid)) S.params.cid = cs[0]._id;
  const qs = await api(`/courses/${S.params.cid}/questions`);
  return `<div class="row">課程 ${courseSel(cs, S.params.cid, 'pickCourse')}</div><div class="card tw"><div class="mu">用來發現哪些內容常被問到、卻答不出來（資料不足）。</div><table><tr><th>時間</th><th>問題</th><th>結果</th></tr>${qs.map((x) => `<tr><td>${fdt(x.createdAt)}</td><td>${esc(x.question)}</td><td class="${x.status === 'answered' ? 'ok' : 'wa'}">${QST[x.status]}</td></tr>`).join('') || '<tr><td colspan="3" class="mu">尚無紀錄</td></tr>'}</table></div>`;
};

/* ========== 管理員 ========== */
const SVC = { database: '資料庫', ai: 'AI 問答', line: 'LINE Bot', pipeline: '語音轉文字 Pipeline', youtube: 'YouTube 自動上傳' };
PAGES.adash = async () => {
  const s = await api('/admin/stats');
  return `<div class="grid">${stat('使用者總數', s.users, `學生 ${s.students}・教師 ${s.teachers}・管理員 ${s.admins}`)}${stat('課程', s.courses)}${stat('影片總數', s.videos)}${stat('可供 AI 搜尋的片段', s.segments)}${stat('累計提問', s.questions, `資料不足 ${s.refused}・一般回答 ${s.general}`)}${stat('待處理的問題回報', s.openFeedback)}</div>
  <div class="card"><h2>使用者分布</h2>${[['學生', s.students], ['教師', s.teachers], ['管理員', s.admins]].map(([n, v]) => `<div class="row"><span style="width:56px">${n}</span><div class="bar sp"><i style="width:${s.users ? Math.round((v / s.users) * 100) : 0}%"></i></div><span>${v}</span></div>`).join('')}<button onclick="go('ausers')">管理使用者</button></div>
  <div class="card"><h2>系統服務</h2>${Object.entries(SVC).map(([k, n]) => `<div class="row li"><span class="sp">${n}</span><span class="b ${s.services[k] === 'ok' ? 'ok' : 'wa'}">${s.services[k] === 'ok' ? '正常' : s.services[k] === undefined ? '未實作' : '尚未設定'}</span></div>`).join('')}<div class="mu">「尚未設定」代表 .env 裡還沒填入該服務的金鑰或密鑰；LINE Bot 與 YouTube 自動上傳尚未包含在此版本。</div></div>`;
};
PAGES.ausers = async () => {
  const p = S.params, us = D.users = await api(`/admin/users?q=${encodeURIComponent(p.q || '')}&role=${p.role || ''}`);
  return `<div class="row"><input type="text" id="uq" class="sp" placeholder="搜尋姓名或 Email" value="${esc(p.q || '')}" onkeydown="if(event.key==='Enter')userFilter()"><select id="ur" onchange="userFilter()"><option value="">全部身分</option>${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${p.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select><button onclick="userFilter()">搜尋／重新整理</button><button class="p" onclick="newUserModal()">＋ 建立帳號</button></div>
  <div class="card tw"><table><tr><th>姓名</th><th>Email</th><th>身分</th><th>修課數</th><th>提問數</th><th>狀態</th><th>加入日期</th><th></th></tr>${us.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${ROLE[u.role]}</td><td>${u.courses}</td><td>${u.questions}</td><td class="${u.active ? 'ok' : 'er'}">${u.active ? '啟用' : '停用'}</td><td>${fdt(u.createdAt).split(' ')[0]}</td><td><button onclick="userModal('${u._id}')">編輯</button></td></tr>`).join('') || '<tr><td colspan="8" class="mu">沒有符合的使用者</td></tr>'}</table></div>`;
};
function userFilter() { S.params.q = val('uq'); S.params.role = val('ur'); show(); }
function newUserModal() { modal('建立帳號', `<label>姓名</label><input type="text" id="nn"><label>Email</label><input type="email" id="ne"><label>臨時密碼（至少 8 碼，含英文與數字；對方首次登入須先改密碼）</label><input type="password" id="np0"><label>身分</label><select id="nr"><option value="teacher">教師</option><option value="student">學生</option><option value="admin">管理員</option></select><div class="row"><button class="p" onclick="createUser()">建立</button><button onclick="closeModal()">取消</button></div>`); }
function createUser() { act(async () => { await api('/admin/users', 'POST', { name: val('nn'), email: val('ne'), password: val('np0'), role: val('nr') }); closeModal(); toast('帳號已建立'); show(); }); }
function userModal(id) {
  const u = D.users.find((x) => x._id === id), mode = u.dailyLimit == null ? 'default' : u.dailyLimit === -1 ? 'unlimited' : 'custom';
  modal('編輯使用者', `<label>姓名</label><input type="text" id="en" value="${esc(u.name)}"><div class="mu">Email：${esc(u.email)}</div><label>身分（變更前請先確認該帳號的課程與修課資料）</label><select id="er">${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <label>每日提問上限（僅限學生）</label><div class="row" style="margin:0"><select id="dm"><option value="default" ${mode === 'default' ? 'selected' : ''}>跟隨全站預設</option><option value="unlimited" ${mode === 'unlimited' ? 'selected' : ''}>不限次數</option><option value="custom" ${mode === 'custom' ? 'selected' : ''}>自訂次數</option></select><input type="number" id="dn" min="1" style="width:90px" value="${mode === 'custom' ? u.dailyLimit : 5}"></div>
   <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ea" ${u.active ? 'checked' : ''}> 帳號啟用（取消勾選後該帳號無法登入）</label>
   <div class="row"><button class="p" onclick="saveUser('${id}')">儲存</button><button onclick="closeModal()">取消</button></div>
   <h3>重設密碼</h3><div class="row" style="margin-top:0"><input type="password" id="rp" class="sp" placeholder="臨時密碼（至少 8 碼，含英文與數字）"><button onclick="resetPw('${id}')">重設</button></div><div class="mu">對方下次登入須先設定新密碼。</div>`);
}
function saveUser(id) { act(async () => {
  const b = { name: val('en'), role: val('er'), active: $('#ea').checked };
  if (val('er') === 'student') { const m = val('dm'); b.dailyLimit = m === 'default' ? null : m === 'unlimited' ? -1 : parseInt(val('dn'), 10); }
  await api('/admin/users/' + id, 'PATCH', b); closeModal(); toast('已儲存'); show();
}); }
function resetPw(id) { act(async () => { await api(`/admin/users/${id}/reset-password`, 'POST', { newPassword: val('rp') }); toast('已重設，該使用者下次登入須先變更密碼'); $('#rp').value = ''; }); }
PAGES.acourses = async () => {
  const cs = D.courses = await api('/admin/courses');
  return `<div class="row"><button class="p" onclick="courseModal()">＋ 新增課程</button></div><div class="card tw"><table><tr><th>課程</th><th>授課教師</th><th>狀態</th><th>學生</th><th>影片</th><th>操作</th></tr>${cs.map((c) => `<tr><td><b>${esc(c.name)}</b><div class="mu">${esc(c.description || '')}</div></td><td>${esc(c.owner ? c.owner.name : '—')}</td><td>${CST[c.status]}</td><td>${c.students}</td><td>${c.videos}</td><td><button onclick="studentsModal('${c._id}')">學生</button> <button onclick="courseModal('${c._id}')">編輯</button> <button class="d" onclick="delCourse('${c._id}')">刪除</button></td></tr>`).join('') || '<tr><td colspan="6" class="mu">尚無課程</td></tr>'}</table></div>`;
};
PAGES.avideos = async () => {
  const vs = await api('/admin/videos');
  return `<div class="card tw"><div class="mu">狀態為「完成」且片段數大於 0，代表學生已可針對該影片提問。</div><table><tr><th>影片</th><th>課程</th><th>教師</th><th>狀態</th><th>片段數</th><th>建立日期</th><th></th></tr>${vs.map((v) => `<tr><td>${esc(v.title)}</td><td>${esc(v.course ? v.course.name : '—')}</td><td>${esc(v.teacher || '—')}</td><td><span class="b ${v.status === 'completed' ? 'ok' : v.status === 'failed' ? 'er' : 'wa'}">${VST[v.status]}</span></td><td>${v.segments}</td><td>${fdt(v.createdAt).split(' ')[0]}</td><td><button class="d" onclick="delVideoAdmin('${v._id}')">刪除</button></td></tr>`).join('') || '<tr><td colspan="7" class="mu">尚無影片</td></tr>'}</table></div>`;
};
function delVideoAdmin(id) { confirmBox('刪除影片會一併移除它的 AI 索引片段與該課程的常見問題快取。', () => act(async () => { await api('/videos/' + id, 'DELETE'); toast('影片已刪除'); show(); })); }
PAGES.afeedback = async () => {
  const f = S.params.f = S.params.f || {}, qs = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('&');
  const list = D.fb = await api('/admin/feedback' + (qs ? '?' + qs : '')), opt = (m, k) => `<option value="">全部</option>${Object.entries(m).map(([a, b]) => `<option value="${a}" ${f[k] === a ? 'selected' : ''}>${b}</option>`).join('')}`;
  return `<div class="row">類型 <select onchange="setFb('category',this.value)">${opt(CAT, 'category')}</select>影響程度 <select onchange="setFb('severity',this.value)">${opt(SEV, 'severity')}</select>處理狀態 <select onchange="setFb('status',this.value)">${opt(FST, 'status')}</select></div>
  <div class="card tw"><table><tr><th>提交者</th><th>類型</th><th>影響</th><th>內容</th><th>附件</th><th>狀態</th><th>備註</th><th>時間</th></tr>${list.map((x) => `<tr><td>${esc(x.user ? x.user.name : '—')}<div class="mu">${ROLE[x.role] || ''}</div></td><td>${CAT[x.category]}</td><td>${SEV[x.severity]}</td><td style="min-width:180px">${esc(x.description)}<div class="mu">${esc([x.pageContext, x.courseVideoName].filter(Boolean).join('・'))}</div></td>
   <td>${(x.attachments || []).map((a, i) => `<button class="link" onclick="previewAtt('${x._id}',${i})">截圖${i + 1}</button>`).join('') || '—'}</td>
   <td><select onchange="fbPatch('${x._id}',{status:this.value})">${Object.entries(FST).map(([k, v]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td><td><input type="text" value="${esc(x.note)}" style="min-width:120px" onchange="fbPatch('${x._id}',{note:this.value})"></td><td>${fdt(x.createdAt)}</td></tr>`).join('') || '<tr><td colspan="8" class="mu">沒有符合的回報</td></tr>'}</table></div>`;
};
function setFb(k, v) { S.params.f[k] = v; show(); }
function fbPatch(id, b) { act(async () => { await api('/admin/feedback/' + id, 'PATCH', b); toast('已更新'); }); }
function previewAtt(id, n) { act(async () => { const u = await blobUrl(`/feedback/${id}/attachments/${n}`); modal('附件預覽', `<img src="${u}" style="max-width:100%;border-radius:8px"><div class="row"><button onclick="closeModal()">關閉</button></div>`); }); }
const UT = { login: '登入', video_open: '影片點開', question: '提問', short_view: '短影音查看' };
PAGES.ausage = async () => {
  const u = await api('/admin/usage');
  return `<div class="grid">${Object.entries(UT).map(([k, n]) => stat('本月' + n + '次數', u.month[k] || 0)).join('')}</div>
  <div class="card tw"><h2>事件紀錄（最近 50 筆）</h2><table><tr><th>事件</th><th>使用者</th><th>課程</th><th>時間</th></tr>${u.recent.map((e) => `<tr><td>${UT[e.type] || esc(e.type)}</td><td>${esc(e.user ? e.user.name : '—')}</td><td>${esc(e.course || '—')}</td><td>${fdt(e.at)}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">尚無事件</td></tr>'}</table></div>`;
};


/* ========== 首頁（未登入） ========== */
function landingView() {
  const ft = [
    ['qa', '用問的找答案', '用一句話提問，AI 直接從課程影片的逐字稿裡找出答案，不必拖拉進度條。'],
    ['time', '時間點精準回溯', '每個答案都附上來源片段與起訖時間，點一下就跳到影片對應的位置。'],
    ['shield', '有依據才回答', '找不到教材依據時，系統會明確告知「資料不足」，不會硬編答案。'],
    ['teach', '教師輕鬆管理', '上傳影片與逐字稿、管理修課名單，教學內容自動整理成可檢索的片段。'],
    ['chart', '學習與提問紀錄', '學生看得到自己的提問與命中率，教師掌握全班常問的問題。'],
    ['bell', '通知與問題回報', '課程公告即時通知，遇到問題可直接附上截圖回報給管理員。'],
  ];
  const faq = [
    ['AI 的答案是從哪裡來的？', '只根據老師上傳的課程影片逐字稿。每個答案都會列出來源片段與時間點，方便你回到影片核對。'],
    ['如果課程裡沒有提到，會怎麼回答？', '系統會回覆「資料不足以回答」，而不是自行編造內容，讓你知道這個問題需要詢問老師。'],
    ['每天可以問幾個問題？', '預設每位學生每天 5 次，每則問題最多 50 字，網頁與 LINE 合併計算。'],
    ['老師要怎麼加入教學影片？', '教師在後台貼上 YouTube 連結與逐字稿，系統會自動切成片段並建立索引。'],
  ];
  return `<div class="lp">
  <header class="lp-nav" id="lpnav"><div class="lp-w lp-navin">
    <a class="brand" href="/" onclick="S.mode='home';render();return false">${ICON.logo}<span>FocusFlow AI</span></a>
    <nav class="lp-links" id="lplinks"><a href="#features" onclick="lpClose()">功能特色</a><a href="#how" onclick="lpClose()">使用流程</a><a href="#faq" onclick="lpClose()">常見問題</a></nav>
    <div class="lp-cta"><button class="lp-btn ghost" onclick="lpGo('login')">登入</button><button class="lp-btn solid" onclick="lpGo('register')">免費註冊</button></div>
    <button class="lp-burger" aria-label="開啟選單" onclick="lpToggle()">${ICON.menu}</button>
  </div></header>
  <main>
  <section class="lp-hero"><i class="lp-orb o1"></i><i class="lp-orb o2"></i><div class="lp-w lp-herogrid">
    <div class="lp-copy rv">
      <span class="lp-pill">教學影片 AI 問答平台</span>
      <h1>看影片時卡住了？<br><em>問一句，直接跳到答案。</em></h1>
      <p class="lp-sub">FocusFlow AI 把課程影片變成可以對話的教材。提出問題，立刻取得附上來源與時間點的回答，回到影片的對應位置繼續學習。</p>
      <div class="lp-actions"><button class="lp-btn solid lg" onclick="lpGo('register')">開始使用</button><button class="lp-btn ghost lg" onclick="lpGo('login')">已有帳號，登入</button></div>
      <ul class="lp-pts"><li>答案附來源與時間點</li><li>沒有依據就不亂答</li><li>教師免費建立課程</li></ul>
    </div>
    <div class="lp-tilt rv"><div class="lp-mock" aria-label="產品畫面示意">
      <div class="mk-bar"><i></i><i></i><i></i><span>示意畫面</span></div>
      <div class="mk-body">
        <div class="mk-video"><span class="mk-play">${ICON.play}</span><div class="mk-prog"><b></b></div><span class="mk-title">第 7 章　正規化與關聯式模型</span></div>
        <div class="mk-chat">
          <div class="mk-u">主鍵和外鍵有什麼不同？</div>
          <div class="mk-a">主鍵用來唯一識別資料表中的每一列；外鍵則是指向另一張表主鍵的欄位，用來建立兩張表之間的關聯。</div>
          <div class="mk-src"><span class="mk-t">05:12</span><span>主鍵的功用是唯一識別每一筆紀錄……</span></div>
          <div class="mk-in"><span>輸入問題，按 Enter 送出</span><b>送出</b></div>
        </div>
      </div>
    </div></div>
  </div></section>
  <section class="lp-sec" id="features"><div class="lp-w">
    <div class="lp-head rv"><span class="lp-eye">功能特色</span><h2>讓學習更專注，也更有依據</h2><p>從提問、回溯到教學管理，把課程影片變成真正好用的學習工具。</p></div>
    <div class="lp-cards">${ft.map((f, i) => `<article class="lp-card rv" style="--d:${i * 60}ms"><span class="lp-ic">${ftIcon(f[0])}</span><h3>${f[1]}</h3><p>${f[2]}</p></article>`).join('')}</div>
  </div></section>
  <section class="lp-sec alt" id="how"><div class="lp-w">
    <div class="lp-head rv"><span class="lp-eye">使用流程</span><h2>三個步驟，開始提問</h2></div>
    <ol class="lp-steps">
      <li class="rv"><span class="n">1</span><h3>加入課程</h3><p>用 Email 註冊學生帳號，由授課教師加入修課名單。</p></li>
      <li class="rv" style="--d:80ms"><span class="n">2</span><h3>邊看邊問</h3><p>在影片旁的問答面板輸入問題，AI 依課程內容整理答案。</p></li>
      <li class="rv" style="--d:160ms"><span class="n">3</span><h3>點擊回溯</h3><p>點選來源片段，影片自動跳到對應時間點，馬上核對。</p></li>
    </ol>
  </div></section>
  <section class="lp-sec" id="faq"><div class="lp-w lp-narrow">
    <div class="lp-head rv"><span class="lp-eye">常見問題</span><h2>你可能想知道</h2></div>
    <div class="lp-faq rv">${faq.map((f) => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div>
  </div></section>
  <section class="lp-band"><div class="lp-w rv"><h2>準備好讓上課更有效率了嗎？</h2><p>建立帳號，馬上體驗用提問取代拖進度條。</p><div class="lp-actions c"><button class="lp-btn accent lg" onclick="lpGo('register')">免費註冊</button><button class="lp-btn light lg" onclick="lpGo('login')">登入</button></div></div></section>
  </main>
  <footer class="lp-foot"><div class="lp-w"><span class="brand">${ICON.logo}<span>FocusFlow AI</span></span><span class="mu">© ${new Date().getFullYear()} FocusFlow AI・教學影片 AI 問答與時間點回溯平台</span></div></footer>
  </div>`;
}
function lpGo(m) { S.mode = m; render(); window.scrollTo(0, 0); }
function lpToggle() { const n = $('#lpnav'); if (n) n.classList.toggle('open'); }
function lpClose() { const n = $('#lpnav'); if (n) n.classList.remove('open'); }
let rvObs;
function afterRender() {
  if (rvObs) rvObs.disconnect();
  const els = document.querySelectorAll('.rv'); if (!els.length) return;
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach((e) => e.classList.add('in')); return; }
  rvObs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), { threshold: 0.12 });
  els.forEach((e) => rvObs.observe(e));
}


/* ========== 互動與視覺動態（純前端，不影響功能） ========== */
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
function fxPage() {
  const el = $('#page'); if (!el) return;
  if (S.enter) { S.enter = false; el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
  if (REDUCE) return;
  el.querySelectorAll('.stat b').forEach((b) => {   // 數字由 0 滾動到目標值
    const m = /^(\d+(?:\.\d+)?)(%?)$/.exec(b.textContent.trim()); if (!m) return;
    const to = parseFloat(m[1]), dec = (m[1].split('.')[1] || '').length, t0 = performance.now(), D = 700;
    (function tick(t) { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); b.textContent = (to * e).toFixed(dec) + m[2]; if (k < 1) requestAnimationFrame(tick); else b.textContent = m[1] + m[2]; })(t0);
  });
}
(function fxInit() {
  const bar = document.createElement('div'); bar.id = 'fxbar'; document.body.appendChild(bar);
  let tk = false;
  const onScroll = () => { if (tk) return; tk = true; requestAnimationFrame(() => { tk = false;
    const h = document.documentElement, max = h.scrollHeight - innerHeight, y = scrollY;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    const n = document.querySelector('.lp-nav'); if (n) n.classList.toggle('sc', y > 8); }); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (REDUCE) return;
  let raf = 0, ev;
  addEventListener('pointermove', (e) => { ev = e; if (raf) return; raf = requestAnimationFrame(() => { raf = 0;
    const c = ev.target.closest && ev.target.closest('.card,.stat,.lp-card,.ccard');
    if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); c.style.setProperty('--my', (ev.clientY - r.top) + 'px'); }
    const w = document.querySelector('.lp-tilt'), hero = document.querySelector('.lp-hero');
    if (w && hero && hero.contains(ev.target) && innerWidth > 900) { const r = w.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      w.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg'); w.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); }
  }); }, { passive: true });
  document.addEventListener('pointerleave', () => { const w = document.querySelector('.lp-tilt'); if (w) { w.style.setProperty('--ry', '0deg'); w.style.setProperty('--rx', '0deg'); } });
  addEventListener('pointerdown', (e) => {   // 按鈕水波紋
    const b = e.target.closest && e.target.closest('.lp-btn,button.p'); if (!b || b.disabled || b.classList.contains('is-loading')) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'rip';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s); setTimeout(() => s.remove(), 650); }, { passive: true });
})();


/* ========== 密碼顯示／隱藏（所有密碼欄位自動套用） ========== */
(function pwToggle() {
  const EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a17.7 17.7 0 0 1 4.1-4.9M9.9 5.2A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a17.8 17.8 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/></svg>';
  function enhance() {
    document.querySelectorAll('input[type="password"]').forEach((inp) => {
      if (inp.closest('.pwf')) return;
      const w = document.createElement('span'); w.className = 'pwf' + (inp.classList.contains('sp') ? ' sp' : '');
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pwt'; b.setAttribute('aria-label', '顯示密碼'); b.innerHTML = EYE; b.tabIndex = -1;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = show ? OFF : EYE; b.setAttribute('aria-label', show ? '隱藏密碼' : '顯示密碼'); inp.focus(); });
      w.appendChild(b);
    });
  }
  let t = 0;
  new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; enhance(); }, 0); }).observe(document.body, { childList: true, subtree: true });
  enhance();
})();

/* ========== 啟動 ========== */
setInterval(() => { if (S.user && !document.hidden && !S.user.mustChange) refreshUnread(); }, 60000);   // 每分鐘更新未讀數（登入後也有效）
(async function boot() {
  try { S.cfg = await (await fetch('/api/config')).json(); } catch (e) {}
  if (S.token) { try { S.user = (await api('/auth/me')).user; await start(); return; } catch (e) { S.token = null; S.user = null; } }
  render();
})();
