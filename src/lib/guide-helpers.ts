import { money } from './data/money';
import { inPlace } from './place-grammar';

/**
 * Helper functions that derive sales-page display data from state JSON.
 */

export interface DifficultyEntry {
  state: string;
  slug: string;
  difficulty: string;
  label: string;
  bar: number;
}

export interface StatePro {
  text: string;
  positive: boolean;
}

export interface RelatedState {
  name: string;
  slug: string;
  code: string;
}

// Region mapping for related-state suggestions
const REGIONS: Record<string, string[]> = {
  west: ['CA', 'OR', 'WA', 'NV', 'AZ', 'UT', 'CO', 'NM', 'HI', 'AK'],
  south: ['TX', 'FL', 'GA', 'NC', 'SC', 'VA', 'TN', 'AL', 'MS', 'LA', 'AR', 'KY', 'WV', 'OK', 'MD', 'DE', 'DC'],
  midwest: ['OH', 'MI', 'IN', 'IL', 'WI', 'MN', 'IA', 'MO', 'ND', 'SD', 'NE', 'KS'],
  northeast: ['NY', 'NJ', 'PA', 'CT', 'MA', 'RI', 'VT', 'NH', 'ME'],
  mountain: ['MT', 'ID', 'WY'],
};

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DC: 'District of Columbia', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-');
}

/**
 * Compute a difficulty score (0-100) for a state based on its data.
 */
export function computeDifficulty(s: any): number {
  let score = 20; // baseline
  if (s.tax?.clearanceRequired) score += 25;
  if (s.tax?.finalReturnRequired) score += 5;
  if (s.requirements?.publicationRequired) score += 15;
  if (!s.entities?.llc?.onlineFiling) score += 10;
  const llcFee = s.entities?.llc?.fee;
  const corpFee = s.entities?.corporation?.fee;
  if (llcFee > 100) score += 10;
  else if (llcFee > 50) score += 5;
  if (corpFee > 100) score += 5;
  if (s.requirements?.windingUpPeriod) score += 5;
  // Parse processing days
  const days = s.timeline?.standardProcessingDays || '';
  const match = days.match(/(\d+)/);
  if (match && parseInt(match[1]) > 10) score += 5;
  return Math.min(score, 100);
}

export function difficultyLabel(score: number, locale: 'en' | 'es' = 'en'): string {
  if (locale === 'es') {
    if (score >= 80) return 'Extrema';
    if (score >= 65) return 'Muy Alta';
    if (score >= 50) return 'Alta';
    if (score >= 35) return 'Moderada';
    return 'Baja';
  }
  if (score >= 80) return 'Extreme';
  if (score >= 65) return 'Very High';
  if (score >= 50) return 'High';
  if (score >= 35) return 'Moderate';
  return 'Low';
}

/**
 * Build the difficulty comparison: this state + 4 reference states.
 */
export function buildDifficultyScale(currentState: any, allStates: Record<string, any>, locale: 'en' | 'es' = 'en'): DifficultyEntry[] {
  const taxClearanceLabel = locale === 'es' ? 'Liquidaci\u00F3n Fiscal' : 'Tax Clearance';
  const standardLabel = locale === 'es' ? 'Est\u00E1ndar' : 'Standard';

  const clearance = (required: boolean | null) => required === null
    ? (locale === 'es' ? 'Según la entidad' : 'By entity')
    : required ? taxClearanceLabel : standardLabel;
  const currentScore = computeDifficulty(currentState);
  const currentEntry: DifficultyEntry = {
    state: currentState.name,
    slug: currentState.slug,
    difficulty: difficultyLabel(currentScore, locale),
    label: `${currentState.agencyAbbr || currentState.agency.split(' ').pop()} + ${clearance(currentState.tax?.clearanceRequired)}`,
    bar: currentScore,
  };

  const refs = ['CA', 'NY', 'FL', 'WY'].filter(c => c !== currentState.code);
  const refEntries: DifficultyEntry[] = refs.slice(0, 4).map(code => {
    const st = allStates[code];
    if (!st) return null;
    const sc = computeDifficulty(st);
    return {
      state: st.name,
      slug: st.slug,
      difficulty: difficultyLabel(sc, locale),
      label: `${st.agencyAbbr || ''} + ${clearance(st.tax?.clearanceRequired)}`,
      bar: sc,
    };
  }).filter(Boolean) as DifficultyEntry[];

  const all = [currentEntry, ...refEntries];
  all.sort((a, b) => b.bar - a.bar);
  return all;
}

/**
 * Derive pros and cons for this specific state.
 */
export function deriveStateTraits(s: any, locale: 'en' | 'es' = 'en'): { pros: string[]; cons: string[] } {
  const pros: string[] = [];
  const cons: string[] = [];
  const isEs = locale === 'es';

  // State summaries apply to the two domestic routes in this guide.
  if (s.tax?.clearanceRequired == null) {
    cons.push((isEs ? s.es.tax_notes : s.tax.notes) || s.clearanceLabel);
  } else if (s.tax.clearanceRequired) {
    cons.push(isEs
      ? `Confirma los requisitos de autorización fiscal con ${s.tax.taxAgency}`
      : `Check clearance requirements with ${s.tax.taxAgency}`);
  } else {
    pros.push(isEs
      ? 'Los trámites de LLC y corporación indicados no exigen adjuntar un certificado fiscal'
      : 'The listed LLC and corporation filings require no tax certificate attachment');
  }
  if (s.filingChannel === 'upload_or_mail') {
    pros.push(isEs ? 'Se pueden enviar documentos electrónicamente para su revisión' : 'Electronic document submission available for review');
  } else if (s.entities?.llc?.onlineFiling) {
    pros.push(isEs ? 'Hay un trámite en línea para LLC que cumplan los requisitos' : 'Eligible LLCs can file online');
  } else if (s.filingChannel === 'mail_only' || s.filingChannel === 'mail_or_in_person') {
    cons.push(isEs ? 'Prepara los documentos para presentarlos en papel' : 'Prepare the documents for paper filing');
  }

  // Fees
  const llcFee = s.entities?.llc?.fee;
  if (llcFee === 0) {
    const label = isEs ? 'Tarifa de disolución de LLC' : 'LLC dissolution filing fee';
    pros.push([label, money(llcFee, locale), s.filings?.llc.fee.basis].filter(Boolean).join(' · '));
  } else if (llcFee != null && llcFee <= 30) {
    pros.push(isEs
      ? `Tarifa baja de disoluci\u00F3n de LLC (${money(llcFee, locale)})`
      : `Low LLC dissolution fee (${money(llcFee, locale)})`);
  } else if (llcFee > 100) {
    cons.push(isEs
      ? `Tarifa alta de disoluci\u00F3n de LLC (${money(llcFee, locale)})`
      : `High LLC dissolution fee (${money(llcFee, locale)})`);
  }

  if (s.timeline?.expeditedAvailable === true) {
    pros.push(isEs ? 'Hay opciones de trámite acelerado para solicitudes elegibles' : 'Expedited service is available for eligible filings');
  } else if (s.timeline?.expeditedAvailable === false) {
    cons.push(isEs ? 'Sin opción de procesamiento acelerado' : 'No expedited processing option');
  }

  // Publication
  if (s.requirements?.publicationRequired === false) {
    pros.push(isEs
      ? 'Sin requisito de publicaci\u00F3n'
      : 'No publication requirement');
  } else if (s.requirements?.publicationRequired) {
    cons.push(isEs
      ? `Publicaci\u00F3n requerida: ${s.es?.publicationDetails || 'Consulta los requisitos de publicación'}`
      : `Publication required: ${s.requirements.publicationDetails || 'Must publish notice of dissolution'}`);
  }

  // Winding up
  if (s.requirements?.windingUpPeriod) {
    const period = isEs ? s.es?.windingUpPeriod || s.requirements.windingUpPeriod : s.requirements.windingUpPeriod;
    cons.push(isEs
      ? `Per\u00EDodo de liquidaci\u00F3n: ${period}`
      : `Winding up period: ${period}`);
  }

  return { pros: pros.slice(0, 5), cons: cons.slice(0, 5) };
}

/**
 * Build cost categories specific to a state.
 */
export function buildCostCategories(s: any, locale: 'en' | 'es' = 'en') {
  const isEs = locale === 'es';
  const speed = s.expedite?.length
    ? s.expedite.map((tier: { tier: string; fee: number | null; turnaround: string }) =>
      `${tier.tier} · ${money(tier.fee, locale)} · ${tier.turnaround}`)
    : s.timeline?.expeditedAvailable === true
      ? [`${isEs ? 'Trámite acelerado' : 'Expedited processing'} · ${money(s.timeline.expeditedFee, locale)}`]
      : [];
  const filing = (key: 'llc' | 'corporation', label: string) =>
    [label, money(s.entities[key].fee, locale), s.filings?.[key].fee.basis].filter(Boolean).join(' · ');
  const taxNote = isEs ? s.es?.tax_notes : s.tax?.notes;
  const result = [
    {
      name: isEs ? 'Tarifas de presentación' : 'Filing fees',
      items: [filing('llc', 'LLC'), filing('corporation', isEs ? 'Corporación' : 'Corporation')],
      color: '#B8292F',
    },
    {
      name: isEs ? 'Obligaciones fiscales' : 'Tax obligations',
      items: [
        `${isEs ? 'Autorización fiscal' : 'Tax clearance'} · ${s.clearanceLabel}`,
        `${isEs ? 'Declaración final' : 'Final return'} · ${s.finalReturnLabel}`,
        ...(taxNote ? [taxNote] : []),
      ],
      color: '#2E5378',
    },
  ];
  if (speed.length) result.push({
    name: isEs ? 'Tramitación acelerada opcional' : 'Optional expedited service',
    items: speed, color: '#151515',
  });
  if (s.stateTraps?.length) result.push({
    name: isEs ? 'Antes de presentar' : 'Before you file',
    items: s.stateTraps.map((t: { description: string; deadline: string | null }) =>
      [t.description, t.deadline].filter(Boolean).join(' ')),
    color: '#525252',
  });
  return result;
}

/**
 * Build guide contents list from state data.
 */
export function buildGuideContents(s: any, locale: 'en' | 'es' = 'en'): Array<{ text: string; hot: boolean }> {
  const items: Array<{ text: string; hot: boolean }> = [];
  const isEs = locale === 'es';
  const where = inPlace(s.code, s.name, locale);

  items.push({
    text: isEs
      ? `Disoluci\u00F3n de LLC Paso a Paso ${where}: ${s.entities?.llc?.formName || 'Articles of Dissolution'}`
      : `Step-by-Step LLC Dissolution ${where}: ${s.entities?.llc?.formName || 'Articles of Dissolution'}`,
    hot: true,
  });
  items.push({
    text: isEs
      ? `Proceso de Disoluci\u00F3n de Corporaci\u00F3n: Aprobación y presentación ante ${s.agency}`
      : `Corporation Dissolution Process: Approvals and Filing with ${s.agency}`,
    hot: false,
  });
  items.push({
    text: s.tax?.clearanceRequired
      ? (isEs
        ? `Liquidaci\u00F3n Fiscal de la ${s.tax.taxAgency}: Requisitos, Plazos y Errores Comunes`
        : `Tax Clearance from ${s.tax.taxAgency}: Requirements, Timeline & Common Pitfalls`)
      : (isEs
        ? `Obligaciones Fiscales ${where}: Lo Que Debes Presentar Antes y Despu\u00E9s de la Disoluci\u00F3n`
        : `${s.name} Tax Obligations: What You Must File Before and After Dissolution`),
    hot: s.tax?.clearanceRequired || false,
  });
  items.push({
    text: isEs
      ? `Tarifas y opciones de presentación ${where}`
      : `${s.name} filing fees and filing options`,
    hot: false,
  });
  items.push({
    text: isEs
      ? `Requisitos de Notificaci\u00F3n a Acreedores ${where}: Aviso Legal y Plazos`
      : `Creditor Notification Requirements ${where}: Statutory Notice & Legal Deadlines`,
    hot: true,
  });
  items.push({
    text: isEs
      ? `Notificaci\u00F3n a Empleados: ${(s.es?.employeeNotification || s.requirements?.employeeNotification)?.split('.')[0] || 'Cumplimiento de la Ley WARN'}`
      : `Employee Notification: ${s.requirements?.employeeNotification?.split('.')[0] || 'WARN Act Compliance'}`,
    hot: false,
  });
  items.push({
    text: isEs
      ? `Formularios y portales oficiales \u2014 ${s.entities?.llc?.formNumber || 'LLC'} y ${s.entities?.corporation?.formNumber || 'Corp'}`
      : `Official forms and filing portals \u2014 ${s.entities?.llc?.formNumber || 'LLC'} & ${s.entities?.corporation?.formNumber || 'Corp'}`,
    hot: true,
  });
  items.push({
    text: isEs
      ? `Pasos Post-Disoluci\u00F3n: Agente Registrado, Cuentas Bancarias y Cierre de Cuenta Comercial del IRS`
      : `Post-Dissolution Steps: Registered Agent, Bank Accounts & Closing Your IRS Business Account`,
    hot: false,
  });
  items.push({
    text: isEs
      ? `Errores Comunes ${where} que Generan Auditor\u00EDas, Multas y Responsabilidad Personal`
      : `${s.name} Common Mistakes That Trigger Audits, Penalties & Personal Liability`,
    hot: false,
  });
  items.push({
    text: isEs
      ? `Cronograma Completo: Desde el Voto para Disolver Hasta el Certificado de Disoluci\u00F3n ${where}`
      : `Complete Timeline: From Vote to Dissolve Through Certificate of Dissolution ${where}`,
    hot: false,
  });

  return items;
}

/**
 * Get related states in the same region.
 */
export function getRelatedStates(code: string, count = 6): RelatedState[] {
  let region = '';
  for (const [r, codes] of Object.entries(REGIONS)) {
    if (codes.includes(code)) {
      region = r;
      break;
    }
  }

  const regionCodes = REGIONS[region] || [];
  const related = regionCodes
    .filter(c => c !== code)
    .slice(0, count)
    .map(c => ({
      name: STATE_NAMES[c] || c,
      slug: slugify(STATE_NAMES[c] || c),
      code: c,
    }));

  // If not enough from same region, add popular states
  if (related.length < count) {
    const popular = ['CA', 'TX', 'NY', 'FL', 'DE', 'IL', 'WA', 'GA'];
    for (const c of popular) {
      if (related.length >= count) break;
      if (c !== code && !related.find(r => r.code === c)) {
        related.push({
          name: STATE_NAMES[c],
          slug: slugify(STATE_NAMES[c]),
          code: c,
        });
      }
    }
  }

  return related.slice(0, count);
}
