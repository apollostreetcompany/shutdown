import { useMemo, useState } from 'react';
import { US_MAP_VIEWBOX, US_STATE_PATHS } from '../lib/us-map-paths';
import { money } from '../lib/data/money';
import { ofPlace } from '../lib/place-grammar';

export interface MapStateItem {
  code: string;
  name: string;
  slug: string;
  agency: string;
  llcFee: number | null;
  corpFee: number | null;
  clearance: boolean | null;
  byEntityClearance: boolean;
  onlineFiling: boolean;
  hasAnnotatedForm: boolean;
}

interface Props {
  states: MapStateItem[];
  locale: 'en' | 'es';
}

type FilterKey = 'all' | 'zero' | 'clearance' | 'annotated';

const EAST_CALLOUTS = ['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC'] as const;
const CALLOUT_SET = new Set<string>(EAST_CALLOUTS);

// Fine-tuned label offsets for cleaner cartographic legibility inside polygons
const LABEL_ADJUST: Record<string, [number, number]> = {
  CA: [-6, 10],
  FL: [12, 8],
  LA: [-8, 4],
  MI: [14, 16],
  HI: [16, 10],
  AK: [0, -2],
  ID: [0, 12],
  KY: [6, 4],
  VA: [6, 4],
  WV: [-4, 4],
  TN: [0, 3],
  NC: [6, 2],
  SC: [2, 2],
  GA: [0, 4],
  NY: [4, 2],
  PA: [0, 3],
  WA: [2, 2],
  OR: [0, 2],
  NV: [0, 0],
  UT: [0, 4],
  TX: [-2, 6],
  OK: [10, 2],
  MN: [-6, 4],
  WI: [2, 4],
  IL: [0, 2],
  IN: [0, 2],
  OH: [0, 2],
  ME: [2, 4],
};

export default function UsShutdownMap({ states, locale }: Props) {
  const es = locale === 'es';
  const prefix = es ? '/es' : '';
  const [filter, setFilter] = useState<FilterKey>('all');
  const [activeCode, setActiveCode] = useState<string>('CA');

  const byCode = useMemo(() => {
    const map: Record<string, MapStateItem> = {};
    for (const st of states) map[st.code] = st;
    return map;
  }, [states]);

  const matchesFilter = (st: MapStateItem | undefined): boolean => {
    if (!st) return false;
    if (filter === 'all') return true;
    if (filter === 'zero') return st.llcFee === 0 || st.corpFee === 0;
    if (filter === 'clearance') return Boolean(st.clearance || st.byEntityClearance);
    if (filter === 'annotated') return st.hasAnnotatedForm;
    return true;
  };

  const filteredCount = useMemo(
    () => states.filter(matchesFilter).length,
    [states, filter]
  );

  const selected = byCode[activeCode] || byCode.CA || states[0];
  const isDcActive = activeCode === 'DC' && !byCode.DC;

  const stateHref = (code: string): string => {
    const item = byCode[code];
    if (item) return `${prefix}/states/${item.slug}/`;
    if (code === 'DC') return `${prefix}/cities/#washington-dc`;
    return `${prefix}/states/`;
  };

  const fillFor = (code: string): string => {
    const st = byCode[code];
    if (code === activeCode) return '#B8292F';
    if (!st) return '#ECE8DE';
    if (!matchesFilter(st)) return '#F3F0E8';
    if (filter === 'annotated' && st.hasAnnotatedForm) return '#2E5378';
    if (filter === 'clearance' && (st.clearance || st.byEntityClearance)) return '#FDF2F2';
    if (filter === 'zero' && (st.llcFee === 0 || st.corpFee === 0)) return '#E8F1F8';
    if (st.clearance || st.byEntityClearance) return '#F9ECEB';
    return '#FFFFFF';
  };

  const textFillFor = (code: string): string => {
    const st = byCode[code];
    if (code === activeCode) return '#FFFFFF';
    if (st && filter === 'annotated' && st.hasAnnotatedForm) return '#FFFFFF';
    if (st && !matchesFilter(st)) return '#A39E93';
    return '#151515';
  };

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: es ? `Todos (${states.length})` : `All (${states.length})` },
    { key: 'zero', label: es ? 'Tarifa base $0' : '$0 base fee' },
    { key: 'clearance', label: es ? 'Liquidación fiscal' : 'Tax clearance' },
    { key: 'annotated', label: es ? 'Formularios .gov anotados' : 'Annotated .gov forms' },
  ];

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label={es ? 'Filtrar estados en el mapa' : 'Filter states on map'}>
          {filters.map(({ key, label }) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={`min-h-[44px] border-2 border-ink px-4 py-2 text-sm font-bold transition ${
                  active
                    ? 'bg-ink text-white'
                    : 'bg-sheet text-ink hover:bg-paper'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <p className="font-mono text-xs text-muted">
          {es
            ? `Mostrando ${filteredCount} de ${states.length} jurisdicciones`
            : `Highlighting ${filteredCount} of ${states.length} jurisdictions`}
        </p>
      </div>

      {/* Geographic Map Frame */}
      <div className="arch-box p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_148px] lg:items-center">
          <div className="w-full overflow-hidden">
            <svg
              viewBox={US_MAP_VIEWBOX}
              className="block h-auto w-full"
              role="img"
              aria-label={es ? 'Mapa geográfico de los estados de EE. UU. para guías de cierre' : 'Geographic United States map for business dissolution manuals'}
            >
              {Object.entries(US_STATE_PATHS).map(([code, geom]) => {
                const st = byCode[code];
                const label = st ? st.name : (code === 'DC' ? 'Washington, D.C.' : code);
                const isActive = code === activeCode;
                const [dx, dy] = LABEL_ADJUST[code] || [0, 0];
                const showInteriorLabel = !CALLOUT_SET.has(code);

                return (
                  <a
                    key={code}
                    href={stateHref(code)}
                    aria-label={
                      st
                        ? `${st.name}: LLC ${money(st.llcFee, locale)}, Corp ${money(st.corpFee, locale)}`
                        : `${label}`
                    }
                    onMouseEnter={() => setActiveCode(code)}
                    onFocus={() => setActiveCode(code)}
                    className="group cursor-pointer focus:outline-none"
                  >
                    <path
                      d={geom.d}
                      fill={fillFor(code)}
                      stroke={isActive ? '#151515' : '#404040'}
                      strokeWidth={isActive ? 2.1 : 1.05}
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    />
                    {showInteriorLabel && geom.cx > 0 && (
                      <text
                        x={geom.cx + dx}
                        y={geom.cy + dy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={textFillFor(code)}
                        fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                        fontSize={code === 'AK' ? '13' : '11.5'}
                        fontWeight="700"
                        pointerEvents="none"
                      >
                        {code}
                      </text>
                    )}
                  </a>
                );
              })}
            </svg>
          </div>

          {/* East Coast & D.C. Architectural Callouts */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-1">
            {EAST_CALLOUTS.map((code) => {
              const st = byCode[code];
              const isActive = code === activeCode;
              const matched = st ? matchesFilter(st) : filter === 'all';
              const isDcOnly = code === 'DC' && !st;
              return (
                <a
                  key={code}
                  href={stateHref(code)}
                  onMouseEnter={() => setActiveCode(code)}
                  onFocus={() => setActiveCode(code)}
                  className={`flex min-h-[40px] items-center justify-between border-2 px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                    isActive
                      ? 'border-ink bg-crimson text-white'
                      : matched
                        ? 'border-ink bg-sheet text-ink hover:bg-paper'
                        : 'border-rule bg-paper text-muted'
                  }`}
                >
                  <span>{code}</span>
                  <span className={`text-[11px] font-semibold ${isActive ? 'text-white' : 'text-muted'}`}>
                    {st ? money(st.llcFee, locale) : isDcOnly ? (es ? 'Local' : 'City') : '—'}
                  </span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Legend + Active State Quick-Read Strip */}
        <div className="mt-6 border-t-2 border-ink pt-5">
          {isDcActive ? (
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="step-stamp">DC</span>
                  <h3 className="text-xl font-bold text-ink">Washington, D.C.</h3>
                </div>
                <p className="mt-1.5 text-sm text-muted">
                  {es
                    ? 'Consulta los trámites locales de cierre de Washington, D.C. en el directorio de ciudades.'
                    : 'View verified Washington, D.C. local license and tax closeout steps in the city directory.'}
                </p>
              </div>
              <a href={`${prefix}/cities/#washington-dc`} className="arch-btn-primary shrink-0">
                {es ? 'Abrir Washington, D.C. →' : 'Open Washington, D.C. →'}
              </a>
            </div>
          ) : selected && (
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="step-stamp step-stamp-crimson">{selected.code}</span>
                  <h3 className="text-xl font-bold tracking-tight text-ink">{selected.name}</h3>
                  {selected.hasAnnotatedForm && (
                    <span className="border border-slatebrand bg-tintslate px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-slatebrand">
                      {es ? 'PDF .gov anotado' : 'Annotated .gov PDF'}
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted">{selected.agency}</p>
                <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm">
                  <span>
                    <span className="text-muted">LLC:</span>{' '}
                    <strong className="font-mono text-ink">{money(selected.llcFee, locale)}</strong>
                  </span>
                  <span>
                    <span className="text-muted">Corp:</span>{' '}
                    <strong className="font-mono text-ink">{money(selected.corpFee, locale)}</strong>
                  </span>
                  <span>
                    <span className="text-muted">{es ? 'Liquidación fiscal:' : 'Tax clearance:'}</span>{' '}
                    <strong className="text-ink">
                      {selected.byEntityClearance
                        ? (es ? 'Según entidad' : 'By entity')
                        : selected.clearance === true
                          ? (es ? 'Requerida' : 'Required')
                          : selected.clearance === false
                            ? (es ? 'Sin certificado previo' : 'No prior certificate')
                            : (es ? 'Ver instrucciones' : 'Check instructions')}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={`${prefix}/states/${selected.slug}/`} className="arch-btn-primary">
                  {es ? `Abrir manual ${ofPlace(selected.code, selected.name, 'es')} →` : `Open ${selected.name} Manual →`}
                </a>
                <a href={`${prefix}/guides/${selected.slug}/`} className="arch-btn-secondary">
                  {es ? 'Kit de cierre ($49)' : 'Action Kit ($49)'}
                </a>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-rule pt-4 font-mono text-xs text-muted">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 border border-ink bg-sheet" />
              {es ? 'Sin certificado fiscal previo' : 'No prior tax certificate'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 border border-ink bg-[#F9ECEB]" />
              {es ? 'Liquidación fiscal (o según entidad)' : 'Tax clearance (or entity-dependent)'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 border border-ink bg-crimson" />
              {es ? 'Estado seleccionado' : 'Selected state'}
            </span>
          </div>
        </div>
      </div>

      {/* Direct Alphabetical Directory (works with zero JS & fast mobile scan) */}
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
            {es ? 'Índice directo por estado' : 'Direct state index'}
          </h3>
          <span className="font-mono text-xs text-muted">
            {es ? 'Tarifa base de LLC' : 'Base LLC filing fee'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
          {states.map((st) => {
            const matched = matchesFilter(st);
            return (
              <a
                key={st.code}
                href={`${prefix}/states/${st.slug}/`}
                onMouseEnter={() => setActiveCode(st.code)}
                className={`group flex flex-col justify-between border-2 p-3 transition ${
                  matched
                    ? 'border-ink bg-sheet hover:bg-paper hover:shadow-arch-sm'
                    : 'border-rule bg-paper opacity-55 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-base font-bold text-ink group-hover:text-crimson">{st.code}</span>
                  <span className="font-mono text-xs font-semibold text-muted">{money(st.llcFee, locale)}</span>
                </div>
                <span className="mt-1 truncate text-xs font-medium text-muted group-hover:text-ink">{st.name}</span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
