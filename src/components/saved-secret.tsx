'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { ActionButton } from './ui';

/** Explicit, uncached readback. The replacement field remains independent. */
export function SavedSecret({ label, load, disabled = false }: {
  label: string;
  load: (signal: AbortSignal) => Promise<{ value: string }>;
  disabled?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => { generation.current++; controller.current?.abort(); }, []);
  async function toggle() {
    const current = ++generation.current;
    controller.current?.abort();
    setSecret(null);
    setError('');
    if (open) { setOpen(false); return; }
    setOpen(true);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const result = await load(abort.signal);
      if (abort.signal.aborted || current !== generation.current) return;
      if (typeof result.value !== 'string') throw Error();
      setSecret(result.value);
    } catch {
      if (abort.signal.aborted || current !== generation.current) return;
      setOpen(false);
      setError('Could not read the saved value. Check Explorer administrator access and reload before retrying.');
    }
  }
  return <div className="saved-secret">
    <div className="saved-secret-actions">
      <span className="field-hint">{open ? label : `${label}: hidden`}</span>
      <ActionButton icon={open ? EyeSlashIcon : EyeIcon} label={open ? 'Hide saved value' : 'Show saved value'}
        disabled={disabled && !open} aria-expanded={open} aria-controls={id} onClick={() => void toggle()} />
    </div>
    {open && <div id={id}>
      {secret === null ? <p role="status">Loading saved value…</p> :
        <textarea aria-label={label} value={secret} readOnly rows={2} autoComplete="off" spellCheck={false} className="secret-input" />}
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
