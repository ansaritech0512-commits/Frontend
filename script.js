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
    initMenu();
    initContact();
    let me = null;
    if (auth.token) {
      try { me = (await api('/me', { method: 'GET', useAuth: true })).user; } catch { auth.token = null; }
    }
    if (me) {
      $('#userChip').textContent = `Hi, ${me.name.split(' ')[0]} 👋`;
      $('#logoutBtn').hidden = false;
      if (typeof initCall === 'function') initCall(me);
      else $('#roomInfo').textContent = 'Video calling is not connected yet: the call code is missing from script.js.';
    } else {
      $('#needLogin').hidden = false;
      $('#joinRow').hidden = true;
    }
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

    function route() {
      const live = location.hash === '#live';
      show($('#view-home'), !live);
      show($('#view-live'), live);
      setOpen(false);
      if (location.hash === '#contact') $('#contact').scrollIntoView();
      else scrollTo(0, 0);
    }
    addEventListener('hashchange', route);
    $$('.sidebar a').forEach((n) => n.addEventListener('click', () => setOpen(false)));
    route();

    $('#logoutBtn').addEventListener('click', () => {
      auth.token = null;
      location.replace('login.html');
    });
  }

  /* contact modal */
  
        
  /* ---------- contact modal ---------- */
  function initContact() {
    const contactForm = $('#contactForm');
    const contactModal = $('#contactModal');
    const openContact = $('#openContact');
    const closeContact = $('#closeContact');
    const contactMsg = $('#contactMsg');

    openContact?.addEventListener('click', () => {
      show(contactModal, true);
    });

    closeContact?.addEventListener('click', (e) => {
      e.preventDefault();
      show(contactModal, false);
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const subject = $('#cSubject').value.trim();
      const message = $('#cMessage').value.trim();

      if (!subject || !message) {
        setMsg(contactMsg, 'Please fill in all fields.', 'error');
        return;
      }

      const instagramURL = 'https://ig.me/m/aamir.86043';

      setMsg(contactMsg, 'Message copied. Paste it into the Instagram chat.', 'ok');

      navigator.clipboard?.writeText(`${subject}\n${message}`).catch(() => {});
      window.open(instagramURL, '_blank', 'noopener');
    });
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
