import { useState } from 'react';

interface Props {
  code: string;
  locale: 'en' | 'es';
}

function calcDeAuthorizedShares(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const shares = Number(cleaned);
  if (!Number.isSafeInteger(shares) || shares <= 0) return null;
  if (shares <= 5000) return 175;
  if (shares <= 10000) return 250;
  return Math.min(200000, 250 + Math.ceil((shares - 10000) / 10000) * 85);
}

export default function StateManualTools({ code, locale }: Props) {
  const es = locale === 'es';
  const [sharesInput, setSharesInput] = useState('');
  const [yearsIdle, setYearsIdle] = useState(1);
  const [agentFeeInput, setAgentFeeInput] = useState('');

  if (code === 'DE') {
    const estimate = calcDeAuthorizedShares(sharesInput);
    const hasInput = sharesInput.trim().length > 0;
    const isInvalid = hasInput && estimate === null;

    return (
      <section className="mb-14 border-2 border-ink bg-sheet p-6 shadow-arch" id="franchise-tax-tool">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-ink">
            {es ? 'Estimador de acciones autorizadas (solo corporaciones con acciones de Delaware)' : 'Authorized Shares Estimator (Delaware Stock Corporations Only)'}
          </h2>
          <span className="border border-ink bg-paper px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
            {es ? 'Corporación con acciones' : 'Stock Corp Only'}
          </span>
        </div>
        <p className="mb-5 text-sm leading-relaxed text-muted">
          {es
            ? 'Este cálculo aplica únicamente a corporaciones con acciones de Delaware (las LLC pagan un impuesto anual fijo). Muchas corporaciones califican para un monto menor bajo el método de Assumed Par Value usando la calculadora oficial del estado.'
            : 'Applies strictly to Delaware stock corporations (LLCs pay a flat annual tax, not share-based franchise tax). Many corporations qualify for a lower amount under the Assumed Par Value method using Delaware’s official calculator.'}
        </p>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-end">
          <div>
            <label htmlFor="de-shares-input" className="block text-sm font-bold text-ink">
              {es ? 'Acciones autorizadas (número entero positivo)' : 'Authorized shares (positive whole number)'}
            </label>
            <input
              id="de-shares-input"
              type="text"
              inputMode="numeric"
              value={sharesInput}
              onChange={(e) => setSharesInput(e.target.value)}
              placeholder={es ? 'Ej.: 10000000' : 'e.g. 10000000'}
              className="mt-2 h-[50px] w-full border-2 border-ink bg-paper px-3.5 font-mono text-base font-bold text-ink"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {['5000', '100000', '10000000'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setSharesInput(sample)}
                  className="min-h-[38px] border border-ink bg-paper px-3 font-mono text-xs font-bold text-ink hover:bg-ink hover:text-white"
                >
                  {Number(sample).toLocaleString('en-US')}
                </button>
              ))}
            </div>
          </div>

          <div className="border-2 border-ink bg-paper p-4">
            <div className="font-mono text-xs uppercase tracking-wider text-muted">
              {es ? 'Estimación por acciones autorizadas' : 'Authorized shares estimate'}
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-crimson">
              {estimate !== null ? `$${estimate.toLocaleString('en-US')}` : '—'}
            </div>
            {isInvalid && (
              <p className="mt-1 text-xs font-semibold text-crimson">
                {es ? 'Ingresa un número entero positivo sin decimales.' : 'Enter a positive whole number without decimals.'}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 border-t border-rule pt-4">
          <a
            href="https://corp.delaware.gov/taxcalc/"
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-[44px] items-center font-semibold text-slatebrand underline underline-offset-4 hover:text-crimson"
          >
            {es ? 'Comparar con la calculadora oficial de Delaware (Assumed Par Value) ↗' : 'Compare with Delaware’s official calculator (Assumed Par Value) ↗'}
          </a>
        </div>
      </section>
    );
  }

  if (code === 'CA') {
    const cleanedAgent = agentFeeInput.replace(/[^0-9.]/g, '').trim();
    const agentCost = cleanedAgent && Number.isFinite(Number(cleanedAgent)) && Number(cleanedAgent) >= 0
      ? Math.round(Number(cleanedAgent))
      : 0;
    const annualLlcTax = yearsIdle * 800;
    const totalCarry = annualLlcTax + yearsIdle * agentCost;

    return (
      <section className="mb-14 border-2 border-ink bg-sheet p-6 shadow-arch" id="ca-llc-cost-tool">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-ink">
            {es ? 'Costo de dejar abierta una LLC de California' : 'Cost of Leaving a California LLC Open'}
          </h2>
          <span className="border border-ink bg-paper px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
            {es ? 'Solo LLC de California' : 'California LLC Only'}
          </span>
        </div>
        <p className="mb-5 text-sm leading-relaxed text-muted">
          {es
            ? 'El trámite base de cancelación LLC-4/7 en línea o por correo cuesta $0. Dejar abierta una LLC sin cancelar mantiene vigente la exposición al impuesto anual mínimo de franquicia cuando aplica.'
            : 'Online or mailed LLC-4/7 cancellation has a $0 base filing fee. Leaving an LLC open instead of canceling keeps annual minimum franchise tax exposure running where applicable.'}
        </p>

        <div className="grid gap-5 md:grid-cols-3 md:items-end">
          <div>
            <span className="block text-sm font-bold text-ink">
              {es ? 'Años fiscales abierta sin cancelar' : 'Tax years left open'}
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearsIdle(yr)}
                  aria-pressed={yearsIdle === yr}
                  className={`min-h-[48px] border-2 border-ink font-mono text-sm font-bold transition ${
                    yearsIdle === yr ? 'bg-ink text-white' : 'bg-paper text-ink hover:bg-sheet'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ca-agent-fee" className="block text-sm font-bold text-ink">
              {es ? 'Agente registrado anual (opcional, $)' : 'Registered agent / yr (optional, $)'}
            </label>
            <input
              id="ca-agent-fee"
              type="text"
              inputMode="numeric"
              value={agentFeeInput}
              onChange={(e) => setAgentFeeInput(e.target.value)}
              placeholder={es ? 'Opcional' : 'Optional'}
              className="mt-2 h-[48px] w-full border-2 border-ink bg-paper px-3.5 font-mono text-base font-bold text-ink"
            />
          </div>

          <div className="border-2 border-ink bg-tintwarn p-4">
            <div className="font-mono text-xs uppercase tracking-wider text-muted">
              {es ? 'Impuesto anual de LLC si aplica' : 'Annual LLC tax if it applies'}
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-crimson">
              ${totalCarry.toLocaleString('en-US')}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
