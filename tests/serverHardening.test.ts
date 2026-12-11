/// <reference types="node" />
// Server basics: client IP, token compare, delete-account gate. Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleDeleteAccount } from '../src/server/account';
import { clientIp, sameToken } from '../src/server/http';
import { API_TOKEN_HEADER } from '../src/shared/api';

const req = (headers: Record<string, string>) => new Request('http://localhost/x', { headers });

test('clientIp: cf-connecting-ip, then x-real-ip, then the first x-forwarded-for', () => {
  assert.equal(clientIp(req({ 'cf-connecting-ip': '1.1.1.1', 'x-real-ip': '2.2.2.2' })), '1.1.1.1');
  assert.equal(clientIp(req({ 'x-forwarded-for': '3.3.3.3, 4.4.4.4' })), '3.3.3.3');
  assert.equal(clientIp(req({})), 'unknown');
});

test('sameToken: equal strings only, never empty', () => {
  assert.equal(sameToken('abc', 'abc'), true);
  assert.equal(sameToken('abc', 'abd'), false);
  assert.equal(sameToken('', ''), false);
});

test('delete-account: POST only, needs config, app token and a session', async () => {
  const env = { APP_API_TOKEN: 'tok', SUPABASE_URL: 'https://example.invalid', SUPABASE_SECRET_KEY: 'x' };
  const post = (headers: Record<string, string>) => new Request('http://localhost/api/delete-account', { method: 'POST', headers, body: '{}' });
  assert.equal((await handleDeleteAccount(new Request('http://localhost/api/delete-account'), env)).status, 400);
  assert.equal((await handleDeleteAccount(post({ [API_TOKEN_HEADER]: 'tok' }), {})).status, 500);
  assert.equal((await handleDeleteAccount(post({ [API_TOKEN_HEADER]: 'wrong' }), env)).status, 401);
  assert.equal((await handleDeleteAccount(post({ [API_TOKEN_HEADER]: 'tok' }), env)).status, 401); // no session
});
