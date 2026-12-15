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
  const refreshingSessions = new Map();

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
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response, text;
    try {
      response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: { apikey: key, ...options.headers }
      });
      text = await response.text();
    } catch (cause) {
      const error = fail(503, cause.name === 'AbortError'
        ? 'Membership service timed out. Please try again.'
        : 'Membership service is unavailable. Please try again later.');
      error.expose = true;
      error.providerDetail = cause.cause && cause.cause.code ? String(cause.cause.code) : cause.name;
      error.providerPath = new URL(url).pathname;
      throw error;
    } finally {
      clearTimeout(timeout);
    }
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }
    if (!response.ok) {
      const path = new URL(url).pathname;
      const providerDetail = data && typeof data === 'object'
        ? [data.code, data.message || data.error, data.hint].filter(Boolean).join(' | ').slice(0, 300) : '';
      const providerLogDetail = data && typeof data === 'object'
        ? JSON.stringify({ code: data.code, message: data.message || data.error, details: data.details, hint: data.hint })
          .split(secretKey).join('[redacted]').split(publicKey).join('[redacted]') : '';
      if (response.status === 401 && data && typeof data === 'object' &&
          /invalid api key/i.test(String(data.message || data.error || ''))) {
        const error = fail(503, 'Supabase rejected ' + keyName + '. Check the server configuration.');
        error.expose = true;
        error.providerPath = path;
        error.providerStatus = response.status;
        error.providerLogDetail = providerLogDetail;
        throw error;
      }
      let message = 'Membership service is unavailable. Please try again later.';
      if (path === '/auth/v1/token' && data && data.error === 'invalid_grant') {
        message = 'Incorrect email or password.';
      } else if (path === '/rest/v1/rpc/membership_check_device' &&
          data && ['PGRST202', '42883'].includes(data.code)) {
        message = 'Device lock service is not configured. Please contact the admin.';
      } else if (response.status < 500) {
        message = 'Membership request could not be completed. Please contact support.';
      }
      const error = fail(response.status >= 500 ? 502 : response.status, message);
      error.expose = true;
      error.providerStatus = response.status;
      error.providerPath = path;
      error.providerDetail = providerDetail;
      error.providerLogDetail = providerLogDetail;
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
        console.error('Membership request failed:', error.message, error.providerPath || '',
          error.providerStatus || '', error.providerLogDetail || error.providerDetail || '');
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
        const token = req.cookies.membership_refresh;
        let pending = refreshingSessions.get(token);
        if (!pending) {
          pending = auth('token?grant_type=refresh_token', {
            method: 'POST', body: JSON.stringify({ refresh_token: token })
          });
          refreshingSessions.set(token, pending);
          pending.then(
            () => setTimeout(() => refreshingSessions.delete(token), 10000).unref(),
            () => refreshingSessions.delete(token)
          );
        }
        const session = await pending;
        if (!session.access_token || !session.refresh_token || !session.user) throw fail(502, 'Invalid authentication response.');
        setSession(res, session);
        user = session.user;
      } catch (error) {
        if (error.providerStatus !== 400 && error.providerStatus !== 401 && error.providerStatus !== 403) throw error;
      }
    }
    if (!user || !user.id) {
      throw fail(401, 'Please sign in.');
    }
    const profile = await profileFor(user.id);
    profile.adminRole = await adminRole(profile.id);
    if (profile.blocked && !profile.adminRole) throw fail(403, 'Your account is blocked. Contact support.');
    const device = req.cookies.membership_device;
    const hash = device && crypto.createHash('sha256').update(device).digest('hex');
    if (isActive(profile) && (!hash || !profile.device_hash || hash !== profile.device_hash) && !profile.adminRole) {
      clearSession(res);
      throw fail(403, 'Ye ID ek aur mobile par chal rahi hai');
    }
    return profile;
  }

  async function adminRole(userId) {
    const rows = await db('admins', new URLSearchParams({ user_id: 'eq.' + userId, select: 'role' }));
    const role = rows && rows[0] && rows[0].role;
    return ['admin', 'super_admin'].includes(role) ? role : null;
  }

  async function isAdmin(userId) {
    return Boolean(await adminRole(userId));
  }

  async function expireIfNeeded(profile) {
    if (!profile.adminRole && profile.access_enabled && profile.expires_at && Date.parse(profile.expires_at) <= Date.now()) {
      await db('users', new URLSearchParams({
        id: 'eq.' + profile.id, access_enabled: 'eq.true', expires_at: 'lte.' + new Date().toISOString()
      }), { method: 'PATCH', body: JSON.stringify({ access_enabled: false }) });
      return profileFor(profile.id);
    }
    return profile;
  }

  function isActive(profile) {
    return Boolean(profile.adminRole) || (!profile.blocked && profile.access_enabled && profile.expires_at && Number.isFinite(Date.parse(profile.expires_at)) && Date.parse(profile.expires_at) > Date.now());
  }

  function publicProfile(profile) {
    return { name: profile.name, email: profile.email, role: profile.adminRole || null, active: Boolean(isActive(profile)), expiresAt: profile.adminRole ? null : profile.expires_at,
      expired: Boolean(!profile.adminRole && profile.expires_at && Date.parse(profile.expires_at) <= Date.now()) };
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
          const role = requestReq.membership.adminRole;
          if (!role || (requiredSuper && role !== 'super_admin')) throw fail(403, 'Admin permission required.');
          requestReq.adminRole = role;
          next();
        })(req, res);
      });
    };
  }

  async function establishSession(req, res, session, knownRole, checkFingerprint = false) {
    if (!session || !session.user || !session.access_token || !session.refresh_token) {
      throw fail(400, 'Email confirmation is enabled. Confirm your email, then sign in.');
    }
    let profile = await ensureProfile(session.user);
    profile.adminRole = knownRole === undefined ? await adminRole(profile.id) : knownRole;
    if (profile.blocked && !profile.adminRole) throw fail(403, checkFingerprint
      ? 'Aapki ID Block ho gayi hai. Admin se rabta karein.' : 'Your account is blocked. Contact support.');
    profile = await expireIfNeeded(profile);
    if (checkFingerprint && isActive(profile) && !profile.adminRole && !req.body.deviceFingerprint) {
      return null;
    }
    const device = req.cookies.membership_device || crypto.randomBytes(32).toString('hex');
    const deviceHash = crypto.createHash('sha256').update(device).digest('hex');
    if (checkFingerprint && isActive(profile) && !profile.adminRole) {
      const fingerprint = String(req.body.deviceFingerprint || '');
      if (!/^[0-9a-f]{64}$/.test(fingerprint)) throw fail(400, 'Device identification is unavailable. Please enable browser storage and try again.');
      const result = await service('/rest/v1/rpc/membership_check_device', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user_id: profile.id, p_fingerprint: fingerprint, p_cookie_hash: deviceHash, p_ip_address: String(req.ip || '').slice(0, 128) || null })
      });
      const errors = {
        warning1: 'Warning 1: Ye ID dusre mobile me locked hai. Sirf apne pehle wale mobile se login karein.',
        warning2: 'Warning 2 - LAST WARNING: Dobara koshish ki to aapki ID permanently block ho jayegi.',
        blocked: 'Aapki ID Block ho gayi hai. Admin se rabta karein.'
      };
      if (errors[result]) throw fail(403, errors[result]);
      if (result !== 'allowed') throw fail(502, 'Invalid device lock response.');
    } else if (profile.adminRole) {
      const bound = await service('/rest/v1/rpc/membership_bind_device', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user_id: profile.id, p_device_hash: deviceHash })
      });
      if (bound !== true && !profile.adminRole) throw fail(403, 'Ye ID ek aur mobile par chal rahi hai');
    }
    if (isActive(profile)) res.cookie('membership_device', device, { ...cookieOptions, maxAge: 365 * 24 * 60 * 60 * 1000 });
    setSession(res, session);
    return publicProfile(profile);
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
    const user = await establishSession(req, res, session, undefined, true);
    if (!user) return res.json({ deviceRequired: true });
    res.json({ user, message: user.expired ? 'Plan khatam ho gaya' : '' });
  }));

  app.post('/api/membership/admin/login', ensureConfigured, requireSameOrigin, limitLogin, wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) throw fail(400, 'Email and password are required.');
    const session = await auth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!session || !session.user || !session.user.id) throw fail(502, 'Invalid authentication response.');
    let role = await adminRole(session.user.id);
    if (!role) {
      await new Promise(resolve => setTimeout(resolve, 2500));
      role = await adminRole(session.user.id);
    }
    if (!role) throw fail(403, 'Admin permission required.');
    await establishSession(req, res, session, role);
    res.json({ role });
  }));

  app.post('/api/membership/logout', requireSameOrigin, (req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });
  app.get('/api/membership/me', identity, (req, res) => res.json({ user: publicProfile(req.membership) }));
  app.get('/api/membership/plans', ensureConfigured, wrap(async (req, res) => {
    const [plans, rates] = await Promise.all([
      db('plans', new URLSearchParams({ select: 'id,name,plan_days', enabled: 'eq.true', order: 'plan_days.asc' })),
      db('country_rates', new URLSearchParams({ select: 'country,plan_id,rate' }))
    ]);
    const byPlan = new Map(plans.map(plan => [plan.id, { ...plan, rates: { IN: null, PK: null } }]));
    rates.forEach(row => {
      const plan = byPlan.get(row.plan_id);
      if (plan && ['IN', 'PK'].includes(row.country)) plan.rates[row.country] = Number(row.rate);
    });
    res.set('Cache-Control', 'no-store');
    res.json({ plans: Array.from(byPlan.values()) });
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
    const expectedAmount = Number(req.body.expectedAmount);
    async function existingPayment() {
      const rows = await db('payments', new URLSearchParams({
        country: 'eq.' + country, transaction_id: 'eq.' + transaction, select: 'user_id,plan_id,amount,status'
      }));
      if (!rows.length) return null;
      const existing = rows[0];
      if (existing.user_id !== req.membership.id || existing.plan_id !== planId ||
          Number(existing.amount) !== expectedAmount || existing.status === 'rejected') {
        throw fail(409, 'Transaction ID already submitted. Contact support if you already paid.');
      }
      return existing;
    }
    const existing = await existingPayment();
    if (existing) return res.json({ status: existing.status, notification: 'already_submitted' });
    const plans = await db('plans', new URLSearchParams({ id: 'eq.' + planId, enabled: 'eq.true', select: '*' }));
    if (!plans || !plans[0]) throw fail(400, 'Plan is unavailable.');
    const plan = plans[0];
    const rates = await db('country_rates', new URLSearchParams({ country: 'eq.' + country, plan_id: 'eq.' + planId, select: 'rate' }));
    const amount = rates && rates[0] ? Number(rates[0].rate) : NaN;
    if (!Number.isFinite(amount) || amount <= 0) throw fail(500, 'Invalid plan pricing.');
    if (!Number.isFinite(expectedAmount) || expectedAmount !== amount) {
      throw fail(409, 'The plan price has changed. Check the current price; if you already paid, contact support.');
    }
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
      if (error.providerStatus === 409) {
        const duplicate = await existingPayment();
        if (duplicate) return res.json({ status: duplicate.status, notification: 'already_submitted' });
        throw fail(409, 'Transaction ID already submitted.');
      }
      throw error;
    }
    const notification = await notifyPending();
    res.status(201).json({ status: payment.status, notification });
  }));

  app.get('/api/membership/admin/me', admin(false), (req, res) => res.json({ role: req.adminRole }));
  app.get('/api/membership/admin/available-plans', admin(false), wrap(async (req, res) => {
    const plans = await db('plans', new URLSearchParams({ select: 'id,name,plan_days', enabled: 'eq.true', order: 'plan_days.asc' }));
    res.json({ plans });
  }));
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
    const beforeTime = req.query.beforeTime;
    const beforeId = req.query.beforeId;
    const userId = req.query.userId;
    const status = req.query.status;
    if (status && !['pending', 'active', 'blocked', 'expired', 'admins'].includes(status)) throw fail(400, 'Invalid user status.');
    if (userId && !/^[0-9a-f-]{36}$/i.test(userId)) throw fail(400, 'Invalid user.');
    if ((beforeTime || beforeId) && (!beforeTime || !beforeId ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(beforeTime) ||
        !Number.isFinite(Date.parse(beforeTime)) ||
        !/^[0-9a-f-]{36}$/i.test(beforeId))) throw fail(400, 'Invalid page cursor.');
    const columns = 'id,name,email,access_enabled,expires_at,created_at';
    const params = new URLSearchParams({ order: 'created_at.desc,id.desc', limit: '20' });
    if (status) {
      const adminRows = await db('admins', new URLSearchParams({ select: 'user_id' }));
      if (status === 'admins' && !adminRows.length) return res.json({ users: [], hasMore: false, serverTime: new Date().toISOString(), role: req.adminRole });
      if (adminRows.length) params.set('id', (status === 'admins' ? 'in.(' : 'not.in.(') + adminRows.map(row => row.user_id).join(',') + ')');
      if (status === 'blocked') params.set('blocked', 'eq.true');
      else if (status !== 'admins') {
        params.set('blocked', 'eq.false');
        if (status === 'pending') params.set('expires_at', 'is.null');
        if (status === 'active') {
          params.set('access_enabled', 'eq.true');
          params.set('expires_at', 'gt.' + new Date().toISOString());
        }
        if (status === 'expired') params.set('and', '(or(expires_at.lte.' + new Date().toISOString() + ',and(access_enabled.eq.false,expires_at.not.is.null)))');
      }
    }
    if (userId) params.set('id', 'eq.' + userId);
    if (beforeTime) params.set('or', '(created_at.lt.' + beforeTime + ',and(created_at.eq.' + beforeTime + ',id.lt.' + beforeId + '))');
    let users, needsMigration = false;
    params.set('select', columns + ',blocked');
    try { users = await db('users', params); }
    catch (error) {
      if (status || !/42703/.test(error.providerDetail || '')) throw error;
      needsMigration = true;
      params.set('select', columns);
      users = await db('users', params);
    }
    const ids = users.map(user => user.id);
    const admins = ids.length ? await db('admins', new URLSearchParams({ user_id: 'in.(' + ids.join(',') + ')', select: 'user_id,role' })) : [];
    const roles = new Map(admins.map(row => [row.user_id, row.role]));
    users.forEach(user => { user.role = roles.get(user.id) || null; });
    res.json({ users, hasMore: users.length === 20, needsMigration, serverTime: new Date().toISOString(), role: req.adminRole });
  }));
  async function selectedPlanDays(planId) {
    if (typeof planId !== 'string' || !/^[0-9a-f-]{36}$/i.test(planId)) throw fail(400, 'Select an available plan.');
    const plans = await db('plans', new URLSearchParams({ id: 'eq.' + planId, enabled: 'eq.true', select: 'plan_days' }));
    if (!plans.length || !Number.isInteger(plans[0].plan_days) || plans[0].plan_days <= 0) throw fail(400, 'Plan is unavailable.');
    return plans[0].plan_days;
  }
  app.post('/api/membership/admin/users/:id/approve', requireSameOrigin, admin(false), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id) || await isAdmin(req.params.id)) throw fail(400, 'Invalid user.');
    const days = await selectedPlanDays(req.body.planId);
    const result = await db('users', new URLSearchParams({ id: 'eq.' + req.params.id, blocked: 'eq.false', expires_at: 'is.null' }), {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ access_enabled: true, expires_at: new Date(Date.now() + days * 86400000).toISOString() })
    });
    if (!result.length) throw fail(409, 'User is no longer pending or is blocked.');
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/users/:id/block', requireSameOrigin, admin(false), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id) || typeof req.body.blocked !== 'boolean') throw fail(400, 'Invalid request.');
    if (await isAdmin(req.params.id)) throw fail(400, 'Admin accounts cannot be blocked or unblocked here.');
    const rows = await db('users', new URLSearchParams({ id: 'eq.' + req.params.id, select: 'expires_at' }));
    if (!rows || !rows[0]) throw fail(404, 'User not found.');
    const live = Boolean(rows[0].expires_at && Date.parse(rows[0].expires_at) > Date.now());
    let expiresAt = rows[0].expires_at;
    if (!req.body.blocked && !live) {
      const days = await selectedPlanDays(req.body.planId);
      expiresAt = new Date(Date.now() + days * 86400000).toISOString();
    }
    const updated = await service('/rest/v1/rpc/membership_set_block', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user_id: req.params.id, p_blocked: req.body.blocked, p_expires_at: expiresAt })
    });
    if (updated !== true) throw fail(404, 'User not found.');
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/users/:id/delete', requireSameOrigin, admin(true), wrap(async (req, res) => {
    const id = req.params.id;
    if (!/^[0-9a-f-]{36}$/i.test(id) || await isAdmin(id)) throw fail(400, 'Admin accounts cannot be deleted here.');
    const users = await db('users', new URLSearchParams({ id: 'eq.' + id, select: 'id' }));
    if (!users.length) throw fail(404, 'User not found.');
    await db('users', new URLSearchParams({ id: 'eq.' + id }), {
      method: 'PATCH', body: JSON.stringify({ blocked: true, access_enabled: false })
    });
    try {
      let previousFirst;
      while (true) {
        const objects = await service('/storage/v1/object/list/' + encodeURIComponent(bucket), {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: id + '/', limit: 100, offset: 0 })
        });
        if (!Array.isArray(objects)) throw new Error('Invalid receipt list');
        if (!objects.length) break;
        if (objects[0].name === previousFirst) throw new Error('Receipt deletion made no progress');
        previousFirst = objects[0].name;
        const paths = objects.map(object => {
          if (!object.name || !/^[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(object.name)) throw new Error('Unexpected receipt name');
          return id + '/' + object.name;
        });
        await service('/storage/v1/object/' + encodeURIComponent(bucket), {
          method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths })
        });
      }
      await db('payments', new URLSearchParams({ user_id: 'eq.' + id }), { method: 'DELETE' });
      await service('/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'DELETE' });
    } catch (error) {
      console.error('Unable to complete user deletion:', error.message, error.providerDetail || '');
      const failure = fail(502, 'Deletion may be incomplete. Check the user status and retry if needed.');
      failure.expose = true;
      throw failure;
    }
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/users/:id/reset-device', requireSameOrigin, admin(false), wrap(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw fail(400, 'Invalid user.');
    const result = await service('/rest/v1/rpc/membership_reset_device', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p_user_id: req.params.id })
    });
    if (result !== true) throw fail(404, 'User not found.');
    res.json({ ok: true });
  }));
  app.post('/api/membership/admin/country-rates', requireSameOrigin, admin(true), wrap(async (req, res) => {
    const country = req.body.country;
    const rates = req.body.rates;
    if (!['IN', 'PK'].includes(country) || !Array.isArray(rates) || !rates.length || rates.length > 100) throw fail(400, 'Invalid country or rates.');
    const ids = new Set();
    const rows = rates.map(item => {
      const rate = item && item.rate;
      if (!item || typeof item.planId !== 'string' || !/^[0-9a-f-]{8}-[0-9a-f-]{4}-[0-9a-f-]{4}-[0-9a-f-]{4}-[0-9a-f-]{12}$/i.test(item.planId) || ids.has(item.planId) ||
          typeof rate !== 'number' ||
          !Number.isFinite(rate) || rate <= 0 || rate > 10000000 || Math.abs(rate * 100 - Math.round(rate * 100)) > 1e-6) {
        throw fail(400, 'Invalid plan rate.');
      }
      ids.add(item.planId);
      return { country, plan_id: item.planId, rate };
    });
    const plans = await db('plans', new URLSearchParams({ id: 'in.(' + Array.from(ids).join(',') + ')', enabled: 'eq.true', select: 'id' }));
    if (plans.length !== ids.size) throw fail(400, 'One or more plans are unavailable.');
    await db('country_rates', new URLSearchParams({ on_conflict: 'country,plan_id' }), {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows)
    });
    res.json({ ok: true });
  }));
  app.post(['/api/membership/admin/plans/:id', '/api/membership/admin/exchange-rate'], requireSameOrigin, admin(true),
    (req, res) => res.status(410).json({ error: 'Use country-specific plan rates instead.' }));

  app.use('/api/membership', (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Screenshot is larger than 5 MB.' : 'Invalid upload.' });
    }
    return next(error);
  });

  return { identity, active };
};
