'use client';
import { useId, useState } from 'react';
import { SavedSecret } from './saved-secret';
export interface MongoUrlStatus {
  configured: boolean;
  editable: boolean;
  available: boolean;
  revision: string | null;
  source: 'runtime' | 'pending' | null;
  requiresReload: boolean;
  onboardingRevision?: number;
}
export function TenantMongoUrl({
  status,
  save,
  reveal,
}: {
  status?: MongoUrlStatus;
  reveal?: (signal: AbortSignal) => Promise<{ value: string }>;
  save: (uri: string, expectedRevision: string) => Promise<MongoUrlStatus>;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [uri, setUri] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('');
  const editable = Boolean(
    status?.available && status.editable && status.revision,
  );
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editable || !status?.revision || !uri || busy) return;
    const value = uri;
    setUri('');
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const result = await save(value, status.revision);
      setMessage(
        result.source === 'pending'
          ? 'Verschlüsselt gespeichert. Einrichtung ausstehend.'
          : 'Verschlüsselt gespeichert. APIs neu laden.',
      );
    } catch {
      setError(
        'Speichern fehlgeschlagen. URL prüfen und neu laden.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-labelledby={id + '-title'}>
      <h3 id={id + '-title'}>MongoDB-Verbindung</h3>
      <p>{status?.configured ? status.source === 'pending' ? 'URL gespeichert · Einrichtung ausstehend' : 'URL gespeichert' : 'Noch keine URL gespeichert.'}</p>
      {!status?.available ? <p>Speicheradapter nicht verfügbar.</p> : !status.editable ? <p>Änderungen nach der ersten Einladung gesperrt.</p> : null}
      {status?.configured && reveal && <SavedSecret key={`${status.revision}/${busy}`} label="Gespeicherte MongoDB-URL" load={reveal} disabled={busy} />}
      <form onSubmit={(event) => void submit(event)} aria-busy={busy}>
        <div className="field">
          <label className="field-label" htmlFor={id + '-uri'}>
            MongoDB-URL
          </label>
          <input
            id={id + '-uri'}
            name="mongodb-uri"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            spellCheck={false}
            maxLength={8192}
            required
            value={uri}
            disabled={!editable || busy}
            onChange={(event) => setUri(event.target.value)}
            placeholder="mongodb+srv://BENUTZER:PASSWORT@CLUSTER/VEREINSDATENBANK?authSource=admin"
            aria-describedby={id + '-help'}
          />
          <button type="button" className="text-button" aria-pressed={visible}
            onClick={() => setVisible(!visible)}>{visible ? 'Verbergen' : 'Anzeigen'}</button>
          <p className="field-hint" id={id + '-help'}>
            Eigene Vereinsdatenbank verwenden, nicht die Kontrolldatenbank.
          </p>
        </div>
        <div className="form-actions">
          <button
            type="submit"
            className="button primary"
            disabled={!editable || !uri || busy}
          >
            MongoDB-URL verschlüsselt speichern
          </button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      <p role="status">{busy ? 'Wird verschlüsselt gespeichert…' : message}</p>
    </section>
  );
}
