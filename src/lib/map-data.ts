import { states, stateView, type Locale } from './data/state-view';
import type { MapStateItem } from '../components/UsShutdownMap';

export const ANNOTATED_STATE_CODES = new Set(['CA', 'DE', 'TX', 'FL', 'NY']);

export function mapStatesData(locale: Locale = 'en'): MapStateItem[] {
  return states
    .map((s) => {
      const view = stateView(s.code, locale);
      const gates = view.tax?.gates;
      const byEntityClearance = Boolean(gates && gates.llc !== gates.corporation);
      return {
        code: view.code,
        name: view.name,
        slug: view.slug,
        agency: view.agency,
        llcFee: view.entities?.llc?.fee ?? null,
        corpFee: view.entities?.corporation?.fee ?? null,
        clearance: view.tax?.clearanceRequired ?? null,
        byEntityClearance,
        onlineFiling: Boolean(view.entities?.llc?.onlineFiling),
        hasAnnotatedForm: ANNOTATED_STATE_CODES.has(view.code),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}
