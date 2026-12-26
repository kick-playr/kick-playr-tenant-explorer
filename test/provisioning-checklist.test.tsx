import './dom.ts';
import React from 'react';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';
import { ProvisioningChecklist } from '../src/components/provisioning-checklist.tsx';
test('checklist keeps status controls accessible and navigates to an edit page without inline content', () => {
  const changes: string[][] = [];
  try {
    const view = render(
      <ProvisioningChecklist
        steps={[
          {
            id: 'clerk',
            title: 'Clerk-Anwendung erstellen',
            instructions: 'Legacy text',
            description: 'Anmeldung für diesen Verein vorbereiten.',
            actions: [
              'Anwendung im Clerk-Dashboard erstellen.',
              'APP-Origin und Weiterleitungen eintragen.',
            ],
          },
        ]}
        checked={[]}
        disabled={false}
        onChange={(value) => changes.push(value)}
      />,
    );
    assert.ok(screen.getByRole('table', { name: 'Vorbereitungs-Checkliste' }));
    assert.equal(screen.queryByText('Anmeldung für diesen Verein vorbereiten.'), null);
    fireEvent.click(screen.getByRole('button', { name: 'Clerk-Anwendung erstellen: Bearbeiten' }));
    assert.equal(new URLSearchParams(window.location.search).get('setup'), 'clerk');
    assert.equal(screen.queryByText('Anmeldung für diesen Verein vorbereiten.'), null);
    const checkbox = screen.getByRole('checkbox', {
      name: 'Clerk-Anwendung erstellen: manuell erledigt',
    });
    fireEvent.click(checkbox);
    assert.deepEqual(changes, [['clerk']]);
    view.rerender(
      <ProvisioningChecklist
        steps={[
          {
            id: 'clerk',
            title: 'Clerk-Anwendung erstellen',
            instructions: 'Legacy text',
          },
        ]}
        checked={['clerk']}
        disabled={true}
        onChange={(value) => changes.push(value)}
      />,
    );
    assert.ok((screen.getByRole('checkbox') as HTMLInputElement).checked);
    assert.ok((screen.getByRole('checkbox') as HTMLInputElement).disabled);
    assert.equal(screen.queryByText('Legacy text'), null);
  } finally {
    cleanup();
  }
});

test('existing server-confirmed settings are checked and distinguished from operator acknowledgements', () => {
  const changes: string[][] = [];
  try {
    render(<ProvisioningChecklist steps={[
      { id: 'mongodb', title: 'MongoDB bereitstellen', instructions: 'Connect', completion: { status: 'configured', detail: 'Runtime-Zuordnung vorhanden; Verbindung noch nicht geprüft.' } },
      { id: 'keys', title: 'Schlüssel installieren', instructions: 'Install', completion: { status: 'verified', detail: 'Beide APIs geprüft.' } },
      { id: 'claims', title: 'Claims konfigurieren', instructions: 'Login' },
    ]} checked={[]} disabled={false} onChange={v => changes.push(v)} />);
    for (const name of ['MongoDB bereitstellen: bereits konfiguriert', 'Schlüssel installieren: serverseitig geprüft']) {
      const checkbox = screen.getByRole('checkbox', {name}) as HTMLInputElement;
      assert.equal(checkbox.checked, true);
      assert.equal(checkbox.disabled, true);
    }
    assert.ok(screen.getByText('Vorhanden'));
    assert.ok(screen.getByText('Geprüft'));
    fireEvent.click(screen.getByRole('button', { name: 'Schlüssel installieren: Bearbeiten' }));
    assert.equal(new URLSearchParams(window.location.search).get('setup'), 'keys');
    assert.equal(screen.queryByText('Beide APIs geprüft.'), null);
    fireEvent.click(screen.getByRole('checkbox', {name: 'Claims konfigurieren: manuell erledigt'}));
    assert.deepEqual(changes, [['claims']]);
  } finally { cleanup(); }
});
