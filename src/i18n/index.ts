import type { Locale } from '../types';
import { en, type Messages } from './en';
import { es } from './es';

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'es'];

const dictionaries: Record<Locale, Messages> = {
  en,
  es,
};

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'es';
}

export function detectLocale(acceptLanguage: string | undefined | null): Locale {
  if (!acceptLanguage) return 'en';
  const lower = acceptLanguage.toLowerCase();
  if (lower.startsWith('es') || lower.includes(',es') || lower.includes(';es')) {
    return 'es';
  }
  return 'en';
}

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? dictionaries.en;
}
