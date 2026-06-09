/**
 * ISO 3166-1 alpha-2 code map for all 48 WC 2026 teams + common alternates.
 * flagcdn.com/{iso}.png serves high-quality PNGs.
 */
const NAME_TO_ISO: Record<string, string> = {
  // Group A
  'Mexico': 'mx', 'South Africa': 'za', 'South Korea': 'kr', 'Korea Republic': 'kr',
  'Czech Republic': 'cz', 'Czechia': 'cz',
  // Group B
  'Bosnia and Herzegovina': 'ba', 'Bosnia and Herzegov': 'ba', 'Canada': 'ca', 'Qatar': 'qa',
  'Switzerland': 'ch',
  // Group C
  'Brazil': 'br', 'Haiti': 'ht', 'Morocco': 'ma', 'Scotland': 'gb-sct',
  // Group D
  'Australia': 'au', 'Paraguay': 'py', 'Turkey': 'tr', 'Türkiye': 'tr', 'USA': 'us',
  'United States': 'us',
  // Group E
  'Curacao': 'cw', 'Curaçao': 'cw', 'Ecuador': 'ec', 'Germany': 'de', 'Ivory Coast': 'ci',
  "Côte d'Ivoire": 'ci',
  // Group F
  'Japan': 'jp', 'Netherlands': 'nl', 'Sweden': 'se', 'Tunisia': 'tn',
  // Group G
  'Belgium': 'be', 'Egypt': 'eg', 'Iran': 'ir', 'New Zealand': 'nz',
  // Group H
  'Cape Verde': 'cv', 'Saudi Arabia': 'sa', 'Spain': 'es', 'Uruguay': 'uy',
  // Group I
  'France': 'fr', 'Iraq': 'iq', 'Norway': 'no', 'Senegal': 'sn',
  // Group J
  'Algeria': 'dz', 'Argentina': 'ar', 'Austria': 'at', 'Jordan': 'jo',
  // Group K
  'Colombia': 'co', 'DR Congo': 'cd', 'Congo DR': 'cd', 'Portugal': 'pt', 'Uzbekistan': 'uz',
  // Group L
  'Croatia': 'hr', 'England': 'gb-eng', 'Ghana': 'gh', 'Panama': 'pa',
  // Additional common nations
  'Italy': 'it', 'Chile': 'cl', 'Peru': 'pe', 'Bolivia': 'bo', 'Venezuela': 've',
  'Costa Rica': 'cr', 'Serbia': 'rs', 'Poland': 'pl', 'Denmark': 'dk', 'Wales': 'gb-wls',
  'Cameroon': 'cm', 'Nigeria': 'ng', 'Mali': 'ml', 'Indonesia': 'id',
  'TBD': '', 'Unknown': '',
};

/**
 * Returns a flagcdn.com URL for the given team name.
 * Falls back to a transparent placeholder SVG if no mapping found.
 */
export function getFlagUrl(teamName: string, size: 'w20' | 'w40' | 'w80' | 'w160' = 'w40'): string {
  if (!teamName) return getFallbackFlag();
  const iso = NAME_TO_ISO[teamName] || NAME_TO_ISO[teamName.trim()];
  if (!iso) return getFallbackFlag();
  return `https://flagcdn.com/${size}/${iso}.png`;
}

/**
 * Returns the ISO code for a team name.
 */
export function getIsoCode(teamName: string): string {
  return NAME_TO_ISO[teamName] || NAME_TO_ISO[teamName?.trim()] || '';
}

/**
 * Inline SVG placeholder when no flag found — neutral grey rectangle.
 */
function getFallbackFlag(): string {
  return 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"%3E%3Crect width="4" height="3" fill="%23333344"/%3E%3C/svg%3E';
}

/** Legacy emoji fallback kept for GroupCard until fully migrated */
export function getFlag(teamName: string): string {
  const iso = getIsoCode(teamName);
  if (!iso || iso.startsWith('gb-')) return '🏳️';
  // Convert ISO to regional indicator emoji
  return iso.toUpperCase().split('').map(c =>
    String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)
  ).join('');
}
