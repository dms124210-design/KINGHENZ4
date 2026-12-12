'use strict';
/**
 * KING MD V4 pairing bridge contract.
 * Extracts only the genuine 8-character WhatsApp pairing code emitted by
 * Baileys. No session ID, auth path, credential, or worker identifier is
 * exposed to the app.
 */
const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{8}$/;

function extractPairingCode(output) {
  const text = String(output || '').replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '');
  const machine = text.match(/KINGMD_PAIRING_CODE:([0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4})/i);
  const display = text.match(/Code\s*:\s*([0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4})/i);
  const raw = (machine || display || [])[1] || '';
  const compact = raw.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  return CODE_RE.test(compact) ? compact.slice(0, 4) + '-' + compact.slice(4) : null;
}

function appCodePayload(code, expiresInMs = 60000) {
  const compact = String(code || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (!CODE_RE.test(compact)) throw new Error('Invalid WhatsApp pairing code');
  const formatted = compact.slice(0, 4) + '-' + compact.slice(4);
  return { success: true, pairingCode: formatted, code: formatted, state: 'pairing', expiresInMs };
}

module.exports = { extractPairingCode, appCodePayload, CODE_RE };
