// Titles, descriptions and filing labels for the state manuals. Every value comes from the verified registry.
import { money } from './data/money';
import type { Locale, StateView, TaxGate } from './data/state-view';
import { aPlace, inPlace } from './place-grammar';

type EntityKey = 'llc' | 'corporation';

/** Agency form number with a readable prefix. Some numbers, such as "SOS FORM 0080", already include one. */
export function formLabel(number: string | null, locale: Locale): string | null {
  if (!number) return null;
  if (locale === 'es' && number.startsWith('Form ')) return 'Formulario ' + number.slice(5);
  if (/form/i.test(number)) return number;
  return (locale === 'es' ? 'Formulario ' : 'Form ') + number;
}

/** "Form 651, $40", or "$100 filing fee" when the agency publishes no form number. */
export function formAndFee(state: StateView, key: EntityKey): string {
  const { formNumber, fee } = state.entities[key];
  const form = formLabel(formNumber, state.locale);
  const amount = fee == null ? null : money(fee, state.locale);
  if (form) return amount ? `${form}, ${amount}` : form;
  if (!amount) return state.locale === 'es' ? 'tarifa no publicada' : 'fee not published';
  return state.locale === 'es' ? `tarifa de ${amount}` : `${amount} filing fee`;
}

const TAX_STEPS: Record<NonNullable<TaxGate['type']>, Record<Locale, string>> = {
  none: { en: 'No tax certificate to attach', es: 'Sin certificado fiscal que adjuntar' },
  taxes_current_no_certificate: {
    en: 'No certificate, but taxes must be current',
    es: 'Sin certificado, pero con los impuestos al día',
  },
  certificate_before_filing: {
    en: 'Get the tax certificate before you file',
    es: 'Obtén el certificado fiscal antes de presentar',
  },
  certificate_before_approval: {
    en: 'Tax certificate required for approval',
    es: 'Certificado fiscal necesario para la aprobación',
  },
  consent_with_filing: {
    en: 'Include the listed tax document with the filing',
    es: 'Incluye el documento fiscal indicado con el trámite',
  },
  agency_release_after_application: {
    en: 'The filing office requests tax releases after you file',
    es: 'La oficina solicita las autorizaciones fiscales después de que presentes',
  },
};

/** Search results cut descriptions near this length, so long form names give way to form numbers. */
const DESCRIPTION_LENGTH = 165;

/** LLC and corporation rules differ in some states, so describe each entity's gate on its own. */
export function taxStep(state: StateView, key: EntityKey): { text: string; form: string | null } {
  const gate = state.filings?.[key].taxGate;
  if (!gate) return { text: state.clearanceLabel, form: null };
  if (!gate.type) return { text: state.locale === 'es' ? 'Sin verificar' : 'Not verified', form: null };
  return { text: TAX_STEPS[gate.type][state.locale], form: gate.form };
}

export function stateSeo(state: StateView) {
  const { name, code, agency, entities, locale, clearanceLabel } = state;
  const llc = formAndFee(state, 'llc');
  const corporation = formAndFee(state, 'corporation');
  const number = formLabel(entities.llc.formNumber, locale);

  if (locale === 'es') {
    const where = inPlace(code, name, 'es');
    // Official form and agency names are English. Keep them in the page body, not in the Spanish search fields.
    return {
      title: `Cómo cerrar una LLC ${where} (${llc}) o una corporación`,
      heading: `Cómo disolver una LLC o corporación ${where}`,
      description: `Cierra una LLC ${where} (${llc}) o una corporación (${corporation}). Liquidación fiscal: ${clearanceLabel}. Pasos en español y formularios oficiales.`,
      keywords: [`cerrar una LLC ${where}`, `disolver una LLC ${where}`, `cerrar una empresa ${where}`,
        `disolver una corporación ${where}`, number].filter((k): k is string => Boolean(k)),
    };
  }
  const describe = (llcFiling: string, corporationFiling: string) =>
    `Dissolve ${aPlace(name)} LLC: ${llcFiling}. Corporation: ${corporationFiling}. Tax clearance: ${clearanceLabel}. File with the ${agency}.`;
  const named = describe(`${entities.llc.formName} (${llc})`, `${entities.corporation.formName} (${corporation})`);
  return {
    title: `Dissolve ${aPlace(name)} LLC (${llc}) or Corporation`,
    heading: `How to Dissolve ${aPlace(name)} LLC or Corporation`,
    description: named.length <= DESCRIPTION_LENGTH ? named : describe(llc, corporation),
    keywords: [`dissolve ${name} LLC`, `${name} LLC dissolution`, `dissolve ${name} corporation`,
      `${entities.llc.formName} ${name}`, number, agency].filter((k): k is string => Boolean(k)),
  };
}
