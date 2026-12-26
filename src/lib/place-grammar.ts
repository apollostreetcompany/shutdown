import type { Locale } from './data/state-view';

export function inPlace(code: string, name: string, locale: Locale): string {
  if (locale === 'es') return code === 'DC' ? `en el ${name}` : `en ${name}`;
  return code === 'DC' ? `in the ${name}` : `in ${name}`;
}

export function forPlace(code: string, name: string, locale: Locale): string {
  if (locale === 'es') return code === 'DC' ? `para el ${name}` : `para ${name}`;
  return code === 'DC' ? `for the ${name}` : `for ${name}`;
}

export function ofPlace(code: string, name: string, locale: Locale): string {
  if (locale === 'es') return code === 'DC' ? `del ${name}` : `de ${name}`;
  return code === 'DC' ? `of the ${name}` : `of ${name}`;
}

/** English indefinite article for a jurisdiction used as an adjective, as in "a Texas LLC" or "an Ohio LLC". */
export function aPlace(name: string): string {
  return `${/^[AEIO]/.test(name) ? 'an' : 'a'} ${name}`;
}
