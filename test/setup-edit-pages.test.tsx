import './dom.ts';
import React from 'react';
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TenantProvisioning } from '../src/components/tenant-provisioning.tsx';
import { Explorer } from '../src/components/explorer.tsx';
import type { Tenant } from '../src/lib/types.ts';
afterEach(cleanup);
const guide = {
  onboardingRevision: 1, operatorSteps: [], verification: null, emailConfigured: false,
  steps: [{ id: 'mongodb', title: 'MongoDB bereitstellen', instructions: 'Long technical instructions' }],
  references: { mongoUri: 'workflow-local:demo:mongo', key: 'workflow-local:demo:key' },
  mongo: { configured: true, editable: true, available: true, revision: 'a'.repeat(64), source: 'runtime', requiresReload: false },
  clerk: null, keys: { files: [] },
};
const request = async (path: string) => path.endsWith('/invitations') ? [] : guide;

test('edit opens a dedicated page with breadcrumbs; Back restores the checklist and Forward restores the editor', async () => {
  render(<TenantProvisioning environment="development" tenantId="demo" request={request} />);
  fireEvent.click(await screen.findByRole('button', { name: 'MongoDB bereitstellen: Bearbeiten' }));
  const breadcrumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
  assert.deepEqual(within(breadcrumbs).getAllByRole('link').map((link) => link.textContent), ['Tenants', 'demo', 'Setup']);
  assert.ok(screen.getByRole('heading', { name: 'MongoDB' }));
  assert.equal(screen.queryByRole('table', { name: 'Vorbereitungs-Checkliste' }), null);
  assert.equal(new URLSearchParams(window.location.search).get('setup'), 'mongodb');
  await act(async () => { window.history.back(); });
  await screen.findByRole('table', { name: 'Vorbereitungs-Checkliste' });
  await act(async () => { window.history.forward(); });
  await screen.findByLabelText('MongoDB-URL');
  fireEvent.click(screen.getByRole('link', { name: 'Setup' }));
  assert.ok(screen.getByRole('table', { name: 'Vorbereitungs-Checkliste' }));
});

test('invitation deep link opens its own page and the Setup breadcrumb returns to the list', async () => {
  window.history.replaceState(null, '', '/?tenant=demo&environment=development&tab=Setup&setup=invitation');
  render(<TenantProvisioning environment="development" tenantId="demo" request={request} />);
  await screen.findByRole('heading', { name: 'E-Mail-Einladung' });
  assert.ok(screen.getByRole('navigation', { name: 'Breadcrumb' }));
  assert.equal(screen.queryByRole('table', { name: 'Vorbereitungs-Checkliste' }), null);
  assert.ok(screen.getByLabelText('E-Mail-Adresse'));
  fireEvent.click(screen.getByRole('link', { name: 'Setup' }));
  await screen.findByRole('table', { name: 'Vorbereitungs-Checkliste' });
  assert.equal(screen.queryByLabelText('E-Mail-Adresse'), null);
});

test('edit pages stay inside the tenant detail area and protect unsaved replacements', async () => {
  window.history.replaceState(null, '', '/?tenant=demo&environment=development&tab=Setup&setup=mongodb');
  const tenant: Tenant = { id: 'demo', environment: 'development', hostname: 'demo.localhost', aliases: [], status: 'provisioning', configRevision: 1, authorityRevision: 1, public: { name: 'Demo', locale: 'de-CH' }, identityRealm: 'https://demo.example', secretReferences: guide.references, credentials: [], integrations: [], users: [], configuration: {} };
  render(<Explorer request={async (path) => path.endsWith('/onboarding') ? guide : path.startsWith('tenants?') ? { items: [tenant], total: 1, page: 1, pageSize: 20 } : tenant} />);
  await screen.findByLabelText('MongoDB-URL');
  assert.ok(screen.getByRole('region', { name: 'Tenant directory' }));
  assert.ok(screen.getByRole('tablist', { name: 'Tenant management' }));
  const details = screen.getByRole('region', { name: 'Demo details' });
  assert.ok(within(details).getByRole('navigation', { name: 'Breadcrumb' }));
  assert.ok(within(details).getByLabelText('MongoDB-URL'));
  assert.ok(within(details).getByRole('heading', { name: 'Demo' }));
  assert.ok(screen.getByRole('tab', { name: 'Setup', selected: true }));
  fireEvent.input(screen.getByLabelText('MongoDB-URL'), { target: { value: 'mongodb://PRIVATE_DRAFT' } });
  const originalConfirm = window.confirm;
  window.confirm = () => false;
  try {
    fireEvent.click(screen.getByRole('link', { name: 'Setup' }));
    assert.equal((screen.getByLabelText('MongoDB-URL') as HTMLInputElement).value, 'mongodb://PRIVATE_DRAFT');
    window.confirm = () => true;
    fireEvent.click(screen.getByRole('link', { name: 'Setup' }));
    await waitFor(() => assert.ok(screen.getByRole('table', { name: 'Vorbereitungs-Checkliste' })));
    assert.equal(screen.queryByLabelText('MongoDB-URL'), null);
  } finally { window.confirm = originalConfirm; }
});
