export type PhoneCountry = {
  iso2: string;
  nameAr: string;
  dialCode: string;
  flag: string;
};

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { iso2: 'IQ', nameAr: 'العراق', dialCode: '+964', flag: '🇮🇶' },
  { iso2: 'SA', nameAr: 'السعودية', dialCode: '+966', flag: '🇸🇦' },
  { iso2: 'AE', nameAr: 'الإمارات', dialCode: '+971', flag: '🇦🇪' },
  { iso2: 'KW', nameAr: 'الكويت', dialCode: '+965', flag: '🇰🇼' },
  { iso2: 'QA', nameAr: 'قطر', dialCode: '+974', flag: '🇶🇦' },
  { iso2: 'BH', nameAr: 'البحرين', dialCode: '+973', flag: '🇧🇭' },
  { iso2: 'OM', nameAr: 'عُمان', dialCode: '+968', flag: '🇴🇲' },
  { iso2: 'JO', nameAr: 'الأردن', dialCode: '+962', flag: '🇯🇴' },
  { iso2: 'LB', nameAr: 'لبنان', dialCode: '+961', flag: '🇱🇧' },
  { iso2: 'SY', nameAr: 'سوريا', dialCode: '+963', flag: '🇸🇾' },
  { iso2: 'PS', nameAr: 'فلسطين', dialCode: '+970', flag: '🇵🇸' },
  { iso2: 'YE', nameAr: 'اليمن', dialCode: '+967', flag: '🇾🇪' },
  { iso2: 'EG', nameAr: 'مصر', dialCode: '+20', flag: '🇪🇬' },
  { iso2: 'SD', nameAr: 'السودان', dialCode: '+249', flag: '🇸🇩' },
  { iso2: 'LY', nameAr: 'ليبيا', dialCode: '+218', flag: '🇱🇾' },
  { iso2: 'TN', nameAr: 'تونس', dialCode: '+216', flag: '🇹🇳' },
  { iso2: 'DZ', nameAr: 'الجزائر', dialCode: '+213', flag: '🇩🇿' },
  { iso2: 'MA', nameAr: 'المغرب', dialCode: '+212', flag: '🇲🇦' },
  { iso2: 'MR', nameAr: 'موريتانيا', dialCode: '+222', flag: '🇲🇷' },
  { iso2: 'SO', nameAr: 'الصومال', dialCode: '+252', flag: '🇸🇴' },
  { iso2: 'DJ', nameAr: 'جيبوتي', dialCode: '+253', flag: '🇩🇯' },
  { iso2: 'KM', nameAr: 'جزر القمر', dialCode: '+269', flag: '🇰🇲' },
  { iso2: 'IR', nameAr: 'إيران', dialCode: '+98', flag: '🇮🇷' },
  { iso2: 'TR', nameAr: 'تركيا', dialCode: '+90', flag: '🇹🇷' },
  { iso2: 'GB', nameAr: 'المملكة المتحدة', dialCode: '+44', flag: '🇬🇧' },
  { iso2: 'DE', nameAr: 'ألمانيا', dialCode: '+49', flag: '🇩🇪' },
  { iso2: 'FR', nameAr: 'فرنسا', dialCode: '+33', flag: '🇫🇷' },
  { iso2: 'NL', nameAr: 'هولندا', dialCode: '+31', flag: '🇳🇱' },
  { iso2: 'SE', nameAr: 'السويد', dialCode: '+46', flag: '🇸🇪' },
  { iso2: 'US', nameAr: 'الولايات المتحدة', dialCode: '+1', flag: '🇺🇸' },
  { iso2: 'CA', nameAr: 'كندا', dialCode: '+1', flag: '🇨🇦' },
  { iso2: 'AU', nameAr: 'أستراليا', dialCode: '+61', flag: '🇦🇺' },
  { iso2: 'IN', nameAr: 'الهند', dialCode: '+91', flag: '🇮🇳' },
  { iso2: 'PK', nameAr: 'باكستان', dialCode: '+92', flag: '🇵🇰' },
];

export function phoneCountry(iso2: string): PhoneCountry {
  return PHONE_COUNTRIES.find((country) => country.iso2 === iso2) ?? PHONE_COUNTRIES[0];
}

export function buildE164(dialCode: string, localNumber: string): string {
  const cleanedDial = `+${dialCode.replace(/\D/g, '')}`;
  const cleanedLocal = localNumber.replace(/\D/g, '').replace(/^0+/, '');
  return `${cleanedDial}${cleanedLocal}`;
}

export function looksLikeE164(value: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(value);
}
