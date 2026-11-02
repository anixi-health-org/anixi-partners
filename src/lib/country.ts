import { PROVINCES } from './labels';
import type { OrgKind } from '../services/types';

export type CountryCode = 'ZA' | 'KE';

export const COUNTRIES: { code: CountryCode; label: string }[] = [
  { code: 'ZA', label: 'South Africa' },
  { code: 'KE', label: 'Kenya' },
];

export const KENYA_COUNTIES = [
  'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu', 'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado',
  'Kakamega', 'Kericho', 'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui', 'Kwale', 'Laikipia', 'Lamu',
  'Machakos', 'Makueni', 'Mandera', 'Marsabit', 'Meru', 'Migori', 'Mombasa', "Murang'a", 'Nairobi', 'Nakuru',
  'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri', 'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River',
  'Tharaka-Nithi', 'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot',
];

export function countryCode(value: string | null | undefined): CountryCode {
  return value?.toUpperCase() === 'KE' ? 'KE' : 'ZA';
}

export function countryName(value: string | null | undefined): string {
  return COUNTRIES.find((c) => c.code === countryCode(value))?.label ?? 'South Africa';
}

/** Provinces in South Africa, counties in Kenya. */
export function regionsFor(country: string | null | undefined): { label: string; options: string[] } {
  return countryCode(country) === 'KE'
    ? { label: 'County', options: KENYA_COUNTIES }
    : { label: 'Province', options: PROVINCES };
}

export function registrationLabel(kind: OrgKind, country: string | null | undefined): string {
  if (countryCode(country) === 'KE') {
    return kind === 'insurer' ? 'IRA licence number' : 'Business registration number (BRS)';
  }
  return kind === 'insurer' ? 'CMS or FSCA registration number' : 'CIPC registration number';
}
