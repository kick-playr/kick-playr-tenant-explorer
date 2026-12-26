import './dom.ts';
import React from 'react';
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SavedSecret } from '../src/components/saved-secret.tsx';
import { TenantMongoUrl } from '../src/components/tenant-mongo-url.tsx';
afterEach(cleanup);

test('saved values load only on Show, are removed on Hide, and are fetched afresh on the next Show', async () => {
  let calls = 0;
  render(<SavedSecret label="Saved credential" load={async () => { calls++; return { value: 'SECRET_CANARY' }; }} />);
  assert.equal(calls, 0);
  assert.equal(screen.queryByDisplayValue('SECRET_CANARY'), null);
  fireEvent.click(screen.getByRole('button', { name: 'Show saved value' }));
  assert.equal((await screen.findByLabelText('Saved credential') as HTMLTextAreaElement).readOnly, true);
  assert.ok(screen.getByDisplayValue('SECRET_CANARY'));
  fireEvent.click(screen.getByRole('button', { name: 'Hide saved value' }));
  assert.equal(screen.queryByDisplayValue('SECRET_CANARY'), null);
  fireEvent.click(screen.getByRole('button', { name: 'Show saved value' }));
  await screen.findByDisplayValue('SECRET_CANARY');
  assert.equal(calls, 2);
  assert.ok(!window.location.href.includes('SECRET_CANARY'));
});

test('hiding during readback aborts the request and ignores its late secret response', async () => {
  let resolve!: (value: { value: string }) => void;
  let signal!: AbortSignal;
  render(<SavedSecret label="Saved credential" load={async (input) => { signal = input; return new Promise(done => { resolve = done; }); }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Show saved value' }));
  fireEvent.click(screen.getByRole('button', { name: 'Hide saved value' }));
  assert.equal(signal.aborted, true);
  await act(async () => resolve({ value: 'LATE_SECRET_CANARY' }));
  assert.equal(screen.queryByDisplayValue('LATE_SECRET_CANARY'), null);
});

test('a readback failure never displays secret-bearing provider errors', async () => {
  render(<SavedSecret label="Saved credential" load={async () => { throw Error('PRIVATE_PROVIDER_SECRET'); }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Show saved value' }));
  await screen.findByRole('alert');
  assert.ok(!document.body.textContent?.includes('PRIVATE_PROVIDER_SECRET'));
  assert.ok(screen.getByRole('button', { name: 'Show saved value' }));
});

test('MongoDB saved readback is distinct from replacement and remains available after setup becomes read-only', async () => {
  let calls = 0;
  render(<TenantMongoUrl status={{ configured: true, editable: false, available: true, revision: 'a'.repeat(64), source: 'runtime', requiresReload: false }}
    save={async () => { throw Error('must not save'); }} reveal={async () => { calls++; return { value: 'mongodb://u:SECRET@cluster.invalid/demo' }; }} />);
  assert.equal(calls, 0);
  assert.equal((screen.getByLabelText('MongoDB-URL') as HTMLInputElement).value, '');
  fireEvent.click(screen.getByRole('button', { name: 'Show saved value' }));
  await screen.findByDisplayValue('mongodb://u:SECRET@cluster.invalid/demo');
  assert.equal((screen.getByLabelText('MongoDB-URL') as HTMLInputElement).value, '');
  assert.equal((screen.getByLabelText('MongoDB-URL') as HTMLInputElement).disabled, true);
});
