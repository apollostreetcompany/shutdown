import { money } from '../lib/data/money';
import { useState } from 'react';

import type { WizardStates } from '../lib/data/state-view';

interface Props {
  states: WizardStates;
}

type Step = 'state' | 'entity' | 'details' | 'plan';

export default function ShutdownWizard({ states }: Props) {
  const [step, setStep] = useState<Step>('state');
  const [selectedState, setSelectedState] = useState<string>('');
  const [entityType, setEntityType] = useState<'llc' | 'corporation'>('llc');
  const [hasEmployees, setHasEmployees] = useState(false);
  const [hasDebts, setHasDebts] = useState(false);

  const stateList = Object.values(states).sort((a, b) => a.name.localeCompare(b.name));
  const stateData = selectedState ? states[selectedState] : null;
  const entityData = stateData?.entities?.[entityType];
  const clearanceRequired = entityData?.clearance;
  const stepOrder: Step[] = ['state', 'entity', 'details', 'plan'];

  return (
    <div className="mx-auto max-w-2xl border-2 border-ink bg-sheet p-6 shadow-arch sm:p-8">
      {/* Progress */}
      <div className="mb-8 flex items-center gap-2 border-b border-rule pb-6">
        {stepOrder.map((s, i) => {
          const currentIdx = stepOrder.indexOf(step);
          const done = currentIdx > i;
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`flex h-9 w-9 items-center justify-center border-2 border-ink font-mono text-xs font-bold ${
                step === s ? 'bg-crimson text-white' :
                done ? 'bg-ink text-white' :
                'bg-paper text-muted'
              }`}>
                {done ? '✓' : `0${i + 1}`}
              </div>
              {i < 3 && <div className="h-0.5 w-8 bg-ink" />}
            </div>
          );
        })}
      </div>

      {/* Step 1: State */}
      {step === 'state' && (
        <div>
          <h2 className="mb-2 text-2xl font-bold tracking-tight text-ink">Where is your business registered?</h2>
          <p className="mb-5 text-sm text-muted">Select your state of incorporation or formation.</p>
          <select
            value={selectedState}
            onChange={e => setSelectedState(e.target.value)}
            className="mb-5 h-12 w-full border-2 border-ink bg-paper px-4 text-sm font-medium text-ink"
          >
            <option value="">Select a state...</option>
            {stateList.map(s => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
          <button
            onClick={() => step === 'state' && selectedState && setStep('entity')}
            disabled={!selectedState}
            className="arch-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-45"
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 2: Entity Type */}
      {step === 'entity' && (
        <div>
          <h2 className="mb-2 text-2xl font-bold tracking-tight text-ink">What type of business entity?</h2>
          <p className="mb-5 text-sm text-muted">The dissolution process differs by entity type.</p>
          <div className="mb-6 space-y-3">
            {(['llc', 'corporation'] as const).map(type => (
              <label
                key={type}
                className={`flex cursor-pointer items-center gap-3 border-2 p-4 transition ${
                  entityType === type ? 'border-ink bg-tintwarn' : 'border-rule bg-paper hover:border-ink'
                }`}
              >
                <input
                  type="radio"
                  name="entity"
                  value={type}
                  checked={entityType === type}
                  onChange={() => setEntityType(type)}
                  className="accent-crimson"
                />
                <div>
                  <div className="font-bold text-ink">{type === 'llc' ? 'LLC' : 'Corporation'}</div>
                  <div className="text-xs text-muted">
                    {type === 'llc' ? 'Limited Liability Company' : 'C-Corp or S-Corp'}
                  </div>
                </div>
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep('state')} className="arch-btn-secondary flex-1">Back</button>
            <button onClick={() => setStep('details')} className="arch-btn-primary flex-1">Continue</button>
          </div>
        </div>
      )}

      {/* Step 3: Details */}
      {step === 'details' && (
        <div>
          <h2 className="mb-2 text-2xl font-bold tracking-tight text-ink">A few more details</h2>
          <p className="mb-5 text-sm text-muted">This adds payroll or creditor notice reminders to your plan.</p>
          <div className="mb-6 space-y-3">
            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 border-2 border-rule bg-paper px-4 py-3 hover:border-ink">
              <input type="checkbox" checked={hasEmployees} onChange={e => setHasEmployees(e.target.checked)} className="h-4 w-4 accent-crimson" />
              <span className="text-sm font-medium text-ink">Business currently has employees</span>
            </label>
            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 border-2 border-rule bg-paper px-4 py-3 hover:border-ink">
              <input type="checkbox" checked={hasDebts} onChange={e => setHasDebts(e.target.checked)} className="h-4 w-4 accent-crimson" />
              <span className="text-sm font-medium text-ink">Business has outstanding debts or liabilities</span>
            </label>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep('entity')} className="arch-btn-secondary flex-1">Back</button>
            <button onClick={() => setStep('plan')} className="arch-btn-primary flex-1">Generate Plan</button>
          </div>
        </div>
      )}

      {/* Step 4: Plan */}
      {step === 'plan' && stateData && entityData && (
        <div>
          <h2 className="mb-4 text-2xl font-bold tracking-tight text-ink">
            Your {stateData.name} {entityType === 'llc' ? 'LLC' : 'Corporation'} Shutdown Plan
          </h2>

          {/* Summary Card */}
          <div className="mb-6 border-2 border-ink bg-paper p-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-full">
                <div className="font-mono text-[11px] font-bold uppercase text-muted">State filing</div>
                <div className="mt-1 font-bold text-ink">{entityData.formName}</div>
              </div>
              <div className="col-span-full">
                <div className="font-mono text-[11px] font-bold uppercase text-muted">Filing Fee</div>
                <div className="mt-1 font-mono text-lg font-bold text-ink">{money(entityData.fee)}</div>
                {entityData.basis && <p className="mt-1 text-xs text-muted">{entityData.basis}</p>}
              </div>
              <div>
                <div className="font-mono text-[11px] font-bold uppercase text-muted">Tax Clearance</div>
                <div className={`mt-1 font-bold ${clearanceRequired === false ? 'text-slatebrand' : 'text-crimson'}`}>
                  {clearanceRequired == null ? 'Not verified' : clearanceRequired ? 'Required' : 'Not required'}
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] font-bold uppercase text-muted">Online Filing</div>
                <div className="mt-1 font-bold text-ink">{entityData.onlineFiling ? 'Available' : 'Check instructions'}</div>
              </div>
              <div className="col-span-full">
                <div className="font-mono text-[11px] font-bold uppercase text-muted">Processing Time</div>
                <div className="mt-1 text-ink">{stateData.timeline.standardProcessingDays}</div>
              </div>
              <div className="col-span-full">
                <div className="font-mono text-[11px] font-bold uppercase text-muted">Filing Agency</div>
                <div className="mt-1 font-bold text-ink">{stateData.agency}</div>
              </div>
            </div>
          </div>

          {/* Steps */}
          <div className="mb-6 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">Your Steps:</h3>
            {entityData.steps.map((s, i) => (
              <div key={i} className="flex gap-3 border-2 border-ink bg-sheet p-3.5">
                <span className="step-stamp shrink-0">{i + 1}</span>
                <span className="pt-1 text-sm text-ink">{s}</span>
              </div>
            ))}
            {entityData.notes && <p className="border-l-4 border-slatebrand bg-paper p-3 text-sm text-muted">{entityData.notes}</p>}
            {entityData.url && (
              <a className="inline-flex min-h-[44px] items-center font-bold text-slatebrand underline hover:text-crimson" href={entityData.url}>
                Open official filing instructions
              </a>
            )}
            {stateData.tax.notes && (
              <div className="border-l-4 border-crimson bg-tintwarn p-3.5 text-sm text-ink">
                {stateData.tax.notes}
              </div>
            )}
            {hasEmployees && (
              <div className="border-l-4 border-slatebrand bg-tintslate p-3.5 text-sm text-ink">
                {stateData.requirements.employeeNotification || 'Check payroll and unemployment reporting before closing your employer accounts.'}
              </div>
            )}
            {hasDebts && (
              <div className="border-l-4 border-slatebrand bg-tintslate p-3.5 text-sm text-ink">
                {stateData.requirements.creditorNotification || 'Check notice rules for creditors before distributing business assets.'}
              </div>
            )}
          </div>

          {/* Contact */}
          <div className="mb-6 border border-rule bg-paper p-4">
            <h3 className="mb-1 font-mono text-xs font-bold uppercase text-muted">Agency Contact</h3>
            <p className="text-sm text-ink">{stateData.agency} {stateData.phone}</p>
            <a href={stateData.website} className="break-all text-sm font-semibold text-slatebrand underline hover:text-crimson" target="_blank" rel="noopener">{stateData.website}</a>
          </div>

          {/* CTA */}
          <div className="border-2 border-ink bg-ink p-6 text-center text-white">
            <h3 className="text-lg font-bold">Want us to handle all of this?</h3>
            <p className="mt-1.5 text-sm text-rule">Our Shutdown Agent handles every filing, deadline, and notification.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <a href={`/print/${stateData.slug}/`} className="inline-flex min-h-[46px] items-center border-2 border-white px-5 py-2 text-sm font-bold text-white hover:bg-white hover:text-ink">
                Printable Checklist
              </a>
              <a href="/shutdown-agent/" className="inline-flex min-h-[46px] items-center border-2 border-white bg-crimson px-5 py-2 text-sm font-bold text-white hover:bg-crimsonhover">
                Shutdown Agent — $1,000
              </a>
            </div>
          </div>

          <button onClick={() => { setStep('state'); setSelectedState(''); }} className="arch-btn-secondary mt-4 w-full">
            Start Over
          </button>
        </div>
      )}
    </div>
  );
}
