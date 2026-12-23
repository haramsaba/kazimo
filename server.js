require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const app = express();

app.use(cors());
app.use(express.json());
const membership = require('./membership')(app);

app.use(['/api/access/request', '/api/access/verify', '/api/admin'], (req, res) => {
  res.status(410).json({ error: 'Legacy access endpoints are disabled.' });
});
app.use(['/api/history', '/api/aviator', '/api/luckyjet'], membership.active);
app.use((req, res, next) => {
  const protectedPages = ['/dashboard.html', '/aviator.html', '/luckyjet.html', '/calculation.html'];
  const publicFiles = ['/index.html', '/dashboard.html', '/aviator.html', '/luckyjet.html', '/calculation.html',
    '/plans.html', '/admin.html', '/site-language.js', '/calculation-translation.js', '/plans.js', '/admin.js', '/country-pricing.js', '/payment-accounts.js',
    '/index-tailwind.css', '/game-tailwind.css', '/white-theme.css', '/membership.css', '/common-minutes.css', '/common-minutes.js', '/aviator.png', '/luckyjet.png', '/kazimo-logo.jpg',
    '/naaz-blue-smoke.jpg', '/naaz-mr-pink.jpeg', '/hero-design.jpg', '/hero-design.png', '/lucky-footer.jpeg',
    '/kazimo-naaz-background.jpeg'];
  let filename;
  try { filename = path.posix.normalize(decodeURIComponent(req.path).replace(/\\/g, '/')).toLowerCase(); }
  catch { return res.sendStatus(400); }
  if ((req.method === 'GET' || req.method === 'HEAD') && filename !== '/' && filename !== '/admin' &&
      !filename.startsWith('/api/') && !publicFiles.includes(filename)) return res.sendStatus(404);
  if ((req.method === 'GET' || req.method === 'HEAD') && protectedPages.includes(filename)) {
    req.membershipPage = true;
    return membership.active(req, res, next);
  }
  return next();
});
app.get('/api/preview/:game', async (req, res) => {
  const game = String(req.params.game || '').toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(ROUND_TABLES, game)) {
    return res.status(400).json({ error: 'Invalid game.' });
  }
  try {
    const today = getPakistanDateParts(new Date()).date;
    const table = ROUND_TABLES[game];
    const latestQuery = new URLSearchParams({ select: '*', order: 'time.desc', limit: '10' });
    const countQuery = new URLSearchParams({
      select: 'time', date: 'eq.' + today, time: 'lte.' + new Date().toISOString()
    });
    const [rows, countResponse] = await Promise.all([
      supabaseRequest(table, latestQuery.toString()),
      fetch(`${SUPABASE_REST_URL}/${table}?${countQuery}`, {
        method: 'HEAD',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, Prefer: 'count=exact', Range: '0-0' }
      })
    ]);
    const count = countResponse.headers.get('content-range');
    const match = count && /\/(\d+)$/.exec(count);
    if (!Array.isArray(rows) || !countResponse.ok || !match) throw new Error('Invalid preview response');
    const items = rows.slice(0, 10).map(row => ({
      ...(game === 'aviator' ? {
        round_id: row.round_id, round_no: row.round_id,
        start_time: row.start_time, end_time: row.end_time, start_is_estimated: row.start_is_estimated
      } : { round_no: row.id }),
      round: row.multiplier, multiplier: row.multiplier, time: row.time,
      created_at: row.created_at || row.time, date: row.date, month: row.month
    }));
    return res.json({ items, todayCount: Number(match[1]) });
  } catch (error) {
    console.error(`[${game.toUpperCase()}] Unable to load preview: ${error.message}`);
    return res.status(500).json({ error: 'Unable to load preview.' });
  }
});
app.use(express.static(__dirname));

const AVIATOR_API_URL = 'https://zenosbot30.duckdns.org/api/history?limit=50&offset=0';
const LUCKYJET_API_URL = 'https://cheats-fax-episodes-facilitate.trycloudflare.com/api/rounds/latest?limit=25&game=luckyjet';
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = String(process.env.SUPABASE_KEY || '');
if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error('SUPABASE_URL and SUPABASE_KEY must be configured in .env');
}
const SUPABASE_REST_URL = new URL('/rest/v1/', SUPABASE_URL).toString().replace(/\/$/, '');
const ROUND_TABLES = { aviator: 'aviator_rounds', luckyjet: 'luckyjet_rounds' };

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const USERS_FILE = path.join(__dirname, 'access-users.json');

function getAviatorRoundId(item) {
  return item && item.round_id;
}

function getItemMultiplier(item) {
  if (!item) return null;
  const val = item.round ?? item.multiplier ?? item.crash ?? item.odds ?? item.coef ?? item.value;
  return val !== undefined && val !== null && val !== '' ? val : null;
}

function getItemTime(item) {
  return (item && (item.created_at || item.time || item.timestamp || item.date || item.createdAt)) || new Date().toISOString();
}

function getPakistanDateParts(value) {
  const parts = {};
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(value)).forEach(part => { parts[part.type] = part.value; });
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    month: `${parts.year}-${parts.month}`
  };
}

function normalizeRoundTimestamp(value) {
  const raw = value instanceof Date ? value.toISOString() : String(value).trim();
  const dateTime = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw);
  const timeOnly = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw);
  let timestamp;

  if (typeof value === 'number' || /^\d{10,13}$/.test(raw)) {
    let epoch = Number(value);
    if (Math.abs(epoch) < 1000000000000) epoch *= 1000;
    timestamp = new Date(epoch);
  } else if (dateTime || timeOnly) {
    const nowInPakistan = getPakistanDateParts(new Date());
    const year = dateTime ? Number(dateTime[1]) : Number(nowInPakistan.date.slice(0, 4));
    const month = dateTime ? Number(dateTime[2]) : Number(nowInPakistan.date.slice(5, 7));
    const day = dateTime ? Number(dateTime[3]) : Number(nowInPakistan.date.slice(8, 10));
    const hour = Number((dateTime && dateTime[4]) || (timeOnly && timeOnly[1]) || 0);
    const minute = Number((dateTime && dateTime[5]) || (timeOnly && timeOnly[2]) || 0);
    const second = Number((dateTime && dateTime[6]) || (timeOnly && timeOnly[3]) || 0);
    timestamp = new Date(Date.UTC(year, month - 1, day, hour - 5, minute, second));
  } else {
    timestamp = new Date(raw);
  }

  if (!Number.isFinite(timestamp.getTime())) {
    throw new Error(`Invalid round time: ${raw}`);
  }
  return timestamp.toISOString();
}

function createRoundRecord(game, item) {
  const rawMultiplier = getItemMultiplier(item);
  if (rawMultiplier == null || String(rawMultiplier).trim() === '') return null;
  const multiplier = Number(rawMultiplier);
  if (!Number.isFinite(multiplier)) return null;
  const time = normalizeRoundTimestamp(getItemTime(item));
  const dateParts = getPakistanDateParts(time);
  const record = {
    multiplier,
    time,
    date: dateParts.date,
    month: dateParts.month
  };
  if (game === 'aviator') {
    const roundId = String(getAviatorRoundId(item) || '').trim();
    if (!roundId) return null;
    record.round_id = roundId;
    record.start_time = item.start_time ?? null;
    record.end_time = item.end_time ?? null;
    record.start_is_estimated = item.start_is_estimated ?? false;
  }
  return record;
}

async function supabaseRequest(table, query, options) {
  const url = `${SUPABASE_REST_URL}/${table}${query ? `?${query}` : ''}`;
  const headers = Object.assign({
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    Accept: 'application/json'
  }, options && options.headers);
  const response = await fetch(url, Object.assign({}, options, { headers }));
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status}): ${body.slice(0, 500)}`);
  }
  return body ? JSON.parse(body) : null;
}

async function insertNewRounds(game, list) {
  const table = ROUND_TABLES[game];
  const records = [];
  const seenRoundIds = new Set();
  for (const item of list) {
    try {
      const record = createRoundRecord(game, item);
      if (record && game === 'aviator' && seenRoundIds.has(record.round_id)) continue;
      if (record) {
        records.push(record);
        if (game === 'aviator') seenRoundIds.add(record.round_id);
      }
      else console.warn(`[${game.toUpperCase()}] Skipping round with invalid multiplier${game === 'aviator' ? ' or missing round id' : ''}`);
    } catch (error) {
      console.warn(`[${game.toUpperCase()}] Skipping invalid round: ${error.message}`);
    }
  }
  if (!records.length) return 0;

  const conflictColumns = game === 'aviator' ? 'round_id' : 'time';
  const query = new URLSearchParams({ on_conflict: conflictColumns }).toString();
  const inserted = await supabaseRequest(table, query, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: `resolution=${game === 'aviator' ? 'merge' : 'ignore'}-duplicates,return=representation`
    },
    body: JSON.stringify(records)
  });
  return Array.isArray(inserted) ? inserted.length : 0;
}

async function getStoredRounds(game, date, since, until) {
  const table = ROUND_TABLES[game];
  const pageSize = 1000;
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const params = new URLSearchParams({
      select: '*',
      order: 'time.desc',
      limit: String(pageSize),
      offset: String(offset)
    });
    if (date) params.set('date', `eq.${date}`);
    if (since) params.set('time', `gte.${since}`);
    if (until) params.set('time', `lte.${until}`);
    const page = await supabaseRequest(table, params.toString());
    if (!Array.isArray(page)) throw new Error(`Supabase returned an invalid ${table} response`);
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows.map(row => ({
    ...(game === 'aviator' ? {
      round_id: row.round_id, round_no: row.round_id,
      start_time: row.start_time ?? null, end_time: row.end_time ?? null,
      start_is_estimated: row.start_is_estimated ?? false
    } : { round_no: row.id }),
    round: row.multiplier,
    multiplier: row.multiplier,
    time: row.time,
    created_at: row.created_at || row.time,
    date: row.date,
    month: row.month
  }));
}

async function getLatestLuckyJetRounds() {
  const params = new URLSearchParams({
    select: '*',
    order: 'created_at.desc',
    limit: '50'
  });
  const rows = await supabaseRequest(ROUND_TABLES.luckyjet, params.toString());
  if (!Array.isArray(rows)) throw new Error('Supabase returned an invalid luckyjet_rounds response');
  return rows.map(row => ({ ...row, round: row.multiplier }));
}
// Session tokens for logged-in admins (in-memory + header check)
const adminSessions = new Map();

function loadUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function generateUniqueCode(existingUsers) {
  const used = new Set(existingUsers.map(u => String(u.code || '').toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt++) {
    const part = crypto.randomBytes(3).toString('hex').toUpperCase();
    const code = 'PINK-' + part;
    if (!used.has(code)) return code;
  }
  return 'PINK-' + Date.now().toString(36).toUpperCase();
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getUserState(user) {
  const now = Date.now();
  const expiresAt = user.expiresAt ? Number(user.expiresAt) : null;
  const expired = Boolean(expiresAt && now > expiresAt);
  const remainingMs = expiresAt ? Math.max(0, expiresAt - now) : null;
  return {
    expired,
    remainingMs,
    status: user.blocked ? 'Blocked' : (expired ? 'Expired' : (user.deviceId ? 'Active' : 'Pending'))
  };
}

function requireAdmin(req, res, next) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : String(req.headers['x-admin-token'] || '').trim();
  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({ ok: false, error: 'Admin login required' });
  }
  return next();
}

// --- USER ACCESS APIs ---
app.post('/api/access/request', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  if (!name || !email || !email.includes('@') || !email.includes('.')) {
    return res.status(400).json({ ok: false, error: 'Sahi naam aur email address likho' });
  }
  const users = loadUsers();
  const normEmail = normalizeEmail(email);
  const normName = normalizeName(name);
  let existing = users.find(u => normalizeEmail(u.email) === normEmail);
  if (existing) {
    if (existing.blocked) {
      return res.status(403).json({ ok: false, error: 'Yeh account block kiya gaya hai' });
    }
    if (normalizeName(existing.name) !== normName) {
      return res.status(409).json({ ok: false, error: 'Yeh email pehle se kisi aur naam ke saath registered hai' });
    }
    return res.json({
      ok: true,
      alreadyExists: true,
      message: 'Aapki request pehle se admin panel mein mojood hai. WhatsApp par code ka intezar karein.'
    });
  }
  const nameTaken = users.find(u => normalizeName(u.name) === normName);
  if (nameTaken) {
    return res.status(409).json({ ok: false, error: 'Yeh naam pehle se kisi aur user ke liye locked hai' });
  }
  const code = generateUniqueCode(users);
  const record = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 7),
    name,
    email,
    code,
    days: 7,
    expiresAt: null,
    blocked: false,
    deviceId: null,
    lockedAt: null,
    createdAt: Date.now()
  };
  users.unshift(record);
  saveUsers(users);
  return res.json({ ok: true, message: 'Naam aur email save ho gaya hai. Admin aapko WhatsApp par unique code bhejega.' });
});
app.post('/api/access/verify', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  const deviceId = String(req.body.deviceId || '').trim();
  if (!code) {
    return res.status(400).json({ ok: false, error: 'Pro code likho' });
  }
  if (!deviceId) {
    return res.status(400).json({ ok: false, error: 'Device ID missing hai' });
  }
  const users = loadUsers();
  const user = users.find(u => String(u.code || '').toUpperCase() === code);
  if (!user) {
    return res.status(404).json({ ok: false, error: 'Galat code, dobara try karo' });
  }
  if (user.blocked) {
    return res.status(403).json({ ok: false, error: 'Aapka access admin ne block kar diya hai' });
  }
  if (email && normalizeEmail(email) !== normalizeEmail(user.email)) {
    return res.status(403).json({ ok: false, error: 'Yeh code is email ke liye nahi hai' });
  }
  if (name && normalizeName(name) !== normalizeName(user.name)) {
    return res.status(403).json({ ok: false, error: 'Yeh code is naam ke liye nahi hai' });
  }
  const conflictUser = users.find(u => u.id !== user.id && u.deviceId && u.deviceId !== deviceId && (normalizeEmail(u.email) === normalizeEmail(user.email) || normalizeName(u.name) === normalizeName(user.name)));
  if (conflictUser) {
    return res.status(403).json({ ok: false, error: 'Yeh naam/email pehle se kisi aur mobile par active hai' });
  }
  if (user.deviceId && user.deviceId !== deviceId) {
    return res.status(403).json({ ok: false, error: 'Yeh code pehle se kisi doosre mobile par active hai' });
  }
  if (!user.deviceId) {
    user.deviceId = deviceId;
    user.lockedAt = Date.now();
  }
  const daysNum = Math.max(1, parseInt(user.days, 10) || 7);
  if (!user.expiresAt) {
    user.expiresAt = Date.now() + daysNum * 24 * 60 * 60 * 1000;
  }
  saveUsers(users);
  const state = getUserState(user);
  if (state.expired) {
    return res.status(403).json({ ok: false, error: 'Aapka access time khatam ho chuka hai' });
  }
  return res.json({
    ok: true,
    user: {
      name: user.name,
      email: user.email,
      code: user.code,
      days: daysNum,
      expiresAt: user.expiresAt,
      remainingMs: state.remainingMs
    }
  });
});

// --- ADMIN APIs ---
app.post('/api/admin/login', (req, res) => {
  const password = String(req.body.password || '');
  if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ ok: false, error: 'Galat admin password' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminSessions.set(token, Date.now());
  return res.json({ ok: true, token });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const users = loadUsers().map(u => {
    const st = getUserState(u);
    return { ...u, status: st.status, expired: st.expired, remainingMs: st.remainingMs };
  });
  return res.json({ ok: true, users });
});

app.post('/api/admin/create', requireAdmin, (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  const days = Math.max(1, parseInt(req.body.days, 10) || 7);
  if (!name || !email || !email.includes('@')) {
    return res.status(400).json({ ok: false, error: 'Naam aur sahi email zaroori hai' });
  }
  const users = loadUsers();
  if (users.some(u => normalizeEmail(u.email) === normalizeEmail(email))) {
    return res.status(409).json({ ok: false, error: 'Yeh email pehle se list mein hai' });
  }
  if (users.some(u => normalizeName(u.name) === normalizeName(name))) {
    return res.status(409).json({ ok: false, error: 'Yeh naam pehle se list mein hai' });
  }
  const code = generateUniqueCode(users);
  const record = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 7),
    name,
    email,
    code,
    days,
    expiresAt: null,
    blocked: false,
    deviceId: null,
    lockedAt: null,
    createdAt: Date.now()
  };
  users.unshift(record);
  saveUsers(users);
  return res.json({ ok: true, user: record });
});

app.post('/api/admin/set-days', requireAdmin, (req, res) => {
  const id = String(req.body.id || '').trim();
  const days = Math.max(1, parseInt(req.body.days, 10) || 1);
  const users = loadUsers();
  const user = users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ ok: false, error: 'User nahi mila' });
  }
  user.days = days;
  user.expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;
  saveUsers(users);
  return res.json({ ok: true, user });
});

app.post('/api/admin/toggle-block', requireAdmin, (req, res) => {
  const id = String(req.body.id || '').trim();
  const users = loadUsers();
  const user = users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ ok: false, error: 'User nahi mila' });
  }
  user.blocked = !user.blocked;
  saveUsers(users);
  return res.json({ ok: true, blocked: user.blocked, user });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});
// --- LIVE ROUNDS & SUPABASE ROUTES ---
function getList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.history)) return data.history;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.rounds)) return data.rounds;
  return [];
}

async function fetchGameRounds(game, url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Rounds API request failed (${response.status})`);
  }
  const data = await response.json();
  if (game === 'aviator' && (!data || !Array.isArray(data.items))) {
    throw new Error('Aviator API response is missing items');
  }
  const list = game === 'aviator' ? data.items : getList(data);
  const top = list[0];
  if (top) {
    const roundId = game === 'aviator' ? ` top_round_no=${getAviatorRoundId(top)}` : '';
    console.log(`[${game.toUpperCase()}] count=${list.length}${roundId} top_round=${getItemMultiplier(top)}`);
  }
  const inserted = await insertNewRounds(game, list);
  if (inserted) console.log(`[${game.toUpperCase()}] saved ${inserted} round(s) into Supabase`);
  return list;
}

let autoSaveRunning = false;
async function autoSave() {
  if (autoSaveRunning) return;
  autoSaveRunning = true;
  try {
    await Promise.all(['aviator', 'luckyjet'].map(async game => {
      const url = game === 'aviator' ? AVIATOR_API_URL : LUCKYJET_API_URL;
      try {
        await fetchGameRounds(game, url);
      } catch (error) {
        console.error(`[${game.toUpperCase()}] Unable to refresh Supabase rounds: ${error.message}`);
      }
    }));
  } finally {
    autoSaveRunning = false;
  }
}
setInterval(autoSave, 5000);
autoSave();

async function sendStoredRounds(game, date, res, since, until) {
  try {
    const items = await getStoredRounds(game, date, since, until);
    return res.json({ items });
  } catch (error) {
    console.error(`[${game.toUpperCase()}] Unable to load stored rounds: ${error.message}`);
    return res.status(500).json({ error: 'Unable to load rounds from Supabase' });
  }
}

app.get('/api/aviator', (req, res) => sendStoredRounds('aviator', '', res));
app.get('/api/luckyjet', (req, res) => sendStoredRounds('luckyjet', '', res));

app.get('/api/history', async (req, res) => {
  const game = String(req.query.game || 'aviator').toLowerCase();
  const date = String(req.query.date || '').trim();
  const since = String(req.query.since || '').trim();
  const until = String(req.query.until || '').trim();
  const parsedDate = date ? new Date(`${date}T00:00:00Z`) : null;
  const parsedSince = since ? new Date(since) : null;
  const parsedUntil = until ? new Date(until) : null;
  if (!Object.prototype.hasOwnProperty.call(ROUND_TABLES, game)) {
    return res.status(400).json({ error: 'game must be aviator or luckyjet' });
  }
  if (since && (date || until)) {
    return res.status(400).json({ error: 'since cannot be combined with date or until' });
  }
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date)) {
    return res.status(400).json({ error: 'date must use YYYY-MM-DD format' });
  }
  if (since && (!Number.isFinite(parsedSince.getTime()) || !/(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(since))) {
    return res.status(400).json({ error: 'since must be an ISO timestamp with a timezone' });
  }
  if (until && (!Number.isFinite(parsedUntil.getTime()) || !/(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(until))) {
    return res.status(400).json({ error: 'until must be an ISO timestamp with a timezone' });
  }
  return sendStoredRounds(game, date, res, since, until);
});

app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
app.use('/api', (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  console.error('API request failed:', error.message);
  return res.status(500).json({ error: 'API request failed.' });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const server = app.listen(PORT, () => console.log('Server chal raha hai'));
module.exports = server;
