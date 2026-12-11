/// <reference types="node" />
// Sign in with Apple client secret (ES256 JWT built with crypto.subtle). Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appleClientSecret, appleConfig } from '../src/server/account';

const b64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

test('client secret: ES256 JWT that verifies with the key, from a PEM with literal \\n', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\\n${btoa(String.fromCharCode(...der)).replace(/(.{64})/g, '$1\\n')}\\n-----END PRIVATE KEY-----`;
  const cfg = appleConfig({ APPLE_SIGNIN_KEY: pem, APPLE_KEY_ID: 'KID123', APPLE_TEAM_ID: 'TEAM1', APPLE_CLIENT_ID: 'com.example.app' });
  assert.ok(cfg);
  const now = Date.parse('2026-12-08T12:00:00Z');
  const jwt = await appleClientSecret(cfg, now);
  const [h, c, s] = jwt.split('.');
  assert.deepEqual(JSON.parse(new TextDecoder().decode(b64u(h))), { alg: 'ES256', kid: 'KID123' });
  const claims = JSON.parse(new TextDecoder().decode(b64u(c)));
  assert.deepEqual(claims, { iss: 'TEAM1', iat: now / 1000, exp: now / 1000 + 300, aud: 'https://appleid.apple.com', sub: 'com.example.app' });
  assert.equal(b64u(s).length, 64); // raw r||s
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, b64u(s), new TextEncoder().encode(`${h}.${c}`)));
});

test('apple config needs all four values', () => {
  assert.equal(appleConfig({ APPLE_SIGNIN_KEY: 'x', APPLE_KEY_ID: 'k', APPLE_TEAM_ID: 't' }), null);
});
