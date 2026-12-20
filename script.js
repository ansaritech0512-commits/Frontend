/* ==========================================================
   LiveRoom – single script for every page
   Page is chosen by <body data-page="...">
   ========================================================== */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TOKEN_KEY = 'vc_token';
  const auth = {
    get token() { return localStorage.getItem(TOKEN_KEY); },
    set token(v) { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); },
  };

  function toast(text, type = 'info') {
    const box = $('#toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  const API_BASE = 'https://mustak-production.up.railway.app';
  const WS_BASE = 'wss://mustak-production.up.railway.app';

  async function api(path, { method = 'POST', body, useAuth = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (useAuth && auth.token) headers.Authorization = `Bearer ${auth.token}`;
    const res = await fetch(`${API_BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function setMsg(el, text, type = 'error') {
    el.textContent = text || '';
    el.className = `msg ${text ? type : ''}`;
  }

  // Wires a form: prevents reload, locks the button, shows errors.
  function handleForm(form, msgEl, task) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('button[type="submit"]', form);
      setMsg(msgEl, '');
      btn.disabled = true;
      try {
        await task();
      } catch (err) {
        setMsg(msgEl, err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  const show = (el, on) => (el.hidden = !on);
  const redirect = (url, delay = 900) => setTimeout(() => location.replace(url), delay);

  function initPasswordToggles() {
    $$('[data-eye]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.eye);
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        btn.textContent = reveal ? 'Hide' : 'Show';
      })
    );
    $$('.otp-input').forEach((i) => i.addEventListener('input', () => (i.value = i.value.replace(/\D/g, ''))));
  }

  /* ---------- snowfall (slow, white only) ---------- */
  function initSnow() {
    const canvas = $('#snow');
    if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, flakes = [];

    function makeFlake(randomY) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -10,
        r: Math.random() * 2.2 + 0.8,
        speed: Math.random() * 0.5 + 0.25, // lazy fall
        angle: Math.random() * Math.PI * 2,
        sway: Math.random() * 0.01 + 0.004,
        alpha: Math.random() * 0.4 + 0.5,
      };
    }

    function resize() {
      w = canvas.width = innerWidth;
      h = canvas.height = innerHeight;
      const count = Math.min(140, Math.floor((w * h) / 14000));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (const f of flakes) {
        f.angle += f.sway;
        f.y += f.speed;
        f.x += Math.sin(f.angle) * 0.35;
        if (f.y > h + 10) Object.assign(f, makeFlake(false));
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(tick);
    }

    addEventListener('resize', resize);
    resize();
    tick();
  }

  /* ---------- auth pages ---------- */
  async function redirectIfLoggedIn() {
    if (!auth.token) return;
    try {
      await api('/me', { method: 'GET', useAuth: true });
      location.replace('index.html');
    } catch {
      auth.token = null;
    }
  }

  function initLogin() {
    redirectIfLoggedIn();
    const loginForm = $('#loginForm'), otpForm = $('#otpForm');
    let identifier = '';

    handleForm(loginForm, $('#loginMsg'), async () => {
      identifier = $('#identifier').value.trim();
      const data = await api('/auth/login', { body: { identifier, password: $('#password').value } });
      $('#otpHint').textContent = `We sent a 6-digit code to ${data.email}.`;
      show(loginForm, false);
      show(otpForm, true);
      $('#otp').focus();
      toast('OTP sent to your email.', 'ok');
    });

    handleForm(otpForm, $('#otpMsg'), async () => {
      try {
        const data = await api('/auth/login/verify', { body: { identifier, otp: $('#otp').value.trim() } });
        auth.token = data.token;
        setMsg($('#otpMsg'), 'Login approved ✔ Opening home…', 'ok');
        redirect('index.html');
      } catch (err) {
        $('#otp').value = '';
        throw new Error(err.status === 401 ? `Login rejected. ${err.message}` : err.message);
      }
    });

    $('#backToLogin').addEventListener('click', (e) => {
      e.preventDefault();
      show(otpForm, false);
      show(loginForm, true);
    });
  }

  function initSignup() {
    redirectIfLoggedIn();
    const form = $('#signupForm'), otpForm = $('#otpForm');
    let email = '';

    handleForm(form, $('#signupMsg'), async () => {
      const body = {
        name: $('#name').value.trim(),
        username: $('#username').value.trim(),
        email: $('#email').value.trim().toLowerCase(),
        password: $('#password').value,
        confirm: $('#confirm').value,
      };
      if (body.password !== body.confirm) throw new Error('Passwords do not match.');
      const data = await api('/auth/signup', { body });
      email = body.email.trim().toLowerCase();
      $('#otpHint').textContent = `Enter the 6-digit code sent to ${data.email}.`;
      show(form, false);
      show(otpForm, true);
      $('#otp').focus();
      toast('OTP sent to your email.', 'ok');
    });

    handleForm(otpForm, $('#otpMsg'), async () => {
      const data = await api('/auth/signup/verify', { body: { email, otp: $('#otp').value.trim() } });
      setMsg($('#otpMsg'), `${data.message} Redirecting to login…`, 'ok');
      redirect('login.html', 1400);
    });

    $('#backToSignup').addEventListener('click', (e) => {
      e.preventDefault();
      show(otpForm, false);
      show(form, true);
    });
  }

  function initForgot() {
    const emailForm = $('#emailForm'), resetForm = $('#resetForm');
    let email = '';

    handleForm(emailForm, $('#emailMsg'), async () => {
      email = $('#email').value.trim().toLowerCase();
      await api('/auth/forgot', { body: { email } });
      show(emailForm, false);
      show(resetForm, true);
      $('#otp').focus();
      toast('If the email is registered, an OTP was sent.', 'ok');
    });

    handleForm(resetForm, $('#resetMsg'), async () => {
      const body = { email, otp: $('#otp').value.trim(), password: $('#password').value, confirm: $('#confirm').value };
      if (body.password !== body.confirm) throw new Error('Passwords do not match.');
      const data = await api('/auth/reset', { body });
      setMsg($('#resetMsg'), `${data.message} Redirecting…`, 'ok');
      redirect('login.html', 1400);
    });

    $('#backToEmail').addEventListener('click', (e) => {
      e.preventDefault();
      show(resetForm, false);
      show(emailForm, true);
    });
  }

  /* ---------- home ---------- */
  async function initHome() {
    // Guard: not logged in -> login page
    if (!auth.token) return location.replace('login.html');
    let me;
    try {
      me = (await api('/me', { method: 'GET', useAuth: true })).user;
    } catch {
      auth.token = null;
      return location.replace('login.html');
    }
    $('#userChip').textContent = `Hi, ${me.name.split(' ')[0]} 👋`;

    initMenu();
    initRing();
    initContact();
    initAi();
    initCall(me);
  }

  /* menu + views */
  function initMenu() {
    const sidebar = $('#sidebar'), btn = $('#menuBtn'), backdrop = $('#backdrop');
    const setOpen = (open) => {
      sidebar.classList.toggle('open', open);
      backdrop.classList.toggle('show', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    btn.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
    backdrop.addEventListener('click', () => setOpen(false));
    addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));

    const views = ['home', 'live', 'ai'];
    function showView(name) {
      views.forEach((v) => show($(`#view-${v}`), v === name));
      $$('.sidebar .nav[data-view]').forEach((n) => n.classList.toggle('active', n.dataset.view === name));
      setOpen(false);
      scrollTo({ top: 0 });
    }
    $$('[data-view]').forEach((n) => n.addEventListener('click', () => showView(n.dataset.view)));
    $$('[data-go]').forEach((n) => n.addEventListener('click', () => showView(n.dataset.go)));

    $('#logoutBtn').addEventListener('click', () => {
      auth.token = null;
      location.replace('login.html');
    });
  }

  /* 3D ring: auto-rotates and can be dragged through a full 360 degrees */
  function initRing() {
    const scene = $('#scene'), ring = $('#ring');
    const panels = $$('.panel', ring);
    const step = 360 / panels.length;
    const BASE_SPEED = 0.25;
    let angle = 0, tilt = -8, speed = BASE_SPEED, dragging = false, lastX = 0, lastY = 0;

    function layout() {
      const radius = panels[0].offsetWidth / 2 / Math.tan(Math.PI / panels.length) + 40;
      panels.forEach((p, i) => (p.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`));
    }

    scene.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      scene.setPointerCapture(e.pointerId);
      scene.classList.add('grabbing');
    });
    scene.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      angle += dx * 0.5;
      tilt = clamp(tilt - dy * 0.2, -35, 35);
      speed = clamp(dx * 0.3, -8, 8);
    });
    const stop = () => {
      dragging = false;
      scene.classList.remove('grabbing');
    };
    scene.addEventListener('pointerup', stop);
    scene.addEventListener('pointercancel', stop);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function loop() {
      if (!dragging) {
        speed += (BASE_SPEED - speed) * 0.02; // glide back to a lazy spin
        if (!reduce) angle += speed;
      }
      ring.style.transform = `rotateX(${tilt}deg) rotateY(${angle}deg)`;
      requestAnimationFrame(loop);
    }
    addEventListener('resize', layout);
    layout();
    loop();
  }

  /* contact modal */
  function initContact() {
    const modal = $('#contactModal'), form = $('#contactForm'), msg = $('#contactMsg');
    const close = () => show(modal, false);
    $('#openContact').addEventListener('click', () => {
      $('#sidebar').classList.remove('open');
      $('#backdrop').classList.remove('show');
      $('#menuBtn').setAttribute('aria-expanded', 'false');
      setMsg(msg, '');
      show(modal, true);
      $('#cSubject').focus();
    });
    $('#closeContact').addEventListener('click', (e) => { e.preventDefault(); close(); });
    modal.addEventListener('click', (e) => e.target === modal && close());

    handleForm(form, msg, async () => {
      const data = await api('/contact', { useAuth: true, body: { subject: $('#cSubject').value, message: $('#cMessage').value } });
      toast(data.message, 'ok');
      form.reset();
      close();
    });
  }

  /* AI chat */
  function initAi() {
    const log = $('#chatLog'), form = $('#chatForm'), input = $('#chatInput');
    const history = [];
    const add = (text, who) => {
      const b = document.createElement('div');
      b.className = `bubble ${who}`;
      b.textContent = text;
      log.appendChild(b);
      log.scrollTop = log.scrollHeight;
      return b;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      add(text, 'user');
      const thinking = add('Thinking…', 'ai');
      try {
        const data = await api('/ai', { useAuth: true, body: { message: text, history } });
        thinking.textContent = data.reply || '(no reply)';
        history.push({ role: 'user', content: text }, { role: 'assistant', content: thinking.textContent });
      } catch (err) {
        thinking.textContent = `⚠️ ${err.message}`;
      }
      log.scrollTop = log.scrollHeight;
    });
  }

  /* live video call: WebSocket signaling + WebRTC mesh */
  function initCall(me) {
    const grid = $('#videoGrid'), empty = $('#callEmpty'), controls = $('#callControls');
    const roomInput = $('#roomInput'), joinBtn = $('#joinBtn'), joinRow = $('#joinRow'), info = $('#roomInfo');
    const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

    let ws = null, localStream = null, myId = null;
    const peers = new Map(); // id -> RTCPeerConnection

    $('#randomRoom').addEventListener('click', () => {
      roomInput.value = 'room-' + Math.random().toString(36).slice(2, 8);
    });

    function addTile(id, stream, name, isMe = false) {
      let tile = document.getElementById(`tile-${id}`);
      if (!tile) {
        tile = document.createElement('div');
        tile.id = `tile-${id}`;
        tile.className = `tile${isMe ? ' me' : ''}`;
        tile.innerHTML = '<video autoplay playsinline></video><span class="label"></span>';
        grid.appendChild(tile);
      }
      const video = $('video', tile);
      video.srcObject = stream;
      video.muted = isMe;
      $('.label', tile).textContent = isMe ? `${name} (You)` : name;
    }
    const removeTile = (id) => document.getElementById(`tile-${id}`)?.remove();
    const wsSend = (obj) => ws && ws.readyState === 1 && ws.send(JSON.stringify(obj));

    function createPeer(id, name, initiator) {
      const pc = new RTCPeerConnection(ICE);
      peers.set(id, pc);
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
      pc.onicecandidate = (e) => e.candidate && wsSend({ type: 'signal', to: id, data: { candidate: e.candidate } });
      pc.ontrack = (e) => addTile(id, e.streams[0], name);
      pc.onconnectionstatechange = () => {
        if (['failed', 'closed'].includes(pc.connectionState)) dropPeer(id);
      };
      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => wsSend({ type: 'signal', to: id, data: { sdp: pc.localDescription } }));
      }
      return pc;
    }

    function dropPeer(id) {
      peers.get(id)?.close();
      peers.delete(id);
      removeTile(id);
    }

    async function onSignal({ from, name, data }) {
      let pc = peers.get(from);
      if (data.sdp) {
        if (!pc) pc = createPeer(from, name, false);
        await pc.setRemoteDescription(data.sdp);
        if (data.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          wsSend({ type: 'signal', to: from, data: { sdp: pc.localDescription } });
        }
      } else if (data.candidate && pc) {
        try { await pc.addIceCandidate(data.candidate); } catch { /* ignore late candidates */ }
      }
    }

    async function join() {
      const room = roomInput.value.trim();
      if (!/^[\w-]{3,32}$/.test(room)) return toast('Room code: 3-32 letters, numbers, - or _', 'error');
      if (!navigator.mediaDevices?.getUserMedia) return toast('Camera is not available. Use HTTPS and a modern browser.', 'error');

      joinBtn.disabled = true;
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        joinBtn.disabled = false;
        return toast('Please allow camera and microphone access.', 'error');
      }

      addTile('me', localStream, me.name, true);
      show(empty, false);
      show(controls, true);
      show(joinRow, false);
      info.textContent = `Room: ${room} — share this code so others can join.`;

      ws = new WebSocket(`${WS_BASE}/ws?token=${encodeURIComponent(auth.token)}`);
      ws.onopen = () => wsSend({ type: 'join', room });
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === 'joined') {
          myId = msg.id;
          msg.peers.forEach((p) => createPeer(p.id, p.name, true));
        } else if (msg.type === 'peer-joined') {
          toast(`${msg.name} joined`);
        } else if (msg.type === 'peer-left') {
          dropPeer(msg.id);
        } else if (msg.type === 'signal') {
          onSignal(msg);
        } else if (msg.type === 'error') {
          toast(msg.error, 'error');
          leave();
        }
      };
      ws.onclose = () => localStream && leave();
    }

    function leave() {
      wsSend({ type: 'leave' });
      ws?.close();
      ws = null;
      peers.forEach((pc, id) => dropPeer(id));
      localStream?.getTracks().forEach((t) => t.stop());
      localStream = null;
      grid.innerHTML = '';
      $('#micBtn').classList.remove('off');
      $('#camBtn').classList.remove('off');
      show(empty, true);
      show(controls, false);
      show(joinRow, true);
      joinBtn.disabled = false;
      info.textContent = 'Share the same room code with friends (up to 6 people). Camera and microphone permission is required.';
    }

    function toggle(kind, btn) {
      const track = localStream?.getTracks().find((t) => t.kind === kind);
      if (!track) return;
      track.enabled = !track.enabled;
      btn.classList.toggle('off', !track.enabled);
    }

    joinBtn.addEventListener('click', join);
    roomInput.addEventListener('keydown', (e) => e.key === 'Enter' && join());
    $('#leaveBtn').addEventListener('click', leave);
    $('#micBtn').addEventListener('click', (e) => toggle('audio', e.currentTarget));
    $('#camBtn').addEventListener('click', (e) => toggle('video', e.currentTarget));
    addEventListener('beforeunload', () => ws?.close());
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initSnow();
    initPasswordToggles();
    const page = document.body.dataset.page;
    if (page === 'login') initLogin();
    else if (page === 'signup') initSignup();
    else if (page === 'forgot') initForgot();
    else if (page === 'home') initHome();
  });
})();
