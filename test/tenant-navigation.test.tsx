import './dom.ts';
import React from 'react';
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { TenantEditor } from '../src/components/tenant-editor.tsx';
import type { Tenant } from '../src/lib/types.ts';
afterEach(cleanup);
const tenant: Tenant = {
  id: 'club', environment: 'development', hostname: 'club.localhost:4311', aliases: [],
  public: { name: 'Club', locale: 'de-CH' }, status: 'provisioning', configRevision: 1,
  authorityRevision: 1, identityRealm: 'https://club.example', secretReferences: { mongoUri: 'local:mongo', key: 'local:key' },
  configuration: {}, users: [], integrations: [], credentials: [],
};
function editor(staticVault = false) {
  render(<TenantEditor tenant={tenant} staticVault={staticVault} request={async () => ({})} onUpdated={() => {}} onBusyChange={() => {}} dirty={false} setDirty={() => {}} onReload={() => {}} />);
}
test('primary navigation focuses on bootstrap and hides maintenance until Advanced is selected', () => {
  editor();
  assert.deepEqual(within(screen.getByRole('tablist', { name: 'Tenant management' })).getAllByRole('tab').map((tab) => tab.textContent), ['Overview', 'Setup', 'Audit', 'Advanced']);
  assert.equal(screen.queryByRole('tab', { name: 'Domains' }), null);
  fireEvent.click(screen.getByRole('tab', { name: 'Advanced' }));
  const maintenance = screen.getByRole('tablist', { name: 'Technical maintenance' });
  assert.ok(within(maintenance).getByRole('tab', { name: 'Domains', selected: true }));
  assert.equal(within(maintenance).queryByRole('tab', { name: 'Static secrets' }), null);
  fireEvent.click(screen.getByRole('tab', { name: 'Configuration' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Overview' }));
  fireEvent.click(screen.getByRole('tab', { name: 'Advanced' }));
  assert.ok(screen.getByRole('tab', { name: 'Configuration', selected: true }));
});
test('maintenance keyboard navigation skips unavailable static secrets and supports Home and End', () => {
  editor();
  fireEvent.click(screen.getByRole('tab', { name: 'Advanced' }));
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Credentials' }), { key: 'ArrowRight' });
  assert.equal(document.activeElement, screen.getByRole('tab', { name: 'Users' }));
  fireEvent.keyDown(document.activeElement!, { key: 'Home' });
  assert.equal(document.activeElement, screen.getByRole('tab', { name: 'Domains' }));
  fireEvent.keyDown(document.activeElement!, { key: 'End' });
  assert.equal(document.activeElement, screen.getByRole('tab', { name: 'Users' }));
});
test('static secrets remain available only inside Advanced when a vault is configured', () => {
  editor(true);
  assert.equal(screen.queryByRole('tab', { name: 'Static secrets' }), null);
  fireEvent.click(screen.getByRole('tab', { name: 'Advanced' }));
  assert.ok(screen.getByRole('tab', { name: 'Static secrets' }));
});
