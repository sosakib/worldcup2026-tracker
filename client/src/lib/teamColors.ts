/**
 * Primary flag colors for all 48 WC 2026 teams.
 * Used to generate dynamic radial-gradient backgrounds when a team is selected.
 * Colors are intentionally saturated — opacity is kept very low (0.10–0.15) at render time.
 */
export interface TeamColors {
  colors: string[];
  name: string;
}

export const TEAM_COLORS: Record<string, TeamColors> = {
  // Group A
  mx: { colors: ['#006847', '#CE1126', '#FFFFFF'], name: 'Mexico' },
  za: { colors: ['#007A4D', '#FFB612', '#DE3831'], name: 'South Africa' },
  kr: { colors: ['#003478', '#CD2E3A', '#FFFFFF'], name: 'South Korea' },
  cz: { colors: ['#D7141A', '#FFFFFF', '#11457E'], name: 'Czech Republic' },
  // Group B
  ba: { colors: ['#002395', '#FFCC00', '#009A44'], name: 'Bosnia and Herzegovina' },
  ca: { colors: ['#FF0000', '#FFFFFF', '#FF0000'], name: 'Canada' },
  qa: { colors: ['#8D1B3D', '#FFFFFF', '#8D1B3D'], name: 'Qatar' },
  ch: { colors: ['#FF0000', '#FFFFFF', '#FF0000'], name: 'Switzerland' },
  // Group C
  br: { colors: ['#009C3B', '#FFDF00', '#002776'], name: 'Brazil' },
  ht: { colors: ['#00209F', '#D21034', '#FFFFFF'], name: 'Haiti' },
  ma: { colors: ['#C1272D', '#006233', '#FFFFFF'], name: 'Morocco' },
  'gb-sct': { colors: ['#003087', '#FFFFFF', '#003087'], name: 'Scotland' },
  // Group D
  au: { colors: ['#00008B', '#FFCD00', '#FF0000'], name: 'Australia' },
  py: { colors: ['#D52B1E', '#FFFFFF', '#0038A8'], name: 'Paraguay' },
  tr: { colors: ['#E30A17', '#FFFFFF', '#E30A17'], name: 'Turkey' },
  us: { colors: ['#B22234', '#FFFFFF', '#3C3B6E'], name: 'USA' },
  // Group E
  cw: { colors: ['#002B7F', '#F9E814', '#FFFFFF'], name: 'Curaçao' },
  ec: { colors: ['#FFD100', '#034EA2', '#EF3340'], name: 'Ecuador' },
  de: { colors: ['#000000', '#DD0000', '#FFCE00'], name: 'Germany' },
  ci: { colors: ['#F77F00', '#FFFFFF', '#009A44'], name: "Côte d'Ivoire" },
  // Group F
  jp: { colors: ['#BC002D', '#FFFFFF', '#BC002D'], name: 'Japan' },
  nl: { colors: ['#AE1C28', '#FFFFFF', '#21468B'], name: 'Netherlands' },
  se: { colors: ['#006AA7', '#FECC02', '#006AA7'], name: 'Sweden' },
  tn: { colors: ['#E70013', '#FFFFFF', '#E70013'], name: 'Tunisia' },
  // Group G
  be: { colors: ['#000000', '#FAE042', '#EF3340'], name: 'Belgium' },
  eg: { colors: ['#CE1126', '#FFFFFF', '#000000'], name: 'Egypt' },
  ir: { colors: ['#239F40', '#FFFFFF', '#DA0000'], name: 'Iran' },
  nz: { colors: ['#00247D', '#CC142B', '#FFFFFF'], name: 'New Zealand' },
  // Group H
  cv: { colors: ['#003893', '#CF2027', '#F7D116'], name: 'Cape Verde' },
  sa: { colors: ['#006C35', '#FFFFFF', '#006C35'], name: 'Saudi Arabia' },
  es: { colors: ['#AA151B', '#F1BF00', '#AA151B'], name: 'Spain' },
  uy: { colors: ['#FFFFFF', '#5BA4CF', '#FFFFFF'], name: 'Uruguay' },
  // Group I
  fr: { colors: ['#002395', '#FFFFFF', '#ED2939'], name: 'France' },
  iq: { colors: ['#CE1126', '#FFFFFF', '#000000'], name: 'Iraq' },
  no: { colors: ['#EF2B2D', '#FFFFFF', '#002868'], name: 'Norway' },
  sn: { colors: ['#00853F', '#FDEF42', '#E31B23'], name: 'Senegal' },
  // Group J
  dz: { colors: ['#006233', '#FFFFFF', '#D21034'], name: 'Algeria' },
  ar: { colors: ['#74ACDF', '#FFFFFF', '#74ACDF'], name: 'Argentina' },
  at: { colors: ['#ED2939', '#FFFFFF', '#ED2939'], name: 'Austria' },
  jo: { colors: ['#007A3D', '#FFFFFF', '#000000'], name: 'Jordan' },
  // Group K
  cm: { colors: ['#007A5E', '#CE1126', '#FCD116'], name: 'Cameroon' },
  cl: { colors: ['#D52B1E', '#FFFFFF', '#003087'], name: 'Chile' },
  co: { colors: ['#FCD116', '#003087', '#CE1126'], name: 'Colombia' },
  gh: { colors: ['#006B3F', '#FCD116', '#EF3340'], name: 'Ghana' },
  // Group L
  pt: { colors: ['#006600', '#FF0000', '#FFFFFF'], name: 'Portugal' },
  rs: { colors: ['#C6363C', '#0C4076', '#FFFFFF'], name: 'Serbia' },
  si: { colors: ['#003DA5', '#FFFFFF', '#ED1C24'], name: 'Slovenia' },
  ve: { colors: ['#CF142B', '#00247D', '#FFCD00'], name: 'Venezuela' },
};

/** Get team colors by ISO code. Falls back to neutral purple/blue. */
export function getTeamColors(iso: string): string[] {
  return TEAM_COLORS[iso]?.colors ?? ['#6b3fa0', '#1a3a6b', '#0a0a0f'];
}

/** Build a CSS background value from team colors (radial gradients). */
export function buildTeamGradient(iso: string): string {
  const colors = getTeamColors(iso);
  const [c1, c2, c3] = colors.map(c => hexToRgba(c, 0.14));
  const c3val = c3 ?? hexToRgba(colors[0], 0.08);
  return [
    `radial-gradient(ellipse at 15% 20%, ${c1} 0%, transparent 55%)`,
    `radial-gradient(ellipse at 85% 15%, ${c2} 0%, transparent 50%)`,
    `radial-gradient(ellipse at 50% 85%, ${c3val} 0%, transparent 55%)`,
    `radial-gradient(ellipse at 80% 80%, ${c1} 0%, transparent 45%)`,
    'var(--bg-primary)',
  ].join(', ');
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
