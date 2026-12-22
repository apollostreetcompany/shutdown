// Server-only. Import types with "import type" from hydrated components.
import registry from '../../../data/states/index.json';
import offers from '../../../data/offers.json';
import { buildDifficultyScale, buildCostCategories, buildGuideContents, deriveStateTraits, getRelatedStates } from '../guide-helpers';

export type Locale = 'en' | 'es';
// "online" confirms an online route without claiming that paper is unavailable.
export type FilingChannel = 'upload_or_mail' | 'online' | 'online_only' | 'mail_only' | 'online_or_mail' | 'in_person' | 'mail_or_in_person';
export interface TaxGate {
  type: 'certificate_before_filing' | 'certificate_before_approval' | 'consent_with_filing' | 'agency_release_after_application' | 'taxes_current_no_certificate' | 'none' | null;
  unverifiedReason?: string;
  agency: string | null;
  form: string | null;
  formUrl?: string;
  typicalWait: string | null;
}
export interface Fee { amount: number | null; basis: string; sourceId: string }
interface Entity {
  onlineFiling: boolean;
  onlineFilingUrl: string | null;
  notes: string | null;
  formName: string;
  formNumber: string | null;
  formUrl: string | null;
  portalUrl?: string;
  portalInstruction?: string;
  steps: string[];
}
export function filingUrl(entity: Entity) {
  return entity.formUrl ?? entity.portalUrl ?? null;
}
export interface Filing extends Entity {
  fee: Fee;
  shortFormFee?: Fee;
  shortFormUrl?: string;
  handlingFee?: Fee;
  conditionalForm?: string;
  taxGate: TaxGate;
  sourceIds: string[];
  fieldTraps: string[];
}
export interface Trap {
  id: string;
  title: string;
  description: string;
  amount: number | null;
  deadline: string | null;
  formula: string | null;
  inputs: string[];
  derived?: { formula: string; inputs: Record<string, number> };
  sourceIds: string[];
}
interface DirectoryEntry {
  code: string;
  name: string;
  slug: string;
  website: string;
  agency: string;
  agencyAbbr: string | null;
  onlinePortal: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  tax: {
    clearanceRequired: boolean | null; finalReturnRequired: boolean | null; taxAgency: string;
    taxAgencyUrl: string | null; taxAgencyPhone: string | null; notes: string | null;
  };
  timeline: {
    standardProcessingDays: string; expeditedAvailable: boolean | null;
    expeditedProcessingDays: string | null; expeditedFee: number | null;
  };
  requirements: {
    publicationRequired: boolean | null; publicationDetails: string | null;
    creditorNotification: string | null; employeeNotification: string | null; windingUpPeriod: string | null;
    boardOrMemberApproval: string | null; registeredAgentNotes: string | null;
  };
}
interface Spanish {
  name?: string;
  llc_steps: string[]; corp_steps: string[]; llc_notes: string | null; corp_notes: string | null;
  tax_notes: string | null; publicationDetails?: string | null; creditorNotification?: string | null;
  employeeNotification?: string | null; boardOrMemberApproval?: string | null; windingUpPeriod?: string | null;
  registeredAgentNotes?: string | null;
}

type FilingKey = 'llc' | 'corporation' | 'nonprofit' | 'foreignEntity';
type Prefix = Exclude<FilingKey, 'corporation'> | 'corp';
type FilingTranslations = Record<`${Prefix}_steps`, string[]> &
  Record<`${Prefix}_notes`, string | null> & Record<`${Prefix}_feeBasis`, string> &
  Partial<Record<`${Prefix}_fieldTraps`, string[]>>;

export interface WaveState extends DirectoryEntry {
  schemaVersion: 2;
  requirements: DirectoryEntry['requirements'] & {
    creditorNoticePeriod: string | null; warnAct: string | null; registeredAgentCutoff: string | null; localPermitsAndDBA: string | null;
  };
  officialHosts: string[];
  filingChannel: FilingChannel;
  entities: Record<FilingKey, Filing>;
  taxAccounts: Record<'incomeFranchise' | 'salesTax' | 'payrollWithholding' | 'unemploymentSUTA', string> & { sourceIds: string[] };
  expedite: { tier: string; fee: number | null; turnaround: string; sourceId: string }[];
  stateTraps: Trap[];
  sources: { id: string; agency: string; title: string; url: string; retrievedAt: string; httpStatus: 200; sha256: string; snapshot: string; quote: string; coversFields: string[] }[];
  provenance: { waveId: string; lastVerified: string; oldestFactDate: string; verificationMethod: string };
  es: Spanish & FilingTranslations & {
    stateTraps: Trap[]; standardProcessingDays: string;
    taxAccounts: WaveState['taxAccounts']; expedite: WaveState['expedite'];
  };
}

interface Legacy extends DirectoryEntry {
  es: Partial<Spanish>;
  entities: Record<'llc' | 'corporation', Entity & { fee: number | null }>;
}
type Input = Legacy | WaveState;

function normalize(row: Input) {
  const { llc, corporation } = row.entities;
  const needsCertificate = (entity: Filing) => entity.taxGate.type === null ? null :
    ['certificate_before_filing', 'certificate_before_approval', 'consent_with_filing', 'agency_release_after_application'].includes(entity.taxGate.type);
  const gates = 'schemaVersion' in row ? {
    llc: needsCertificate(row.entities.llc),
    corporation: needsCertificate(row.entities.corporation),
  } : null;
  const amount = (fee: Fee | number | null) => typeof fee === 'number' || fee == null ? fee : fee.amount;
  return {
    code: row.code, name: row.name, slug: row.slug, website: row.website,
    agency: row.agency, agencyAbbr: row.agencyAbbr, onlinePortal: row.onlinePortal,
    phone: row.phone, email: row.email, address: row.address,
    entities: {
      llc: { ...llc, fee: amount(llc.fee) },
      corporation: { ...corporation, fee: amount(corporation.fee) },
    },
    tax: { ...row.tax, gates }, timeline: row.timeline, requirements: row.requirements, es: row.es,
  };
}

// JSON widens string enums to string. The content gate checks them before promotion.
const rows = registry as Record<string, Input>;
export const stateData = Object.fromEntries(Object.entries(rows).map(([code, row]) => [code, normalize(row)]));
export const states = Object.values(stateData).sort((a, b) => a.name.localeCompare(b.name));
/** The District of Columbia is a jurisdiction, not a state. */
export const stateCount = states.filter(s => s.code !== 'DC').length;
export const secretaryOfStateCount = states.filter(s => /Secretary of (?:the )?State/.test(s.agency)).length;
export function jurisdictionName(state: Pick<typeof states[number], 'name' | 'es'>, locale: Locale) {
  return locale === 'es' ? state.es.name ?? state.name : state.name;
}
export const formLinkCount = new Set(Object.values(rows).flatMap(row =>
  Object.values(row.entities).map(filingUrl).filter(Boolean))).size;

const fees = states.flatMap(s => Object.values(s.entities).map(e => e.fee)).filter((n): n is number => n !== null);
export const feeRange = fees.length ? [Math.min(...fees), Math.max(...fees)] : [];
export const clearanceCount = states.filter(s => s.tax.gates
  ? s.tax.gates.llc || s.tax.gates.corporation : s.tax.clearanceRequired).length;

function localizedFilings(row: WaveState, locale: Locale) {
  if (locale === 'en') return row.entities;
  const translate = (key: FilingKey): Filing => {
    const prefix = key === 'corporation' ? 'corp' : key;
    const filing = row.entities[key];
    return {
      ...filing,
      steps: row.es[`${prefix}_steps`],
      notes: row.es[`${prefix}_notes`],
      fieldTraps: row.es[`${prefix}_fieldTraps`] ?? [],
      fee: { ...filing.fee, basis: row.es[`${prefix}_feeBasis`] },
    };
  };
  return {
    llc: translate('llc'), corporation: translate('corporation'),
    nonprofit: translate('nonprofit'), foreignEntity: translate('foreignEntity'),
  };
}

export function dedupeOfficialSources<T extends { url: string; agency: string }>(sources: T[]): T[] {
  return sources.filter((source, index, all) =>
    all.findIndex(item => item.url === source.url && item.agency === source.agency) === index);
}

export function stateView(code: string, locale: Locale = 'en') {
  const row = rows[code];
  if (!row) throw new Error('Unknown jurisdiction ' + code);
  const v2 = 'schemaVersion' in row && row.schemaVersion === 2 ? row : null;
  const oldest = v2?.provenance.oldestFactDate ?? null;
  const spanish = locale === 'es';
  const localized = spanish && v2 ? v2.es : v2;
  const state = stateData[code];
  const { gates } = state.tax;
  const yesNo = (value: boolean | null) => value == null ? (spanish ? 'Sin verificar' : 'Not verified')
    : value ? (spanish ? 'Sí' : 'Yes') : 'No';
  return {
    ...state, locale, name: jurisdictionName(state, locale),
    clearanceLabel: gates && gates.llc !== gates.corporation
      ? `LLC ${yesNo(gates.llc)} · ${spanish ? 'Sociedades anónimas' : 'Corporation'} ${yesNo(gates.corporation)}`
      : yesNo(gates?.llc ?? state.tax.clearanceRequired),
    timeline: { ...state.timeline, standardProcessingDays: spanish && v2
      ? v2.es.standardProcessingDays : state.timeline.standardProcessingDays },
    verifiedAt: oldest,
    freshness: oldest
      ? (spanish ? 'Datos verificados al ' : 'Verified as of ') + oldest
      : spanish ? 'Datos de abril de 2026. Revisión en curso.' : 'Collected April 2026; re-verification in progress.',
    finalReturnLabel: yesNo(state.tax.finalReturnRequired),
    filings: v2 ? localizedFilings(v2, locale) : null,
    filingChannel: v2?.filingChannel ?? null,
    taxAccounts: localized?.taxAccounts ?? null,
    expedite: localized?.expedite ?? [],
    stateTraps: localized?.stateTraps ?? [],
    sources: v2?.sources.map(({ id, url, agency, title, retrievedAt }) => ({ id, url, agency, title, retrievedAt })) ?? [],
    officialSources: dedupeOfficialSources(
      v2?.sources.map(({ id, url, agency, title, retrievedAt }) => ({ id, url, agency, title, retrievedAt })) ?? []
    ),
  };
}
export type StateView = ReturnType<typeof stateView>;

export function guideView(s: StateView) {
  const { locale, code, slug, name, agency, agencyAbbr, website, onlinePortal, freshness, timeline } = s;
  const form = (key: 'llc' | 'corporation') => {
    const e = s.entities[key];
    return { fee: e.fee, basis: s.filings?.[key].fee.basis, formName: e.formName, formNumber: e.formNumber,
      formUrl: filingUrl(e), onlineFiling: e.onlineFiling };
  };
  return {
    state: {
      code, slug, name, agency, agencyAbbr, website, onlinePortal, freshness,
      timeline: { standardProcessingDays: timeline.standardProcessingDays },
      clearanceLabel: s.clearanceLabel,
      tax: { clearanceRequired: s.tax.clearanceRequired },
      entities: { llc: form('llc'), corporation: form('corporation') },
    },
    guideCheckoutUrl: `https://buy.stripe.com/${offers.guide.id}?client_reference_id=${code}-${locale}`,
    difficultyScale: buildDifficultyScale(s, stateData, locale),
    guideContents: buildGuideContents(s, locale),
    costCategories: buildCostCategories(s, locale),
    relatedStates: getRelatedStates(code),
    ...deriveStateTraits(s, locale),
  };
}
export type GuideView = ReturnType<typeof guideView>;

// Keep the multi-state tools small. Only the wizard needs step-by-step instructions.
export function comparisonView() {
  return states.map(({ code, name, slug, entities, timeline, requirements }) => {
    const { filings, clearanceLabel } = stateView(code);
    return {
      code, name, slug, clearanceLabel,
      entities: {
        llc: { fee: entities.llc.fee, basis: filings?.llc.fee.basis,
          formName: entities.llc.formName, onlineFiling: entities.llc.onlineFiling },
        corporation: { fee: entities.corporation.fee, basis: filings?.corporation.fee.basis },
      },
      timeline: { standardProcessingDays: timeline.standardProcessingDays, expeditedAvailable: timeline.expeditedAvailable },
      requirements: { publicationRequired: requirements.publicationRequired },
    };
  });
}
export type ComparisonState = ReturnType<typeof comparisonView>[number];

export function wizardView() {
  return Object.fromEntries(states.map(({ code, name, slug, agency, phone, website, entities, tax, timeline, requirements }) => {
    const { filings } = stateView(code);
    const filing = (key: 'llc' | 'corporation') => {
      const entity = entities[key];
      return {
        fee: entity.fee, basis: filings?.[key].fee.basis, formName: entity.formName, url: filingUrl(entity),
        onlineFiling: entity.onlineFiling, steps: entity.steps, notes: entity.notes,
        clearance: tax.gates ? tax.gates[key] : tax.clearanceRequired,
      };
    };
    return [code, {
      code, name, slug, agency, phone, website,
      entities: { llc: filing('llc'), corporation: filing('corporation') },
      tax: { taxAgency: tax.taxAgency, notes: tax.notes },
      timeline: { standardProcessingDays: timeline.standardProcessingDays },
      requirements: { employeeNotification: requirements.employeeNotification, creditorNotification: requirements.creditorNotification },
    }];
  }));
}
export type WizardStates = ReturnType<typeof wizardView>;
