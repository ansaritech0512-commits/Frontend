/* ===== People chat, calls, stories, Pro, designer themes ===== */
(() => {
  const { h, icon, iconBtn, toast } = JA;
  const api = (path, opts) => JA.api(path, opts);
  const me = () => JA.state.user || {};
  const enc = encodeURIComponent;
  const clientId = Math.random().toString(36).slice(2) + Date.now().toString(36);

  const face = (user, size = '') => h('span', { class: 'avatar user ' + size },
    user.avatar ? h('img', { src: JA.fileUrl(user.avatar), alt: '' }) : (user.name || user.username || 'U')[0].toUpperCase());

  const page = (title, ...body) => JA.pages.page(title, ...body);

  /* ---------------------------- live connection ---------------------------- */
  let control = null;
  const views = new Set();   // functions that refresh the screen that is open

  async function listen(signal) {
    let delay = 1000;
    while (!signal.aborted) {
      try {
        const token = JA.session.token();
        const res = await fetch(JA.config.API_BASE + '/api/events', { signal, credentials: 'include', headers: token ? { Authorization: 'Bearer ' + token } : {} });
        if (res.status === 401) return;
        if (!res.ok) throw new Error('events ' + res.status);
        delay = 1000;
        views.forEach(fn => fn({ type: 'reconnect' }));
        const reader = res.body.getReader(), decoder = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const block = buf.slice(0, i); buf = buf.slice(i + 2);
            if (block.startsWith('data: ')) onEvent(JSON.parse(block.slice(6)));
          }
        }
      } catch { if (signal.aborted) return; }
      await new Promise(r => setTimeout(r, delay));
      delay = Math.min(delay * 2, 20000);
    }
  }

  async function refreshMe() {
    const r = await JA.attempt(api(JA.endpoints.me));
    if (!r?.user) return;
    JA.state.user = r.user;
    JA.store.applySettings();
    JA.store.emit();
  }

  function onEvent(ev) {
    if (ev.type === 'call') return Call.signal(ev);
    if (ev.type === 'pro') { refreshMe().then(() => { if (me().pro) toast('Just AI Pro is active 🎉', 'ok'); views.forEach(fn => fn(ev)); }); return; }
    if (ev.type === 'admin-payment') toast('New Pro payment to check', 'info');
    if (ev.type === 'dm' && !ev.message.mine && ev.message.kind !== 'call' && !location.hash.startsWith('#/people/' + ev.from)) toast('New message in People', 'info');
    views.forEach(fn => fn(ev));
  }

  JA.live = {
    start() {
      if (control || JA.config.PREVIEW) return;
      control = new AbortController();
      listen(control.signal);
    },
    stop() { control?.abort(); control = null; views.clear(); Call.end(false); }
  };

  /* a view stays subscribed only while its element is on screen */
  function watch(el, fn) {
    const run = ev => (el.isConnected ? fn(ev) : views.delete(run));
    views.add(run);
  }

  /* --------------------------------- calls --------------------------------- */
  const Call = (() => {
    let call = null;
    const early = new Map();   // ICE candidates that arrive before the offer

    const post = (c, signal, data) => api('/api/calls/signal', { method: 'POST', body: { to: c.peer.id, signal, callId: c.id, video: c.video, client: clientId, data } });

    function end(tellPeer = true, message) {
      const c = call;
      if (!c) return;
      call = null;
      if (tellPeer) post(c, 'end').catch(() => {});
      clearTimeout(c.timer); clearInterval(c.ringer);
      c.stream?.getTracks().forEach(t => t.stop());
      c.pc?.close();
      c.el?.remove();
      if (message) toast(message, 'info');
    }

    function beep() {
      try {
        const ctx = new AudioContext(), o = ctx.createOscillator(), g = ctx.createGain();
        g.gain.value = .08; o.connect(g).connect(ctx.destination); o.frequency.value = 520; o.start(); o.stop(ctx.currentTime + .5);
        o.onended = () => ctx.close();
      } catch { /* sound blocked */ }
    }

    function screen(c, ringing) {
      const remote = h('video', { class: 'remote', autoplay: true, playsinline: true });
      const local = h('video', { class: 'local', autoplay: true, playsinline: true });
      local.muted = true;
      const status = h('p', { class: 'call-status' }, ringing ? `Incoming ${c.video ? 'video' : 'voice'} call…` : 'Calling…');
      const round = (name, label, fn, kind = '') => h('button', { type: 'button', class: 'call-btn ' + kind, 'aria-label': label, title: label, onclick: fn }, icon(name), h('small', {}, label));
      const flip = (kind, button) => {
        const track = c.stream?.getTracks().find(t => t.kind === kind);
        if (!track) return;
        track.enabled = !track.enabled;
        button.classList.toggle('off', !track.enabled);
      };
      const bar = h('div', { class: 'call-bar' }, ringing
        ? [round('phone', 'Accept', () => accept(), 'ok'), round('close', 'Decline', () => end(true), 'bad')]
        : [round('mic', 'Mute', e => flip('audio', e.currentTarget)), c.video && round('video', 'Camera', e => flip('video', e.currentTarget)), round('phone', 'End', () => end(true), 'bad')]);
      const el = h('div', { class: 'call-screen' + (c.video ? '' : ' voice'), role: 'dialog', 'aria-label': 'Call with ' + c.peer.name },
        remote, h('div', { class: 'call-who' }, face(c.peer, 'xl'), h('h2', {}, c.peer.name), status), local, bar);
      c.el?.remove();
      Object.assign(c, { el, remote, local, status });
      if (c.stream) local.srcObject = c.stream;
      document.body.append(el);
    }

    async function connect(c) {
      const { iceServers } = await api('/api/calls/config');
      try { c.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: c.video ? { facingMode: 'user' } : false }); }
      catch { throw new Error('Allow microphone' + (c.video ? ' and camera' : '') + ' access to make calls.'); }
      if (call !== c) { c.stream.getTracks().forEach(t => t.stop()); throw new Error('Call ended'); }
      c.local.srcObject = c.stream;
      const pc = c.pc = new RTCPeerConnection({ iceServers });
      c.stream.getTracks().forEach(t => pc.addTrack(t, c.stream));
      pc.ontrack = e => { c.remote.srcObject = e.streams[0]; };
      pc.onicecandidate = e => { if (e.candidate) (c.ready ? post(c, 'ice', e.candidate).catch(() => {}) : c.outbox.push(e.candidate)); };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') { clearTimeout(c.timer); c.status.textContent = 'Connected'; c.el.classList.add('connected'); }
        if (pc.connectionState === 'failed') end(true, 'Call could not connect on this network.');
      };
      return pc;
    }

    const flush = c => { c.ready = true; c.outbox.splice(0).forEach(x => post(c, 'ice', x).catch(() => {})); };
    const addIce = async c => { for (const x of c.inbox.splice(0)) await c.pc.addIceCandidate(x).catch(() => {}); };

    async function start(peer, video) {
      if (call) return toast('You are already in a call', 'error');
      if (!window.RTCPeerConnection || !navigator.mediaDevices) return toast('Calls are not supported in this browser (HTTPS is required).', 'error');
      const c = call = { id: Math.random().toString(36).slice(2) + Date.now().toString(36), peer, video, inbox: [], outbox: [] };
      screen(c, false);
      try {
        const pc = await connect(c);
        await pc.setLocalDescription(await pc.createOffer());
        const r = await post(c, 'offer', pc.localDescription);
        if (call !== c) return;
        if (!r.delivered) return end(false, peer.name + ' is offline right now.');
        flush(c);
        c.timer = setTimeout(() => end(true, 'No answer'), 45000);
      } catch (e) { if (call === c) end(!!c.pc, e.message); }
    }

    async function accept() {
      const c = call;
      clearInterval(c.ringer); clearTimeout(c.timer);
      screen(c, false);
      c.status.textContent = 'Connecting…';
      try {
        const pc = await connect(c);
        await pc.setRemoteDescription(c.offer);
        await addIce(c);
        await pc.setLocalDescription(await pc.createAnswer());
        await post(c, 'answer', pc.localDescription);
        flush(c);
      } catch (e) { if (call === c) end(true, e.message); }
    }

    async function signal(ev) {
      if (ev.signal === 'taken') { if (call?.id === ev.callId && ev.client !== clientId) end(false); return; }
      if (ev.signal === 'offer') {
        if (call) return post({ id: ev.callId, peer: ev.from, video: ev.video }, 'end').catch(() => {});
        const c = call = { id: ev.callId, peer: ev.from, video: ev.video, offer: ev.data, incoming: true, inbox: early.get(ev.callId) || [], outbox: [] };
        early.delete(ev.callId);
        screen(c, true);
        beep(); c.ringer = setInterval(beep, 1500);
        c.timer = setTimeout(() => end(false, 'Missed call from ' + c.peer.name), 45000);
        return;
      }
      if (!call || call.id !== ev.callId) {
        if (ev.signal === 'ice') early.set(ev.callId, [...(early.get(ev.callId) || []), ev.data]);
        return;
      }
      if (ev.from.id !== call.peer.id) return;
      if (ev.signal === 'end') return end(false, 'Call ended');
      if (ev.signal === 'ice') { call.inbox.push(ev.data); if (call.pc?.remoteDescription) await addIce(call); }
      if (ev.signal === 'answer' && call.pc) { clearTimeout(call.timer); await call.pc.setRemoteDescription(ev.data); await addIce(call); }
    }

    addEventListener('pagehide', () => {
      if (!call) return;
      const token = JA.session.token();
      fetch(JA.config.API_BASE + '/api/calls/signal', { method: 'POST', keepalive: true, credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
        body: JSON.stringify({ to: call.peer.id, signal: 'end', callId: call.id, client: clientId }) });
    });

    return { start, signal, end };
  })();

  /* ------------------------------ people chat ------------------------------ */
  const drafts = {};

  function people(userId) {
    const listBox = h('div', { class: 'people-list-scroll' }, JA.skeleton(3));
    const results = h('div');
    const find = h('input', { class: 'field', type: 'search', placeholder: 'Find by username or email', 'aria-label': 'Find people' });
    const convo = h('div', { class: 'people-chat' }, h('div', { class: 'welcome' }, JA.logo('xl'), h('h3', {}, 'People'), h('p', { class: 'muted' }, 'Search a username or email to start chatting.')));
    const root = h('section', { class: 'people' + (userId ? ' open' : '') },
      h('div', { class: 'people-list' },
        h('header', { class: 'page-head' }, h('a', { class: 'icon-btn only-mobile', href: '#/chats', 'aria-label': 'Back' }, icon('back')), h('h2', {}, 'People')),
        h('div', { class: 'people-find' }, find, me().username && h('small', {}, 'Your username: @' + me().username)), results, listBox),
      convo);

    const row = (user, sub, unread) => h('a', { class: 'result' + (user.id === userId ? ' on' : ''), href: '#/people/' + user.id },
      face(user), h('span', {}, h('strong', {}, user.name), h('small', {}, sub)),
      unread ? h('b', { class: 'badge' }, String(unread)) : h('small', { class: user.online ? 'online' : 'offline' }, user.online ? '●' : ''));

    const loadThreads = () => api('/api/dm').then(r => listBox.replaceChildren(...(r.threads.length
      ? r.threads.map(t => row(t.user, t.last, t.user.id === userId ? 0 : t.unread))
      : [h('p', { class: 'muted small empty' }, 'No conversations yet.')])))
      .catch(e => listBox.replaceChildren(h('p', { class: 'muted small empty' }, e.message)));

    let timer;
    find.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = find.value.trim();
        if (q.length < 3) return results.replaceChildren();
        const r = await JA.attempt(api('/api/users/search?q=' + enc(q)));
        if (r && q === find.value.trim()) results.replaceChildren(...(r.users.length ? r.users.map(u => row(u, '@' + u.username)) : [h('p', { class: 'muted small empty' }, 'No user found')]));
      }, 300);
    });

    let open = null;
    if (userId) open = conversation(userId, convo);
    loadThreads();
    watch(root, ev => {
      if (ev.type === 'dm') { if (ev.from === userId) open.load(); loadThreads(); }
      else if ((ev.type === 'dm-delete' || ev.type === 'read') && ev.from === userId) { open.load(); loadThreads(); }
      else if (ev.type === 'reconnect') { open?.load(); loadThreads(); }
    });
    return root;
  }

  function conversation(userId, box) {
    const head = h('header', { class: 'chat-head' }), log = h('div', { class: 'log', 'aria-live': 'polite' }, JA.skeleton(3));
    const area = h('textarea', { rows: 1, placeholder: 'Message…', 'aria-label': 'Message', value: drafts[userId] || '' });
    area.addEventListener('input', () => { drafts[userId] = area.value; });
    let sending = false;

    async function sendMessage(body) {
      const r = await JA.attempt(api('/api/dm/' + enc(userId), { method: 'POST', body }));
      if (r) load();
      return !!r;
    }
    async function submit() {
      const content = area.value.trim();
      if (!content || sending) return;
      sending = true;
      if (await sendMessage({ content })) { area.value = ''; drafts[userId] = ''; }
      sending = false; area.focus();
    }
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && JA.state.settings.enterToSend) { e.preventDefault(); submit(); } });

    const attach = iconBtn('clip', 'Send file, photo or video (10 MB)', () => {
      const input = h('input', { type: 'file' });
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 10 * 1048576) return toast('File is larger than 10 MB', 'error');
        const form = new FormData(); form.append('file', file);
        toast('Uploading…');
        const up = await JA.attempt(api(JA.endpoints.upload, { method: 'POST', body: form }));
        if (up) sendMessage({ fileId: up.id });
      };
      input.click();
    });
    const composer = h('div', { class: 'composer' }, h('div', { class: 'composer-row' }, area, attach, iconBtn('send', 'Send', submit, 'send')));
    box.replaceChildren(h('section', { class: 'chat' }, head, log, composer));

    const media = f => {
      const src = JA.fileUrl(f.url);
      if (/^image\/(png|jpe?g|gif|webp)$/.test(f.type)) return h('a', { href: src, target: '_blank', rel: 'noopener' }, h('img', { class: 'att-img', src, alt: f.name }));
      if (f.type.startsWith('video/')) return h('video', { class: 'att-img', src, controls: true, playsinline: true, preload: 'metadata' });
      if (f.type.startsWith('audio/')) return h('audio', { src, controls: true, preload: 'metadata' });
      return h('a', { class: 'att', href: src, download: f.name }, icon('file'), f.name);
    };

    let drawn = '';
    function draw(data) {
      const u = data.user;
      head.replaceChildren(
        h('a', { class: 'icon-btn only-mobile', href: '#/people', 'aria-label': 'Back to people' }, icon('back')), face(u),
        h('div', { class: 'who' }, h('h2', {}, u.name), h('small', {}, h('b', { class: u.online ? 'online' : 'offline' }, u.online ? 'Online' : 'Offline'), ' • @' + u.username)),
        iconBtn('phone', 'Voice call', () => Call.start(u, false)), iconBtn('video', 'Video call', () => Call.start(u, true)),
        iconBtn('more', 'More', e => { e.stopPropagation(); JA.menu(e.currentTarget, [[data.blockedByMe ? 'Unblock user' : 'Block user', 'lock', async () => {
          if (await JA.attempt(api(`/api/dm/${enc(userId)}/block`, { method: 'POST', body: { block: !data.blockedByMe } }), data.blockedByMe ? 'Unblocked' : 'Blocked')) load();
        }]]); }));
      const key = JSON.stringify(data.messages.map(m => [m.id, m.read]));
      if (key === drawn) return;   // do not restart videos that are playing
      drawn = key;
      log.replaceChildren(...(data.messages.length ? data.messages.map(m => h('article', { class: 'msg ' + (m.mine ? 'mine' : 'ai') },
        h('div', { class: 'msg-col' }, h('div', { class: 'bubble' }, m.file && media(m.file), m.content && h('div', { class: 'text' }, m.content),
          h('footer', {}, h('time', {}, JA.time(m.createdAt)), m.mine && h('span', { class: 'ticks', title: m.read ? 'Seen' : 'Sent' }, m.read ? '✓✓' : '✓')))),
        m.mine && iconBtn('trash', 'Delete message', async () => {
          if (await JA.confirmBox('Delete message', 'Delete for both of you?', 'Delete') && await JA.attempt(api('/api/dm/message/' + enc(m.id), { method: 'DELETE' }))) load();
        }, 'dm-del'))) : [h('div', { class: 'empty' }, h('p', {}, 'Say hello 👋'))]));
      log.scrollTop = log.scrollHeight;
    }
    const load = () => api('/api/dm/' + enc(userId)).then(draw).catch(e => log.replaceChildren(h('p', { class: 'empty' }, e.message)));
    load();
    return { load };
  }

  /* -------------------------------- stories -------------------------------- */
  const mediaLength = file => new Promise(resolve => {
    const el = document.createElement(file.type.startsWith('audio/') ? 'audio' : 'video');
    const done = v => { URL.revokeObjectURL(el.src); resolve(v); };
    el.preload = 'metadata';
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => done(0);
    el.src = URL.createObjectURL(file);
  });

  function upload(file, caption, duration, progress) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest(), token = JA.session.token();
      x.open('POST', `${JA.config.API_BASE}/api/stories?name=${enc(file.name)}&caption=${enc(caption)}&duration=${Math.round(duration)}`);
      x.withCredentials = true;
      if (token) x.setRequestHeader('Authorization', 'Bearer ' + token);
      x.setRequestHeader('Content-Type', file.type && file.type !== 'application/json' ? file.type : 'application/octet-stream');
      x.upload.onprogress = e => e.lengthComputable && progress(Math.round(e.loaded / e.total * 100));
      x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch {} x.status < 300 ? resolve(d) : reject(new Error(d.message || 'Upload failed')); };
      x.onerror = () => reject(new Error('Upload failed. Check the connection and file size.'));
      x.send(file);
    });
  }

  function addStory() {
    const text = h('textarea', { class: 'field', rows: 3, maxlength: 700, placeholder: 'Write a text story…', 'aria-label': 'Text story' });
    const file = h('input', { type: 'file', 'aria-label': 'Photo, video or file' });
    const caption = h('input', { class: 'field', maxlength: 200, placeholder: 'Caption (optional)', 'aria-label': 'Caption' });
    const note = h('p', { class: 'muted small' }, 'Photo, video, audio or any file. Video/audio up to 5 minutes. It disappears after 24 hours.');
    const share = h('button', { class: 'btn primary', onclick: async () => {
      const f = file.files[0];
      if (!f && !text.value.trim()) return toast('Choose a file or write something', 'error');
      share.disabled = true;
      try {
        if (f) {
          let length = 0;
          if (/^(video|audio)\//.test(f.type)) length = await mediaLength(f);
          if (length > 301) throw new Error('Story can be at most 5 minutes long.');
          await upload(f, caption.value.trim(), length, p => { note.textContent = `Uploading… ${p}%`; });
        } else await api('/api/stories/text', { method: 'POST', body: { text: text.value.trim() } });
        toast('Story added', 'ok'); m.close();
      } catch (e) { toast(e.message, 'error'); note.textContent = e.message; share.disabled = false; }
    } }, 'Share story');
    const m = JA.modal('Add story', h('div', { class: 'stack' }, file, caption, h('p', { class: 'muted small' }, 'or'), text, note, share));
  }

  function viewStories(entry) {
    let i = 0, timer;
    const bars = h('div', { class: 'story-bars' }), stage = h('div', { class: 'story-stage' }), info = h('div', { class: 'story-info' });
    const close = () => { clearTimeout(timer); box.remove(); removeEventListener('hashchange', close); };
    const go = step => { i += step; if (i < 0) i = 0; i >= entry.stories.length ? close() : show(); };
    const box = h('div', { class: 'story-view', role: 'dialog', 'aria-label': 'Story' }, bars,
      h('header', {}, face(entry.user, 'sm'), info,
        entry.mine && iconBtn('trash', 'Delete story', async () => {
          const s = entry.stories[i];
          clearTimeout(timer);
          if (await JA.confirmBox('Delete story', 'Remove this story?', 'Delete') && await JA.attempt(api('/api/stories/' + enc(s.id), { method: 'DELETE' }), 'Story removed')) close();
        }),
        iconBtn('close', 'Close', close)),
      stage,
      h('div', { class: 'story-nav' }, iconBtn('back', 'Previous', () => go(-1)), iconBtn('right', 'Next', () => go(1))));
    function show() {
      clearTimeout(timer);
      const s = entry.stories[i], src = s.url && JA.fileUrl(s.url);
      bars.replaceChildren(...entry.stories.map((_, n) => h('i', { class: n <= i ? 'on' : '' })));
      info.replaceChildren(h('strong', {}, entry.user.name), h('small', {}, new Date(s.createdAt).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })));
      const later = () => { timer = setTimeout(() => go(1), 6000); };
      let body;
      if (s.type === 'text') { body = h('div', { class: 'story-text' }, s.text); later(); }
      else if (/^image\/(png|jpe?g|gif|webp)$/.test(s.type)) { body = h('img', { src, alt: s.caption || s.name }); later(); }
      else if (/^(video|audio)\//.test(s.type)) body = h(s.type.startsWith('video/') ? 'video' : 'audio', { src, controls: true, autoplay: true, playsinline: true, onended: () => go(1) });
      else body = h('a', { class: 'btn outline', href: src, download: s.name }, icon('file'), s.name);
      stage.replaceChildren(body, s.caption ? h('p', { class: 'story-caption' }, s.caption) : '');
    }
    addEventListener('hashchange', close);
    document.body.append(box);
    show();
  }

  function stories() {
    const box = h('div', { class: 'card' }, JA.skeleton(3));
    const root = page('Stories', h('button', { class: 'btn primary', onclick: addStory }, icon('plus'), 'Add story'), box,
      h('p', { class: 'muted small' }, 'Your stories are visible to people you have chatted with, for 24 hours.'));
    const load = () => api('/api/stories').then(r => box.replaceChildren(...(r.people.length ? r.people.map(p =>
      h('button', { class: 'result story-row', onclick: () => viewStories(p) }, h('span', { class: 'ring' }, face(p.user)),
        h('span', {}, h('strong', {}, p.mine ? 'My story' : p.user.name), h('small', {}, `${p.stories.length} · ${JA.time(p.stories.at(-1).createdAt)}`))))
      : [h('p', { class: 'muted small' }, 'No stories in the last 24 hours.')]))).catch(e => box.replaceChildren(h('p', { class: 'muted' }, e.message)));
    load();
    watch(root, ev => (ev.type === 'story' || ev.type === 'reconnect') && load());
    return root;
  }

  /* ---------------------------------- Pro ---------------------------------- */
  function pro() {
    const main = h('div', { class: 'card pro-card' }, JA.skeleton(3));
    const adminBox = h('div');
    const root = page('Just AI Pro', main, adminBox);

    const load = () => api('/api/pro').then(p => {
      const features = h('ul', { class: 'pro-list' }, h('li', {}, '🎨 Designer chat themes'), h('li', {}, '🤖 OpenAI Bot in AI chat'));
      if (p.pro) return main.replaceChildren(h('h3', {}, '✅ Pro is active'), h('p', {}, 'Valid till ' + JA.date(p.proUntil)), features,
        h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#/settings/appearance' }, 'Choose a theme'), h('button', { class: 'btn outline', onclick: () => JA.sidebar.newChat('openai') }, 'Chat with OpenAI Bot')));
      const utr = h('input', { class: 'field', placeholder: 'UPI transaction ID (UTR)', 'aria-label': 'UPI transaction ID', maxlength: 40 });
      const upi = p.upiId && `upi://pay?pa=${enc(p.upiId)}&pn=${enc(p.upiName)}&am=${p.price}&cu=INR&tn=${enc('Just AI Pro')}`;
      main.replaceChildren(...[
        h('h3', {}, `₹${p.price} for ${p.days} days`), features,
        p.automatic && h('button', { class: 'btn primary block', onclick: async e => {
          const button = e.currentTarget; button.disabled = true;
          const r = await JA.attempt(api('/api/pro/pay', { method: 'POST' }));
          if (r?.url) location.href = r.url; else button.disabled = false;
        } }, 'Pay now (unlocks automatically)'),
        p.qr ? h('img', { class: 'qr', src: JA.fileUrl(p.qr), alt: 'Payment QR code' }) : h('p', { class: 'msg-error' }, 'Payment QR is not uploaded yet.'),
        p.qr && h('p', { class: 'muted small' }, `Scan and pay ₹${p.price}, then submit the transaction ID below. Pro opens here as soon as the payment is verified.`),
        upi && h('a', { class: 'btn outline', href: upi }, 'Open UPI app'),
        p.payment?.status === 'pending' ? h('p', { class: 'tag wait' }, `Checking payment ${p.payment.utr}…`) :
        h('form', { class: 'stack', onsubmit: async e => {
          e.preventDefault();
          if (await JA.attempt(api('/api/pro/claim', { method: 'POST', body: { utr: utr.value } }), 'Submitted for checking')) load();
        } }, p.payment?.status === 'rejected' && h('p', { class: 'msg-error' }, `Payment ${p.payment.utr} could not be verified.`), utr, h('button', { class: 'btn primary', type: 'submit' }, 'I have paid'))].filter(Boolean));
    }).catch(e => main.replaceChildren(h('p', { class: 'muted' }, e.message)));

    async function loadAdmin() {
      if (!me().isAdmin) return;
      const r = await JA.attempt(api('/api/admin/payments'));
      if (!r) return;
      const decide = async (p, approve) => {
        if (approve && !(await JA.confirmBox('Approve payment', `Did ₹${p.amount} with UTR ${p.utr} reach your bank/UPI app?`, 'Yes, approve'))) return;
        if (await JA.attempt(api('/api/admin/payments/' + enc(p.id), { method: 'POST', body: { approve } }), approve ? 'Pro unlocked' : 'Rejected')) loadAdmin();
      };
      const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', 'aria-label': 'Upload QR image', onchange: async () => {
        const f = file.files[0];
        if (!f) return;
        const token = JA.session.token();
        try {
          const res = await fetch(JA.config.API_BASE + '/api/admin/qr', { method: 'POST', credentials: 'include', headers: { 'Content-Type': f.type, ...(token && { Authorization: 'Bearer ' + token }) }, body: f });
          if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Upload failed (max 2 MB)');
          toast('QR saved', 'ok'); load();
        } catch (e) { toast(e.message, 'error'); }
      } });
      adminBox.replaceChildren(h('div', { class: 'card' }, h('h3', {}, 'Admin: your payment QR'), file,
        h('h3', {}, 'Admin: payments to check'), ...(r.payments.length ? r.payments.map(p => h('div', { class: 'item' },
          h('span', {}, p.email, h('small', {}, `UTR ${p.utr} · ₹${p.amount} · ${JA.date(p.createdAt)} · ${p.status}`)),
          p.status === 'pending' && h('span', { class: 'row' }, h('button', { class: 'btn small primary', onclick: () => decide(p, true) }, 'Approve'),
            h('button', { class: 'btn small ghost', onclick: () => decide(p, false) }, 'Reject')))) : [h('p', { class: 'muted small' }, 'None yet.')])));
    }
    load(); loadAdmin();
    watch(root, ev => { if (ev.type === 'pro') load(); if (ev.type === 'admin-payment') loadAdmin(); });
    return root;
  }

  /* ----------------------------- designer themes --------------------------- */
  const THEMES = [['none', 'Default'], ['sunset', 'Sunset Silk'], ['ocean', 'Deep Ocean'], ['neon', 'Neon City'], ['rose', 'Rose Gold'], ['galaxy', 'Galaxy'],
    ['forest', 'Emerald Forest'], ['royal', 'Black & Gold'], ['sakura', 'Sakura'], ['aurora', 'Northern Lights'], ['paper', 'Paper Studio']];

  function themePicker() {
    const grid = h('div', { class: 'themes' });
    const draw = () => grid.replaceChildren(...THEMES.map(([id, name]) => {
      const locked = id !== 'none' && !me().pro, on = (me().pro ? JA.state.settings.chatTheme : 'none') === id;
      return h('button', { class: 'theme' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => {
        if (locked) { location.hash = '#/pro'; return; }
        JA.store.saveSettings({ chatTheme: id }); draw();
      } }, h('span', { class: 'swatch chat-swatch', 'data-chat-theme': id }, h('i'), h('i')), h('strong', {}, name), h('small', {}, locked ? '🔒 Pro' : id === 'none' ? 'Free' : 'Pro'));
    }));
    draw();
    return grid;
  }

  /* ------------------------------ password card ---------------------------- */
  function passwordCard() {
    const u = me();
    const current = h('input', { class: 'field', type: 'password', autocomplete: 'current-password', placeholder: 'Current password', 'aria-label': 'Current password' });
    const next = h('input', { class: 'field', type: 'password', autocomplete: 'new-password', placeholder: 'New password (min 8)', 'aria-label': 'New password' });
    return h('div', { class: 'card' }, h('h3', {}, 'Password'),
      h('form', { class: 'stack', onsubmit: async e => {
        e.preventDefault();
        if (await JA.attempt(api('/api/password', { method: 'POST', body: { current: current.value, password: next.value } }), 'Password saved')) { u.hasPassword = true; JA.router.render(); }
      } }, u.hasPassword && current, next, h('div', { class: 'row end' },
        u.hasPassword && h('button', { class: 'btn small ghost', type: 'button', onclick: async () => {
          if (await JA.attempt(api('/api/password', { method: 'DELETE' }), 'Password removed')) { u.hasPassword = false; JA.router.render(); }
        } }, 'Remove password'),
        h('button', { class: 'btn small primary', type: 'submit' }, u.hasPassword ? 'Change password' : 'Set password'))));
  }

  Object.assign(JA, { routes: { people, stories, pro }, themePicker, passwordCard });
})();
