import { states } from './data/state-view';
import type { MapStateItem } from '../components/UsShutdownMap';

export const ANNOTATED_STATE_CODES = new Set(['CA', 'DE', 'TX', 'FL', 'NY']);

export function mapStatesData(): MapStateItem[] {
  return states.map((s) => {
    const gates = s.tax?.gates;
    const byEntityClearance = Boolean(gates && gates.llc !== gates.corporation);
    return {
      code: s.code,
      name: s.name,
      slug: s.slug,
      agency: s.agency,
      llcFee: s.entities?.llc?.fee ?? null,
      corpFee: s.entities?.corporation?.fee ?? null,
      clearance: s.tax?.clearanceRequired ?? null,
      byEntityClearance,
      onlineFiling: Boolean(s.entities?.llc?.onlineFiling),
      hasAnnotatedForm: ANNOTATED_STATE_CODES.has(s.code),
    };
  });
}
