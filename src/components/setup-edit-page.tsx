'use client';
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { navigateQuery } from '../lib/navigation';

export function SetupEditPage({ environment, tenantId, title, busy, actions, children, onInput, canLeave }: {
  environment: string;
  tenantId: string;
  title: string;
  busy: boolean;
  actions?: ReactNode;
  children: ReactNode;
  onInput?: () => void;
  canLeave?: () => boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [title]);
  const scope = { environment, tenant: tenantId };
  function follow(event: MouseEvent<HTMLAnchorElement>, changes: Record<string, string | null>) {
    if (busy) { event.preventDefault(); return; }
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (canLeave && !canLeave()) return;
    navigateQuery(changes);
  }
  const tenantLink = '?' + new URLSearchParams({ ...scope, tab: 'Overview' });
  const setupLink = '?' + new URLSearchParams({ ...scope, tab: 'Setup' });
  return <section className="setup-edit-page" aria-label={`${title} bearbeiten`} onInputCapture={onInput}>
    <nav aria-label="Breadcrumb" className="setup-breadcrumb">
      <ol>
        <li><Link href="/" aria-disabled={busy} onClick={(event) => follow(event, { tenant: null, environment: null, tab: null, setup: null })}>Tenants</Link></li>
        <li><Link href={tenantLink} aria-disabled={busy} onClick={(event) => follow(event, { tab: 'Overview', setup: null })}>{tenantId}</Link></li>
        <li><Link href={setupLink} aria-disabled={busy} onClick={(event) => follow(event, { setup: null })}>Setup</Link></li>
        <li aria-current="page">{title}</li>
      </ol>
    </nav>
    <header className="setup-edit-heading">
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      {actions}
    </header>
    <div className="setup-edit-content">{children}</div>
  </section>;
}
