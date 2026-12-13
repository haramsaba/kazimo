'use strict';

const crypto = require('crypto');
const multer = require('multer');
const cookieParser = require('cookie-parser');

module.exports = function registerMembership(app) {
  const project = String(process.env.MEMBERSHIP_SUPABASE_URL || '').replace(/\/+$/, '');
  const publicKey = String(process.env.MEMBERSHIP_PUBLISHABLE_KEY || '');
  const secretKey = String(process.env.MEMBERSHIP_SERVICE_ROLE_KEY || '');
  const bucket = String(process.env.MEMBERSHIP_RECEIPT_BUCKET || 'payment-receipts');
  const baseUrl = String(process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  const telegramToken = String(process.env.TELEGRAM_BOT_TOKEN || '');
  const telegramChat = String(process.env.TELEGRAM_CHAT_ID || '');
  const secure = process.env.NODE_ENV === 'production' || baseUrl.startsWith('https://');
  const configured = Boolean(project && publicKey && secretKey &&
    (process.env.NODE_ENV !== 'production' || baseUrl.startsWith('https://')));
  const cookieOptions = { httpOnly: true, secure, sameSite: 'strict', path: '/' };
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4 } });
  const loginAttempts = new Map();

  app.use(cookieParser());
  app.use('/api/membership', (req, res, next) => {
    if (!req.body) req.body = {};
    next();
  });

  function fail(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  async function request(url, options, key, keyName) {
    const response = await fetch(url, {
      ...options,
      headers: { apikey: key, ...options.headers }
    });
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }
    if (!response.ok) {
      if (response.status === 401 && data && typeof data === 'object' &&
          /invalid api key/i.test(String(data.message || data.error || ''))) {
        const error = fail(503, 'Supabase rejected ' + keyName + '. Check the server configuration.');
        error.expose = true;
        throw error;
      }
      const error = fail(response.status >= 500 ? 502 : response.status, 'Membership service request failed');
      error.providerStatus = response.status;
      if (data && typeof data === 'object') {
        error.providerDetail = [data.code, data.message || data.error, data.hint].filter(Boolean).join(' | ').slice(0, 300);
      }
      throw error;
    }
    return data;
  }

  function serviceHeaders() {
    return {
      apikey: secretKey,
      ...(secretKey.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + secretKey })
    };
  }

  function service(path, options = {}) {
    return request(project + path, {
      ...options,
      headers: { ...serviceHeaders(), ...options.headers }
    }, secretKey, 'MEMBERSHIP_SERVICE_ROLE_KEY');
  }

  function db(table, params, options = {}) {
    const query = params ? '?' + params.toString() : '';
    return service('/rest/v1/' + table + query, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    });
  }

  function auth(path, options = {}) {
    return request(project + '/auth/v1/' + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    }, publicKey, 'MEMBERSHIP_PUBLISHABLE_KEY');
  }

  function setSession(res, session) {
    if (!session.access_token || !session.refresh_token || !Number.isFinite(Number(session.expires_in)) || Number(session.expires_in) <= 0) {
      throw fail(502, 'Invalid authentication response.');
    }
    res.cookie('membership_access', session.access_token, { ...cookieOptions, maxAge: session.expires_in * 1000 });
    res.cookie('membership_refresh', session.refresh_token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
  }

  function limitLogin(req, res, next) {
    const now = Date.now();
    for (const [ip, entry] of loginAttempts) if (entry.resetAt <= now) loginAttempts.delete(ip);
    const ip = req.ip;
    const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + 60 * 1000 };
    entry.count += 1;
    loginAttempts.set(ip, entry);
    if (entry.count > 10) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
    return next();
  }

  function clearSession(res) {
    res.clearCookie('membership_access', cookieOptions);
    res.clearCookie('membership_refresh', cookieOptions);
  }

  function ensureConfigured(req, res, next) {
    if (!configured) return res.status(503).json({ error: 'Membership service is not configured.' });
    return next();
  }

  function requireSameOrigin(req, res, next) {
    const origin = req.get('origin');
    let allowed;
    try { allowed = new URL(baseUrl || `${req.protocol}://${req.get('host')}`).origin; } catch { return res.status(500).json({ error: 'Site origin is not configured.' }); }
    if (!origin || origin !== allowed) return res.status(403).json({ error: 'Invalid request origin.' });
    return next();
  }

  function wrap(handler) {
    return async function (req, res) {
      try { await handler(req, res); }
      catch (error) {
        console.error('Membership request failed:', error.message, error.providerDetail || '');
        if (req.membershipPage && (error.status === 401 || error.status === 403)) {
          return res.redirect(error.message === 'Ye ID ek aur mobile par chal rahi hai'
            ? '/index.html?access_error=device#login' : '/index.html#login');
        }
        if (!res.headersSent) {
          const body = { error: error.expose || (error.status && error.status < 500) ? error.message : 'Membership request failed. Please try again.' };
          if (error.providerDetail && /^\/api\/membership\/admin\//.test(req.originalUrl)) body.detail = error.providerDetail;
          res.status(error.status || 500).json(body);
        }
      }
    };
  }

  async function profileFor(id) {
    const result = await db('users', new URLSearchParams({ id: 'eq.' + id, select: '*' }));
    if (!Array.isArray(result) || !result[0]) throw fail(403, 'Account profile not found.');
    return result[0];
  }

  async function ensureProfile(user) {
    const name = String((user.user_metadata && user.user_metadata.name) || '').trim();
    const email = String(user.email || '').trim().toLowerCase();
    const existing = await db('users', new URLSearchParams({ id: 'eq.' + user.id, select: '*' }));
    if (existing && existing[0]) return existing[0];
    if (!name || name.length > 120 || !email) throw fail(403, 'Account profile is incomplete. Contact support.');
    await db('users', new URLSearchParams({ on_conflict: 'id' }), {
      method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify({ id: user.id, name, email })
    });
    return profileFor(user.id);
  }

  async function authUser(req, res) {
    let access = req.cookies.membership_access;
    let user;
    if (access) {
      try { user = await auth('user', { headers: { Authorization: 'Bearer ' + access } }); }
      catch (error) { if (error.providerStatus !== 401 && error.providerStatus !== 403) throw error; }
    }
    if (!user && req.cookies.membership_refresh) {
      try {
        const session = await auth('token?grant_type=refresh_token', {
          method: 'POST', body: JSON.stringify({ refresh_token: req.cookies.membership_refresh })
        });
        if (!session.access_token || !session.refresh_token || !session.user) throw fail(502, 'Invalid authentication response.');
        setSession(res, session);
        user = session.user;
      } catch (error) {
        if (error.providerStatus !== 400 && error.providerStatus !== 401 && error.providerStatus !== 403) throw error;
      }
    }
    if (!user || !user.id) {
      clearSession(res);
      throw fail(401, 'Please sign in.');
    }
    const profile = await profileFor(user.id);
    const device = req.cookies.membership_device;
    const hash = device && crypto.createHash('sha256').update(device).digest('hex');
    if ((!hash || !profile.device_hash || hash !== profile.device_hash) && !(await isAdmin(profile.id))) {
      clearSession(res);
      throw fail(403, 'Ye ID ek aur mobile par chal rahi hai');
    }
    return profile;
  }

  async function isAdmin(userId) {
    const rows = await db('admins', new URLSearchParams({ user_id: 'eq.' + userId, select: 'role' }));
    return Boolean(rows && rows[0] && ['admin', 'super_admin'].includes(rows[0].role));
  }

  async function expireIfNeeded(profile) {
    if (profile.access_enabled && profile.expires_at && Date.parse(profile.expires_at) <= Date.now()) {
      await db('users', new URLSearchParams({
        id: 'eq.' + profile.id, access_enabled: 'eq.true', expires_at: 'lte.' + new Date().toISOString()
      }), { method: 'PATCH', body: JSON.stringify({ access_enabled: false }) });
      return profileFor(profile.id);
    }
    return profile;
  }

  function isActive(profile) {
    return !profile.blocked && profile.access_enabled && profile.expires_at && Number.isFinite(Date.parse(profile.expires_at)) && Date.parse(profile.expires_at) > Date.now();
  }

  function publicProfile(profile) {
    return { name: profile.name, email: profile.email, active: Boolean(isActive(profile)), expiresAt: profile.expires_at,
      expired: Boolean(profile.expires_at && Date.parse(profile.expires_at) <= Date.now()) };
  }

  function identity(req, res, next) {
    ensureConfigured(req, res, () => wrap(async (requestReq, responseRes) => {
      requestReq.membership = await expireIfNeeded(await authUser(requestReq, responseRes));
      next();
    })(req, res));
  }

  function active(req, res, next) {
    identity(req, res, () => {
      if (!isActive(req.membership)) {
        if (req.membershipPage) return res.redirect('/plans.html');
        if (req.membership.blocked) return res.status(403).json({ error: 'Your account is blocked. Contact support.' });
        return res.status(403).json({ error: req.membership.expires_at ? 'Plan khatam ho gaya' : 'Plan approval required.' });
      }
      next();
    });
  }

  function admin(requiredSuper) {
    return function (req, res, next) {
      identity(req, res, () => {
        wrap(async (requestReq, responseRes) => {
          const rows = await db('admins', new URLSearchParams({ user_id: 'eq.' + requestReq.membership.id, select: 'role' }));
          const role = rows && rows[0] && rows[0].role;
          if (!role || (requiredSuper && role !== 'super_admin')) throw fail(403, 'Admin permission required.');
          requestReq.adminRole = role;
          next();
        })(req, res);
      });
    };
  }

  async function establishSession(req, res, session) {
    if (!session || !session.user || !session.access_token || !session.refresh_token) {
      throw fail(400, 'Email confirmation is enabled. Confirm your email, then sign in.');
    }
    const profile = await ensureProfile(session.user);
    const device = req.cookies.membership_device || crypto.randomBytes(32).toString('hex');
    const deviceHash = crypto.createHash('sha256').update(device).digest('hex');
    const bound = await service('/rest/v1/rpc/membership_bind_device', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user_id: profile.id, p_device_hash: deviceHash })
    });
    if (bound !== true && !(await isAdmin(profile.id))) throw fail(403, 'Ye ID ek aur mobile par chal rahi hai');
    res.cookie('membership_device', device, { ...cookieOptions, maxAge: 365 * 24 * 60 * 60 * 1000 });
    setSession(res, session);
    return publicProfile(await expireIfNeeded(profile));
  }

  app.post('/api/membership/signup', ensureConfigured, requireSameOrigin, limitLogin, wrap(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      throw fail(400, 'Enter a name, valid email and password of at least 8 characters.');
    }
    const session = await auth('signup', { method: 'POST', body: JSON.stringify({ email, password, data: { name } }) });
    if (!session.user || !session.user.id) throw fail(400, 'Unable to create account.');
    const profile = await establishSession(req, res, session);
    res.status(201).json({ user: profile });
  }));

  app.post('/api/membership/login', ensureConfigured, requireSameOrigin, limitLogin, wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) throw fail(400, 'Email and password are required.');
    const session = await auth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    const user = await establishSession(req, res, session);
    res.json({ user, message: user.expired ? 'Plan khatam ho gaya' : '' });
  }));

  app.post('/api/membership/admin/login', ensureConfigured, requireSameOrigin, limitLogin, wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) throw fail(400, 'Email and password are required.');
    const session = await auth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    await establishSession(req, res, session);
    try {
      const rows = await db('admins', new URLSearchParams({ user_id: 'eq.' + session.user.id, select: 'role' }));
      const role = rows && rows[0] && rows[0].role;
      if (role !== 'admin' && role !== 'super_admin') throw fail(403, 'Admin permission required.');
      res.json({ role });
    } catch (error) {
      clearSession(res);
      throw error;
    }
  }));

  app.post('/api/membership/logout', requireSameOrigin, (req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });
  app.get('/api/membership/me', identity, (req, res) => res.json({ user: publicProfile(req.membership) }));
  app.get('/api/membership/plans', ensureConfigured, wrap(async (req, res) => {
    const plans = await db('plans', new URLSearchParams({ select: 'id,name,plan_days,price_inr,exchange_rate', enabled: 'eq.true', order: 'plan_days.asc' }));
    res.json({ plans });
  }));

  function imageType(buffer) {
    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return ['png', 'image/png'];
    if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return ['jpg', 'image/jpeg'];
    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return ['webp', 'image/webp'];
    throw fail(400, 'Upload a PNG, JPEG or WebP screenshot.');
  }

  async function notifyPending() {
    if (!telegramToken || !telegramChat) return 'not_configured';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('https://api.telegram.org/bot' + telegramToken + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: telegramChat, text: 'New payment pending' }),
        signal: controller.signal
      });
      if (!response.ok || !(await response.json()).ok) throw new Error('Telegram notification rejected.');
      return 'sent';
    } catch (error) {
      console.error('Unable to send Telegram payment notification.');
      return 'failed';
    } finally {
      clearTimeout(timeout);
    }
  }

  app.post('/api/membership/payments', requireSameOrigin, identity, upload.single('screenshot'), wrap(async (req, res) => {
    const country = String(req.body.country || '');
    const planId = String(req.body.planId || '');
    const transaction = String(req.body.transactionId || '').trim();
    if (!['IN', 'PK'].includes(country) || !/^[0-9a-f-]{36}$/i.test(planId) || transaction.length < 3 || transaction.length > 150 || !req.file) {
      throw fail(400, 'Select a plan and country, and enter a transaction ID and screenshot.');
    }
    const [extension, type] = imageType(req.file.buffer);
    const plans = await db('plans', new URLSearchParams({ id: 'eq.' + planId, enabled: 'eq.true', select: '*' }));
    if (!plans || !plans[0]) throw fail(400, 'Plan is unavailable.');
    const plan = plans[0];
    const amount = country === 'IN' ? Number(plan.price_inr) : Math.round(Number(plan.price_inr) * Number(plan.exchange_rate) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) throw fail(500, 'Invalid plan pricing.');
    const bucketSettings = await service('/storage/v1/bucket/' + encodeURIComponent(bucket));
    if (!bucketSettings || bucketSettings.public !== false) throw fail(503, 'Private receipt storage is not configured.');
    const path = req.membership.id + '/' + crypto.randomUUID() + '.' + extension;
    await service('/storage/v1/object/' + encodeURIComponent(bucket) + '/' + path, {
      method: 'POST', headers: { 'Content-Type': type }, body: req.file.buffer
    });
    let payment;
    try {
      const created = await db('payments', null, {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ user_id: req.membership.id, plan_id: plan.id, plan_name: plan.name,
          plan_days: plan.plan_days, country, currency: country === 'IN' ? 'INR' : 'PKR', amount,
          transaction_id: transaction, screenshot_path: path })
      });
      if (!created || !created[0]) throw fail(502, 'Unable to save payment.');
      payment = created[0];
    } catch (error) {
      try { await service('/storage/v1/object/' + encodeURIComponent(bucket) + '/' + path, { method: 'DELETE' }); }
      catch (cleanupError) { console.error('Unable to remove unused receipt:', cleanupError.message); }
      if (error.providerStatus === 409) throw fail(409, 'Transaction ID already submitted.');
      throw error;
    }
    const notification = await notifyPending();
    res.status(201).json({ status: payment.status, notification });
  }));

  app.get('/api/membership/admin/me', admin(false), (req, res) => res.json({ role: req.adminRole }));
  app.get('/api/membership/admin/payments', admin(false), wrap(async (req, res) => {
    const payments = await db('payments', new URLSearchParams({ select: '*,users(name,email)', status: 'eq.pending', order: 'created_at.desc' }));
    res.json({ payments });
  }));
  app.get('/api/membership/admin/payments/:id/screenshot', admin(false), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw fail(400, 'Invalid payment.');
    const payments = await db('payments', new URLSearchParams({ id: 'eq.' + req.params.id, select: 'screenshot_path' }));
    if (!payments || !payments[0]) throw fail(404, 'Screenshot not found.');
    const path = payments[0].screenshot_path;
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(path)) throw fail(500, 'Invalid receipt path.');
    const response = await fetch(project + '/storage/v1/object/' + encodeURIComponent(bucket) + '/' + path, {
      headers: serviceHeaders()
    });
    if (!response.ok) throw fail(502, 'Screenshot unavailable.');
    const bytes = Buffer.from(await response.arrayBuffer());
    const [, type] = imageType(bytes);
    res.set({ 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(bytes);
  }));
  app.post('/api/membership/admin/payments/:id/review', requireSameOrigin, admin(false), wrap(async (req, res) => {
    const decision = String(req.body.decision || '');
    if (!['approved', 'rejected'].includes(decision) || !/^[0-9a-f-]{36}$/i.test(req.params.id)) throw fail(400, 'Invalid review.');
    await service('/rest/v1/rpc/membership_review_payment', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_payment_id: req.params.id, p_admin_id: req.membership.id, p_decision: decision })
    });
    res.json({ ok: true });
  }));

  app.get('/api/membership/admin/users', admin(false), wrap(async (req, res) => {
    await db('users', new URLSearchParams({ access_enabled: 'eq.true', expires_at: 'lte.' + new Date().toISOString() }), {
      method: 'PATCH', body: JSON.stringify({ access_enabled: false })
    });
    const users = await db('users', new URLSearchParams({ select: 'id,name,email,access_enabled,blocked,expires_at,created_at', order: 'created_at.desc' }));
    res.json({ users, serverTime: new Date().toISOString(), role: req.adminRole });
  }));
  app.post('/api/membership/admin/users/:id/block', requireSameOrigin, admin(false), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id) || typeof req.body.blocked !== 'boolean') throw fail(400, 'Invalid request.');
    if (req.body.blocked && await isAdmin(req.params.id)) throw fail(400, 'Admin accounts cannot be blocked.');
    const rows = await db('users', new URLSearchParams({ id: 'eq.' + req.params.id, select: 'expires_at' }));
    if (!rows || !rows[0]) throw fail(404, 'User not found.');
    const live = Boolean(rows[0].expires_at && Date.parse(rows[0].expires_at) > Date.now());
    await db('users', new URLSearchParams({ id: 'eq.' + req.params.id }), {
      method: 'PATCH', body: JSON.stringify({ blocked: req.body.blocked, access_enabled: req.body.blocked ? false : live })
    });
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/users/:id/reset-device', requireSameOrigin, admin(true), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw fail(400, 'Invalid user.');
    const result = await db('users', new URLSearchParams({ id: 'eq.' + req.params.id }), {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ device_hash: null })
    });
    if (!result || !result.length) throw fail(404, 'User not found.');
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/plans/:id', requireSameOrigin, admin(true), wrap(async (req, res) => {
    const price = Number(req.body.priceInr);
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id) || !Number.isFinite(price) || price <= 0 || price > 10000000) throw fail(400, 'Invalid price.');
    const result = await db('plans', new URLSearchParams({ id: 'eq.' + req.params.id }), {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ price_inr: price })
    });
    if (!result || !result.length) throw fail(404, 'Plan not found.');
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/exchange-rate', requireSameOrigin, admin(true), wrap(async (req, res) => {
    const rate = Number(req.body.rate);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 10000) throw fail(400, 'Invalid exchange rate.');
    await db('plans', new URLSearchParams({ id: 'not.is.null' }), { method: 'PATCH', body: JSON.stringify({ exchange_rate: rate }) });
    res.json({ ok: true });
  }));

  app.use('/api/membership', (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Screenshot is larger than 5 MB.' : 'Invalid upload.' });
    }
    return next(error);
  });

  return { identity, active };
};
