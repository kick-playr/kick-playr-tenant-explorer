import './dom.ts';
import React from 'react';
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { navigateQuery, useNavigationGuard, useQueryState } from '../src/lib/navigation.ts';
import { Explorer } from '../src/components/explorer.tsx';
import { ClubExplorer } from '../src/components/club-explorer.tsx';
import type { Tenant } from '../src/lib/types.ts';
afterEach(cleanup);
function Pages({ dirty = false }: { dirty?: boolean }) {
  const [page, setPage] = useQueryState<string>('tab', 'Overview', ['Overview', 'Setup', 'Audit']);
  useNavigationGuard(false, dirty, () => {});
  return <><output>{page}</output><button onClick={() => setPage('Setup')}>Setup page</button><button onClick={() => setPage('Audit')}>Audit page</button></>;
}

test('deep links initialize sections; Back and Forward restore them without reloading', async () => {
  window.history.replaceState(null, '', '/?tenant=demo&environment=development&tab=Setup');
  render(<Pages />);
  assert.ok(screen.getByText('Setup', { selector: 'output' }));
  fireEvent.click(screen.getByRole('button', { name: 'Audit page' }));
  assert.equal(new URLSearchParams(window.location.search).get('tenant'), 'demo');
  assert.ok(screen.getByText('Audit', { selector: 'output' }));
  await act(async () => { window.history.back(); });
  await waitFor(() => assert.ok(screen.getByText('Setup', { selector: 'output' })));
  await act(async () => { window.history.forward(); });
  await waitFor(() => assert.ok(screen.getByText('Audit', { selector: 'output' })));
});

test('cancelled Back retains the URL and draft; confirmed Back restores the previous page', async () => {
  const view = render(<Pages />);
  fireEvent.click(screen.getByRole('button', { name: 'Setup page' }));
  fireEvent.click(screen.getByRole('button', { name: 'Audit page' }));
  view.rerender(<Pages dirty />);
  const previousConfirm = window.confirm;
  let prompted = false;
  window.confirm = () => { prompted = true; return false; };
  try {
    await act(async () => { window.history.back(); });
    await waitFor(() => { assert.ok(prompted); assert.equal(new URLSearchParams(window.location.search).get('tab'), 'Audit'); });
    assert.ok(screen.getByText('Audit', { selector: 'output' }));
    window.confirm = () => true;
    await act(async () => { window.history.back(); });
    await waitFor(() => assert.ok(screen.getByText('Setup', { selector: 'output' })));
  } finally { window.confirm = previousConfirm; }
});

test('invalid section falls back and updating navigation preserves unrelated query parameters', () => {
  window.history.replaceState(null, '', '/?tab=unknown&view=club');
  render(<Pages />);
  assert.ok(screen.getByText('Overview', { selector: 'output' }));
  act(() => navigateQuery({ tab: 'Setup', setup: 'mongodb' }));
  assert.equal(new URLSearchParams(window.location.search).get('view'), 'club');
  assert.ok(screen.getByText('Setup', { selector: 'output' }));
});

test('a tenant deep link loads details directly without requiring a directory selection', async () => {
  window.history.replaceState(null, '', '/?tenant=demo&environment=development&tab=Audit');
  const tenant: Tenant = { id: 'demo', environment: 'development', hostname: 'demo.localhost', aliases: [], public: { name: 'Demo Club', locale: 'de-CH' }, status: 'provisioning', configRevision: 1, authorityRevision: 1, identityRealm: 'https://demo.example', secretReferences: { mongoUri: 'local:mongo', key: 'local:key' }, configuration: {}, users: [], integrations: [], credentials: [] };
  const calls: string[] = [];
  render(<Explorer request={async (path) => {
    calls.push(path);
    if (path.endsWith('/audit')) return [];
    if (path.startsWith('tenants?')) return { items: [], total: 0, page: 1, pageSize: 20 };
    return tenant;
  }} />);
  await screen.findByRole('heading', { name: 'Audit history' });
  assert.ok(calls.includes('tenants/development/demo'));
  assert.ok(screen.getByRole('tab', { name: 'Audit', selected: true }));
});

test('club links restore the requested settings subsection and browser Back restores the preceding section', async () => {
  window.history.replaceState(null, '', '/?view=club&club=demo&environment=development&section=settings&settings=appearance');
  render(<ClubExplorer clubs={[{ id: 'demo', environment: 'development', public: { name: 'Demo', locale: 'de-CH' } }]} request={async (path) => path.endsWith('/branding') ? { branding: null } : { hash: 'one', currentSaison: '26.1', nextSaison: '26.2', billingSaison: '26.1' }} />);
  await screen.findByRole('button', { name: 'Appearance', pressed: true });
  fireEvent.click(screen.getByRole('button', { name: 'Billing' }));
  assert.equal(new URLSearchParams(window.location.search).get('settings'), 'billing');
  await act(async () => { window.history.back(); });
  await waitFor(() => assert.ok(screen.getByRole('button', { name: 'Appearance', pressed: true })));
});
