export type ColorName = 'rouge' | 'bleu' | 'jaune' | 'vert' | 'orange' | 'violet';

export interface PaletteColor {
  name: ColorName;
  hex: string;
}

export const PALETTE: readonly PaletteColor[] = [
  { name: 'rouge',  hex: '#E8001D' },
  { name: 'bleu',   hex: '#0057A8' },
  { name: 'jaune',  hex: '#FFD600' },
  { name: 'vert',   hex: '#00A651' },
  { name: 'orange', hex: '#F47920' },
  { name: 'violet', hex: '#6A0DAD' },
];

export function hexOf(name: ColorName): string {
  const color = PALETTE.find(c => c.name === name);
  if (!color) throw new Error(`Couleur inconnue : ${name}`);
  return color.hex;
}

/** Couleur aléatoire différente de la couleur actuelle */
export function pickOtherColor(currentHex: string): PaletteColor {
  const others = PALETTE.filter(c => c.hex.toLowerCase() !== currentHex.toLowerCase());
  return others[Math.floor(Math.random() * others.length)];
}