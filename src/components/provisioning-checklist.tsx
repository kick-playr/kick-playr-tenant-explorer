'use client';
import { PencilSquareIcon } from '@heroicons/react/24/outline';
import { ActionButton } from './ui';
import { useQueryState } from '../lib/navigation';
import { type ReactNode } from 'react';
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
  renderCheck,
  extraRows,
}: {
  extraRows?: ReactNode;
  steps: ProvisioningStep[];
  checked: string[];
  disabled: boolean;
  onChange: (checked: string[]) => void;
  renderCheck?: (step: ProvisioningStep) => ReactNode;
}) {
  const [, setEditing] = useQueryState<string>('setup', '');
  return (
    <div className="setup-table-wrap">
      <table className="setup-table" aria-label="Vorbereitungs-Checkliste">
        <thead><tr><th scope="col">Einstellung</th><th scope="col">Status</th><th scope="col">Aktion</th></tr></thead>
        <tbody>
          {steps.map((step) => {
            const automatic = step.completion;
            const complete = Boolean(automatic) || checked.includes(step.id);
            return (
                <tr key={step.id}>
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
                  <td><ActionButton compact icon={PencilSquareIcon}
                    label={`${step.title}: Bearbeiten`} disabled={disabled}
                    onClick={() => setEditing(step.id)} /></td>
                </tr>
            );
          })}
          {extraRows}
        </tbody>
      </table>
    </div>
  );
}
