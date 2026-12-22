/* ===== People chat, calls, stories, Pro, designer themes ===== */
(() => {
  const { h, icon, iconBtn, toast } = JA;
  const api = (path, opts) => JA.api(path, opts);
  const me = () => JA.state.user || {};
  const enc = encodeURIComponent;
  const clientId = Math.random().toString(36).slice(2) + Date.now().toString(36);

  const openProfile = user => { location.hash = '#/user/' + user.id; };
  /* clicking a person's picture opens their account, unless `plain` is set */
  const face = (user, size = '', plain = false) => h('span', { class: 'avatar user ' + size + (plain ? '' : ' tap'),
    ...(!plain && { role: 'link', tabindex: '0', 'aria-label': 'Open profile of ' + (user.name || user.username),
      onclick: e => { e.preventDefault(); e.stopPropagation(); openProfile(user); },
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); openProfile(user); } } }) },
    user.avatar ? h('img', { src: JA.fileUrl(user.avatar), alt: '' }) : (user.name || user.username || 'U')[0].toUpperCase());

  const page = (title, ...body) => JA.pages.page(title, ...body);

  /* ---------------------------- live connection ---------------------------- */
  let control = null;
  const views = new Set();   // functions that refresh the screen that is open

  let lastData = Date.now();
  function restart() {
    if (!control) return;
    control.abort();
    control = new AbortController();
    listen(control.signal);
  }
  setInterval(() => { if (control && Date.now() - lastData > 70000) { lastData = Date.now(); restart(); } }, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastData > 30000) restart(); });

  async function listen(signal) {
    let delay = 1000;
    while (!signal.aborted) {
      lastData = Date.now();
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
          lastData = Date.now();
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
      clearTimeout(c.timer); clearTimeout(c.lost); clearInterval(c.ringer);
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
        remote, h('div', { class: 'call-who' }, face(c.peer, 'xl', true), h('h2', {}, c.peer.name), status), local, bar);
      c.el?.remove();
      Object.assign(c, { el, remote, local, status });
      if (c.stream) local.srcObject = c.stream;
      document.body.append(el);
    }

    async function connect(c) {
      const { iceServers } = await api('/api/calls/config');
      const audio = { echoCancellation: true, noiseSuppression: true };
      try { c.stream = await navigator.mediaDevices.getUserMedia({ audio, video: c.video ? { facingMode: 'user' } : false }); }
      catch (e) {
        // camera busy or refused: continue with voice only
        try { if (!c.video) throw e; c.stream = await navigator.mediaDevices.getUserMedia({ audio }); toast('Camera not available, voice only', 'error'); }
        catch { throw new Error('Allow microphone' + (c.video ? ' and camera' : '') + ' access in the browser settings to make calls.'); }
      }
      if (call !== c) { c.stream.getTracks().forEach(t => t.stop()); throw new Error('Call ended'); }
      c.local.srcObject = c.stream;
      const pc = c.pc = new RTCPeerConnection({ iceServers });
      c.stream.getTracks().forEach(t => pc.addTrack(t, c.stream));
      pc.ontrack = e => {
        c.remote.srcObject = e.streams[0] || new MediaStream([e.track]);
        c.remote.play().catch(() => {   // phone blocked autoplay: one tap starts the sound
          if (c.el.querySelector('.tap-sound')) return;
          c.el.append(h('button', { type: 'button', class: 'btn primary tap-sound', onclick: ev => { c.remote.play(); ev.currentTarget.remove(); } }, 'Tap to hear'));
        });
      };
      pc.onicecandidate = e => { if (e.candidate) (c.ready ? post(c, 'ice', e.candidate).catch(() => {}) : c.outbox.push(e.candidate)); };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') { clearTimeout(c.timer); clearTimeout(c.lost); c.connected = true; c.status.textContent = 'Connected'; c.el.classList.add('connected'); }
        if (pc.connectionState === 'disconnected') { c.status.textContent = 'Reconnecting…'; c.lost = setTimeout(() => end(true, 'Call dropped'), 15000); }
        if (pc.connectionState === 'failed') end(true, 'Call could not connect on this network. A TURN server is needed (see setup).');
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
        c.assistant = r.assistant;
        if (r.answerNow || (!r.delivered && r.assistant)) return toAssistant(c);
        if (!r.delivered) c.status.textContent = peer.name + ' is offline. Ringing in case they open the app…';
        flush(c);
        c.timer = setTimeout(() => (c.assistant ? toAssistant(c) : end(true, 'No answer')), c.assistant ? 25000 : 45000);
      } catch (e) { if (call === c) end(!!c.pc, e.message); }
    }

    /* nobody picked up: the Pro member's AI assistant takes the message */
    function toAssistant(c) {
      if (call !== c) return;
      end(true);
      assistantCall(c.peer);
    }

    async function accept() {
      const c = call;
      clearInterval(c.ringer); clearTimeout(c.timer);
      screen(c, false);
      c.status.textContent = 'Connecting…';
      c.timer = setTimeout(() => end(true, 'Call could not connect. A TURN server may be needed.'), 30000);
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
        if (call?.id === ev.callId) return;   // delivered again after a reconnect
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
      if (ev.signal === 'end') return !call.incoming && !call.answered && call.assistant ? toAssistant(call) : end(false, 'Call ended');
      if (ev.signal === 'ice') { call.inbox.push(ev.data); if (call.pc?.remoteDescription) await addIce(call); }
      if (ev.signal === 'answer' && call.pc && !call.answered) {
        const c = call;
        c.answered = true; clearTimeout(c.timer); c.status.textContent = 'Connecting…';
        if (!c.connected) c.timer = setTimeout(() => end(true, 'Call could not connect. A TURN server may be needed.'), 30000);
        await c.pc.setRemoteDescription(ev.data);
        await addIce(c);
      }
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

  /* ------------------------- AI assistant (call side) ----------------------- */
  function assistantCall(peer) {
    document.querySelector('.assistant-call')?.remove();
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null, busy = false;
    const log = h('div', { class: 'assist-log', 'aria-live': 'polite' });
    const say = text => {
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'hi-IN';
      speechSynthesis.speak(u);
    };
    const line = (who, text) => { log.append(h('p', { class: who }, text)); log.scrollTop = log.scrollHeight; };
    const input = h('input', { class: 'field', placeholder: 'Type or tap the mic…', 'aria-label': 'Message for assistant', maxlength: 1000 });
    const close = () => { rec?.abort(); window.speechSynthesis?.cancel(); box.remove(); removeEventListener('hashchange', close); };
    async function send(text) {
      text = text.trim();
      if (!text || busy) return;
      busy = true; input.value = ''; line('me', text);
      const r = await JA.attempt(api('/api/dm/' + enc(peer.id), { method: 'POST', body: { content: text, assistantCall: true } }));
      busy = false;
      if (!r) return;
      const reply = r.reply || 'Aapka message save ho gaya hai.';
      line('bot', reply); say(reply);
    }
    const mic = h('button', { type: 'button', class: 'btn outline', onclick: () => {
      if (rec) return rec.stop();
      if (!Speech) return toast('Voice input is not supported here. Please type.', 'error');
      window.speechSynthesis?.cancel();
      rec = new Speech(); rec.lang = 'hi-IN';
      rec.onresult = e => send(e.results[0][0].transcript);
      rec.onerror = () => toast('Could not hear you. Try again or type.', 'error');
      rec.onend = () => { rec = null; mic.textContent = '🎤 Speak'; };
      rec.start(); mic.textContent = 'Listening…';
    } }, '🎤 Speak');
    const box = h('div', { class: 'assistant-call', role: 'dialog', 'aria-label': 'AI assistant of ' + peer.name },
      face(peer, 'xl', true), h('h2', {}, peer.name), h('p', { class: 'muted' }, '🤖 AI assistant is answering'), log,
      h('form', { onsubmit: e => { e.preventDefault(); send(input.value); } }, input, h('button', { class: 'btn primary', type: 'submit' }, 'Send')),
      h('div', { class: 'row' }, mic, h('button', { type: 'button', class: 'btn danger', onclick: close }, 'End')));
    document.body.append(box);
    addEventListener('hashchange', close);
    const hello = `Namaste. ${peer.name} abhi available nahi hain. Main unka AI assistant hoon. Apna message boliye.`;
    line('bot', hello); say(hello);
  }

  /* --------------------------- assistant settings --------------------------- */
  function assistantCard() {
    const card = h('div', { class: 'card pro-card' }, h('h3', {}, '🤖 AI Assistant'), JA.skeleton(2));
    api('/api/assistant').then(a => {
      const on = h('input', { type: 'checkbox', class: 'switch', 'aria-label': 'AI Assistant on', checked: a.on });
      const calls = h('input', { type: 'checkbox', class: 'switch', 'aria-label': 'Answer calls', checked: a.calls });
      const mode = h('select', { class: 'field', 'aria-label': 'When to reply' },
        h('option', { value: 'away', selected: a.mode === 'away' }, 'Only when I am away'), h('option', { value: 'always', selected: a.mode === 'always' }, 'Always'));
      const learn = h('input', { type: 'checkbox', class: 'switch', 'aria-label': 'Learn from my replies', checked: a.learn });
      const learned = h('span', {}, `Learned replies: ${a.learned || 0}`);
      const forget = h('button', { type: 'button', class: 'btn small ghost', onclick: async () => {
        if (await JA.confirmBox('Delete learned data', 'Remove everything the assistant learned?', 'Delete') &&
          await JA.attempt(api('/api/assistant/memory', { method: 'DELETE' }), 'Learned data deleted')) learned.textContent = 'Learned replies: 0';
      } }, 'Delete');
      const note = h('textarea', { class: 'field', rows: 3, maxlength: 500, 'aria-label': 'Notes for the assistant', placeholder: 'e.g. Main office me hoon, shaam 7 baje free hoon. Hinglish me reply karo.', value: a.note });
      const item = (label, control) => h('div', { class: 'item' }, h('span', {}, label), control);
      card.replaceChildren(h('h3', {}, '🤖 AI Assistant'),
        h('p', { class: 'muted small' }, 'Replies to People chat in your style while you are away. Others see an "AI assistant" label. Check its replies, it can make mistakes.'),
        item('Assistant on', on), item('When to reply', mode), item('Answer calls I miss', calls), item('Learn from my replies', learn),
        h('p', { class: 'muted small' }, 'Saves your replies on the server, separately for each person, and uses them only in that chat.'),
        h('div', { class: 'item' }, learned, forget), note,
        h('button', { class: 'btn primary', onclick: () => JA.attempt(api('/api/assistant', { method: 'PUT', body: { on: on.checked, mode: mode.value, calls: calls.checked, learn: learn.checked, note: note.value } }), 'Assistant saved') }, 'Save'));
    }).catch(e => card.replaceChildren(h('p', { class: 'muted' }, e.message)));
    return card;
  }

  /* ------------------------------ themes data ------------------------------ */
  /* The first ten are written in features.css. The rest are built here:
     [name, background top, background bottom, accent, my bubble, pattern] */
  const BASE = [['none', 'Default'], ['sunset', 'Sunset Silk'], ['ocean', 'Deep Ocean'], ['neon', 'Neon City'], ['rose', 'Rose Gold'], ['galaxy', 'Galaxy'],
    ['forest', 'Emerald Forest'], ['royal', 'Black & Gold'], ['sakura', 'Sakura'], ['aurora', 'Northern Lights'], ['paper', 'Paper Studio']];
  const EXTRA = [
    ['Love Letters', '#3b0a24', '#831843', '#f9a8d4', '#ec4899', 'hearts'], ['Cotton Candy', '#fdf2f8', '#dbeafe', '#ec4899', '#db2777', 'bubbles'],
    ['Starry Night', '#020617', '#1e1b4b', '#fde68a', '#facc15', 'stars'], ['Ice Crystal', '#ecfeff', '#bae6fd', '#0284c7', '#0369a1', 'hexagons'],
    ['Lava Flow', '#1c0a00', '#7c2d12', '#fb923c', '#ea580c', 'waves'], ['Matrix', '#000000', '#022c13', '#22c55e', '#22c55e', 'grid'],
    ['Lavender Field', '#f5f3ff', '#ddd6fe', '#7c3aed', '#6d28d9', 'flowers'], ['Mint Fresh', '#f0fdfa', '#99f6e4', '#0d9488', '#0f766e', 'dots'],
    ['Peach Fuzz', '#fff7ed', '#fed7aa', '#ea580c', '#c2410c', 'rings'], ['Midnight Waves', '#020c1b', '#0a3357', '#38bdf8', '#0ea5e9', 'waves'],
    ['Cyber Punk', '#14002b', '#3b0764', '#22d3ee', '#06b6d4', 'zigzag'], ['Carbon Fiber', '#0a0a0a', '#262626', '#a3a3a3', '#e5e5e5', 'checker'],
    ['Honeycomb', '#422006', '#854d0e', '#fde047', '#eab308', 'hexagons'], ['Cherry Pop', '#450a0a', '#991b1b', '#fecaca', '#f87171', 'bubbles'],
    ['Deep Space', '#000000', '#111827', '#e0e7ff', '#818cf8', 'stars'], ['Spring Garden', '#f7fee7', '#d9f99d', '#65a30d', '#4d7c0f', 'flowers'],
    ['Royal Velvet', '#1e0538', '#4c1d95', '#e9d5ff', '#c084fc', 'diamonds'], ['Desert Dune', '#fefce8', '#fde68a', '#b45309', '#92400e', 'waves'],
    ['Blue Print', '#0c2461', '#1e3a8a', '#bfdbfe', '#93c5fd', 'grid'], ['Bubblegum', '#fce7f3', '#f9a8d4', '#be185d', '#9d174d', 'hearts'],
    ['Autumn Leaves', '#2b1403', '#78350f', '#fbbf24', '#f59e0b', 'leaves'], ['Arctic Snow', '#f8fafc', '#e0f2fe', '#60a5fa', '#2563eb', 'snow'],
    ['Winter Night', '#0b1326', '#1e3a5f', '#ffffff', '#7dd3fc', 'snow'], ['Jungle', '#052e16', '#166534', '#86efac', '#4ade80', 'leaves'],
    ['Retro Sunset', '#4a044e', '#be123c', '#fdba74', '#fb923c', 'stripes'], ['Candy Stripes', '#fff1f2', '#ffe4e6', '#f43f5e', '#e11d48', 'stripes'],
    ['Disco', '#111827', '#312e81', '#f0abfc', '#d946ef', 'confetti'], ['Party Time', '#fffbeb', '#fef3c7', '#db2777', '#7c3aed', 'confetti'],
    ['Teal Geometry', '#042f2e', '#115e59', '#5eead4', '#2dd4bf', 'triangles'], ['Slate Minimal', '#1e293b', '#334155', '#94a3b8', '#cbd5e1', 'dots'],
    ['Coral Reef', '#082f49', '#0e7490', '#fda4af', '#fb7185', 'bubbles'], ['Golden Hour', '#7c2d12', '#d97706', '#fef3c7', '#fcd34d', 'rays'],
    ['Violet Burst', '#2e1065', '#6d28d9', '#ddd6fe', '#a78bfa', 'rays'], ['Sky High', '#e0f2fe', '#7dd3fc', '#ffffff', '#0369a1', 'bubbles'],
    ['Ruby', '#2a0410', '#881337', '#fda4af', '#f43f5e', 'diamonds'], ['Sapphire', '#030b2e', '#1d4ed8', '#bfdbfe', '#60a5fa', 'diamonds'],
    ['Emerald Cut', '#022c22', '#047857', '#a7f3d0', '#34d399', 'diamonds'], ['Pastel Triangles', '#eef2ff', '#fae8ff', '#8b5cf6', '#7c3aed', 'triangles'],
    ['Monochrome', '#fafafa', '#e5e5e5', '#525252', '#171717', 'zigzag'], ['Flag Spirit', '#0b1f3a', '#14532d', '#fdba74', '#f97316', 'rings'],
    ['Moon Glow', '#111132', '#3b3b6d', '#fef9c3', '#fde68a', 'rings'], ['Chocolate', '#1f0f08', '#5c3317', '#d6a57a', '#c08457', 'checker'],
    ['Lemon Zest', '#fefce8', '#fef08a', '#ca8a04', '#854d0e', 'checker'], ['Orchid', '#3b0764', '#a21caf', '#f5d0fe', '#e879f9', 'flowers'],
    ['Electric Blue', '#00061a', '#001f66', '#38bdf8', '#2563eb', 'zigzag'], ['Rainbow Pride', '#1f1147', '#0f3a4a', '#fde047', '#f472b6', 'confetti'],
    ['Cozy Hearts', '#fff5f5', '#fecdd3', '#e11d48', '#be123c', 'hearts'], ['Zen Bamboo', '#f4f7ec', '#dce8c4', '#4d7c0f', '#3f6212', 'leaves'],
    ['Stormy Sea', '#0f172a', '#155e75', '#a5f3fc', '#22d3ee', 'stripes'], ['Firefly', '#06130a', '#14301c', '#fef08a', '#a3e635', 'dots']
  ];

  const svg = (w, h2, body) => `url("data:image/svg+xml,${enc(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h2}'>${body}</svg>`)}") 0 0 repeat`;
  const PATTERNS = {
    hearts: c => svg(64, 64, `<path d='M16 24C4 16 8 6 16 12c8-6 12 4 0 12z' fill='${c}'/><path d='M48 56c-9-6-6-13 0-9 6-4 9 3 0 9z' fill='${c}'/>`),
    stars: c => svg(110, 110, `<path d='M20 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3z' fill='${c}'/><circle cx='75' cy='40' r='1.6' fill='${c}'/><circle cx='45' cy='80' r='1.2' fill='${c}'/><path d='M85 75l2 6 6 2-6 2-2 6-2-6-6-2 6-2z' fill='${c}'/>`),
    bubbles: c => svg(90, 90, `<g fill='none' stroke='${c}' stroke-width='1.5'><circle cx='20' cy='24' r='14'/><circle cx='66' cy='58' r='20'/><circle cx='62' cy='14' r='6'/><circle cx='18' cy='72' r='8'/></g>`),
    waves: c => svg(80, 28, `<path d='M0 14q20-14 40 0t40 0' fill='none' stroke='${c}' stroke-width='2'/>`),
    grid: c => svg(30, 30, `<path d='M30 0H0v30' fill='none' stroke='${c}'/>`),
    dots: c => svg(26, 26, `<circle cx='13' cy='13' r='2.4' fill='${c}'/>`),
    rings: c => svg(70, 70, `<g fill='none' stroke='${c}'><circle cx='35' cy='35' r='10'/><circle cx='35' cy='35' r='22'/><circle cx='35' cy='35' r='34'/></g>`),
    hexagons: c => svg(56, 96, `<path d='M28 0v16L0 32v32l28 16 28-16V32L28 16M28 80v16' fill='none' stroke='${c}' stroke-width='1.5'/>`),
    zigzag: c => svg(40, 24, `<path d='M0 18L10 6l10 12L30 6l10 12' fill='none' stroke='${c}' stroke-width='2'/>`),
    checker: c => svg(36, 36, `<path d='M0 0h18v18H0zM18 18h18v18H18z' fill='${c}' opacity='.45'/>`),
    flowers: c => svg(72, 72, `<g fill='${c}'><circle cx='18' cy='10' r='6'/><circle cx='26' cy='18' r='6'/><circle cx='18' cy='26' r='6'/><circle cx='10' cy='18' r='6'/><circle cx='54' cy='46' r='4'/><circle cx='60' cy='52' r='4'/><circle cx='54' cy='58' r='4'/><circle cx='48' cy='52' r='4'/></g>`),
    diamonds: c => svg(44, 60, `<path d='M22 4l18 26-18 26L4 30z' fill='none' stroke='${c}' stroke-width='1.5'/>`),
    leaves: c => svg(80, 80, `<g fill='${c}'><path d='M10 30C10 12 28 8 34 8c0 18-10 26-24 22z'/><path d='M70 48c4 18-10 24-18 26-4-16 4-26 18-26z'/></g>`),
    snow: c => svg(90, 90, `<g stroke='${c}' stroke-width='1.5'><path d='M20 8v24M8 20h24M12 12l16 16M28 12L12 28'/><path d='M66 52v18M57 61h18M60 55l12 12M72 55L60 67'/></g>`),
    stripes: c => `repeating-linear-gradient(45deg, ${c} 0 6px, transparent 6px 24px)`,
    triangles: c => svg(60, 52, `<path d='M15 4l13 22H2zM45 30l13 22H32z' fill='none' stroke='${c}' stroke-width='1.5'/>`),
    confetti: c => svg(100, 100, `<g stroke-width='5' stroke-linecap='round'><path d='M10 12l8 6M70 80l-8 5' stroke='${c}'/><path d='M55 20l3 10' stroke='#38bdf8'/><path d='M22 66l10-3' stroke='#facc15'/><path d='M84 44l-6-8' stroke='#f472b6'/></g>`),
    rays: c => `repeating-conic-gradient(from 0deg at 50% 100%, ${c} 0 5deg, transparent 5deg 15deg)`
  };
  const dark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114 < 140; };
  const slug = name => name.toLowerCase().replace(/[^a-z]+/g, '-');
  const css = EXTRA.map(([name, top, bottom, accent, mine, pattern]) => {
    const night = dark(bottom);
    return `[data-chat-theme="${slug(name)}"]{--t-bg:${PATTERNS[pattern](accent + (night ? '2e' : '38'))},linear-gradient(165deg,${top},${bottom});` +
      `--t-mine:${mine};--t-mine-text:${dark(mine) ? '#fff' : '#111'};--t-other:${night ? 'rgba(10,12,24,.84)' : '#fff'};--t-other-text:${night ? '#f8fafc' : '#111827'}}`;
  }).join('\n');
  document.head.append(h('style', {}, css));
  const THEMES = [...BASE, ...EXTRA.map(([name]) => [slug(name), name])];

  /* press and hold (phone) or right click (computer) */
  function onHold(el, fn) {
    let timer, x, y;
    const stop = () => clearTimeout(timer);
    el.addEventListener('pointerdown', e => { if (e.button) return; x = e.clientX; y = e.clientY; stop(); timer = setTimeout(fn, 450); });
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, stop));
    el.addEventListener('contextmenu', e => { e.preventDefault(); stop(); fn(); });
  }
  const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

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
      else if (['dm-delete', 'read', 'react'].includes(ev.type) && ev.from === userId) { open.load(); loadThreads(); }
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
    const chipBoxes = new Map();
    const react = (m, emoji) => JA.attempt(api(`/api/dm/message/${enc(m.id)}/react`, { method: 'POST', body: { emoji } })).then(r => r && load());
    const chips = m => m.reactions.length ? Object.entries(m.reactions.reduce((o, r) => ({ ...o, [r.emoji]: (o[r.emoji] || 0) + 1 }), {}))
      .map(([emoji, n]) => h('button', { type: 'button', class: 'chip' + (m.reactions.some(r => r.mine && r.emoji === emoji) ? ' mine' : ''),
        onclick: () => me().pro && react(m, m.reactions.some(r => r.mine && r.emoji === emoji) ? '' : emoji) }, emoji + (n > 1 ? ' ' + n : ''))) : [];
    const bubbleFor = m => {
      const bubble = h('div', { class: 'bubble holdable' }, m.auto && h('small', { class: 'auto-tag' }, '🤖 AI assistant'), m.file && media(m.file), m.content && h('div', { class: 'text' }, m.content),
        h('footer', {}, h('time', {}, JA.time(m.createdAt)), m.mine && h('span', { class: 'ticks', title: m.read ? 'Seen' : 'Sent' }, m.read ? '✓✓' : '✓')));
      onHold(bubble, () => reactionBar(bubble, m.id));
      return bubble;
    };
    let current = [];
    function reactionBar(anchor, id) {
      document.querySelector('.react-bar')?.remove();
      const m = current.find(x => x.id === id);
      if (!m) return;
      if (!me().pro) { toast('Message reactions are a Pro feature'); location.hash = '#/pro'; return; }
      const mine = m.reactions.find(r => r.mine)?.emoji;
      const bar = h('div', { class: 'react-bar', role: 'menu', 'aria-label': 'React' }, REACTIONS.map(e =>
        h('button', { type: 'button', class: e === mine ? 'on' : '', 'aria-label': 'React ' + e, onclick: () => { bar.remove(); react(m, e === mine ? '' : e); } }, e)));
      document.body.append(bar);
      const r = anchor.getBoundingClientRect();
      bar.style.left = Math.max(8, Math.min(r.left, innerWidth - bar.offsetWidth - 8)) + 'px';
      bar.style.top = Math.max(8, r.top - bar.offsetHeight - 6) + 'px';
      const away = e => { if (!bar.contains(e.target)) { bar.remove(); removeEventListener('pointerdown', away, true); } };
      setTimeout(() => addEventListener('pointerdown', away, true));
      addEventListener('hashchange', () => bar.remove(), { once: true });
    }
    function draw(data) {
      current = data.messages;
      const u = data.user;
      head.replaceChildren(
        h('a', { class: 'icon-btn only-mobile', href: '#/people', 'aria-label': 'Back to people' }, icon('back')), face(u),
        h('a', { class: 'who plain', href: '#/user/' + u.id }, h('h2', {}, u.name), h('small', {}, h('b', { class: u.online ? 'online' : 'offline' }, u.online ? 'Online' : 'Offline'), ' • @' + u.username)),
        iconBtn('phone', 'Voice call', () => Call.start(u, false)), iconBtn('video', 'Video call', () => Call.start(u, true)),
        iconBtn('more', 'More', e => { e.stopPropagation(); JA.menu(e.currentTarget, [[data.blockedByMe ? 'Unblock user' : 'Block user', 'lock', async () => {
          if (await JA.attempt(api(`/api/dm/${enc(userId)}/block`, { method: 'POST', body: { block: !data.blockedByMe } }), data.blockedByMe ? 'Unblocked' : 'Blocked')) load();
        }]]); }));
      const key = JSON.stringify(data.messages.map(m => [m.id, m.read]));
      if (key === drawn) {   // only refresh reactions, so playing videos are not restarted
        data.messages.forEach(m => chipBoxes.get(m.id)?.replaceChildren(...chips(m)));
        return;
      }
      drawn = key;
      chipBoxes.clear();
      log.replaceChildren(...(data.messages.length ? data.messages.map(m => h('article', { class: 'msg ' + (m.mine ? 'mine' : 'ai') },
        h('div', { class: 'msg-col' }, bubbleFor(m), (() => { const box = h('div', { class: 'chips-row' }, chips(m)); chipBoxes.set(m.id, box); return box; })()),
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
    const social = h('div', { class: 'story-social' });
    const pause = () => { clearTimeout(timer); stage.querySelector('video,audio')?.pause(); };

    async function loadSocial(s) {
      const r = await api(`/api/stories/${enc(s.id)}/social`).catch(e => { toast(e.message, 'error'); return null; });
      if (!r || entry.stories[i] !== s) return;
      const like = h('button', { type: 'button', class: 'like' + (r.liked ? ' on' : ''), 'aria-pressed': String(r.liked), 'aria-label': 'Like', onclick: async () => {
        like.disabled = true;
        if (await JA.attempt(api(`/api/stories/${enc(s.id)}/like`, { method: 'POST', body: { like: !r.liked } }))) loadSocial(s);
      } }, (r.liked ? '❤️ ' : '🤍 ') + r.likes);
      const input = h('input', { class: 'field', maxlength: 300, placeholder: 'Add a comment…', 'aria-label': 'Comment', onfocus: pause });
      const person = (u, text) => h('p', {}, face(u, 'sm'), h('span', {}, h('a', { href: '#/user/' + u.id }, u.name), text ? ' ' + text : ''));
      social.replaceChildren(
        h('div', { class: 'story-comments' }, r.likedBy.map(u => person(u, 'liked your story')), r.comments.map(c => person(c.user, c.text))),
        h('form', { onsubmit: async e => {
          e.preventDefault();
          const text = input.value.trim();
          if (!text) return;
          input.value = '';
          if (await JA.attempt(api(`/api/stories/${enc(s.id)}/comment`, { method: 'POST', body: { text } }))) loadSocial(s); else input.value = text;
        } }, like, input, h('button', { class: 'btn small primary', type: 'submit' }, 'Send')));
    }
    const go = step => { i += step; if (i < 0) i = 0; i >= entry.stories.length ? close() : show(); };
    const box = h('div', { class: 'story-view', role: 'dialog', 'aria-label': 'Story' }, bars,
      h('header', {}, face(entry.user, 'sm'), info,
        entry.mine && iconBtn('trash', 'Delete story', async () => {
          const s = entry.stories[i];
          clearTimeout(timer);
          if (await JA.confirmBox('Delete story', 'Remove this story?', 'Delete') && await JA.attempt(api('/api/stories/' + enc(s.id), { method: 'DELETE' }), 'Story removed')) close();
        }),
        iconBtn('close', 'Close', close)),
      stage, social,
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
      social.replaceChildren();
      loadSocial(s);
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
    const adminBox = h('div'), extras = h('div');
    const root = page('Just AI Pro', main, extras, adminBox);

    const proExtras = p => {
      if (!p.pro) return extras.replaceChildren();
      if (extras.firstChild) return;
      const c = p.contact;
      extras.replaceChildren(h('div', { class: 'card pro-card' }, h('h3', {}, '🎮 Pro games'), h('a', { class: 'btn primary', href: 'game.html' }, 'Play games')),
        assistantCard(),
        c ? h('div', { class: 'card pro-card' }, h('h3', {}, '📞 Admin direct contact'),
          c.phone && h('a', { class: 'btn outline', href: 'tel:+91' + c.phone }, 'Call ' + c.phone),
          c.email && h('a', { class: 'btn outline', href: 'mailto:' + c.email }, c.email),
          c.instagram && h('a', { class: 'btn outline', href: 'https://instagram.com/' + enc(c.instagram), target: '_blank', rel: 'noopener' }, 'Instagram: ' + c.instagram)) : '');
    };
    const load = () => api('/api/pro').then(p => {
      proExtras(p);
      const features = h('ul', { class: 'pro-list' }, h('li', {}, `🎨 ${THEMES.length - 1} designer chat themes`), h('li', {}, '😍 Hold a message to react (People chat)'), h('li', {}, '🤖 OpenAI Bot in AI chat'),
        h('li', {}, '🧠 AI Assistant replies for you when you are away'), h('li', {}, '🎮 Pro games'), h('li', {}, '📞 Direct contact with the admin'));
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

  /* ------------------------------ any profile ------------------------------ */
  function userPage(id) {
    const box = h('div', { class: 'card user-card' }, JA.skeleton(3));
    const root = page('Profile', box);
    Promise.all([api('/api/users/' + enc(id || '')), api('/api/stories').catch(() => ({ people: [] }))]).then(([r, st]) => {
      const u = r.user, mine = st.people.find(p => p.user.id === u.id);
      box.replaceChildren(...[face(u, 'xl', true), h('h3', {}, u.name, u.pro ? ' ⭐' : ''), h('p', { class: 'muted' }, '@' + u.username),
        !u.me && h('p', { class: u.online ? 'online' : 'offline' }, u.online ? '● Online' : '● Offline'),
        u.bio && h('p', {}, u.bio), u.createdAt && h('p', { class: 'muted small' }, 'Member since ' + JA.date(u.createdAt)),
        h('div', { class: 'row' }, u.me ? h('a', { class: 'btn primary', href: '#/settings/profile' }, 'Edit profile') : [
          h('a', { class: 'btn primary', href: '#/people/' + u.id }, icon('chat'), 'Message'),
          h('button', { class: 'btn ghost', onclick: () => Call.start(u, false) }, icon('phone'), 'Call'),
          h('button', { class: 'btn ghost', onclick: () => Call.start(u, true) }, icon('video'), 'Video')],
          mine && h('button', { class: 'btn outline', onclick: () => viewStories(mine) }, `View story (${mine.stories.length})`))].filter(Boolean));
    }).catch(e => box.replaceChildren(h('p', { class: 'muted' }, e.message)));
    return root;
  }

  /* ----------------------------- designer themes --------------------------- */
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

  Object.assign(JA, { routes: { people, stories, pro, user: userPage }, themePicker, passwordCard });
})();
