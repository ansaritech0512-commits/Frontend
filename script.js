/* ===== config ===== */
/* Public settings only. NEVER put API keys or secrets in frontend files. */
window.JA = window.JA || {};
JA.config = {
  // Backend address. Keep https:// in front.
  // ('' is used automatically when server.js itself serves this page.)
  API_BASE: location.host === 'mustak-production.up.railway.app' || location.port === '3000'
    ? '' : 'https://mustak-production.up.railway.app',
  // true = look at the screens without a backend. No login, sample data, nothing is saved.
  // Keep false in production.
  PREVIEW: false,
  VERSION: '1.0.0',
  DEVELOPER: 'Aamir',
  WEBSITE: '',
  SUPPORT_EMAIL: ''
};

/* Endpoints: change here if server.js uses different paths.
   All of these are served by server.js. */
JA.endpoints = {
  sendOtp: '/auth/send-otp',
  verifyOtp: '/auth/verify-otp',
  backupLogin: '/auth/backup-login',
  chats: '/api/chats',
  chat: '/api/chat',
  settings: '/api/settings',
  upload: '/api/upload',
  export: '/api/export',
  account: '/api/account',

  me: '/api/me',
  messages: id => `/api/chats/${encodeURIComponent(id)}/messages`,
  oneChat: id => `/api/chats/${encodeURIComponent(id)}`,
  message: (c, m) => `/api/chats/${encodeURIComponent(c)}/messages/${encodeURIComponent(m)}`,
  feedback: id => `/api/messages/${encodeURIComponent(id)}/feedback`,
  search: '/api/search',
  notifications: '/api/notifications',
  backupCodes: '/api/backup-codes',
  sessions: '/api/sessions',
  securityLog: '/api/security/activity',
  stats: '/api/stats',
  files: '/api/files',
  cache: '/api/cache',
  logout: '/auth/logout',
  support: '/api/support',
  passwordLogin: '/auth/password-login'
};

/* ===== i18n ===== */
/* Main interface labels in 5 languages. Missing keys fall back to English. */
(() => {
  const keys = 'chats explore settings profile newChat search all pinned ai archived message save edit logout welcome signin google noPassword backup verify resend continue people stories'.split(' ');
  const rows = {
    en: ['Chats','Explore','Settings','Profile','New Chat','Search chats...','All','Pinned','AI','Archived','Message Just AI...','Save','Edit Profile','Logout','Welcome Back','Sign in with your email to continue','Continue with Google','No password required','Use Backup Code','Verify & Continue','Resend OTP','Continue','People','Stories'],
    hi: ['चैट','खोजें','सेटिंग्स','प्रोफ़ाइल','नई चैट','चैट खोजें...','सभी','पिन','AI','आर्काइव','Just AI को संदेश...','सहेजें','प्रोफ़ाइल बदलें','लॉग आउट','वापसी पर स्वागत है','जारी रखने के लिए Gmail से साइन इन करें','Google से जारी रखें','पासवर्ड की ज़रूरत नहीं','बैकअप कोड इस्तेमाल करें','जाँचें और आगे बढ़ें','OTP दोबारा भेजें','आगे बढ़ें','लोग','स्टोरी'],
    fr: ['Discussions','Explorer','Paramètres','Profil','Nouveau chat','Rechercher...','Tout','Épinglés','IA','Archivés','Écrire à Just AI...','Enregistrer','Modifier le profil','Déconnexion','Bon retour','Connectez-vous avec Gmail','Continuer avec Google','Aucun mot de passe requis','Utiliser un code de secours','Vérifier et continuer','Renvoyer le code','Continuer','Contacts','Stories'],
    de: ['Chats','Entdecken','Einstellungen','Profil','Neuer Chat','Chats suchen...','Alle','Angeheftet','KI','Archiviert','Nachricht an Just AI...','Speichern','Profil bearbeiten','Abmelden','Willkommen zurück','Mit Gmail anmelden','Weiter mit Google','Kein Passwort nötig','Backup-Code verwenden','Prüfen und weiter','Code erneut senden','Weiter','Personen','Stories'],
    es: ['Chats','Explorar','Ajustes','Perfil','Nuevo chat','Buscar chats...','Todos','Fijados','IA','Archivados','Escribe a Just AI...','Guardar','Editar perfil','Cerrar sesión','Bienvenido de nuevo','Inicia sesión con Gmail','Continuar con Google','No se necesita contraseña','Usar código de respaldo','Verificar y continuar','Reenviar código','Continuar','Personas','Historias']
  };
  JA.lang = 'en';
  JA.t = key => {
    const i = keys.indexOf(key);
    return i < 0 ? key : (rows[JA.lang] || rows.en)[i];
  };
})();

/* ===== ui ===== */
/* DOM helper, icons, toasts, modals, menus. */
(() => {
  const P = {
    plus:'M12 5v14M5 12h14', search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 4 4', menu:'M4 7h16M4 12h16M4 17h16',
    filter:'M4 6h16M7 12h10M10 18h4', chat:'M4 5h16v11H9l-5 4z', star:'M12 3l2.6 6L21 12l-6.4 3L12 21l-2.6-6L3 12l6.4-3z',
    gear:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0-6v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1',
    user:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6', pin:'M9 3h6l-1 7 3 3H7l3-3zM12 13v8',
    phone:'M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z', video:'M3 7h12v10H3zM15 10l6-3v10l-6-3',
    more:'M12 5h.01M12 12h.01M12 19h.01', back:'M19 12H5m6-7-7 7 7 7', right:'M9 5l7 7-7 7', close:'M6 6l12 12M18 6 6 18',
    copy:'M8 8h12v12H8zM4 16V4h12', redo:'M20 11a8 8 0 1 0-2 6m2-12v6h-6', up:'M7 11v9H4v-9zm0 0 4-8c2 0 3 1 2 4l-1 3h7a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 1H7',
    down:'M7 13V4H4v9zm0 0 4 8c2 0 3-1 2-4l-1-3h7a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-1H7', share:'M14 5l7 6-7 6v-4c-6 0-9 2-11 6 0-7 4-10 11-10z',
    edit:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4', trash:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7', smile:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01',
    clip:'M20 11l-8 8a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8', image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
    mic:'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', send:'M4 12 21 4l-6 17-3-7z', stop:'M7 7h10v10H7z',
    bell:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6',
    lock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', db:'M4 6c0-4 16-4 16 0s-16 4-16 0zm0 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
    globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-6 6-6 12 0 18 6-6 6-12 0-18', help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9a2.5 2.5 0 1 1 3.5 2.300c-1 .5-1 1-1 2M12 17h.01',
    info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7h.01', moon:'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z',
    sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
    monitor:'M3 5h18v11H3zM9 20h6M12 16v4', code:'M9 7l-5 5 5 5m6-10 5 5-5 5', book:'M3 8l9-4 9 4-9 4zM7 10v6c3 2 7 2 10 0v-6', pen:'M4 20c6-1 12-7 16-16-9 2-15 8-16 16zm0 0 7-7',
    lang:'M4 6h9M8.5 4v2c0 4-2 7-5 9m3-6c1 3 3 5 6 6m0 5 4-10 4 10m-6.500-3h5', flask:'M10 3h4m-3 0v6l-6 10a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-6-10V3',
    palette:'M12 3a9 9 0 0 0 0 18c3 0 0-4 3-4h3a3 3 0 0 0 3-3c0-6-4-11-9-11zM8 9h.01M12 7h.01M16 9h.01M7 14h.01', file:'M6 3h8l4 4v14H6zM14 3v4h4', check:'M5 12l5 5L20 7'
  };

  // uploaded files live on the backend, which may be another domain
  JA.fileUrl = u => (u && u.startsWith('/api/') ? JA.config.API_BASE + u : u);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;               // only for trusted / escaped markup
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(Infinity).filter(c => c != null && c !== false));
    return el;
  }

  const icon = name => h('span', { class: 'ic', 'aria-hidden': 'true', html:
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${P[name] || P.star}"/></svg>` });

  const iconBtn = (name, label, onclick, extra = '') =>
    h('button', { type: 'button', class: 'icon-btn ' + extra, 'aria-label': label, title: label, onclick }, icon(name));

  const logo = (size = '') => h('span', { class: 'logo ' + size, 'aria-hidden': 'true' }, icon('star'));

  function toast(msg, kind = 'info') {
    const box = document.getElementById('toasts');
    const t = h('div', { class: 'toast ' + kind }, msg);
    box.append(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), 4200);
  }

  function modal(title, body, { wide = false } = {}) {
    const previous = document.activeElement;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); previous && previous.focus && previous.focus(); };
    const onKey = e => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      const f = [...wrap.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    const wrap = h('div', { class: 'overlay', onclick: e => e.target === wrap && close() },
      h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('header', { class: 'modal-head' }, h('h2', {}, title), iconBtn('close', 'Close', () => close())),
        h('div', { class: 'modal-body' }, body)));
    document.body.append(wrap);
    document.addEventListener('keydown', onKey);
    const first = wrap.querySelector('input,textarea,select') || wrap.querySelector('button');
    first && first.focus();
    return { close, el: wrap };
  }

  function confirmBox(title, text, yes = 'Confirm') {
    return new Promise(resolve => {
      let answered = false;
      const done = v => { if (!answered) { answered = true; resolve(v); } };
      const m = modal(title, [h('p', {}, text), h('div', { class: 'row end' },
        h('button', { class: 'btn ghost', onclick: () => { done(false); m.close(); } }, 'Cancel'),
        h('button', { class: 'btn danger', onclick: () => { done(true); m.close(); } }, yes))]);
      new MutationObserver((_, o) => { if (!m.el.isConnected) { o.disconnect(); done(false); } }).observe(document.body, { childList: true });
    });
  }

  function menu(anchor, items) {
    document.querySelector('.pop')?.remove();
    const pop = h('div', { class: 'pop', role: 'menu' }, items.filter(Boolean).map(([label, ic, fn]) =>
      h('button', { role: 'menuitem', onclick: () => { pop.remove(); fn(); } }, icon(ic), label)));
    document.body.append(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px';
    pop.style.top = Math.max(8, r.bottom + pop.offsetHeight + 8 > innerHeight ? r.top - pop.offsetHeight - 4 : r.bottom + 4) + 'px';
    setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }));
    pop.addEventListener('keydown', e => e.key === 'Escape' && (pop.remove(), anchor.focus()));
    pop.querySelector('button')?.focus();
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied', 'ok'); }
    catch { toast('Copy is blocked by this browser', 'error'); }
  }

  const time = d => d ? new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const date = d => d ? new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const bytes = n => n == null ? '—' : n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  const skeleton = (n = 3) => h('div', { class: 'skeletons', 'aria-label': 'Loading' }, Array.from({ length: n }, () => h('div', { class: 'skeleton' })));

  Object.assign(JA, { h, icon, iconBtn, logo, toast, modal, confirmBox, menu, copy, time, date, bytes, skeleton });
})();

/* ===== markdown ===== */
/* Small, safe Markdown renderer: everything is HTML-escaped first. */
(() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  function highlight(code) {
    const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|(?:^|(?<=\s))#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|class|import|from|export|new|await|async|try|catch|throw|def|print|in|not|and|or|None|True|False|true|false|null|undefined|public|static|void|int|string|SELECT|FROM|WHERE)\b|\b(\d+(?:\.\d+)?)\b/g;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
      out += esc(code.slice(last, m.index)) + `<span class="tok-${cls}">${esc(m[0])}</span>`;
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  const inline = s => s.split(/(`[^`\n]+`)/).map((part, i) => i % 2
    ? `<code>${esc(part.slice(1, -1))}</code>`
    : esc(part)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')).join('');

  const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

  JA.markdown = src => {
    const lines = String(src ?? '').replace(/\r/g, '').split('\n');
    const out = [];
    let i = 0;
    const isBlock = l => /^(```|#{1,4} |\s*[-*] |\s*\d+\. |> )/.test(l);
    while (i < lines.length) {
      const l = lines[i];
      let m;
      if ((m = l.match(/^```(\w*)/))) {
        const code = [];
        for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i]);
        i++;
        out.push(`<div class="code"><div class="code-head"><span>${esc(m[1] || 'code')}</span><button type="button" data-copy-code>Copy</button></div><pre><code>${highlight(code.join('\n'))}</code></pre></div>`);
      } else if (l.includes('|') && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] || '')) {
        const head = cells(l), rows = [];
        for (i += 2; i < lines.length && lines[i].includes('|'); i++) rows.push(cells(lines[i]));
        out.push(`<div class="table-wrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      } else if ((m = l.match(/^(#{1,4}) (.*)/))) {
        out.push(`<h${m[1].length + 2}>${inline(m[2])}</h${m[1].length + 2}>`); i++;
      } else if (/^\s*([-*]|\d+\.) /.test(l)) {
        const ordered = /^\s*\d/.test(l), re = ordered ? /^\s*\d+\. / : /^\s*[-*] /, items = [];
        const start = ordered ? parseInt(l, 10) : 1;
        for (; i < lines.length && re.test(lines[i]); i++) items.push(`<li>${inline(lines[i].replace(re, ''))}</li>`);
        out.push(ordered ? `<ol start="${start}">${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`);
      } else if (l.startsWith('> ')) {
        out.push(`<blockquote>${inline(l.slice(2))}</blockquote>`); i++;
      } else if (!l.trim()) { i++; }
      else {
        const para = [l];
        for (i++; i < lines.length && lines[i].trim() && !isBlock(lines[i]); i++) para.push(lines[i]);
        out.push(`<p>${para.map(inline).join('<br>')}</p>`);
      }
    }
    return out.join('');
  };
})();

/* ===== api ===== */
/* One place for every backend call. Success is only reported on a 2xx response. */
(() => {
  class ApiError extends Error {
    constructor(message, status, data) { super(message); this.status = status; this.data = data || {}; }
  }

  async function api(path, { method = 'GET', body, signal, raw } = {}) {
    if (JA.config.PREVIEW) throw new ApiError('Preview mode: no backend connected, nothing was saved or sent.', 0);
    const headers = {};
    const token = JA.session.token();
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
    let res;
    try {
      res = await fetch(JA.config.API_BASE + path, { method, headers, body, signal, credentials: 'include' });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new ApiError('Cannot reach the server. Setup required: run server.js and check API_BASE.', 0);
    }
    if (raw && res.ok) return res.blob();
    let data = null;
    try { data = await res.json(); } catch { /* not JSON */ }
    if (res.ok) {
      if (res.status !== 204 && data === null) throw new ApiError('Setup required: the server did not return JSON for ' + path, res.status);
      return data || {};
    }
    if (res.status === 401 && (token || JA.session.cookie)) { JA.session.clear(); location.hash = '#/login'; }
    const msg = data?.message || data?.error ||
      (res.status === 404 ? 'Setup required: backend has no endpoint ' + path :
       res.status === 429 ? 'Too many attempts. Please wait and try again.' : `Request failed (${res.status})`);
    throw new ApiError(msg, res.status, data);
  }

  /* Run an action, toast the outcome. Returns the data, or null on failure. */
  async function attempt(promise, success) {
    try {
      const data = await promise;
      if (success) JA.toast(success, 'ok');
      return data ?? {};
    } catch (e) {
      if (e.name !== 'AbortError') JA.toast(e.message, 'error');
      return null;
    }
  }

  async function download(path, filename) {
    const blob = await attempt(api(path, { raw: true }));
    if (!(blob instanceof Blob)) return;
    const a = JA.h('a', { href: URL.createObjectURL(blob), download: filename });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  JA.session = {
    token: () => { try { return localStorage.getItem('ja_token'); } catch { return null; } },
    set: t => { try { localStorage.setItem('ja_token', t); } catch { /* cookie session still works */ } JA.session.cookie = true; },
    clear: () => { try { localStorage.removeItem('ja_token'); } catch {} JA.session.cookie = false; JA.live?.stop(); JA.state && JA.store.reset(); },
    cookie: false,
    active: () => JA.config.PREVIEW || !!JA.session.token() || JA.session.cookie
  };

  Object.assign(JA, { api, attempt, download, ApiError });
})();

/* ===== store ===== */
/* App state, settings + theme. */
(() => {
  const DEFAULTS = {
    theme: 'dark', accent: '#7c3aed', fontSize: 'medium', wallpaper: 'stars', compact: false, animations: true,
    bubbleStyle: 'rounded', enterToSend: true, autoTitle: true, defaultAssistant: 'general', model: '',
    memory: true, history: true, dataUsage: false,
    notifyAI: true, push: false, sound: true, preview: true, desktop: false, quiet: false, quietFrom: '22:00', quietTo: '07:00',
    personality: 'friendly', length: 'balanced', tone: 'neutral', aiLanguage: 'English', instructions: '', language: 'en', chatTheme: 'none'
  };

  const ASSISTANTS = [
    { id: 'general', name: 'Just AI Assistant', card: 'General AI', desc: 'Ask anything.', icon: 'star', color: '#4c1d95' },
    { id: 'coding', name: 'Coding Helper', card: 'Coding Assistant', desc: 'Programming and debugging.', icon: 'code', color: '#3730a3' },
    { id: 'study', name: 'Study Buddy', card: 'Study Buddy', desc: 'Learning and explanations.', icon: 'book', color: '#2563eb' },
    { id: 'writing', name: 'Writing Assistant', card: 'Writing Assistant', desc: 'Content and writing.', icon: 'pen', color: '#be185d' },
    { id: 'translate', name: 'Translation AI', card: 'Translation AI', desc: 'Translate languages.', icon: 'lang', color: '#7c6fd6' },
    { id: 'research', name: 'Research Assistant', card: 'Research Assistant', desc: 'Research and analysis.', icon: 'flask', color: '#0f766e' },
    { id: 'image', name: 'Image Generator', card: 'Image Generator', desc: 'Describe a picture (needs backend support).', icon: 'palette', color: '#d97706' },
    { id: 'openai', name: 'OpenAI Bot', card: 'OpenAI Bot (Pro)', desc: 'Chat with OpenAI. Needs Just AI Pro.', icon: 'flask', color: '#10a37f', pro: true }
  ];

  const cached = () => { try { return JSON.parse(localStorage.getItem('ja_settings')) || {}; } catch { return {}; } };

  JA.ASSISTANTS = ASSISTANTS;
  JA.assistant = id => ASSISTANTS.find(a => a.id === id) || ASSISTANTS[0];
  JA.state = { user: null, chats: [], messages: {}, filter: 'all', activeId: null, settings: { ...DEFAULTS, ...cached() }, notifications: [], loaded: false, chatsError: '' };

  const listeners = new Set();
  const emit = () => listeners.forEach(fn => fn());

  function applySettings() {
    const s = JA.state.settings, root = document.documentElement;
    const theme = s.theme === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : s.theme;
    root.dataset.theme = theme;
    root.dataset.font = s.fontSize;
    root.dataset.wallpaper = s.wallpaper;
    root.dataset.bubble = s.bubbleStyle;
    root.dataset.chatTheme = JA.state.user && !JA.state.user.pro ? 'none' : s.chatTheme || 'none';
    root.classList.toggle('compact', !!s.compact);
    root.classList.toggle('no-anim', !s.animations);
    root.style.setProperty('--primary', s.accent);
    JA.lang = s.language;
    root.lang = s.language;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }

  /* Applies immediately; "Saved" is shown only after the backend confirms. */
  async function saveSettings(patch) {
    Object.assign(JA.state.settings, patch);
    try { localStorage.setItem('ja_settings', JSON.stringify(JA.state.settings)); } catch {}
    applySettings();
    try {
      await JA.api(JA.endpoints.settings, { method: 'PUT', body: patch });
      JA.toast('Saved', 'ok');
    } catch (e) {
      JA.toast('Applied on this device only. Not saved to server: ' + e.message, 'error');
    }
  }

  function previewData() {
    const now = Date.now(), ago = m => new Date(now - m * 60000).toISOString();
    const rows = [['general', 'Hello! How can I help you today?', 1, true], ['coding', "Here's a Python example...", 2], ['study', "Let's learn something new!"], ['image', 'Here is your image...'], ['translate', 'Bonjour! Comment ça va ?'], ['research', 'Summary is ready.']];
    JA.state.user = { name: 'Preview User', username: 'preview', email: 'preview@example.com', bio: 'Sample profile (preview mode)' };
    JA.state.chats = rows.map(([a, last, unread, pinned], i) => ({ id: 'p' + i, assistant: a, title: JA.assistant(a).name, last, unread: unread || 0, pinned: !!pinned, updatedAt: ago(i * 47 + 1) }));
    JA.state.messages.p0 = [
      { id: 'm1', role: 'user', content: 'Hello Just AI!', createdAt: ago(3) },
      { id: 'm2', role: 'assistant', content: "Hello! 👋\nI'm Just AI, your personal AI assistant.\nHow can I help you today?", createdAt: ago(2) },
      { id: 'm3', role: 'user', content: 'Give me some startup ideas in tech', createdAt: ago(1) },
      { id: 'm4', role: 'assistant', content: "✨ Sample formatting:\n\n1. **AI Study Platform** – Personalized learning\n2. **Local Shop Marketplace** – Digital commerce\n\n| Idea | Effort |\n|---|---|\n| Study app | Medium |\n\n```js\nconst idea = \"Just AI\"; // sample\n```", createdAt: ago(1) }
    ];
  }

  /* Maps server shapes (Mongo _id etc.) to what the UI uses. */
  const chatFrom = c => ({ ...c, id: c.id || c._id, assistant: c.assistant || 'general', title: c.title || 'New chat',
    last: c.last || c.lastMessage || '', unread: c.unread || 0, updatedAt: c.updatedAt || c.createdAt });
  const msgFrom = m => ({ ...m, id: m.id || m._id, role: m.role === 'user' ? 'user' : 'assistant', content: m.content ?? m.text ?? '' });

  async function load() {
    if (JA.state.loaded) return;
    JA.state.loaded = true;
    if (JA.config.PREVIEW) { previewData(); return emit(); }
    const E = JA.endpoints;
    const [me, settings, chats, notes] = await Promise.allSettled([JA.api(E.me), JA.api(E.settings), JA.api(E.chats), JA.api(E.notifications)]);
    if (me.status === 'fulfilled') JA.state.user = me.value.user || me.value;
    if (settings.status === 'fulfilled') { Object.assign(JA.state.settings, settings.value.settings || settings.value); applySettings(); }
    if (chats.status === 'fulfilled') { JA.state.chats = (chats.value.chats || (Array.isArray(chats.value) ? chats.value : [])).map(chatFrom); JA.state.chatsError = ''; }
    else JA.state.chatsError = chats.reason.message;
    if (notes.status === 'fulfilled') JA.state.notifications = notes.value.notifications || [];
    applySettings();
    emit();
  }

  JA.store = {
    applySettings, saveSettings, load, emit, chatFrom, msgFrom,
    subscribe: fn => (listeners.add(fn), () => listeners.delete(fn)),
    reset() { Object.assign(JA.state, { user: null, chats: [], messages: {}, activeId: null, notifications: [], loaded: false }); },
    chat: id => JA.state.chats.find(c => c.id === id)
  };

  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => JA.state.settings.theme === 'system' && applySettings());
})();

/* ===== auth ===== */
/* Email → OTP, or email + 10-digit backup code. No passwords, no fake login. */
(() => {
  const { h, icon, logo, t } = JA;
  const pending = { email: '', expiresAt: 0, resendAt: 0, signup: null };
  let timer = null;

  /* random id kept in this browser, so the server can tell a new device from a known one */
  const deviceId = () => {
    try {
      let id = localStorage.getItem('ja_device');
      if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('ja_device', id); }
      return id;
    } catch { return ''; }
  };

  const card = (...kids) => h('main', { class: 'auth' }, h('section', { class: 'auth-card' }, kids));
  const backLink = () => h('a', { class: 'icon-btn auth-back', href: '#/login', 'aria-label': 'Back to login' }, icon('back'));
  const rule = () => h('p', { class: 'rule' }, 'No valid OTP, password or backup code = No login.');
  const status = () => h('p', { class: 'form-status', role: 'alert' });
  const say = (el, msg, kind = 'error') => { el.textContent = msg; el.className = 'form-status ' + kind; };

  function finish(data, el) {
    if (!data.user) return say(el, 'Server did not return a session, so you are not logged in.');
    if (data.token) JA.session.set(data.token); else JA.session.cookie = true;
    pending.email = ''; pending.expiresAt = 0; pending.signup = null;
    say(el, 'Verified. Opening your chats…', 'ok');
    setTimeout(() => { location.hash = '#/chats'; }, 600);
  }

  async function requestOtp(email, el) {
    say(el, 'Sending OTP…', 'info');
    try {
      const data = await JA.api(JA.endpoints.sendOtp, { method: 'POST', body: { email, signup: pending.signup || undefined } });
      if (!data.otpSent) return say(el, 'Server did not confirm that an OTP was sent.');
      pending.email = data.email;
      pending.expiresAt = Date.now() + data.expiresIn * 1000;
      pending.resendAt = Date.now() + data.resendIn * 1000;
      say(el, 'OTP sent to ' + pending.email, 'ok');
      if (location.hash !== '#/otp') location.hash = '#/otp';
    } catch (e) { say(el, e.message); }
  }

  function login() {
    const el = status();
    const email = h('input', { class: 'field', id: 'email', type: 'email', autocomplete: 'email', placeholder: 'you@gmail.com', value: pending.email, required: true });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, 'Send OTP');
    const form = h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) return say(el, 'Enter a valid email address.');
      go.disabled = true;
      pending.signup = null;
      await requestOtp(email.value.trim(), el);
      go.disabled = false;
    } }, h('label', { for: 'email' }, 'Email address'), email, go);
    return card(logo('xl'), h('h1', {}, 'Just AI'), h('h2', {}, t('welcome')), h('p', { class: 'muted' }, t('signin')), form,
      h('div', { class: 'or' }, 'or'),
      h('a', { class: 'btn outline', href: '#/password' }, 'Login with password'), h('a', { class: 'btn outline', href: '#/signup' }, 'Create account'),
      h('a', { class: 'btn outline', href: '#/backup' }, t('backup')), el, rule(), h('p', { class: 'muted small' }, 'Secure • Private • Yours'));
  }

  function otp() {
    const el = status(), count = h('p', { class: 'muted small' });
    const known = !!pending.expiresAt;
    const input = h('input', { class: 'field code-input', id: 'otp', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: '6-digit OTP', 'aria-label': '6-digit OTP', disabled: !known });
    const verify = h('button', { class: 'btn primary block', type: 'submit', disabled: !known }, t('verify'));
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); });
    const form = h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (input.value.length !== 6) return say(el, 'Enter all 6 digits.');
      if (Date.now() > pending.expiresAt) return say(el, 'OTP expired. Tap Resend OTP.');
      verify.disabled = true; say(el, 'Verifying…', 'info');
      try { finish(await JA.api(JA.endpoints.verifyOtp, { method: 'POST', body: { email: pending.email, otp: input.value, deviceId: deviceId() } }), el); }
      catch (err) { say(el, err.message); input.value = ''; input.focus(); }
      verify.disabled = false;
    } }, input, verify);
    const resend = h('button', { class: 'link', disabled: true, onclick: async () => { resend.disabled = true; input.value = ''; await requestOtp(pending.email, el); } }, t('resend'));
    const tick = () => {
      if (!pending.expiresAt) return;
      const left = Math.max(0, Math.ceil((pending.expiresAt - Date.now()) / 1000)), gap = Math.max(0, Math.ceil((pending.resendAt - Date.now()) / 1000));
      count.textContent = left ? `Expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}${gap ? ` · Resend in ${gap}s` : ''}` : 'OTP expired';
      resend.disabled = gap > 0 && left > 0;
    };
    timer = setInterval(tick, 500); tick();
    if (!known) say(el, 'No OTP has been sent yet. Go back and enter your email.', 'info');
    requestAnimationFrame(() => input.focus());
    return card(backLink(), h('span', { class: 'badge-round gmail', 'aria-label': 'Email' }, 'M'), h('h2', {}, 'Verify your email'),
      h('p', { class: 'muted' }, 'Enter the 6-digit OTP sent to your email'), pending.email && h('p', { class: 'email' }, pending.email), form, el, count, resend, rule());
  }

  function BackupCodeInput() {
    const el = h('input', { class: 'field code-input', id: 'code', inputmode: 'numeric', autocomplete: 'off', placeholder: '1234 5678 90', maxlength: 12, required: true });
    el.addEventListener('input', () => {
      const d = el.value.replace(/\D/g, '').slice(0, 10);
      el.value = [d.slice(0, 4), d.slice(4, 8), d.slice(8)].filter(Boolean).join(' ');
    });
    return { el, value: () => el.value.replace(/\D/g, '') };
  }

  function backup() {
    const el = status(), code = BackupCodeInput();
    const email = h('input', { class: 'field', id: 'email', type: 'email', autocomplete: 'email', placeholder: 'you@gmail.com', required: true });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, t('continue'));
    const form = h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (!/^\S+@\S+\.\S+$/.test(email.value)) return say(el, 'Enter a valid email address.');
      if (code.value().length !== 10) return say(el, 'The backup code must be exactly 10 digits.');
      go.disabled = true; say(el, 'Checking…', 'info');
      try { finish(await JA.api(JA.endpoints.backupLogin, { method: 'POST', body: { email: email.value.trim(), code: code.value(), deviceId: deviceId() } }), el); }
      catch (err) { say(el, err.message); }
      go.disabled = false;
    } }, h('label', { for: 'email' }, 'Email address'), email, h('label', { for: 'code' }, '10-digit backup code'), code.el, go);
    const help = (title, text) => h('button', { class: 'link', onclick: () => JA.modal(title, h('p', {}, text)) }, title);
    return card(backLink(), h('span', { class: 'badge-round' }, icon('shield')), h('h2', {}, t('backup')), h('p', { class: 'muted' }, 'Enter your 10-digit backup code'), form, el,
      h('div', { class: 'row between' },
        help('Get a new code', 'Sign in with email OTP, then open Settings → Security → Generate backup codes.'),
        help('Need help?', 'Each backup code should work only once. If you cannot use Gmail and have no unused code, contact support.' + (JA.config.SUPPORT_EMAIL ? ' ' + JA.config.SUPPORT_EMAIL : ''))),
      rule());
  }

  function passwordView() {
    const el = status();
    const id = h('input', { class: 'field', id: 'who', autocomplete: 'username', placeholder: 'Email or username' });
    const pass = h('input', { class: 'field', id: 'pass', type: 'password', autocomplete: 'current-password', placeholder: 'Password' });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, 'Login');
    const form = h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (!id.value.trim() || !pass.value) return say(el, 'Enter email/username and password.');
      go.disabled = true; say(el, 'Checking…', 'info');
      try { finish(await JA.api(JA.endpoints.passwordLogin, { method: 'POST', body: { id: id.value.trim(), password: pass.value, deviceId: deviceId() } }), el); }
      catch (err) { say(el, err.message); }
      go.disabled = false;
    } }, h('label', { for: 'who' }, 'Email or username'), id, h('label', { for: 'pass' }, 'Password'), pass, go);
    return card(backLink(), h('span', { class: 'badge-round' }, icon('lock')), h('h2', {}, 'Login with password'), form, el,
      h('p', { class: 'muted small' }, 'Forgot password? Go back and sign in with email OTP.'), rule());
  }

  function signup() {
    const el = status();
    const input = (id, label, props) => { const x = h('input', { class: 'field', id, ...props }); return [x, [h('label', { for: id }, label), x]]; };
    const [name, a] = input('su-name', 'Full name', { autocomplete: 'name', maxlength: 60 });
    const [username, b] = input('su-user', 'Username', { autocomplete: 'username', maxlength: 30 });
    const [email, c] = input('su-email', 'Email address', { type: 'email', autocomplete: 'email' });
    const [password, d] = input('su-pass', 'Password (min 8 characters)', { type: 'password', autocomplete: 'new-password', maxlength: 128 });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, 'Send OTP');
    const form = h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (!name.value.trim()) return say(el, 'Enter your name.');
      if (!/^[a-z0-9_.]{3,30}$/i.test(username.value.trim())) return say(el, 'Username: 3-30 letters, numbers, _ or .');
      if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) return say(el, 'Enter a valid email address.');
      if (password.value.length < 8) return say(el, 'Password must be at least 8 characters.');
      go.disabled = true;
      pending.signup = { name: name.value.trim(), username: username.value.trim(), password: password.value };
      await requestOtp(email.value.trim(), el);
      go.disabled = false;
    } }, a, b, c, d, go);
    return card(backLink(), h('h2', {}, 'Create account'), h('p', { class: 'muted small' }, 'We verify your email with an OTP.'), form, el, rule());
  }

  JA.auth = {
    views: { login, otp, backup, password: passwordView, signup },
    cleanup: () => clearInterval(timer),
    BackupCodeInput,
    async logout(everywhere) {
      try { await JA.api(JA.endpoints.logout, { method: 'POST', body: { all: !!everywhere } }); }
      catch (e) { if (everywhere) return JA.toast('Other devices were not logged out: ' + e.message, 'error'); }
      pending.email = ''; pending.expiresAt = 0;
      JA.session.clear();
      location.hash = '#/login';
    }
  };
})();

/* ===== sidebar ===== */
/* Sidebar: brand, new chat, search, filters, conversation list, nav, Pro banner. */
(() => {
  const { h, icon, iconBtn, logo, t } = JA;

  const avatar = (assistantId, size = '') => {
    const a = JA.assistant(assistantId);
    return h('span', { class: 'avatar ' + size, style: `--av:${a.color}`, 'aria-hidden': 'true' }, icon(a.icon));
  };

  const userAvatar = (size = '') => {
    const u = JA.state.user || {};
    return h('span', { class: 'avatar user ' + size }, /^(https?:|data:image\/|\/)/.test(u.avatar || '') ? h('img', { src: JA.fileUrl(u.avatar), alt: '' }) : (u.name || 'U')[0].toUpperCase());
  };

  function newChat(assistantId) {
    const id = assistantId || JA.state.settings.defaultAssistant;
    if (JA.assistant(id).pro && !JA.state.user?.pro && !JA.config.PREVIEW) { location.hash = '#/pro'; return; }
    const chat = { id: 'new-' + Date.now(), assistant: id, title: JA.assistant(id).name, last: '', unread: 0, updatedAt: new Date().toISOString(), draft: true };
    JA.state.chats = JA.state.chats.filter(c => !c.draft);
    JA.state.chats.unshift(chat);
    JA.state.messages[chat.id] = [];
    location.hash = '#/chats/' + chat.id;
    JA.store.emit();
  }

  async function updateChat(chat, patch) {
    if (!chat.draft && !JA.config.PREVIEW && !(await JA.attempt(JA.api(JA.endpoints.oneChat(chat.id), { method: 'PATCH', body: patch })))) return;
    Object.assign(chat, patch);
    if (JA.config.PREVIEW) JA.toast('Preview only, not saved');
    JA.store.emit();
  }

  async function deleteChat(chat) {
    if (!(await JA.confirmBox('Delete chat', `Delete “${chat.title}”? This cannot be undone.`, 'Delete'))) return;
    if (!chat.draft && !JA.config.PREVIEW && !(await JA.attempt(JA.api(JA.endpoints.oneChat(chat.id), { method: 'DELETE' }), 'Chat deleted'))) return;
    JA.state.chats = JA.state.chats.filter(c => c !== chat);
    delete JA.state.messages[chat.id];
    if (JA.state.activeId === chat.id) location.hash = '#/chats';
    JA.store.emit();
  }

  const chatMenu = (anchor, c) => JA.menu(anchor, [
    [c.pinned ? 'Unpin' : 'Pin', 'pin', () => updateChat(c, { pinned: !c.pinned })],
    [c.archived ? 'Unarchive' : 'Archive', 'db', () => updateChat(c, { archived: !c.archived })],
    ['Delete chat', 'trash', () => deleteChat(c)]
  ]);

  function list() {
    const f = JA.state.filter;
    const items = JA.state.chats
      .filter(c => f === 'archived' ? c.archived : !c.archived && (f === 'pinned' ? c.pinned : f === 'ai' ? c.assistant !== 'general' : true))
      .sort((a, b) => (b.pinned - a.pinned) || new Date(b.updatedAt) - new Date(a.updatedAt));
    if (!items.length) return h('p', { class: 'empty small' }, JA.state.chatsError || (f === 'all' ? 'No chats yet. Start a new one.' : 'Nothing here yet.'));
    return h('ul', { class: 'chat-list' }, items.map(c => h('li', { class: c.id === JA.state.activeId ? 'active' : '' },
      h('a', { href: '#/chats/' + c.id, oncontextmenu: e => { e.preventDefault(); chatMenu(e.currentTarget, c); } },
        avatar(c.assistant), h('span', { class: 'mid' }, h('strong', {}, c.title), h('small', {}, c.last || 'Say hello')),
        h('span', { class: 'meta' }, h('small', {}, JA.time(c.updatedAt)), h('span', {}, c.pinned && icon('pin'), c.unread ? h('b', { class: 'badge' }, String(c.unread)) : null))),
      iconBtn('more', 'Chat options', e => { e.stopPropagation(); chatMenu(e.currentTarget, c); }, 'chat-more'))));
  }

  function Sidebar(route) {
    const unread = JA.state.notifications.filter(n => !n.read).length;
    const nav = [['chats', 'chat'], ['people', 'phone'], ['stories', 'image'], ['explore', 'star'], ['settings', 'gear'], ['profile', 'user']];
    return h('aside', { class: 'sidebar', 'aria-label': 'Conversations' },
      h('header', { class: 'brand' }, logo(), h('div', {}, h('h1', {}, 'Just AI'), h('small', {}, 'Chat • Learn • Create')),
        h('span', { class: 'bell' }, iconBtn('bell', 'Notifications', () => JA.pages.notifications()), unread ? h('b', { class: 'badge' }, String(unread)) : null),
        iconBtn('menu', 'Toggle sidebar', () => JA.app.toggleSidebar())),
      h('button', { class: 'btn primary block new-chat', onclick: () => newChat() }, icon('plus'), t('newChat')),
      h('div', { class: 'search-row' },
        h('button', { class: 'search-btn', onclick: () => JA.pages.search() }, icon('search'), h('span', {}, t('search')), h('kbd', {}, 'Ctrl K')),
        iconBtn('filter', 'Search filters', () => JA.pages.search({ filters: true }))),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Chat filters' }, ['all', 'pinned', 'ai', 'archived'].map(f =>
        h('button', { class: JA.state.filter === f ? 'on' : '', 'aria-pressed': String(JA.state.filter === f), onclick: () => { JA.state.filter = f; JA.store.emit(); } }, t(f)))),
      h('div', { class: 'list-scroll' }, list()),
      h('div', { class: 'pro' }, h('span', {}, JA.state.user?.pro ? 'Just AI Pro is active' : 'Upgrade to Just AI Pro'), h('button', { class: 'btn primary small', onclick: () => { location.hash = '#/pro'; } }, JA.state.user?.pro ? 'View' : 'Go Pro')),
      h('nav', { class: 'bottom-nav', 'aria-label': 'Main' }, nav.map(([r, i]) =>
        h('a', { href: '#/' + r, class: route === r ? 'on' : '', 'aria-current': route === r ? 'page' : false }, icon(i), h('span', {}, t(r))))));
  }

  JA.sidebar = { Sidebar, avatar, userAvatar, newChat, updateChat, deleteChat, chatMenu };
})();

/* ===== chat ===== */
/* ChatHeader, MessageBubble, ChatComposer. */
(() => {
  const { h, icon, iconBtn, t } = JA;
  const drafts = {};          // unsent text + files per chat
  const running = {};         // chatId -> AbortController
  const draft = id => (drafts[id] ||= { text: '', files: [], editing: null });
  let view = null;            // the mounted chat screen

  const EMOJI = '😀 😂 😊 😍 🤔 😎 😢 😮 👍 👏 🙏 🔥 ✨ 🚀 🎉 💡 ✅ ❤️ 📚 💻'.split(' ');
  const MAX_FILE = 10 * 1024 * 1024;

  function ChatHeader(chat) {
    const a = JA.assistant(chat.assistant);
    return h('header', { class: 'chat-head' },
      h('a', { class: 'icon-btn only-mobile', href: '#/chats', 'aria-label': 'Back to chats' }, icon('back')),
      JA.sidebar.avatar(chat.assistant),
      h('div', { class: 'who' }, h('h2', {}, a.name, h('span', { class: 'verified', title: 'Verified' }, icon('check'))),
        h('small', {}, h('b', { class: navigator.onLine ? 'online' : 'offline' }, navigator.onLine ? 'Online' : 'Offline'), ' • ', JA.state.settings.model || 'Powered by Just AI')),
      iconBtn('search', 'Search in chats', () => JA.pages.search()),
      iconBtn('more', 'More', e => { e.stopPropagation(); JA.menu(e.currentTarget, [
        ['Wallpaper & theme', 'palette', () => location.hash = '#/settings/appearance'],
        [chat.pinned ? 'Unpin' : 'Pin', 'pin', () => JA.sidebar.updateChat(chat, { pinned: !chat.pinned })],
        [chat.archived ? 'Unarchive' : 'Archive', 'db', () => JA.sidebar.updateChat(chat, { archived: !chat.archived })],
        ['Delete chat', 'trash', () => JA.sidebar.deleteChat(chat)]
      ]); }));
  }

  async function share(text) {
    if (!navigator.share) return JA.copy(text);
    try { await navigator.share({ text }); } catch { /* cancelled */ }
  }

  async function removeMessage(chat, msg) {
    if (!(await JA.confirmBox('Delete message', 'Delete this message?', 'Delete'))) return;
    const persisted = !msg.local && !chat.draft && !JA.config.PREVIEW;
    if (persisted && !(await JA.attempt(JA.api(JA.endpoints.message(chat.id, msg.id), { method: 'DELETE' })))) return;
    JA.state.messages[chat.id] = JA.state.messages[chat.id].filter(m => m !== msg);
    paint(chat);
  }

  async function feedback(msg, value, button) {
    const next = msg.feedback === value ? null : value;
    if (!(await JA.attempt(JA.api(JA.endpoints.feedback(msg.id), { method: 'POST', body: { value: next } }), 'Feedback sent'))) return;
    msg.feedback = next;
    button.parentElement.querySelectorAll('[data-fb]').forEach(b => b.classList.toggle('on', b.dataset.fb === next));
  }

  function MessageBubble(chat, msg) {
    const mine = msg.role === 'user';
    const actions = mine ? [
      ['Edit', 'edit', () => { const d = draft(chat.id); d.text = msg.content; d.editing = msg.id; view?.refreshComposer(true); }],
      ['Copy', 'copy', () => JA.copy(msg.content)],
      ['Delete', 'trash', () => removeMessage(chat, msg)],
      ['Retry', 'redo', () => send(chat, msg.content, msg.files || [], msg.id)]
    ] : [
      ['Copy', 'copy', () => JA.copy(msg.content)],
      ['Regenerate', 'redo', () => regenerate(chat, msg)],
      ['Like', 'up', e => feedback(msg, 'like', e.currentTarget)],
      ['Dislike', 'down', e => feedback(msg, 'dislike', e.currentTarget)],
      ['Share', 'share', () => share(msg.content)],
      ['More', 'more', e => { e.stopPropagation(); JA.menu(e.currentTarget, [['Delete', 'trash', () => removeMessage(chat, msg)], ['Read aloud', 'mic', () => window.speechSynthesis ? speechSynthesis.speak(new SpeechSynthesisUtterance(msg.content)) : JA.toast('Not supported in this browser', 'error')]]); }]
    ];
    const bar = h('div', { class: 'actions' }, actions.map(([label, ic, fn]) => {
      const b = iconBtn(ic, label, fn, 'act');
      if (label === 'Like' || label === 'Dislike') { b.dataset.fb = label.toLowerCase(); if (msg.feedback === b.dataset.fb) b.classList.add('on'); }
      return b;
    }));
    const files = (msg.files || []).map(f => f.preview || (f.type?.startsWith('image/') && /^(https?:|\/|blob:)/.test(f.url || ''))
      ? h('img', { class: 'att-img', src: f.preview || JA.fileUrl(f.url), alt: f.name })
      : h('span', { class: 'att' }, icon('file'), f.name));
    const bubble = h('div', { class: 'bubble' }, files,
      mine ? h('div', { class: 'text' }, msg.content) : h('div', { class: 'md', html: JA.markdown(msg.content) }),
      msg.error && h('p', { class: 'msg-error' }, msg.error),
      h('footer', {}, h('time', {}, JA.time(msg.createdAt)),
        mine && h('span', { class: 'ticks', title: msg.status || 'delivered' }, msg.status === 'failed' ? '⚠ Not sent' : msg.status === 'sending' ? '◷' : '✓✓')));
    const row = h('article', { class: 'msg ' + (mine ? 'mine' : 'ai'), 'data-id': msg.id },
      mine ? h('a', { href: '#/profile', 'aria-label': 'Your profile' }, JA.sidebar.userAvatar('sm')) : JA.sidebar.avatar(chat.assistant, 'sm'),
      h('div', { class: 'msg-col' }, bubble, bar),
      iconBtn('more', 'Message actions', e => { e.stopPropagation(); JA.menu(e.currentTarget, actions.map(([l, i, fn]) => [l, i, () => fn({ currentTarget: bar.firstChild })])); }, 'msg-menu'));
    bubble.addEventListener('click', e => {
      const b = e.target.closest('[data-copy-code]');
      if (b) JA.copy(b.closest('.code').querySelector('code').textContent);
    });
    return row;
  }

  function paint(chat) {
    if (!view || view.chatId !== chat.id) return;
    const msgs = JA.state.messages[chat.id] || [];
    view.log.replaceChildren(...(msgs.length ? msgs.map(m => MessageBubble(chat, m)) : [
      h('div', { class: 'empty' }, JA.logo('xl'), h('h3', {}, JA.assistant(chat.assistant).name), h('p', {}, JA.assistant(chat.assistant).desc))]));
    if (running[chat.id]) view.log.append(liveRow(chat, running[chat.id].text));
    view.log.scrollTop = view.log.scrollHeight;
    view.setBusy(!!running[chat.id]);
  }

  const liveRow = (chat, text) => text
    ? h('div', { class: 'msg ai live' }, JA.sidebar.avatar(chat.assistant, 'sm'), h('div', { class: 'msg-col' }, h('div', { class: 'bubble' }, h('div', { class: 'md', html: JA.markdown(text) }))))
    : h('div', { class: 'msg ai typing live' }, JA.sidebar.avatar(chat.assistant, 'sm'), h('div', { class: 'bubble', 'aria-label': 'AI is typing' }, h('i'), h('i'), h('i')));

  function showLive(chat, control) {
    if (control.frame) return;
    control.frame = requestAnimationFrame(() => {
      control.frame = 0;
      if (!view || view.chatId !== chat.id || running[chat.id] !== control) return;
      const stick = view.log.scrollHeight - view.log.scrollTop - view.log.clientHeight < 80;
      view.log.querySelector('.live')?.replaceWith(liveRow(chat, control.text));
      if (stick) view.log.scrollTop = view.log.scrollHeight;
    });
  }

  /* Reads the reply as it is written: one JSON object per line. */
  async function streamChat(body, signal, onDelta) {
    const token = JA.session.token();
    let res;
    try {
      res = await fetch(JA.config.API_BASE + JA.endpoints.chat, { method: 'POST', signal, credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: JSON.stringify({ ...body, stream: true }) });
    } catch (e) { if (e.name === 'AbortError') throw e; throw new JA.ApiError('Cannot reach the server. Check your internet and retry.', 0); }
    if (!res.ok || !res.headers.get('content-type')?.includes('ndjson')) {
      const data = await res.json().catch(() => null);
      if (res.status === 401) { JA.session.clear(); location.hash = '#/login'; }
      if (!res.ok || !data) throw new JA.ApiError(data?.message || `Request failed (${res.status})`, res.status);
      return data;
    }
    const reader = res.body.getReader(), decoder = new TextDecoder();
    let buf = '', result = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const data = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
        if (data.error) throw new JA.ApiError(data.error, 502);
        if (data.delta) onDelta(data.delta);
        if (data.done) result = data;
      }
    }
    if (!result) throw new JA.ApiError('The connection dropped before the reply finished. Tap Retry.', 0);
    return result;
  }

  async function send(chat, text, files = [], replaceFrom = null) {
    text = text.trim();
    if ((!text && !files.length) || running[chat.id]) return;
    const msgs = (JA.state.messages[chat.id] ||= []);
    const at = replaceFrom ? msgs.findIndex(m => m.id === replaceFrom) : -1;
    const replaced = at >= 0 ? msgs.splice(at) : [];
    const msg = { id: 'local-' + Date.now(), local: true, role: 'user', content: text, files, createdAt: new Date().toISOString(), status: 'sending' };
    msgs.push(msg);
    const control = running[chat.id] = new AbortController();
    control.text = '';
    paint(chat);
    try {
      for (const f of files) {
        if (f.id || f.url || !f.file) continue;
        const form = new FormData();
        form.append('file', f.file);
        const up = await JA.api(JA.endpoints.upload, { method: 'POST', body: form, signal: control.signal });
        Object.assign(f, up.file || up);
      }
      const s = JA.state.settings;
      let room = 15000;   // keeps the request under the server's 100 KB limit
      const context = s.history === false ? msgs.slice(0, msgs.indexOf(msg)).filter(m => !m.error && m.content).slice(-20).reverse()
        .map(m => { const content = m.content.slice(0, Math.max(0, room)); room -= content.length; return { role: m.role, content }; })
        .filter(m => m.content).reverse() : undefined;
      const res = await streamChat({
        context,
        chatId: chat.draft ? null : chat.id, assistant: chat.assistant, message: text, model: s.model || undefined,
        replaceFrom: replaced.length && !replaced[0].local ? replaced[0].id : undefined,
        attachments: files.map(f => ({ id: f.id || f._id, url: f.url, name: f.name, type: f.type }))
      }, control.signal, delta => { control.text += delta; showLive(chat, control); });
      const reply = typeof res.reply === 'string' ? res.reply : res.reply?.content ?? res.message?.content ?? res.response;
      if (typeof reply !== 'string') throw new JA.ApiError('The server replied without any AI text.');
      msg.status = 'delivered';
      if (res.userMessageId) { msg.id = res.userMessageId; msg.local = false; }
      msgs.push({ id: res.messageId || 'local-ai-' + Date.now(), local: !res.messageId, role: 'assistant', content: reply, createdAt: new Date().toISOString() });
      const newId = res.chatId || res.chat?.id || res.chat?._id;
      if (chat.draft && newId) adopt(chat, newId);
      chat.last = reply.replace(/[*`#>|]/g, "").slice(0, 80); chat.updatedAt = new Date().toISOString();
      if (s.autoTitle && (res.title || res.chat?.title)) chat.title = res.title || res.chat.title;
      notifyDone(reply);
    } catch (e) {
      msg.status = e.name === 'AbortError' ? 'delivered' : 'failed';
      msg.error = e.name === 'AbortError' ? (control.text ? 'Stopped. The partial reply was not saved.' : 'Stopped. No reply was shown.') : e.message;
      if (control.text) msgs.push({ id: 'local-ai-' + Date.now(), local: true, role: 'assistant', content: control.text, createdAt: new Date().toISOString() });
    }
    delete running[chat.id];
    JA.store.emit();
    paint(chat);
  }

  function adopt(chat, newId) {
    const old = chat.id;
    JA.state.messages[newId] = JA.state.messages[old]; delete JA.state.messages[old];
    running[newId] = running[old]; delete running[old];
    drafts[newId] = drafts[old]; delete drafts[old];
    chat.id = newId; delete chat.draft;
    if (view?.chatId === old) { view.chatId = newId; JA.state.activeId = newId; history.replaceState(null, '', '#/chats/' + newId); }
  }

  function regenerate(chat, aiMsg) {
    const msgs = JA.state.messages[chat.id];
    for (let i = msgs.indexOf(aiMsg) - 1; i >= 0; i--)
      if (msgs[i].role === 'user') return send(chat, msgs[i].content, msgs[i].files || [], msgs[i].id);
    JA.toast('No earlier question to regenerate from', 'error');
  }

  function notifyDone(reply) {
    const s = JA.state.settings, now = new Date().toTimeString().slice(0, 5);
    const quiet = s.quiet && (s.quietFrom < s.quietTo ? now >= s.quietFrom && now < s.quietTo : now >= s.quietFrom || now < s.quietTo);
    if (!s.notifyAI || quiet || !document.hidden) return;
    if (s.desktop && window.Notification?.permission === 'granted')
      new Notification('Just AI', { body: s.preview ? reply.slice(0, 100) : 'Your response is ready' });
    if (s.sound) try {
      const ctx = new AudioContext(), o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = .05; o.connect(g).connect(ctx.destination); o.frequency.value = 660; o.start(); o.stop(ctx.currentTime + .15);
    } catch {}
  }

  function ChatComposer(chat) {
    const d = () => draft(chat.id);
    const area = h('textarea', { rows: 1, placeholder: t('message'), 'aria-label': t('message'), value: d().text });
    const previews = h('div', { class: 'previews' });
    const note = h('div', { class: 'composer-note', hidden: true });
    const sendBtn = iconBtn('send', 'Send', () => submit(), 'send');
    const stopBtn = iconBtn('stop', 'Stop generating', () => running[view.chatId]?.abort(), 'send stop');
    let rec = null;

    const grow = () => { area.style.height = 'auto'; area.style.height = Math.min(area.scrollHeight, 140) + 'px'; };
    const sync = () => { sendBtn.disabled = !area.value.trim() && !d().files.length; };
    const showNote = () => {
      note.hidden = !d().editing;
      note.replaceChildren('Editing message: it will replace that message and what follows. ', h('button', { class: 'link', onclick: () => { d().editing = null; d().text = area.value = ''; showNote(); grow(); sync(); } }, 'Cancel'));
    };
    const showFiles = () => {
      previews.replaceChildren(...d().files.map(f => h('div', { class: 'preview' },
        f.preview ? h('img', { src: f.preview, alt: f.name }) : icon('file'),
        h('span', {}, f.name, h('small', {}, JA.bytes(f.size))),
        iconBtn('close', 'Remove ' + f.name, () => { d().files = d().files.filter(x => x !== f); showFiles(); }))));
      sync();
    };
    const addFiles = list => {
      for (const file of list) {
        if (file.size > MAX_FILE) { JA.toast(`${file.name} is larger than 10 MB`, 'error'); continue; }
        if (d().files.length >= 5) { JA.toast('Up to 5 files per message', 'error'); break; }
        d().files.push({ file, name: file.name, type: file.type, size: file.size, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null });
      }
      showFiles();
    };
    const picker = accept => () => {
      const input = h('input', { type: 'file', accept: accept || false, multiple: true });
      input.onchange = () => addFiles(input.files);
      input.click();
    };
    const submit = () => {
      const c = JA.store.chat(view.chatId), text = area.value, files = d().files, editing = d().editing;
      if ((!text.trim() && !files.length) || running[c.id]) return;
      drafts[c.id] = { text: '', files: [], editing: null };
      area.value = ''; showFiles(); showNote(); grow();
      rec?.stop();
      send(c, text, files, editing);
    };
    area.addEventListener('input', () => { d().text = area.value; grow(); sync(); });
    area.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && JA.state.settings.enterToSend) { e.preventDefault(); submit(); }
    });
    area.addEventListener('paste', e => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); } });

    const emoji = iconBtn('smile', 'Emoji', e => {
      e.stopPropagation();
      const open = document.querySelector('.emoji-pop');
      if (open) return open.remove();
      const pop = h('div', { class: 'emoji-pop' }, EMOJI.map(x => h('button', { type: 'button', onclick: ev => {
        ev.stopPropagation(); area.setRangeText(x, area.selectionStart, area.selectionEnd, 'end'); d().text = area.value; sync();
      } }, x)));
      box.append(pop);
      setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }));
    });

    const mic = iconBtn('mic', 'Voice input', () => {
      if (rec) return rec.stop();
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return JA.toast('Voice input is not supported in this browser. Try Chrome.', 'error');
      rec = new SR();
      rec.lang = { en: 'en-IN', hi: 'hi-IN', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' }[JA.lang];
      rec.continuous = true;
      const base = area.value ? area.value + ' ' : '';
      rec.onresult = e => { area.value = base + [...e.results].map(r => r[0].transcript).join(''); d().text = area.value; grow(); sync(); };
      rec.onerror = e => JA.toast('Voice input error: ' + e.error, 'error');
      rec.onend = () => { rec = null; mic.classList.remove('recording'); area.placeholder = t('message'); };
      rec.start();
      mic.classList.add('recording'); area.placeholder = 'Listening… tap the mic to stop';
    });

    const box = h('div', { class: 'composer' }, note, previews,
      h('div', { class: 'composer-row' }, emoji, area, iconBtn('clip', 'Attach file', picker()), iconBtn('image', 'Upload image', picker('image/*')), mic, sendBtn, stopBtn));
    showFiles(); showNote(); requestAnimationFrame(grow);
    return {
      el: box, addFiles,
      setBusy: busy => { sendBtn.hidden = busy; stopBtn.hidden = !busy; },
      refresh: focus => { area.value = d().text; showFiles(); showNote(); grow(); if (focus) area.focus(); },
      stopVoice: () => rec?.stop()
    };
  }

  function ChatView(chat) {
    const log = h('div', { class: 'log', 'aria-live': 'polite' });
    const composer = ChatComposer(chat);
    const main = h('section', { class: 'chat', 'aria-label': chat.title },
      ChatHeader(chat), log, composer.el, h('div', { class: 'drop-hint' }, 'Drop files to upload'));
    let depth = 0;
    const hasFiles = e => [...e.dataTransfer.types].includes('Files');
    main.addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; main.classList.add('dragging'); } });
    main.addEventListener('dragleave', () => { if (--depth <= 0) main.classList.remove('dragging'); });
    main.addEventListener('dragover', e => hasFiles(e) && e.preventDefault());
    main.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; main.classList.remove('dragging'); composer.addFiles(e.dataTransfer.files); });

    view = { chatId: chat.id, log, setBusy: composer.setBusy, refreshComposer: composer.refresh, stopVoice: composer.stopVoice };
    chat.unread = 0;
    if (!JA.state.messages[chat.id]) {
      log.append(JA.skeleton(4));
      composer.setBusy(false);
      JA.api(JA.endpoints.messages(chat.id))
        .then(r => { JA.state.messages[chat.id] = (r.messages || (Array.isArray(r) ? r : [])).map(JA.store.msgFrom); paint(chat); })
        .catch(e => view?.chatId === chat.id && log.replaceChildren(h('p', { class: 'empty' }, JA.config.PREVIEW ? 'Preview: no messages here.' : e.message)));
    } else paint(chat);
    return main;
  }

  JA.chat = { ChatView, leave: () => { view?.stopVoice(); view = null; } };
})();

/* ===== pages ===== */
/* Explore, Profile, Search, Notification center. */
(() => {
  const { h, icon, logo, t } = JA;

  const page = (title, ...body) => h('section', { class: 'page' },
    h('header', { class: 'page-head' }, h('a', { class: 'icon-btn only-mobile', href: '#/chats', 'aria-label': 'Back' }, icon('back')), h('h2', {}, title)),
    h('div', { class: 'page-body' }, body));

  function explore() {
    return page('Explore Just AI', h('div', { class: 'grid' }, JA.ASSISTANTS.map(a => h('article', { class: 'card assistant' },
      JA.sidebar.avatar(a.id, 'lg'), h('h3', {}, a.card), h('p', { class: 'muted' }, a.desc),
      h('button', { class: 'btn primary', onclick: () => JA.sidebar.newChat(a.id) }, 'Start Chat')))));
  }

  const stat = (label, value) => h('div', { class: 'stat' }, h('strong', {}, value ?? '—'), h('span', {}, label));

  /* Fills `target` with numbers from the server, or says why it cannot. */
  function withStats(target, render) {
    target.replaceChildren(JA.skeleton(2));
    JA.api(JA.endpoints.stats).then(s => target.replaceChildren(render(s.stats || s)))
      .catch(e => target.replaceChildren(render({}), h('p', { class: 'muted small' }, e.message)));
    return target;
  }

  function profile() {
    const u = JA.state.user || {};
    const stats = withStats(h('div'), s => h('div', {},
      h('h3', {}, 'Chat statistics'), h('div', { class: 'stats' }, stat('Chats', s.chats), stat('Messages', s.messages), stat('Pinned', s.pinned)),
      h('h3', {}, 'AI usage'), h('div', { class: 'stats' }, stat('AI replies', s.aiReplies), stat('Top assistant', s.topAssistant), stat('Tokens', s.tokens)),
      h('h3', {}, 'Storage'), h('div', { class: 'stats' }, stat('Files', s.files), stat('Used', JA.bytes(s.storageBytes))),
      h('h3', {}, 'Backup codes'), h('p', {}, s.backupCodes == null ? 'Status not available. ' : `${s.backupCodes} unused. `, h('a', { href: '#/settings/security' }, 'Manage'))));
    return page(t('profile'),
      h('div', { class: 'card profile-head' }, JA.sidebar.userAvatar('xl'),
        h('div', {}, h('h3', {}, u.name || 'Name not set'), h('p', { class: 'muted' }, u.username ? '@' + u.username : ''), h('p', { class: 'muted' }, u.email || ''),
          h('p', {}, h('b', { class: navigator.onLine ? 'online' : 'offline' }, navigator.onLine ? '● Online' : '● Offline'))),
        h('a', { class: 'btn primary', href: '#/settings/profile' }, t('edit'))),
      h('div', { class: 'card' }, h('h3', {}, 'Account details'), h('dl', {}, h('dt', {}, 'Member since'), h('dd', {}, JA.date(u.createdAt)), h('dt', {}, 'Bio'), h('dd', {}, u.bio || '—'))),
      h('div', { class: 'card' }, stats));
  }

  function mark(text, q) {
    if (!q) return [text];
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return [text.slice(0, 90)];
    const from = Math.max(0, i - 30);
    return [(from ? '…' : '') + text.slice(from, i), h('mark', {}, text.slice(i, i + q.length)), text.slice(i + q.length, i + q.length + 60)];
  }

  function search({ filters = false } = {}) {
    if (document.querySelector('.search-modal')) return;
    const q = h('input', { class: 'field', type: 'search', placeholder: 'Search conversations and messages', 'aria-label': 'Search' });
    const who = h('select', { class: 'field', 'aria-label': 'AI assistant' }, h('option', { value: '' }, 'Any assistant'), JA.ASSISTANTS.map(a => h('option', { value: a.id }, a.name)));
    const day = h('input', { class: 'field', type: 'date', 'aria-label': 'Date' });
    const pinned = h('input', { type: 'checkbox' });
    const results = h('div', { class: 'results' });
    let timer, round = 0, m;
    const sameDay = d => !day.value || new Date(d).toLocaleDateString('en-CA') === day.value;
    const row = (chat, snippet, when) => h('a', { class: 'result', href: '#/chats/' + chat.id, onclick: () => m.close() },
      JA.sidebar.avatar(chat.assistant, 'sm'), h('span', {}, h('strong', {}, mark(chat.title, q.value.trim())), h('small', {}, mark(snippet || '', q.value.trim()))), h('small', {}, JA.date(when)));

    async function run() {
      const mine = ++round, term = q.value.trim().toLowerCase();
      const ok = c => c && (!who.value || c.assistant === who.value) && (!pinned.checked || c.pinned);
      const found = [];
      for (const c of JA.state.chats.filter(ok)) {
        const hits = (JA.state.messages[c.id] || []).filter(x => term && x.content.toLowerCase().includes(term) && sameDay(x.createdAt));
        hits.slice(0, 5).forEach(x => found.push(row(c, x.content, x.createdAt)));
        if (!hits.length && sameDay(c.updatedAt) && (!term || (c.title + ' ' + c.last).toLowerCase().includes(term))) found.push(row(c, c.last, c.updatedAt));
      }
      let note = '';
      if (term && !JA.config.PREVIEW) try {
        const p = new URLSearchParams({ q: term, assistant: who.value, date: day.value, pinned: pinned.checked ? '1' : '' });
        const r = await JA.api(JA.endpoints.search + '?' + p);
        if (mine !== round) return;
        found.length = 0;
        (r.results || []).forEach(x => found.push(row(JA.store.chat(x.chatId) || { id: x.chatId, title: x.title || 'Chat', assistant: x.assistant }, x.snippet || x.content, x.createdAt)));
      } catch (e) { note = 'Showing loaded chats only. ' + e.message; }
      if (mine !== round) return;
      results.replaceChildren(...(found.length ? found : [h('p', { class: 'empty small' }, 'No matches')]), note ? h('p', { class: 'muted small' }, note) : '');
    }
    const later = () => { clearTimeout(timer); timer = setTimeout(run, 250); };
    [q, who, day, pinned].forEach(x => x.addEventListener('input', later));
    const panel = h('details', { class: 'filters', open: filters }, h('summary', {}, 'Filters'), who, day, h('label', { class: 'check' }, pinned, 'Pinned only'));
    m = JA.modal('Search', h('div', { class: 'search-modal' }, q, panel, results), { wide: true });
    run();
  }

  const KINDS = { ai: 'star', login: 'lock', backup: 'shield', security: 'shield', system: 'info' };

  function notifications() {
    const body = h('div');
    const change = async (request, apply) => {
      if (!(await JA.attempt(request))) return;
      apply(); draw(); JA.store.emit();
    };
    function draw() {
      const list = JA.state.notifications;
      body.replaceChildren(
        h('div', { class: 'row end' },
          h('button', { class: 'btn ghost small', disabled: !list.length, onclick: () => change(JA.api(JA.endpoints.notifications + '/read', { method: 'POST' }), () => list.forEach(n => n.read = true)) }, 'Mark all as read'),
          h('button', { class: 'btn ghost small', disabled: !list.length, onclick: () => change(JA.api(JA.endpoints.notifications, { method: 'DELETE' }), () => JA.state.notifications = []) }, 'Clear')),
        ...(list.length ? list.map(n => h('div', { class: 'note' + (n.read ? '' : ' unread') }, icon(KINDS[n.type] || 'bell'),
          h('span', {}, h('strong', {}, n.title || 'Notification'), h('small', {}, n.body || n.message || '')), h('small', {}, JA.time(n.createdAt)))) : [h('p', { class: 'empty small' }, 'No notifications')]));
    }
    draw();
    JA.modal('Notifications', body);
  }

  JA.pages = { page, explore, profile, search, notifications, stat, withStats };
})();

/* ===== settings ===== */
/* SettingsLayout, ThemeSelector and the 12 settings sections. */
(() => {
  const { h, icon, logo, t } = JA;
  const E = () => JA.endpoints;
  const S = () => JA.state.settings;
  const save = patch => JA.store.saveSettings(patch);

  const SECTIONS = [
    ['profile', 'Profile', 'Name, photo and bio', 'user'], ['account', 'Account', 'Manage your account', 'user'],
    ['privacy', 'Privacy', 'Control your privacy', 'lock'], ['security', 'Security', 'OTP, backup codes, sessions', 'shield'],
    ['chats', 'Chats', 'Chat preferences', 'chat'], ['notifications', 'Notifications', 'Alerts and sounds', 'bell'],
    ['appearance', 'Appearance', 'Light, dark or night', 'palette'], ['ai', 'AI Preferences', 'Choose AI model and style', 'star'],
    ['data', 'Data & Storage', 'Manage your data', 'db'], ['language', 'Language', 'Select language', 'globe'],
    ['help', 'Help & Support', 'Get help and contact us', 'help'], ['about', 'About Just AI', 'App info and version', 'info']
  ];

  /* ---- small building blocks ---- */
  const group = (title, ...kids) => h('div', { class: 'card' }, title && h('h3', {}, title), kids);
  const item = (label, hint, control) => h('div', { class: 'item' }, h('span', {}, label, hint && h('small', {}, hint)), control);
  const toggle = (key, label, hint, onchange) => item(label, hint, h('input', { type: 'checkbox', class: 'switch', role: 'switch', 'aria-label': label, checked: !!S()[key],
    onchange: async e => { const v = e.target.checked; if (onchange && !(await onchange(v))) { e.target.checked = !v; return; } save({ [key]: v }); } }));
  const select = (key, label, options, hint) => item(label, hint, h('select', { class: 'field', 'aria-label': label, onchange: e => save({ [key]: e.target.value }) },
    options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o[0].toUpperCase() + o.slice(1)]; return h('option', { value: v, selected: S()[key] === v }, l); })));
  const button = (label, fn, kind = 'ghost') => h('button', { class: 'btn small ' + kind, onclick: fn }, label);

  async function destroy(title, text, path, after) {
    if (!(await JA.confirmBox(title, text + ' This cannot be undone.', 'Delete'))) return;
    if (await JA.attempt(JA.api(path, { method: 'DELETE' }), 'Deleted')) after?.();
  }
  const clearChats = () => destroy('Delete all chats', 'All chats and messages will be deleted.', E().chats, () => { JA.state.chats = []; JA.state.messages = {}; JA.store.emit(); });
  const deleteAccount = () => destroy('Delete account', 'Your account and all its data will be deleted.', E().account, () => { JA.session.clear(); location.hash = '#/login'; });
  const exportData = () => JA.download(E().export, 'just-ai-data.json');

  /* Server list with loading + error states. */
  function remote(path, key, empty, render) {
    const box = h('div', {}, JA.skeleton(2));
    JA.api(path).then(r => {
      const list = r[key] || (Array.isArray(r) ? r : []);
      box.replaceChildren(...(list.length ? list.map(render) : [h('p', { class: 'muted small' }, empty)]));
    }).catch(e => box.replaceChildren(h('p', { class: 'muted small' }, e.message)));
    return box;
  }

  const sessions = () => remote(E().sessions, 'sessions', 'No sessions reported.', s =>
    item(s.device || s.userAgent || 'Unknown device', [s.ip, JA.date(s.lastActive || s.createdAt), s.current && 'This device'].filter(Boolean).join(' · '),
      !s.current && button('Log out', async e => {
        const row = e.currentTarget.closest('.item');
        if (await JA.attempt(JA.api(E().sessions + '/' + encodeURIComponent(s.id || s._id), { method: 'DELETE' }), 'Device logged out')) row.remove();
      })));

  function showCodes(codes) {
    const text = codes.join('\n');
    JA.modal('Your backup codes', [h('p', {}, 'Save these now. Each code works once; treat them like keys.'), h('pre', { class: 'codes' }, text),
      h('div', { class: 'row end' }, button('Copy', () => JA.copy(text)), button('Download', () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([text])), download: 'just-ai-backup-codes.txt' }); a.click();
      }, 'primary'))]);
  }
  async function generate(replace) {
    if (replace && !(await JA.confirmBox('Regenerate codes', 'All old backup codes will stop working.', 'Regenerate'))) return;
    const r = await JA.attempt(JA.api(E().backupCodes, { method: 'POST', body: { regenerate: replace } }));
    if (!r) return;
    r.codes?.length ? showCodes(r.codes) : JA.toast('Server did not return any codes', 'error');
  }

  function ThemeSelector() {
    const themes = [['light', 'Light Mode', 'Bright white interface.', 'sun'], ['dark', 'Dark Mode', 'Dark navy with purple accents.', 'moon'],
      ['night', 'Night Mode', 'Near-black, reduced brightness.', 'star'], ['system', 'System', 'Follow your device.', 'monitor']];
    const grid = h('div', { class: 'themes', role: 'radiogroup', 'aria-label': 'Theme' });
    const draw = () => grid.replaceChildren(...themes.map(([id, name, desc, ic]) => h('button', {
      class: 'theme ' + id + (S().theme === id ? ' on' : ''), role: 'radio', 'aria-checked': String(S().theme === id),
      onclick: () => { save({ theme: id }); draw(); } }, h('span', { class: 'swatch' }, icon(ic)), h('strong', {}, name), h('small', {}, desc))));
    draw();
    return grid;
  }

  const VIEWS = {
    profile() {
      const u = JA.state.user || {};
      let picture = null;
      const field = (name, label, props = {}) => {
        const el = h(props.tag || 'input', { class: 'field', id: 'pf-' + name, name, disabled: true, value: u[name] || '', maxlength: props.max || 60, rows: props.tag ? 3 : false });
        return [h('label', { for: 'pf-' + name }, label), el];
      };
      const preview = h('div', { class: 'row' }, JA.sidebar.userAvatar('xl'));
      const file = h('input', { type: 'file', accept: 'image/*', disabled: true, 'aria-label': 'Profile image', onchange: e => {
        picture = e.target.files[0];
        if (picture) preview.firstChild.replaceChildren(h('img', { src: URL.createObjectURL(picture), alt: 'New profile preview' }));
      } });
      const email = h('input', { class: 'field', id: 'pf-email', value: u.email || '', readonly: true });
      const submit = h('button', { class: 'btn primary', type: 'submit', disabled: true }, t('save'));
      const form = h('form', { class: 'stack', onsubmit: async e => {
        e.preventDefault();
        submit.disabled = true;
        const body = Object.fromEntries(new FormData(form));
        if (picture) {
          const fd = new FormData(); fd.append('file', picture);
          const up = await JA.attempt(JA.api(E().upload, { method: 'POST', body: fd }));
          if (!up) return (submit.disabled = false);
          body.avatar = up.url || up.file?.url;
        }
        const r = await JA.attempt(JA.api(E().me, { method: 'PATCH', body }), 'Profile saved');
        submit.disabled = false;
        if (r) { JA.state.user = { ...u, ...body, ...(r.user || {}) }; JA.store.emit(); }
      } }, preview, file, field('name', 'Full name'), field('username', 'Username', { max: 30 }), h('label', { for: 'pf-email' }, 'Email'), email, field('bio', 'Bio', { tag: 'textarea', max: 200 }),
        h('div', { class: 'row' }, button(t('edit'), () => {
          form.querySelectorAll('[name], input[type=file]').forEach(x => x.disabled = false);
          submit.disabled = false; form.querySelector('[name=name]').focus();
        }), submit));
      form.querySelectorAll('button:not([type=submit])').forEach(b => b.type = 'button');
      return [group(null, form)];
    },
    account() {
      const u = JA.state.user || {};
      return [group('Account', item('Email address', u.email || '—'), item('Email verification', u.emailVerified === true ? 'Verified' : u.emailVerified === false ? 'Not verified' : 'Status not reported'), item('Account created', JA.date(u.createdAt))),
        group('Login sessions & connected devices', sessions()),
        group(null, item('Logout', 'Sign out on this device', button(t('logout'), () => JA.auth.logout())),
          item('Delete account', 'Permanently remove everything', button('Delete account', deleteAccount, 'danger')))];
    },
    privacy() {
      return [group('Privacy', toggle('memory', 'AI Memory', 'Let the AI remember context'), toggle('history', 'Chat History', 'Keep new chats on the server'), toggle('dataUsage', 'Data usage', 'Allow my chats to help improve the service')),
        group('History',
          item('Clear chat history', 'Remove messages, keep chats', button('Clear', () => destroy('Clear history', 'All messages will be removed.', E().chats + '/messages', () => { JA.state.messages = {}; JA.state.chats.forEach(c => c.last = ''); JA.store.emit(); }))),
          item('Delete all chats', null, button('Delete all', clearChats, 'danger'))),
        group('Delete individual chats', JA.state.chats.length ? JA.state.chats.map(c => item(c.title, JA.date(c.updatedAt), button('Delete', async e => {
          const row = e.currentTarget.closest('.item'); await JA.sidebar.deleteChat(c); if (!JA.store.chat(c.id)) row.remove();
        }))) : h('p', { class: 'muted small' }, 'No chats.'))];
    },
    security() {
      return [group('Sign-in', item('Email OTP authentication', 'Always on. A password is optional.', h('span', { class: 'tag' }, 'On'))), JA.passwordCard(),
        group('Backup codes', item('Generate backup codes', '10-digit, single use', button('Generate', () => generate(false), 'primary')), item('Regenerate backup codes', 'Replaces old codes', button('Regenerate', () => generate(true)))),
        group('Active sessions', sessions(), item('Log out from all devices', null, button('Log out all', async () => (await JA.confirmBox('Log out everywhere', 'You will need to sign in again.', 'Log out')) && JA.auth.logout(true), 'danger'))),
        group('Security activity', remote(E().securityLog, 'activity', 'No activity reported.', a => item(a.event || a.title, [JA.date(a.createdAt), JA.time(a.createdAt), a.ip].filter(Boolean).join(' · '))))];
    },
    chats() {
      const listed = (title, list) => group(title, list.length ? list.map(c => item(c.title, null, h('a', { class: 'btn small ghost', href: '#/chats/' + c.id }, 'Open'))) : h('p', { class: 'muted small' }, 'None'));
      return [group('Chats', select('defaultAssistant', 'Default AI assistant', JA.ASSISTANTS.map(a => [a.id, a.name])),
        item('Default AI model', 'Set in AI Preferences', h('a', { href: '#/settings/ai' }, 'Change')),
        toggle('enterToSend', 'Enter to send', 'Shift + Enter makes a new line'), toggle('autoTitle', 'Auto chat title'),
        select('bubbleStyle', 'Message bubble style', ['rounded', 'square']), select('wallpaper', 'Chat wallpaper', ['stars', 'grid', 'aurora', 'plain'])),
        listed('Pinned chats', JA.state.chats.filter(c => c.pinned)), listed('Archived chats', JA.state.chats.filter(c => c.archived))];
    },
    notifications() {
      const permission = async on => {
        if (!on) return true;
        if (!window.Notification) { JA.toast('This browser has no notifications', 'error'); return false; }
        const ok = (await Notification.requestPermission()) === 'granted';
        if (!ok) JA.toast('Notification permission was not granted', 'error');
        return ok;
      };
      const time = key => h('input', { type: 'time', class: 'field', value: S()[key], 'aria-label': key, onchange: e => save({ [key]: e.target.value }) });
      return [group('Notifications', toggle('notifyAI', 'AI response notifications'),
        item('Push notifications', 'Setup required: needs a service worker and push keys on the server', h('input', { type: 'checkbox', class: 'switch', disabled: true, 'aria-label': 'Push notifications' })),
        toggle('desktop', 'Desktop notifications', 'While this tab is in the background', permission), toggle('sound', 'Sound'), toggle('preview', 'Notification preview', 'Show reply text'),
        toggle('quiet', 'Quiet hours'), item('From', null, time('quietFrom')), item('To', null, time('quietTo')))];
    },
    appearance() {
      const colors = ['#7c3aed', '#6d28d9', '#a855f7', '#3b82f6', '#db2777', '#0f766e'];
      const swatches = h('div', { class: 'swatches' }, colors.map(c => h('button', { class: S().accent === c ? 'on' : '', style: `background:${c}`, 'aria-label': 'Accent ' + c, onclick: e => {
        swatches.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); save({ accent: c });
      } })));
      return [group('Theme', ThemeSelector()),
        group('Look', item('Accent color', null, swatches), select('fontSize', 'Font size', ['small', 'medium', 'large']), select('wallpaper', 'Chat wallpaper', ['stars', 'grid', 'aurora', 'plain']),
          toggle('compact', 'Compact mode'), toggle('animations', 'Animations', 'Turn off on slower devices')), group('Designer chat themes', JA.themePicker())];
    },
    ai() {
      const area = h('textarea', { class: 'field', rows: 5, maxlength: 2000, 'aria-label': 'Custom AI instructions', placeholder: 'e.g. Reply in Hinglish and keep code short', value: S().instructions });
      const model = h('input', { class: 'field', value: S().model, placeholder: 'Server default', 'aria-label': 'Default AI model', onchange: e => save({ model: e.target.value.trim() }) });
      return [group('AI Preferences', item('Default AI model', 'Model name your server supports', model),
        select('personality', 'AI personality', ['friendly', 'professional', 'creative', 'direct']), select('length', 'Response length', ['short', 'balanced', 'detailed']),
        select('tone', 'Response tone', ['neutral', 'casual', 'formal']), select('aiLanguage', 'Preferred language', ['English', 'Hindi', 'Hinglish', 'French', 'German', 'Spanish'].map(x => [x, x]))),
        group('Custom AI instructions', area, h('div', { class: 'row end' }, button(t('save'), () => save({ instructions: area.value }), 'primary')))];
    },
    data() {
      const stats = JA.pages.withStats(h('div'), s => h('div', { class: 'stats' }, JA.pages.stat('Total chats', s.chats), JA.pages.stat('Total messages', s.messages), JA.pages.stat('Uploaded files', s.files), JA.pages.stat('Storage used', JA.bytes(s.storageBytes))));
      return [group('Overview', stats), group('Your data',
        item('Export all data', 'JSON file from the server', button('Export', exportData, 'primary')),
        item('Download chat history', null, button('Download', () => JA.download(E().export + '?type=chats', 'just-ai-chats.json'))),
        item('Clear cache', 'Local settings copy on this device', button('Clear', () => { try { localStorage.removeItem('ja_settings'); } catch {} JA.state.messages = {}; JA.toast('Cache cleared on this device', 'ok'); })),
        item('Delete files', null, button('Delete files', () => destroy('Delete files', 'All uploaded files will be deleted.', E().files, () => JA.router.render()), 'danger')),
        item('Delete all chats', null, button('Delete all', clearChats, 'danger')),
        item('Delete account data', 'Removes the account too', button('Delete', deleteAccount, 'danger')))];
    },
    language() {
      return [group('Interface language', item('Language', 'Main labels are translated; detailed text stays in English', h('select', { class: 'field', 'aria-label': 'Language', onchange: e => { save({ language: e.target.value }); JA.router.render(); } },
        [['en', 'English'], ['hi', 'हिन्दी (Hindi)'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español']].map(([v, l]) => h('option', { value: v, selected: S().language === v }, l)))))];
    },
    help() {
      const faq = [['Is there a password?', 'It is optional. You can sign in with an email OTP, a password or a 10-digit backup code.'], ['Where do I get backup codes?', 'Settings → Security → Generate backup codes.'], ['Why does it say setup required?', 'That feature needs the backend or a key that is not configured yet.']];
      const form = (title, type) => button('Open', () => {
        const area = h('textarea', { class: 'field', rows: 5, 'aria-label': title });
        const m = JA.modal(title, [area, h('div', { class: 'row end' }, button('Send', async () => {
          if (!area.value.trim()) return JA.toast('Write a message first', 'error');
          if (await JA.attempt(JA.api(E().support, { method: 'POST', body: { type, message: area.value.trim() } }), 'Sent')) m.close();
        }, 'primary'))]);
      });
      const legal = (title, text) => button('Read', () => JA.modal(title, h('p', {}, text)));
      return [group('FAQ', faq.map(([q, a]) => h('details', {}, h('summary', {}, q), h('p', { class: 'muted' }, a)))),
        group('Support', item('Contact support', null, form('Contact support', 'support')), item('Report a bug', null, form('Report a bug', 'bug')), item('Feedback', null, form('Feedback', 'feedback')),
          item('Privacy policy', null, legal('Privacy policy', 'Not written yet. Add your real policy here before launch: what you store, which AI provider receives messages, and how to delete data.')),
          item('Terms of service', null, legal('Terms of service', 'Not written yet. Add your real terms here before launch.')))];
    },
    about() {
      const c = JA.config;
      return [h('div', { class: 'card about' }, logo('xl'), h('h3', {}, 'Just AI'), h('p', { class: 'muted' }, 'Chat • Learn • Create'),
        h('dl', {}, h('dt', {}, 'Version'), h('dd', {}, c.VERSION), h('dt', {}, 'Developer'), h('dd', {}, c.DEVELOPER), h('dt', {}, 'Website'), h('dd', {}, /^https?:/.test(c.WEBSITE) ? h('a', { href: c.WEBSITE, target: '_blank', rel: 'noopener' }, c.WEBSITE) : 'Not set')),
        h('p', { class: 'muted small' }, `© ${new Date().getFullYear()} Just AI`))];
    }
  };

  function SettingsLayout(section) {
    const current = VIEWS[section] ? section : null;
    const shown = current || 'profile';
    const info = SECTIONS.find(s => s[0] === shown);
    const u = JA.state.user || {};
    return h('section', { class: 'settings' + (current ? ' has-section' : '') },
      h('nav', { class: 'settings-nav', 'aria-label': 'Settings' },
        h('header', { class: 'page-head' }, h('a', { class: 'icon-btn only-mobile', href: '#/chats', 'aria-label': 'Back' }, icon('back')), h('h2', {}, t('settings'))),
        h('a', { class: 'settings-user', href: '#/settings/profile' }, JA.sidebar.userAvatar('lg'), h('span', {}, h('strong', {}, u.name || 'Your profile'), h('small', {}, u.username || u.email || ''))),
        SECTIONS.map(([id, title, desc, ic], i) => h('a', { class: 'settings-link' + (id === shown ? ' on' : ''), href: '#/settings/' + id }, h('span', { class: 'dot', style: `--h:${(i * 47 + 250) % 360}` }, icon(ic)), h('span', {}, h('strong', {}, title), h('small', {}, desc)), icon('right')))),
      h('div', { class: 'settings-panel' },
        h('header', { class: 'page-head' }, h('a', { class: 'icon-btn only-mobile', href: '#/settings', 'aria-label': 'Back to settings' }, icon('back')), h('h2', {}, info[1])),
        h('div', { class: 'page-body' }, VIEWS[shown]())));
  }

  JA.settingsPage = { SettingsLayout, ThemeSelector };
})();

/* ===== app ===== */
/* Hash router + app shell. */
(() => {
  const { h } = JA;
  const root = document.getElementById('app');
  const AUTH = ['login', 'otp', 'backup', 'password', 'signup'];
  let shell = null, current = '';

  const parse = () => {
    const [route = '', arg = ''] = location.hash.replace(/^#\/?/, '').split('/');
    return { route, arg };
  };

  function sidebarRefresh() {
    if (!shell) return;
    const old = shell.querySelector('.sidebar'), scroll = old.querySelector('.list-scroll').scrollTop;
    const next = JA.sidebar.Sidebar(parse().route);
    old.replaceWith(next);
    next.querySelector('.list-scroll').scrollTop = scroll;
  }

  function content(route, arg) {
    if (JA.routes[route]) return JA.routes[route](arg);
    if (route === 'explore') return JA.pages.explore();
    if (route === 'profile') return JA.pages.profile();
    if (route === 'settings') return JA.settingsPage.SettingsLayout(arg);
    const chat = arg && JA.store.chat(arg);
    JA.state.activeId = chat ? chat.id : null;
    if (chat) return JA.chat.ChatView(chat);
    return h('section', { class: 'welcome' }, JA.logo('xl'), h('h2', {}, 'Just AI'), h('p', { class: 'muted' }, 'Chat • Learn • Create'),
      h('button', { class: 'btn primary', onclick: () => JA.sidebar.newChat() }, JA.icon('plus'), JA.t('newChat')));
  }

  async function render() {
    let { route, arg } = parse();
    if (route === 'data') return location.replace('#/settings/data');
    JA.auth.cleanup();
    JA.chat.leave();
    document.querySelectorAll('.overlay,.pop').forEach(x => x.remove());
    current = location.hash;

    if (AUTH.includes(route)) {
      if (JA.session.active() && !JA.config.PREVIEW) return location.replace('#/chats');
      shell = null;
      return root.replaceChildren(JA.auth.views[route]());
    }
    if (!JA.session.active()) return location.replace('#/login');
    if (!['chats', 'explore', 'profile', 'settings', 'people', 'stories', 'pro', 'user'].includes(route)) return location.replace('#/chats');

    if (!JA.state.loaded) {
      shell = null;
      root.replaceChildren(h('div', { class: 'boot' }, JA.logo('xl'), JA.skeleton(3)));
      await JA.store.load();
      if (current !== location.hash) return;
      if (!JA.session.active()) return;
    }
    if (!shell || !shell.isConnected) {
      shell = h('div', { class: 'shell' }, h('aside', { class: 'sidebar' }, h('div', { class: 'list-scroll' })), h('button', { class: 'scrim', 'aria-label': 'Close menu', onclick: () => shell.classList.remove('drawer') }), h('main', { class: 'main' }));
      root.replaceChildren(shell, h('button', { class: 'icon-btn open-side', 'aria-label': 'Open sidebar', title: 'Open sidebar', onclick: toggleSidebar }, JA.icon('menu')),
        JA.config.PREVIEW ? h('div', { class: 'preview-flag' }, 'Preview mode · sample data · nothing is saved') : '');
    }
    JA.live.start();
    const main = shell.querySelector('.main');
    main.replaceChildren(content(route, arg));
    shell.classList.remove('drawer');
    // phones: the chat list is its own screen until a chat or page is opened
    shell.classList.toggle('list-screen', route === 'chats' && !JA.state.activeId);
    sidebarRefresh();
  }

  function toggleSidebar() {
    if (!shell) return;
    if (matchMedia('(max-width: 800px)').matches) shell.classList.toggle('drawer');
    else shell.classList.toggle('collapsed');
  }

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && shell) { e.preventDefault(); JA.pages.search(); }
    if (e.key === 'Escape') shell?.classList.remove('drawer');
  });
  addEventListener('hashchange', render);
  addEventListener('offline', () => JA.toast('You are offline', 'error'));
  addEventListener('online', () => JA.toast('Back online', 'ok'));

  JA.store.subscribe(sidebarRefresh);
  JA.router = { render };
  JA.app = { toggleSidebar };
  JA.store.applySettings();
  // Cookie-only sessions: ask the server once before deciding the user is logged out.
  // waits for features.js to load first
  addEventListener('DOMContentLoaded', async () => {
    if (!JA.session.active()) {
      try { const me = await JA.api(JA.endpoints.me); if (me.user || me.email) JA.session.cookie = true; } catch {}
    }
    render();
  });
})();

