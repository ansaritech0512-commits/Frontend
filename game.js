(() => {
  const API = location.host === 'mustak-production.up.railway.app' || location.port === '3000' ? '' : 'https://mustak-production.up.railway.app';
  const msg = document.getElementById('msg'), stage = document.getElementById('stage'), menu = document.getElementById('menu');
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  let stop = () => {};

  async function check() {
    let token = null;
    try { token = localStorage.getItem('ja_token'); } catch {}
    try {
      const res = await fetch(API + '/api/me', { credentials: 'include', headers: token ? { Authorization: 'Bearer ' + token } : {} });
      if (res.status === 401) return (msg.innerHTML = 'Please <a href="index.html#/login">log in</a> first.');
      if (!res.ok) throw new Error();
      if (!(await res.json()).user?.pro) return (msg.innerHTML = '🔒 Games are for Pro members. <a href="index.html#/pro">Get Pro</a>');
      menu.hidden = false; open('snake');
    } catch { msg.textContent = 'Cannot reach the server. Refresh to try again.'; }
  }
  function open(name) {
    stop(); stop = () => {}; stage.replaceChildren();
    menu.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.g === name));
    ({ snake, ttt, memory })[name]();
  }
  menu.onclick = e => e.target.dataset.g && open(e.target.dataset.g);

  function snake() {
    const N = 18, canvas = el('canvas', { width: 360, height: 360 }), ctx = canvas.getContext('2d');
    let body, dir, next, food, score, timer, best = 0;
    try { best = Number(localStorage.getItem('ja_snake')) || 0; } catch {}
    const place = () => { do food = [Math.random() * N | 0, Math.random() * N | 0]; while (body.some(p => p[0] === food[0] && p[1] === food[1])); };
    const turn = (x, y) => { if (x !== -dir[0] || y !== -dir[1]) next = [x, y]; };
    const draw = () => {
      ctx.clearRect(0, 0, 360, 360);
      ctx.fillStyle = '#f43f5e'; ctx.fillRect(food[0] * 20 + 3, food[1] * 20 + 3, 14, 14);
      ctx.fillStyle = '#a855f7'; body.forEach(p => ctx.fillRect(p[0] * 20 + 1, p[1] * 20 + 1, 18, 18));
      msg.textContent = `Score ${score} · Best ${best}`;
    };
    function step() {
      dir = next;
      const head = [body[0][0] + dir[0], body[0][1] + dir[1]];
      if (head.some(v => v < 0 || v >= N) || body.slice(0, -1).some(p => p[0] === head[0] && p[1] === head[1])) {
        clearInterval(timer); msg.textContent = `Game over. Score ${score}. Tap Restart.`; return;
      }
      body.unshift(head);
      if (head[0] === food[0] && head[1] === food[1]) {
        score++; if (score > best) { best = score; try { localStorage.setItem('ja_snake', best); } catch {} }
        place();
      } else body.pop();
      draw();
    }
    const start = () => { clearInterval(timer); body = [[8, 9], [7, 9], [6, 9]]; dir = next = [1, 0]; score = 0; place(); draw(); timer = setInterval(step, 160); };
    const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const onKey = e => { if (keys[e.key]) { e.preventDefault(); turn(...keys[e.key]); } };
    addEventListener('keydown', onKey);
    const pad = el('div', { className: 'pad' });
    ['', '▲', '', '◀', '▼', '▶'].forEach((label, i) => {
      const b = el('button', { textContent: label });
      if (!label) b.style.visibility = 'hidden';
      else b.onclick = () => turn(...[null, [0, -1], null, [-1, 0], [0, 1], [1, 0]][i]);
      pad.append(b);
    });
    stage.append(canvas, pad, el('button', { textContent: 'Restart', onclick: start }));
    stop = () => { clearInterval(timer); removeEventListener('keydown', onKey); };
    start();
  }

  function ttt() {
    const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const board = el('div', { className: 'board' }); board.style.gridTemplateColumns = 'repeat(3, 1fr)';
    let cells, over, timer;
    const won = p => LINES.some(l => l.every(i => cells[i] === p));
    const finish = () => {
      over = won('X') || won('O') || cells.every(Boolean);
      msg.textContent = won('X') ? 'You win! 🎉' : won('O') ? 'Computer wins' : over ? 'Draw' : 'Your turn (X)';
      return over;
    };
    const draw = () => [...board.children].forEach((b, i) => (b.textContent = cells[i] || ''));
    function computer() {
      const free = cells.map((v, i) => (v ? null : i)).filter(i => i !== null);
      const find = p => free.find(i => LINES.some(l => l.includes(i) && l.filter(j => cells[j] === p).length === 2));
      const i = find('O') ?? find('X') ?? (free.includes(4) ? 4 : free[Math.random() * free.length | 0]);
      cells[i] = 'O'; draw(); finish(); timer = null;
    }
    const start = () => { clearTimeout(timer); timer = null; cells = Array(9).fill(''); over = false; draw(); msg.textContent = 'Your turn (X)'; };
    for (let i = 0; i < 9; i++) board.append(el('button', { ariaLabel: 'Cell ' + (i + 1), onclick: () => {
      if (over || timer || cells[i]) return;
      cells[i] = 'X'; draw(); if (!finish()) timer = setTimeout(computer, 350);
    } }));
    stage.append(board, el('button', { textContent: 'Restart', onclick: start }));
    stop = () => clearTimeout(timer);
    start();
  }

  function memory() {
    const board = el('div', { className: 'board' }); board.style.gridTemplateColumns = 'repeat(4, 1fr)';
    let open, moves, found, timer;
    const start = () => {
      clearTimeout(timer); open = []; moves = found = 0; msg.textContent = 'Find all the pairs';
      const icons = ['🍎','🚀','🐱','⚽','🌙','🎵','🌸','🍕'].flatMap(x => [x, x]);
      for (let i = icons.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [icons[i], icons[j]] = [icons[j], icons[i]]; }
      board.replaceChildren(...icons.map(icon => {
        const b = el('button', { textContent: '❔' });
        b.onclick = () => {
          if (open.length === 2 || b.textContent !== '❔') return;
          b.textContent = icon; open.push(b);
          if (open.length < 2) return;
          moves++;
          if (open[0].textContent === open[1].textContent) { open = []; found++; msg.textContent = found === 8 ? `Done in ${moves} moves 🎉` : `Moves ${moves}`; }
          else timer = setTimeout(() => { open.forEach(x => (x.textContent = '❔')); open = []; msg.textContent = `Moves ${moves}`; }, 800);
        };
        return b;
      }));
    };
    stage.append(board, el('button', { textContent: 'Restart', onclick: start }));
    stop = () => clearTimeout(timer);
    start();
  }
  check();
})();
