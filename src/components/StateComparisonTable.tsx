import { money } from '../lib/data/money';
import { useState } from 'react';

import type { ComparisonState } from '../lib/data/state-view';

interface Props {
  states: ComparisonState[];
}

export default function StateComparisonTable({ states }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const filteredStates = states.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase())
  );

  const toggleState = (code: string) => {
    if (selected.includes(code)) {
      setSelected(selected.filter(c => c !== code));
    } else if (selected.length < 5) {
      setSelected([...selected, code]);
    }
  };

  const comparedStates = states.filter(s => selected.includes(s.code));

  return (
    <div>
      {/* State Picker */}
      <div className="mb-8 border-2 border-ink bg-sheet p-6">
        <p className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-muted">Select up to 5 states to compare:</p>
        <input
          type="text"
          placeholder="Search states..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="mb-4 h-12 w-full border-2 border-ink bg-paper px-4 text-sm font-medium text-ink"
        />
        <div className="flex flex-wrap gap-2">
          {filteredStates.slice(0, 20).map(s => (
            <button
              key={s.code}
              onClick={() => toggleState(s.code)}
              className={`min-h-[40px] border-2 border-ink px-3 py-1.5 font-mono text-xs font-bold transition ${
                selected.includes(s.code)
                  ? 'bg-crimson text-white'
                  : 'bg-paper text-ink hover:bg-ink hover:text-white'
              }`}
            >
              {s.code} - {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      {comparedStates.length > 0 && (
        <div className="overflow-x-auto border-2 border-ink bg-sheet shadow-arch">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-ink bg-paper">
                <th className="px-4 py-3.5 text-left font-mono text-xs font-bold uppercase tracking-wider text-muted">Feature</th>
                {comparedStates.map(s => (
                  <th key={s.code} className="px-4 py-3.5 text-center font-bold text-ink">
                    <a href={`/states/${s.slug}/`} className="text-crimson underline hover:text-ink">{s.name}</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">LLC Dissolution Fee</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center">
                    <span className="font-mono font-bold text-ink">{money(s.entities.llc.fee)}</span>
                    {s.entities.llc.basis && <small className="mt-1 block text-xs text-muted">{s.entities.llc.basis}</small>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">Corp Dissolution Fee</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center">
                    <span className="font-mono font-bold text-ink">{money(s.entities.corporation.fee)}</span>
                    {s.entities.corporation.basis && <small className="mt-1 block text-xs text-muted">{s.entities.corporation.basis}</small>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">LLC online filing</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center">
                    {s.entities?.llc?.onlineFiling ? (
                      <span className="font-bold text-slatebrand">Yes</span>
                    ) : (
                      <span className="text-muted">Check instructions</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">Tax Clearance Required</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center text-ink">
                    {s.clearanceLabel}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">Processing Time</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center text-ink">{s.timeline?.standardProcessingDays ?? '—'}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">Expedited Available</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center">
                    {s.timeline?.expeditedAvailable == null ? 'Not verified' : s.timeline.expeditedAvailable ? (
                      <span className="font-bold text-slatebrand">Yes</span>
                    ) : (
                      <span className="text-muted">No</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">Publication Required</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center">
                    {s.requirements?.publicationRequired == null ? 'Not verified' : s.requirements.publicationRequired ? (
                      <span className="font-bold text-crimson">Yes</span>
                    ) : (
                      <span className="font-bold text-slatebrand">No</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3.5 font-bold text-ink">LLC Form</td>
                {comparedStates.map(s => (
                  <td key={s.code} className="px-4 py-3.5 text-center text-xs text-ink">{s.entities?.llc?.formName ?? '—'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {comparedStates.length === 0 && (
        <div className="border-2 border-dashed border-ink bg-sheet p-10 text-center text-sm text-muted">
          Select states above to compare dissolution requirements side by side.
        </div>
      )}
    </div>
  );
}
