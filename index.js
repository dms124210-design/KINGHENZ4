'use strict';
/**
 * KING MD V4 pairing/API gateway.
 * Each WhatsApp number runs in its own child process and auth directory so
 * one user's credentials cannot overwrite another user's session.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');
const pairBridge = require('./bridge.pair');
try { require('dotenv').config({ path: path.join(__dirname, '.env') }); } catch {}
const BRIDGE_CONFIG = require('./bridge.config');

const ROOT = __dirname;
const BOT_DIR = path.join(ROOT, 'bot');
const BOT_ENTRY = path.join(BOT_DIR, 'index.js');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
const PORT = Number(process.env.PORT || 3000);
// Must match PAIR_BRIDGE_KEY in the KINGHENZ app engine.
const BRIDGE_KEY = String(process.env.PAIR_BRIDGE_KEY || BRIDGE_CONFIG.PAIR_BRIDGE_KEY).trim();
const MAX_BOTS = Math.max(1, Number(process.env.MAX_BOTS || 5));
const activeWorkerCount = () => [...workers.values()].filter(w => w.child && w.child.exitCode === null).length;
const workers = new Map();
const pending = new Map();

fs.mkdirSync(SESSIONS_DIR, { recursive: true });

function cleanPhone(value) { return String(value || '').replace(/\D/g, ''); }
function validPhone(value) { return /^[1-9][0-9]{7,14}$/.test(value); }
function sessionKey(phone) { return crypto.createHash('sha256').update(phone).digest('hex').slice(0, 32); }
function sessionDir(phone) { return path.join(SESSIONS_DIR, sessionKey(phone)); }
function readState(phone) {
  try { return JSON.parse(fs.readFileSync(path.join(sessionDir(phone), 'state.json'), 'utf8')); }
  catch { return { number: phone, state: 'offline' }; }
}
function writeState(phone, state) {
  const dir = sessionDir(phone);
  fs.mkdirSync(dir, { recursive: true });
  const current = readState(phone);
  const next = { ...current, number: phone, ...state, updatedAt: new Date().toISOString() };
  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(next, null, 2));
  return next;
}
function authorized(req) {
  const supplied = String(req.headers['x-pair-bridge-key'] || req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(supplied); const b = Buffer.from(BRIDGE_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
  res.end(body);
}
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''; req.on('data', chunk => { raw += chunk; if (raw.length > 32 * 1024) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function stripAnsi(value) { return String(value).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, ''); }

function startWorker(phone) {
  const existing = workers.get(phone);
  if (existing && existing.child && existing.child.exitCode === null) return existing;
  const dir = sessionDir(phone);
  fs.mkdirSync(dir, { recursive: true });
  const child = spawn(process.execPath, [BOT_ENTRY], {
    cwd: BOT_DIR,
    env: { ...process.env, PHONE_NUMBER: phone, OWNER_NUMBER: phone, KINGMD_SESSION_DIR: dir },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const worker = { number: phone, child, state: 'starting', code: null, startedAt: Date.now(), lastOutput: '', waiters: [] };
  workers.set(phone, worker);
  writeState(phone, { state: 'starting', pid: child.pid, pairingCode: null });

  const consume = chunk => {
    const output = stripAnsi(chunk.toString());
    worker.lastOutput = (worker.lastOutput + output).slice(-16000);
    // Pairing code is printed by the existing Baileys-backed bot only after
    // sock.requestPairingCode() succeeds; never synthesize a code here.
    const extractedCode = pairBridge.extractPairingCode(worker.lastOutput);
    if (extractedCode && !worker.code) {
      worker.code = extractedCode;
      worker.codeAt = Date.now();
      worker.state = 'pairing';
      writeState(phone, { state: 'pairing', pairingCode: worker.code, codeIssuedAt: new Date().toISOString(), pid: child.pid });
      for (const resolve of worker.waiters.splice(0)) resolve(worker.code);
    }
    if (/KINGMD_EVENT:CONNECTED|connection\s+update:\s*open|connected\s+successfully|bot is now online/i.test(output)) {
      worker.state = 'online'; worker.code = null;
      writeState(phone, { state: 'online', pairingCode: null, pid: child.pid });
    }
  };
  child.stdout.on('data', consume);
  child.stderr.on('data', consume);
  child.on('error', err => {
    worker.state = 'error'; worker.error = err.message;
    writeState(phone, { state: 'error', error: err.message, pid: null });
    for (const resolve of worker.waiters.splice(0)) resolve(null);
  });
  child.on('exit', (code, signal) => {
    worker.state = code === 0 ? 'stopped' : 'offline';
    writeState(phone, { state: worker.state, exitCode: code, signal: signal || null, pid: null, pairingCode: null });
    for (const resolve of worker.waiters.splice(0)) resolve(null);
  });
  return worker;
}

function waitForCode(worker, timeoutMs = 45000) {
  if (worker.code) return Promise.resolve(worker.code);
  return new Promise(resolve => {
    let finished = false;
    const done = value => { if (finished) return; finished = true; clearTimeout(timer); resolve(value); };
    const timer = setTimeout(() => done(null), timeoutMs);
    worker.waiters.push(done);
  });
}

async function handle(req, res) {
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,x-pair-bridge-key,authorization', 'access-control-allow-methods': 'GET,POST,OPTIONS' }); return res.end(); }
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/' || url.pathname === '/api/health' || url.pathname === '/api/healthz') {
    return send(res, 200, { success: true, status: 'online', service: 'KING MD V4 bot server', activeSessions: activeWorkerCount() });
  }
  if (!authorized(req)) return send(res, 401, { success: false, error: 'Invalid pairing bridge key.' });

  if (req.method === 'POST' && url.pathname === '/api/pair') {
    let body; try { body = await parseBody(req); } catch (e) { return send(res, 400, { success: false, error: e.message }); }
    const phone = cleanPhone(body.phoneNumber || body.number);
    if (!validPhone(phone)) return send(res, 400, { success: false, error: 'Enter a valid international phone number using digits only.' });
    if (activeWorkerCount() >= MAX_BOTS && !workers.has(phone)) return send(res, 429, { success: false, error: `This server has reached its configured capacity (${MAX_BOTS} active bots). Try another KING MD server.` });
    const savedCreds = path.join(sessionDir(phone), 'creds.json');
    const current = workers.get(phone);
    if (!current && fs.existsSync(savedCreds)) {
      const recovered = startWorker(phone);
      return send(res, 409, { success: false, code: 'ALREADY_CONNECTED', state: 'connecting', message: 'This WhatsApp account already has saved authentication. Reconnecting it now.' });
    }
    if (current && current.state === 'online') return send(res, 409, { success: false, code: 'ALREADY_CONNECTED', state: 'online' });
    if (current && current.child && current.child.exitCode === null && current.code && Date.now() - (current.codeAt || 0) < 55000) {
      return send(res, 200, pairBridge.appCodePayload(current.code, Math.max(1000, 60000 - (Date.now() - current.codeAt))));
    }
    if (current && current.child && current.child.exitCode === null && current.code) {
      // A WhatsApp pairing code is short-lived. Restart only an unregistered
      // pending session to request a fresh genuine code; never erase a linked session.
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 2500);
        current.child.once('exit', () => { clearTimeout(timer); resolve(); });
        current.child.kill('SIGTERM');
      });
      let registered = false;
      try { registered = !!JSON.parse(fs.readFileSync(path.join(sessionDir(phone), 'creds.json'), 'utf8')).registered; } catch {}
      workers.delete(phone);
      if (!registered) { try { fs.rmSync(sessionDir(phone), { recursive: true, force: true }); } catch {} }
    }
    const worker = startWorker(phone);
    const code = await waitForCode(worker, 45000);
    if (!code) return send(res, 504, { success: false, error: worker.error || 'WhatsApp did not return a pairing code before timeout. Check server logs and try again.' });
    return send(res, 200, pairBridge.appCodePayload(code, 60000));
  }

  if (req.method === 'GET' && url.pathname === '/api/status') {
    const requested = String(url.searchParams.get('numbers') || '').split(',').map(cleanPhone).filter(validPhone);
    const numbers = requested.length ? requested : [...new Set([...workers.keys(), ...fs.readdirSync(SESSIONS_DIR).map(key => {
      try { return JSON.parse(fs.readFileSync(path.join(SESSIONS_DIR, key, 'state.json'), 'utf8')).number; } catch { return ''; }
    }).filter(validPhone)])];
    const botList = numbers.map(number => {
      const worker = workers.get(number); const saved = readState(number);
      const state = worker?.state || saved.state || 'offline';
      return { number, state, connected: state === 'online', pairingCode: worker?.code || saved.pairingCode || null };
    });
    const bots = Object.fromEntries(botList.map(bot => [bot.number, bot]));
    return send(res, 200, { success: true, bots, botList, status: botList.length ? botList[0].state : 'idle', activeSessions: activeWorkerCount() });
  }
  if (req.method === 'GET' && url.pathname === '/api/count') {
    const online = [...workers.values()].filter(w => w.state === 'online').length;
    const numbers = [...workers.keys()];
    return send(res, 200, { success: true, active: online, total: activeWorkerCount(), numbers, bots: Object.fromEntries(numbers.map(number => [number, { number, state: workers.get(number).state, connected: workers.get(number).state === 'online' }])), capacity: MAX_BOTS });
  }
  if (req.method === 'GET' && url.pathname === '/api/qr') return send(res, 501, { success: false, error: 'QR session creation is not enabled in this server build. Use the genuine 8-digit pairing-code flow.' });
  if (req.method === 'GET' && url.pathname === '/api/qr-status') return send(res, 501, { success: false, error: 'QR session status is not enabled in this server build.' });
  return send(res, 404, { success: false, error: 'API endpoint not found.' });
}

const server = http.createServer((req, res) => { handle(req, res).catch(err => { console.error('[KING MD API]', err); if (!res.headersSent) send(res, 500, { success: false, error: 'Internal server error.' }); }); });
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[KING MD] Pairing API listening on 0.0.0.0:${PORT}`);
  // Restore sessions after Render/Railway restarts when persistent storage is mounted.
  for (const key of fs.readdirSync(SESSIONS_DIR)) {
    const dir = path.join(SESSIONS_DIR, key);
    try {
      const state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
      const phone = cleanPhone(state.number);
      if (validPhone(phone) && fs.existsSync(path.join(dir, 'creds.json'))) {
        console.log(`[KING MD] Restoring saved WhatsApp session for +${phone}`);
        startWorker(phone);
      }
    } catch {}
  }
});
process.on('SIGTERM', () => { for (const worker of workers.values()) try { worker.child.kill('SIGTERM'); } catch {} server.close(() => process.exit(0)); });
process.on('SIGINT', () => { for (const worker of workers.values()) try { worker.child.kill('SIGTERM'); } catch {} server.close(() => process.exit(0)); });
