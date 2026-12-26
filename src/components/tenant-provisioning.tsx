'use client';
import { useEffect, useState } from 'react';
import { useQueryState } from '../lib/navigation';
import { SetupEditPage } from './setup-edit-page';
import { ActionButton } from './ui';
import { ArrowPathIcon, CheckBadgeIcon, CheckIcon } from '@heroicons/react/24/outline';
import { ManagerInvitations } from './manager-invitations';
import { TenantMongoUrl, type MongoUrlStatus } from './tenant-mongo-url';
import {
  ProvisioningChecklist,
  type ProvisioningStep,
} from './provisioning-checklist';
import { tenantPath, type Transport } from '../lib/api';
interface KeySetupStatus {
  available: boolean;
  editable: boolean;
  registered: boolean;
  revision: string | null;
  local: {
    strategy?: 'ENV_VARIABLES' | 'LOCAL_KEYVAULT';
    requiresRestart?: boolean;
    status: string;
    files: { kind: string; variable?: string; status: string }[];
  } | null;
  onboardingRevision?: number;
}
interface Guide {
  onboardingRevision: number;
  mongo?: MongoUrlStatus;
  keySetup?: KeySetupStatus;
  steps: ProvisioningStep[];
  references: { mongoUri: string; key: string };
  configuredReferences?: { mongoUri: string; key: string };
  operatorSteps: string[];
  verification: { verifiedAt: string; checks: Record<string, string> } | null;
  emailConfigured: boolean;
  verificationFresh?: boolean;
  environmentSnippet?: string;
  clerk: {
    issuer: string;
    origin: string;
    setupAudience: string;
    secretVariable?: string;
    claims: unknown;
  } | null;
  keys: { files: { kind: string; variable?: string; status: string }[] };
}
export function TenantProvisioning({
  environment,
  tenantId,
  request,
  dirty = false,
  onDirtyChange,
  onBusyChange,
}: {
  environment: string;
  tenantId: string;
  request: Transport;
  dirty?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [guide, setGuide] = useState<Guide | null>(null),
    [steps, setSteps] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  useEffect(() => { onBusyChange?.(busy); }, [busy, onBusyChange]);
  const [editing] = useQueryState<string>('setup', '');
  const path = tenantPath(environment, tenantId) + '/onboarding';
  function invalidateEvidence(steps: ProvisioningStep[], changed: string[]) {
    return steps.map((step) => changed.includes(step.id)
      ? { ...step, completion: undefined }
      : step.completion?.status === 'verified' && step.id !== 'claims'
        ? { ...step, completion: { status: 'configured' as const, detail: 'Konfiguration vorhanden; Verbindung nach der Änderung erneut prüfen.' } }
        : step);
  }
  async function refreshEvidence(minimumRevision: number) {
    try {
      const updated = (await request(path)) as Guide;
      if (updated.onboardingRevision >= minimumRevision) {
        setGuide(updated);
        setSteps(updated.operatorSteps);
      }
    } catch {
      setError('Gespeichert. Der aktuelle Setup-Status konnte nicht geladen werden; bitte neu laden.');
    }
  }
  useEffect(() => {
    let active = true;
    void request(path)
      .then((v) => {
        if (active) {
          const g = v as Guide;
          setGuide(g);
          setSteps(g.operatorSteps);
        }
      })
      .catch(() => {
        if (active)
          setError(
            'Vorbereitung nicht verfügbar. Plattform-Konfiguration und Setup-API prüfen.',
          );
      });
    return () => {
      active = false;
    };
  }, [path, request]);
  async function action(name: 'save' | 'verify') {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await request(path + '/' + name, {
        method: 'POST',
        body: JSON.stringify(
          name === 'save'
            ? { steps, expectedRevision: guide!.onboardingRevision }
            : {},
        ),
      });
      const g = (await request(path)) as Guide;
      setGuide(g);
      setSteps(g.operatorSteps);
      setMessage(
        name === 'save'
          ? 'Manueller Fortschritt gespeichert.'
          : 'Verbindungen geprüft.',
      );
    } catch {
      setError(
        name === 'verify'
          ? 'Prüfung fehlgeschlagen. Infrastruktur-Konfiguration prüfen.'
          : 'Speichern fehlgeschlagen. Fortschritt neu laden und erneut versuchen.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function configureKeys() {
    if (busy || !guide?.keySetup?.revision) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = (await request(path + '/configure-keys', {
        method: 'POST',
        body: JSON.stringify({ expectedRevision: guide.keySetup.revision }),
      })) as KeySetupStatus;
      setGuide((current) =>
        current
          ? {
              ...current,
              keySetup: result,
              steps: invalidateEvidence(current.steps, ['keys', 'custody']),
              keys: result.local ?? current.keys,
              mongo: current.mongo
                ? { ...current.mongo, revision: result.revision }
                : undefined,
              verification: null,
              onboardingRevision:
                result.onboardingRevision ?? current.onboardingRevision,
            }
          : current,
      );
      setMessage(
        'Schlüssel stimmen in beiden APIs überein. Zuordnung gespeichert.',
      );
      await refreshEvidence(result.onboardingRevision ?? guide.onboardingRevision);
    } catch {
      setError(
        'Schlüsselzuordnung fehlgeschlagen. Konfiguration prüfen und neu laden.',
      );
    } finally {
      setBusy(false);
    }
  }
  const selected = guide?.steps.find((step) => step.id === editing);
  const invitation = editing === 'invitation';
  const titles: Record<string, string> = { clerk: 'Clerk', claims: 'Session-Claims', mongodb: 'MongoDB', keys: 'Vereinsschlüssel', custody: 'Schlüsselzuordnung', email: 'Plattform-E-Mail' };
  const check = <ActionButton icon={ArrowPathIcon} label="Verbindungen prüfen" disabled={busy}
    title="Alle technischen Verbindungen prüfen" onClick={() => void action('verify')} />;
  if (guide && (selected || invitation)) {
    return <SetupEditPage environment={environment} tenantId={tenantId}
      title={invitation ? 'E-Mail-Einladung' : titles[editing] ?? selected!.title} busy={busy}
      actions={!invitation && check}
      onInput={() => onDirtyChange?.(true)}
      canLeave={() => {
        if (dirty && !window.confirm('Discard unsaved changes?')) return false;
        onDirtyChange?.(false);
        return true;
      }}>
      {error && <p role="alert">{error}</p>}
      {invitation && <ManagerInvitations environment={environment} tenantId={tenantId} request={request}
        available={Boolean(guide.clerk)} showHeading={false} onSaved={() => onDirtyChange?.(false)} onBusyChange={setBusy} />}
      {editing === 'mongodb' && <>
          <TenantMongoUrl
            key={environment + '/' + tenantId}
            status={
              guide.mongo
                ? { ...guide.mongo, editable: guide.mongo.editable && !busy }
                : undefined
            }
            reveal={(signal) => request(path + '/mongo-url/reveal', {
              method: 'POST', signal,
              body: JSON.stringify({ expectedRevision: guide.mongo?.revision }),
            }) as Promise<{ value: string }>}
            save={async (uri, expectedRevision) => {
              setBusy(true);
              try {
                const result = (await request(path + '/mongo-url', {
                  method: 'POST',
                  body: JSON.stringify({ uri, expectedRevision }),
                })) as MongoUrlStatus;
                setGuide((current) =>
                  current
                    ? {
                        ...current,
                        mongo: result,
                        steps: invalidateEvidence(current.steps, ['mongodb']),
                        keySetup: current.keySetup
                          ? { ...current.keySetup, revision: result.revision }
                          : undefined,
                        verification: null,
                        onboardingRevision:
                          result.onboardingRevision ??
                          current.onboardingRevision,
                      }
                    : current,
                );
                await refreshEvidence(result.onboardingRevision ?? guide.onboardingRevision);
                onDirtyChange?.(false);
                return result;
              } finally {
                setBusy(false);
              }
            }}
          />
      </>}
      {['clerk', 'claims'].includes(editing) && (guide.clerk ? <>
        <dl className="setup-values">
          <dt>Issuer</dt><dd><code>{guide.clerk.issuer}</code></dd>
          <dt>APP-Origin</dt><dd><code>{guide.clerk.origin}</code></dd>
          <dt>Secret-Variable</dt><dd><code>{guide.clerk.secretVariable ?? 'Nicht eingerichtet'}</code></dd>
        </dl>
        {editing === 'claims' && guide.clerk.claims != null && <>
          <p>In Clerk eintragen, danach neu anmelden.</p>
          <pre tabIndex={0} aria-label="Clerk Session-Claims">{JSON.stringify(guide.clerk.claims, null, 2)}</pre>
        </>}
      </> : <p>Clerk-Einladungsbindung fehlt.</p>)}
      {['keys', 'custody'].includes(editing) && <>
        <p>{guide.keySetup?.registered ? 'Schlüsselzuordnung registriert.' : 'Noch nicht zugeordnet.'}</p>
        <table className="setup-table"><thead><tr><th>Schlüssel</th><th>Variable</th><th>Status</th></tr></thead>
          <tbody>{(guide.keySetup?.local?.files ?? guide.keys.files).map((file) => <tr key={file.kind}>
            <th scope="row">{file.kind}</th><td><code>{file.variable ?? 'Nicht zugeordnet'}</code></td><td>{file.status}</td>
          </tr>)}</tbody>
        </table>
        {guide.keySetup?.available && !guide.keySetup.editable ? <p>Zuordnung nach der ersten Einladung gesperrt.</p>
          : !guide.keySetup?.available ? <p>Schlüsseladapter nicht verfügbar.</p> : null}
        <div className="form-actions"><ActionButton icon={CheckIcon} variant="primary" label="Schlüssel konfigurieren"
          disabled={busy || !guide.keySetup?.available || !guide.keySetup.editable || !guide.keySetup.revision || guide.keySetup.registered || guide.keySetup.local?.status !== 'connected'}
          onClick={() => void configureKeys()} /></div>
      </>}
      {editing === 'email' && <p>{guide.emailConfigured ? 'Plattform-E-Mail konfiguriert.' : 'Plattform-E-Mail noch nicht konfiguriert.'}</p>}
      {selected && <details className="setup-technical"><summary>Anleitung & technische Details</summary>
        <p>{selected.description ?? selected.instructions}</p>
        {Boolean(selected.actions?.length) && <ul>{selected.actions!.map((item, index) => <li key={index}>{item}</li>)}</ul>}
        {selected.completion && <p>{selected.completion.detail}</p>}
        {['mongodb', 'keys', 'custody'].includes(editing) && <dl className="setup-values">
          <dt>MongoDB-Referenz</dt><dd><code>{guide.configuredReferences?.mongoUri ?? guide.references.mongoUri}</code></dd>
          <dt>Schlüsselreferenz</dt><dd><code>{guide.configuredReferences?.key ?? guide.references.key}</code></dd>
        </dl>}
        {['keys', 'custody'].includes(editing) && (guide.keySetup?.local?.strategy === 'LOCAL_KEYVAULT'
          ? <p>Schlüssel im lokalen Key Vault verwalten. Änderungen benötigen einen API-Neustart.</p>
          : <pre tabIndex={0} aria-label="Serverseitige Secret-Variablen">{guide.environmentSnippet}</pre>)}
      </details>}
      {message && <p role="status">{message}</p>}
    </SetupEditPage>;
  }
  return <section className="settings-group" aria-labelledby="provisioning-title">
    <h2 id="provisioning-title">Tenant-Setup</h2>
    {error && <p role="alert">{error}</p>}
    {!guide ? <p role="status">Wird geladen…</p> : <>
      <ProvisioningChecklist steps={guide.steps} checked={steps} disabled={busy} onChange={setSteps}
        extraRows={<ManagerInvitations environment={environment} tenantId={tenantId} request={request} checklistRow disabled={busy} available={Boolean(guide.clerk)} />}
        renderCheck={(step) => ['clerk', 'mongodb', 'keys', 'custody', 'email'].includes(step.id) ?
          <ActionButton compact icon={ArrowPathIcon} label={`${step.title}: Prüfen`} disabled={busy}
            title="Alle technischen Verbindungen prüfen" onClick={() => void action('verify')} /> : null} />
      <p className="field-hint">Vorhanden = konfiguriert · Geprüft = bestätigt · Häkchen = Arbeitsstand</p>
      <p role="status">{guide.verification ? (guide.verificationFresh ? 'Verbindungen bestätigt.' : 'Frühere Prüfung; erneut prüfen.') : 'Noch nicht serverseitig bestätigt.'}</p>
      <div className="form-actions">
        <ActionButton icon={CheckIcon} label="Fortschritt speichern" disabled={busy} onClick={() => void action('save')} />
        <ActionButton icon={CheckBadgeIcon} variant="primary" label="Verbindungen prüfen" disabled={busy} onClick={() => void action('verify')} />
      </div>
      {message && <p role="status">{message}</p>}
    </>}
  </section>;
}
