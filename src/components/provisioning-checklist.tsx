'use client';
import { PencilSquareIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { ActionButton } from './ui';
import { useQueryState } from '../lib/navigation';
import { Fragment, useId, type ReactNode } from 'react';
export interface ProvisioningStep {
  id: string;
  title: string;
  instructions: string;
  description?: string;
  actions?: string[];
  completion?: {
    status: 'configured' | 'verified';
    detail: string;
  };
}
export function ProvisioningChecklist({
  steps,
  checked,
  disabled,
  onChange,
  renderEditor,
  renderCheck,
  extraRows,
}: {
  extraRows?: ReactNode;
  steps: ProvisioningStep[];
  checked: string[];
  disabled: boolean;
  onChange: (checked: string[]) => void;
  renderEditor?: (step: ProvisioningStep) => ReactNode;
  renderCheck?: (step: ProvisioningStep) => ReactNode;
}) {
  const id = useId();
  const [editing, setEditing] = useQueryState<string>('setup', '');
  return (
    <div className="setup-table-wrap">
      <table className="setup-table" aria-label="Vorbereitungs-Checkliste">
        <thead><tr><th scope="col">Einstellung</th><th scope="col">Status</th><th scope="col">Aktion</th></tr></thead>
        <tbody>
          {steps.map((step) => {
            const automatic = step.completion;
            const complete = Boolean(automatic) || checked.includes(step.id);
            const expanded = editing === step.id;
            return (
              <Fragment key={step.id}>
                <tr>
                  <th scope="row">{step.title}</th>
                  <td>
                    <div className="setup-status">
                      <label>
                        <input type="checkbox" checked={complete} disabled={disabled || Boolean(automatic)}
                          aria-label={`${step.title}: ${automatic ? automatic.status === 'verified' ? 'serverseitig geprüft' : 'bereits konfiguriert' : 'manuell erledigt'}`}
                          onChange={(event) => onChange(event.target.checked ? [...checked, step.id] : checked.filter((value) => value !== step.id))} />
                        <span>{automatic ? automatic.status === 'verified' ? 'Geprüft' : 'Vorhanden' : complete ? 'Manuell erledigt' : 'Offen'}</span>
                      </label>
                      {renderCheck?.(step)}
                    </div>
                  </td>
                  <td><ActionButton compact icon={expanded ? XMarkIcon : PencilSquareIcon}
                    label={`${step.title}: ${expanded ? 'Schliessen' : 'Bearbeiten'}`} disabled={disabled}
                    aria-expanded={expanded} aria-controls={`${id}-${step.id}`}
                    onClick={() => setEditing(expanded ? '' : step.id)} /></td>
                </tr>
                {expanded && <tr id={`${id}-${step.id}`}><td colSpan={3} className="setup-editor">
                  <p>{step.description ?? step.instructions}</p>
                  {Boolean(step.actions?.length) && <ul>{step.actions!.map((action, index) => <li key={index}>{action}</li>)}</ul>}
                  {automatic && <p className="muted">{automatic.detail}</p>}
                  {renderEditor?.(step)}
                </td></tr>}
              </Fragment>
            );
          })}
          {extraRows}
        </tbody>
      </table>
    </div>
  );
}
