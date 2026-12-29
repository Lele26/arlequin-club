export type ColorName = 'rouge' | 'bleu' | 'jaune' | 'vert';

export interface PaletteColor {
  name: ColorName;
  hex: string;
}

export const PALETTE: readonly PaletteColor[] = [
  { name: 'rouge',  hex: '#ED1C24' },
  { name: 'bleu',   hex: '#0055A4' },
  { name: 'jaune',  hex: '#FFD300' },
  { name: 'vert',   hex: '#009E49' },
];

export function hexOf(name: ColorName): string {
  const color = PALETTE.find(c => c.name === name);
  if (!color) throw new Error(`Couleur inconnue : ${name}`);
  return color.hex;
}
