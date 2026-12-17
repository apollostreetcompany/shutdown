export function money(value: number | null | undefined, locale: 'en' | 'es' = 'en'): string {
  if (value == null || !Number.isFinite(value)) {
    return locale === 'es' ? 'No publicada' : 'Not published';
  }
  return '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
