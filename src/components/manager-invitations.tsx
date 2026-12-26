'use client';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { type Transport, tenantPath } from '../lib/api';
import { useQueryState } from '../lib/navigation';
import { ErrorText, ActionButton } from './ui';
import { ArrowPathIcon, PencilSquareIcon, XMarkIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
interface Invitation {
  id: string;
  recipient: { kind: string; email?: string; subject?: string };
  state: string;
  expiresAt: string;
  delivery: { status: string; attempts: number };
  bootstrap: boolean;
  membershipState?: string;
}
export function ManagerInvitations({
  environment,
  tenantId,
  request,
  checklistRow = false,
  disabled = false,
  available = true,
}: {
  environment: string;
  tenantId: string;
  request: Transport;
  checklistRow?: boolean;
  disabled?: boolean;
  available?: boolean;
}) {
  const editorId = useId();
  const [setup, setSetup] = useQueryState<string>('setup', '');
  const expanded = checklistRow && setup === 'invitation';
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Invitation[]>([]),
    [mode, setMode] = useState('email'),
    [recipient, setRecipient] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(),
    [message, setMessage] = useState('');
  const path = `${tenantPath(environment, tenantId)}/invitations`;
  useEffect(() => {
    if (!available) return;
    const c = new AbortController();
    request(path, { signal: c.signal })
      .then((x) => {
        if (!c.signal.aborted) { setItems(x as Invitation[]); setLoaded(true); }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e);
      });
    return () => c.abort();
  }, [path, request, available]);
  async function action(
    id: string,
    kind: 'resend' | 'revoke' | 'deliver' | 'revoke-access',
  ) {
    if (
      ['revoke', 'revoke-access'].includes(kind) &&
      !window.confirm(
        kind === 'revoke-access' && items.find((i) => i.id === id)?.bootstrap
          ? 'Eigentümerzugang widerrufen? Die Einrichtung bleibt gesperrt. Eigentümerwechsel oder Wiederherstellung erfordern einen separat freigegebenen Prozess.'
          : 'Einladung/Zugang widerrufen?',
      )
    )
      return;
    setBusy(true);
    setError(undefined);
    setMessage('');
    try {
      await request(`${path}/${encodeURIComponent(id)}/${kind}`, {
        method: 'POST',
        body: '{}',
      });
      if (kind === 'resend')
        await request(`${path}/${encodeURIComponent(id)}/deliver`, {
          method: 'POST',
          body: '{}',
        });
      setItems((await request(path)) as Invitation[]);
      setMessage(
        ['revoke', 'revoke-access'].includes(kind)
          ? 'Einladung widerrufen.'
          : 'Versandstatus aktualisiert.',
      );
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      !window.confirm(
        `Vereinsmanager zu ${tenantId} einladen: ${recipient}? Gültig für sieben Tage.`,
      )
    )
      return;
    setBusy(true);
    setError(undefined);
    setMessage('');
    try {
      const i = (await request(path, {
        method: 'POST',
        body: JSON.stringify(
          mode === 'email'
            ? { kind: 'email', email: recipient }
            : { kind: 'subject', subject: recipient },
        ),
      })) as Invitation;
      await request(`${path}/${i.id}/deliver`, { method: 'POST', body: '{}' });
      setItems((await request(path)) as Invitation[]);
      setRecipient('');
      setMessage('Einladung gespeichert. Bitte Versandstatus prüfen.');
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const editor = (
    <section aria-label="Manager-Einladungen">
      {!checklistRow && <h2>Manager einladen</h2>}
      <p>Vereinsmanager per E-Mail einladen. Link gültig für sieben Tage.</p>
      {!available && <p role="status">Zuerst die Clerk-Einladungsbindung konfigurieren.</p>}
      <form className="invitation-form" onSubmit={submit}>
        <fieldset disabled={busy || disabled || !available}>
          <label>
            Empfängerart{' '}
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="email">E-Mail</option>
              <option value="subject">Clerk-Benutzer-ID</option>
            </select>
          </label>
          <label>
            {mode === 'email' ? 'E-Mail-Adresse' : 'Exakte Clerk-Benutzer-ID'}{' '}
            <input
              required
              type={mode === 'email' ? 'email' : 'text'}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              maxLength={254}
            />
          </label>
          <ActionButton type="submit" icon={PaperAirplaneIcon} variant="primary" label="Einladung senden" disabled={busy || disabled || !available} />
        </fieldset>
      </form>
      {error ? <ErrorText error={error} /> : null}
      <p role="status">{busy ? 'Wird verarbeitet…' : message}</p>
      <h3>Einladungen</h3>
      {items.length === 0 ? (
        <p>Keine Einladungen vorhanden.</p>
      ) : (
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <strong>{i.recipient.email ?? i.recipient.subject}</strong> ·{' '}
              {i.state} · Versand: {i.delivery.status}
              <br />
              Gültig bis {new Date(i.expiresAt).toLocaleString('de-CH')}{' '}
              {i.bootstrap
                ? '· Verein einrichten'
                : '· Als Vereinsmanager beitreten'}
              <div>
                {i.state === 'accepted' && i.membershipState !== 'revoked' && (
                  <button
                    disabled={busy || disabled || !available}
                    onClick={() => void action(i.id, 'revoke-access')}
                  >
                    Zugang widerrufen
                  </button>
                )}
                {['pending', 'expired'].includes(i.state) && (
                  <>
                    <button
                      disabled={busy || disabled || !available}
                      onClick={() => void action(i.id, 'resend')}
                    >
                      Neu senden (alter Link wird ungültig)
                    </button>
                    <button
                      disabled={busy || disabled || !available}
                      onClick={() => void action(i.id, 'revoke')}
                    >
                      Widerrufen
                    </button>
                    {['failed', 'queued', 'sending'].includes(
                      i.delivery.status,
                    ) && (
                      <button
                        disabled={busy || disabled || !available}
                        onClick={() => void action(i.id, 'deliver')}
                      >
                        Versand erneut versuchen
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p>
        „accepted“ beim Versand bedeutet Annahme durch den Mailserver, keine
        bestätigte Zustellung.
      </p>
    </section>
  );
  if (!checklistRow) return editor;
  const accepted = items.some((item) => item.state === 'accepted' && item.membershipState !== 'revoked');
  const pending = items.some((item) => item.state === 'pending');
  const deliveryFailed = items.some((item) => item.state === 'pending' && item.delivery.status === 'failed');
  const status = !available ? 'Nicht eingerichtet' : error ? 'Nicht verfügbar' : !loaded ? 'Wird geladen…' : accepted ? 'Angenommen' : deliveryFailed ? 'Versand fehlgeschlagen' : pending ? 'Eingeladen' : 'Offen';
  async function checkStatus() {
    setBusy(true);
    setError(undefined);
    try {
      setItems((await request(path)) as Invitation[]);
      setLoaded(true);
    } catch (error) { setError(error); }
    finally { setBusy(false); }
  }
  return <>
    <tr>
      <th scope="row">E-Mail-Einladung</th>
      <td><div className="setup-status"><span role="status">{status}</span>
        <ActionButton compact icon={ArrowPathIcon} disabled={busy || disabled || !available}
          label="Einladungsstatus prüfen" onClick={() => void checkStatus()} />
      </div></td>
      <td><ActionButton compact icon={expanded ? XMarkIcon : PencilSquareIcon} disabled={busy || disabled}
        label={`E-Mail-Einladung: ${expanded ? 'Schliessen' : 'Bearbeiten'}`}
        aria-expanded={expanded} aria-controls={editorId}
        onClick={() => setSetup(expanded ? '' : 'invitation')} /></td>
    </tr>
    {error && !expanded && <tr><td colSpan={3}><p role="alert" className="setup-inline-error">Einladungsstatus nicht verfügbar. Clerk-Konfiguration und API-Verbindung prüfen, dann erneut versuchen.</p></td></tr>}
    {expanded && <tr id={editorId}><td colSpan={3} className="setup-editor">{editor}</td></tr>}
  </>;
}
