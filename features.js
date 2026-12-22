/** People chat, calls (WebRTC signalling), stories, Pro plan and media links. */
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { GridFSBucket, ObjectId, Binary } = require('mongodb');

const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
const STORY_MAX_SECONDS = 300;

/* QR photo kept next to the code: qr.png, qr.jpg, qr.jpeg or qr.webp */
function qrFile() {
  for (const [name, type] of [['qr.png', 'image/png'], ['qr.jpg', 'image/jpeg'], ['qr.jpeg', 'image/jpeg'], ['qr.webp', 'image/webp']]) {
    try { return { data: { buffer: fs.readFileSync(path.join(__dirname, name)) }, type, name }; } catch { /* not there */ }
  }
  return null;
}

module.exports = function features(ctx) {
  const { C, env, mac, safeEqual, uid, str, h, fail, limit, escapeRe, notify } = ctx;
  const STORY_MAX = (Number(env.STORY_MAX_MB) || 100) * 1024 * 1024;
  const STORY_QUOTA = (Number(env.STORY_QUOTA_MB) || 200) * 1024 * 1024;
  const PRO_PRICE = Number(env.PRO_PRICE) || 99;
  const PRO_DAYS = Number(env.PRO_DAYS) || 30;
  const admins = (env.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  const isAdmin = u => admins.includes(u.email);
  const isPro = u => !!u.proUntil && u.proUntil > new Date();
  // a QR uploaded in the app wins over the file in the code folder
  const proQr = async () => (await C('config').findOne({ _id: 'pro' }))?.qr || qrFile();
  const bucket = () => new GridFSBucket(ctx.db(), { bucketName: 'stories_fs' });
  const own = req => ({ userId: req.user._id });

  /* ---- signed media links: work in <img>/<video> even when the website is on another domain ---- */
  const media = (kind, id) => {
    const e = (Math.floor(Date.now() / DAY) + 3) * DAY;
    return `/api/media/${kind}/${id}?e=${e}&s=${mac(`media:${kind}:${id}:${e}`)}`;
  };
  const avatarUrl = u => {
    const m = /^\/api\/uploads\/([\w-]+)$/.exec(u.avatar || '');
    return m ? media('file', m[1]) : u.avatar || '';
  };
  const card = u => ({ id: u._id, name: u.name, username: u.username, bio: u.bio, avatar: avatarUrl(u), online: live.has(u._id) });

  /* ---- live events (one server instance; kept in memory) ---- */
  const live = new Map();   // userId -> Set of open responses
  const emit = (userId, event) => {
    const set = live.get(userId);
    set?.forEach(res => res.write(`data: ${JSON.stringify(event)}\n\n`));
    return !!set?.size;
  };

  async function sendRange(req, res, { size, type, name, stream }) {
    const inline = /^(image\/(png|jpeg|gif|webp)|video\/[\w.+-]+|audio\/[\w.+-]+)$/.test(type);
    res.set({ 'Content-Type': inline ? type : 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600',
      'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}` });
    let start = 0, end = size - 1;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
      else start = Math.max(0, size - Number(range[2]));
      if (start > end) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    res.set('Content-Length', String(size ? end - start + 1 : 0));
    stream(start, end);
  }

  /* ----------------------------- public routes ---------------------------- */
  function publicRoutes(app) {
    app.get('/api/media/:kind/:id', h(async (req, res) => {
      const { kind, id } = req.params, e = str(req.query.e, 20);
      if (!(Number(e) > Date.now()) || !safeEqual(str(req.query.s, 64), mac(`media:${kind}:${id}:${e}`))) fail(403, 'Link expired. Refresh the page.');
      if (kind === 'story') {
        const s = await C('stories').findOne({ _id: id, expiresAt: { $gt: new Date() } });
        if (!s?.fileId) fail(404, 'Story not found.');
        return sendRange(req, res, { size: s.size, type: s.type, name: s.name,
          stream: (start, end) => bucket().openDownloadStream(s.fileId, { start, end: end + 1 }).on('error', () => res.destroy()).pipe(res) });
      }
      const f = kind === 'qr' ? await proQr() : kind === 'file' ? await C('files').findOne({ _id: id }) : null;
      if (!f) fail(404, 'File not found.');
      const data = Buffer.from(f.data.buffer);
      sendRange(req, res, { size: data.length, type: f.type, name: f.name || 'file', stream: (a, b) => res.end(data.subarray(a, b + 1)) });
    }));

    /* Razorpay webhook (optional): unlocks Pro automatically after payment. */
    app.post('/api/pro/razorpay-webhook', express.raw({ type: '*/*', limit: '200kb' }), h(async (req, res) => {
      const secret = env.RAZORPAY_WEBHOOK_SECRET;
      if (!secret) fail(404, 'Not found.');
      const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
      if (!safeEqual(str(req.headers['x-razorpay-signature'], 64), expected)) fail(401, 'Bad signature.');
      const event = JSON.parse(req.body.toString('utf8'));
      const link = event.payload?.payment_link?.entity;
      if (event.event === 'payment_link.paid' && link) {
        // atomic: a repeated webhook cannot add Pro twice
        const pay = await C('payments').findOneAndUpdate({ linkId: link.id, status: 'created' }, { $set: { status: 'approved', decidedAt: new Date() } });
        if (pay) await grantPro(pay.userId);
      }
      res.json({ ok: true });
    }));
  }

  async function grantPro(userId) {
    const u = await C('users').findOne({ _id: userId });
    if (!u) return;
    const proUntil = new Date(Math.max(Date.now(), u.proUntil?.getTime() || 0) + PRO_DAYS * DAY);
    await C('users').updateOne({ _id: userId }, { $set: { proUntil } });
    await notify(userId, 'system', 'Just AI Pro unlocked', `Active until ${proUntil.toLocaleDateString('en-IN')}.`);
    emit(userId, { type: 'pro' });
  }

  /* ----------------------------- signed-in routes ------------------------- */
  function privateRoutes(api) {
    api.get('/events', (req, res) => {
      res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      res.flushHeaders();
      res.write(': connected\n\n');
      const id = req.user._id;
      if (!live.has(id)) live.set(id, new Set());
      if (live.get(id).size >= 6) live.get(id).values().next().value.end();
      live.get(id).add(res);
      // ends if the session is logged out from another device
      const beat = setInterval(async () => {
        const ok = await C('sessions').findOne({ _id: req.session._id }).catch(() => true);
        ok ? res.write(': ping\n\n') : res.end();
      }, 25000);
      res.on('close', () => {
        clearInterval(beat);
        live.get(id)?.delete(res);
        if (!live.get(id)?.size) live.delete(id);
      });
    });

    /* ---------- people ---------- */
    const person = async req => {
      const u = await C('users').findOne({ _id: str(req.params.id) });
      if (!u || u._id === req.user._id) fail(404, 'User not found.');
      return u;
    };
    const blocked = (a, b) => C('blocks').findOne({ $or: [{ _id: a + '|' + b }, { _id: b + '|' + a }] });
    const pairOf = (a, b) => [a, b].sort().join('|');
    const dmOut = (me, m) => ({ id: m._id, mine: m.from === me, content: m.content, kind: m.kind, createdAt: m.createdAt, read: m.read,
      file: m.file && { name: m.file.name, type: m.file.type, size: m.file.size, url: media('file', m.file.id) } });

    api.get('/users/search', h(async (req, res) => {
      await limit('find:' + req.user._id, 60, MIN, 'Too many searches.');
      const q = str(req.query.q, 60).trim().toLowerCase().replace(/^@/, '');
      if (q.length < 3) return res.json({ users: [] });
      // username prefix, or the exact email; email addresses are never returned
      const list = await C('users').find({ $or: [{ username: { $regex: '^' + escapeRe(q), $options: 'i' } }, { email: q }] }).limit(20).toArray();
      res.json({ users: list.filter(u => u._id !== req.user._id).map(card) });
    }));

    api.get('/dm', h(async (req, res) => {
      const me = req.user._id;
      const msgs = await C('dms').find({ $or: [{ from: me }, { to: me }] }).sort({ createdAt: -1 }).limit(2000).toArray();
      const threads = new Map();
      for (const m of msgs) {
        const other = m.from === me ? m.to : m.from;
        const t = threads.get(other) || { last: m.content || (m.file ? '📎 ' + m.file.name : ''), updatedAt: m.createdAt, unread: 0 };
        if (m.to === me && !m.read) t.unread++;
        threads.set(other, t);
      }
      const users = await C('users').find({ _id: { $in: [...threads.keys()] } }).toArray();
      res.json({ threads: users.map(u => ({ user: card(u), ...threads.get(u._id) })).sort((a, b) => b.updatedAt - a.updatedAt) });
    }));

    api.get('/dm/:id', h(async (req, res) => {
      const other = await person(req), me = req.user._id;
      const list = await C('dms').find({ pair: pairOf(me, other._id) }).sort({ createdAt: -1 }).limit(300).toArray();
      const seen = await C('dms').updateMany({ pair: pairOf(me, other._id), to: me, read: false }, { $set: { read: true } });
      if (seen.modifiedCount) emit(other._id, { type: 'read', from: me });
      res.json({ user: card(other), blockedByMe: !!(await C('blocks').findOne({ _id: me + '|' + other._id })), messages: list.reverse().map(m => dmOut(me, m)) });
    }));

    async function saveDm(from, to, extra) {
      const m = { _id: uid(), pair: pairOf(from, to), from, to, content: '', read: false, createdAt: new Date(), ...extra };
      await C('dms').insertOne(m);
      emit(to, { type: 'dm', from, message: dmOut(to, m) });
      emit(from, { type: 'dm', from: to, message: dmOut(from, m) });
      return m;
    }

    api.post('/dm/:id', h(async (req, res) => {
      await limit('dm:' + req.user._id, 60, MIN, 'Too many messages.');
      const other = await person(req);
      if (await blocked(req.user._id, other._id)) fail(403, 'You cannot message this user.');
      const content = str(req.body.content, 4000).trim();
      const f = req.body.fileId ? await C('files').findOne({ _id: str(req.body.fileId), ...own(req) }) : null;
      if (!content && !f) fail(400, 'Message is empty.');
      const m = await saveDm(req.user._id, other._id, { content, ...(f && { file: { id: f._id, name: f.name, type: f.type, size: f.size } }) });
      res.json({ message: dmOut(req.user._id, m) });
    }));

    api.delete('/dm/message/:id', h(async (req, res) => {
      const m = await C('dms').findOne({ _id: str(req.params.id), from: req.user._id });
      if (!m) fail(404, 'Message not found.');
      await C('dms').deleteOne({ _id: m._id });
      emit(m.to, { type: 'dm-delete', from: m.from, id: m._id });
      res.json({ ok: true });
    }));

    api.post('/dm/:id/block', h(async (req, res) => {
      const other = await person(req), key = req.user._id + '|' + other._id;
      if (req.body.block === true) await C('blocks').updateOne({ _id: key }, { $set: { userId: req.user._id, other: other._id } }, { upsert: true });
      else await C('blocks').deleteOne({ _id: key });
      res.json({ ok: true });
    }));

    /* ---------- calls: the server only passes messages; audio/video goes device to device ---------- */
    api.get('/calls/config', (req, res) => {
      const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
      if (env.TURN_URL) iceServers.push({ urls: env.TURN_URL.split(','), username: env.TURN_USERNAME, credential: env.TURN_PASSWORD });
      res.json({ iceServers });
    });
    api.post('/calls/signal', h(async (req, res) => {
      await limit('signal:' + req.user._id, 600, MIN, 'Too many call signals.');
      const type = str(req.body.signal, 10);
      if (!['offer', 'answer', 'ice', 'end'].includes(type)) fail(400, 'Bad signal.');
      req.params.id = str(req.body.to);
      const other = await person(req);
      if (await blocked(req.user._id, other._id)) fail(403, 'You cannot call this user.');
      const callId = str(req.body.callId, 40), client = str(req.body.client, 40), video = req.body.video === true;
      if (type === 'offer') {
        await limit('call:' + req.user._id, 10, MIN, 'Too many calls.');
        await saveDm(req.user._id, other._id, { kind: 'call', content: video ? '📹 Video call' : '📞 Voice call' });
      }
      const delivered = emit(other._id, { type: 'call', signal: type, callId, video, from: card(req.user), client, data: req.body.data ?? null });
      // answered or declined here: stop ringing on this user's other tabs/devices
      if (type === 'answer' || type === 'end') emit(req.user._id, { type: 'call', signal: 'taken', callId, client });
      res.json({ delivered });
    }));

    /* ---------- stories ---------- */
    const contacts = async me => {
      const msgs = await C('dms').find({ $or: [{ from: me }, { to: me }] }, { projection: { from: 1, to: 1 } }).toArray();
      const ids = new Set(msgs.map(m => (m.from === me ? m.to : m.from)));
      for (const b of await C('blocks').find({ $or: [{ userId: me }, { other: me }] }).toArray()) ids.delete(b.userId === me ? b.other : b.userId);
      return [...ids];
    };
    const storyOut = s => ({ id: s._id, type: s.type, name: s.name, size: s.size, text: s.text, caption: s.caption, createdAt: s.createdAt, expiresAt: s.expiresAt,
      url: s.fileId ? media('story', s._id) : '' });
    const baseStory = req => ({ _id: uid(), userId: req.user._id, createdAt: new Date(), expiresAt: new Date(Date.now() + DAY) });
    const announce = async me => { for (const id of [me, ...await contacts(me)]) emit(id, { type: 'story' }); };

    api.get('/stories', h(async (req, res) => {
      const me = req.user._id, ids = [me, ...await contacts(me)];
      const list = await C('stories').find({ userId: { $in: ids }, expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).toArray();
      const users = await C('users').find({ _id: { $in: [...new Set(list.map(s => s.userId))] } }).toArray();
      res.json({ people: users.map(u => ({ user: card(u), mine: u._id === me, stories: list.filter(s => s.userId === u._id).map(storyOut) }))
        .sort((a, b) => b.mine - a.mine) });
    }));

    api.post('/stories/text', h(async (req, res) => {
      await limit('story:' + req.user._id, 30, 60 * MIN, 'Too many stories.');
      const text = str(req.body.text, 700).trim();
      if (!text) fail(400, 'Write something first.');
      await C('stories').insertOne({ ...baseStory(req), type: 'text', text, size: 0 });
      await announce(req.user._id);
      res.json({ ok: true });
    }));

    /* The file is streamed into GridFS, so videos bigger than a normal MongoDB document work. */
    api.post('/stories', h(async (req, res) => {
      await limit('story:' + req.user._id, 30, 60 * MIN, 'Too many stories.');
      const type = str(req.headers['content-type'], 100).split(';')[0].trim();
      if (!/^[\w.+-]+\/[\w.+-]+$/.test(type) || type === 'application/json') fail(400, 'Unknown file type.');
      if (Number(req.query.duration) > STORY_MAX_SECONDS + 1) fail(413, 'Story can be at most 5 minutes long.');
      const used = (await C('stories').find({ ...own(req), expiresAt: { $gt: new Date() } }, { projection: { size: 1 } }).toArray()).reduce((n, s) => n + (s.size || 0), 0);
      const room = Math.min(STORY_MAX, STORY_QUOTA - used);
      const tooBig = `File is too large (limit ${Math.round(STORY_MAX / 1048576)} MB per story, ${Math.round(STORY_QUOTA / 1048576)} MB in 24 hours).`;
      if (Number(req.headers['content-length']) > room) fail(413, tooBig);
      const name = str(req.query.name, 120) || 'story';
      const upload = bucket().openUploadStream(name);
      const isMp4 = /mp4|quicktime|m4a|3gpp/.test(type);
      let size = 0, carry = Buffer.alloc(0), seconds = 0, problem = null;
      try {
        for await (const chunk of req) {
          size += chunk.length;
          if (size > room) { problem = tooBig; break; }
          if (isMp4 && !seconds) {   // read the real length from the MP4 "mvhd" box
            const buf = Buffer.concat([carry, chunk]), i = buf.indexOf('mvhd');
            if (i >= 0 && buf.length >= i + 36) {
              const v1 = buf[i + 4] === 1, scale = buf.readUInt32BE(i + (v1 ? 24 : 16));
              const length = v1 ? Number(buf.readBigUInt64BE(i + 28)) : buf.readUInt32BE(i + 20);
              if (scale) seconds = length / scale;
              if (seconds > STORY_MAX_SECONDS + 1) { problem = 'Story can be at most 5 minutes long.'; break; }
            }
            carry = buf.subarray(i >= 0 && !seconds ? i : Math.max(0, buf.length - 40));
          }
          if (!upload.write(chunk)) await new Promise((ok, no) => { upload.once('drain', ok); upload.once('error', no); });
        }
        if (problem || !size) { await upload.abort(); fail(problem ? 413 : 400, problem || 'No file received.'); }
        await new Promise((ok, no) => upload.end(err => (err ? no(err) : ok())));
      } catch (e) { if (!upload.done) await upload.abort().catch(() => {}); throw e; }
      await C('stories').insertOne({ ...baseStory(req), type, name, size, caption: str(req.query.caption, 200), fileId: upload.id });
      await announce(req.user._id);
      res.json({ ok: true });
    }));

    api.delete('/stories/:id', h(async (req, res) => {
      const s = await C('stories').findOne({ _id: str(req.params.id), ...own(req) });
      if (!s) fail(404, 'Story not found.');
      await removeStory(s);
      await announce(req.user._id);
      res.json({ ok: true });
    }));

    /* ---------- Pro ---------- */
    api.get('/pro', h(async (req, res) => {
      const qr = await proQr();
      const last = (await C('payments').find({ ...own(req), method: 'qr' }).sort({ createdAt: -1 }).limit(1).toArray())[0];
      res.json({ pro: isPro(req.user), proUntil: req.user.proUntil, price: PRO_PRICE, days: PRO_DAYS,
        qr: qr ? media('qr', 'pro') : '', upiId: env.UPI_ID || '', upiName: env.UPI_NAME || 'Just AI',
        automatic: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),
        payment: last && { status: last.status, utr: last.utr } });
    }));

    api.post('/pro/claim', h(async (req, res) => {
      await limit('claim:' + req.user._id, 5, 60 * MIN, 'Too many payment requests.');
      const utr = str(req.body.utr, 40).replace(/\s/g, '').toUpperCase();
      if (!/^[A-Z0-9]{8,30}$/.test(utr)) fail(400, 'Enter the UPI transaction ID (UTR) from your payment app.');
      if (await C('payments').findOne({ utr, status: { $ne: 'rejected' } })) fail(409, 'This transaction ID was already submitted.');
      await C('payments').insertOne({ _id: uid(), userId: req.user._id, email: req.user.email, method: 'qr', utr, amount: PRO_PRICE, status: 'pending', createdAt: new Date() });
      for (const a of await C('users').find({ email: { $in: admins } }).toArray()) {
        await notify(a._id, 'system', 'New Pro payment to check', `${req.user.email} · UTR ${utr} · ₹${PRO_PRICE}`);
        emit(a._id, { type: 'admin-payment' });
      }
      res.json({ ok: true });
    }));

    api.post('/pro/pay', h(async (req, res) => {
      const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: hook } = env;
      if (!id || !secret || !hook) fail(503, 'Automatic payment is not set up.');
      await limit('paylink:' + req.user._id, 10, 60 * MIN, 'Too many payment requests.');
      const r = await fetch('https://api.razorpay.com/v1/payment_links', {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') },
        body: JSON.stringify({ amount: PRO_PRICE * 100, currency: 'INR', description: `Just AI Pro (${PRO_DAYS} days)`, customer: { email: req.user.email }, notes: { userId: req.user._id } })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.short_url) { console.error('Razorpay', r.status, data); fail(502, 'Could not start the payment. Please try again.'); }
      await C('payments').insertOne({ _id: uid(), userId: req.user._id, email: req.user.email, method: 'razorpay', linkId: data.id, amount: PRO_PRICE, status: 'created', createdAt: new Date() });
      res.json({ url: data.short_url });
    }));

    /* ---------- admin (emails listed in ADMIN_EMAILS) ---------- */
    const admin = req => isAdmin(req.user) || fail(403, 'Admin only.');
    api.get('/admin/payments', h(async (req, res) => {
      admin(req);
      const list = await C('payments').find({ method: 'qr' }).sort({ createdAt: -1 }).limit(100).toArray();
      res.json({ payments: list.map(p => ({ id: p._id, email: p.email, utr: p.utr, amount: p.amount, status: p.status, createdAt: p.createdAt })) });
    }));
    api.post('/admin/payments/:id', h(async (req, res) => {
      admin(req);
      const approve = req.body.approve === true;
      const p = await C('payments').findOneAndUpdate({ _id: str(req.params.id), status: 'pending' }, { $set: { status: approve ? 'approved' : 'rejected', decidedAt: new Date() } });
      if (!p) fail(404, 'Payment not found or already handled.');
      if (approve) await grantPro(p.userId);
      else { await notify(p.userId, 'system', 'Payment not verified', `UTR ${p.utr} could not be matched. Contact support.`); emit(p.userId, { type: 'pro' }); }
      res.json({ ok: true });
    }));
    api.post('/admin/qr', express.raw({ type: 'image/*', limit: '2mb' }), h(async (req, res) => {
      admin(req);
      const type = str(req.headers['content-type'], 40);
      if (!/^image\/(png|jpeg|webp)$/.test(type) || !req.body?.length) fail(400, 'Upload a PNG or JPG image of your QR code.');
      await C('config').updateOne({ _id: 'pro' }, { $set: { qr: { data: new Binary(req.body), type, name: 'qr' } } }, { upsert: true });
      res.json({ ok: true });
    }));
  }

  /* ----------------------------- housekeeping ----------------------------- */
  async function removeStory(s) {
    await C('stories').deleteOne({ _id: s._id });
    if (s.fileId) await bucket().delete(s.fileId).catch(() => {});
  }
  const sweep = async () => { for (const s of await C('stories').find({ expiresAt: { $lte: new Date() } }).toArray()) await removeStory(s); };

  async function start() {
    await C('dms').createIndex({ pair: 1, createdAt: -1 });
    await C('dms').createIndex({ from: 1 });
    await C('dms').createIndex({ to: 1 });
    await C('stories').createIndex({ userId: 1 });
    await C('payments').createIndex({ userId: 1 });
    const run = () => sweep().catch(e => console.error('Story cleanup:', e.message));
    run();
    setInterval(run, 5 * MIN).unref();   // expired stories are hidden at once, files removed within 5 minutes
  }

  async function removeAccount(userId) {
    for (const s of await C('stories').find({ userId }).toArray()) await removeStory(s);
    await C('dms').deleteMany({ $or: [{ from: userId }, { to: userId }] });
    await C('blocks').deleteMany({ $or: [{ userId }, { other: userId }] });
    await C('payments').deleteMany({ userId });
    live.get(userId)?.forEach(res => res.end());
  }

  return { publicRoutes, privateRoutes, start, removeAccount, avatarUrl, isPro, isAdmin };
};
