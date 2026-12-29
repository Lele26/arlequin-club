/** Paintable panels, in the order encoded in `paint-panels.png` (index 0 is the fixed green area). */
export const PANELS = [
  'bonnet',
  'frontWings',
  'frontDoors',
  'rearDoors',
  'tailgate',
  'frontBumper',
  'rearBumper',
] as const;

export type Panel = (typeof PANELS)[number];

/** Factory paints: screen colour by Renault code. */
export const PAINTS = {
  '109': { name: 'Alpaga', hex: '#cfc9b8' },
  '186': { name: 'Houblon', hex: '#9c927a' },
  '371': { name: 'Jaune de Chrome', hex: '#e8a51a' },
  '376': { name: 'Pamplemousse', hex: '#e6cf62' },
  '389': { name: 'Blanc Glacier', hex: '#e3e6e3' },
  '432': { name: 'Bleu Méthyl', hex: '#11266c' },
  '455': { name: 'Bleu Nuit', hex: '#1a2036' },
  '460': { name: 'Bleu Roy', hex: '#1b2c94' },
  '468': { name: 'Bleu Ozone', hex: '#628fb6' },
  '471': { name: 'Bleu Volt', hex: '#1a42c4' },
  '494': { name: 'Bleu Corfou', hex: '#347078' },
  '495': { name: 'Bleu Lumière', hex: '#1258b8' },
  '499': { name: 'Bleu Cobalt', hex: '#3b6bd0' },
  '630': { name: 'Gris Xérus', hex: '#4c4c4e' },
  '640': { name: 'Gris Iceberg', hex: '#a9afb3' },
  '671': { name: 'Nymphéa', hex: '#566699' },
  '676': { name: 'Noir Nacré', hex: '#111218' },
  '716': { name: 'Framboise', hex: '#c42250' },
  '727': { name: 'Rouge Vif', hex: '#c41618' },
  '744': { name: 'Pêche', hex: '#c4683c' },
  '783': { name: 'Rouge Nacré', hex: '#84121f' },
  '926': { name: 'Vert Épicéa', hex: '#0e4a3a' },
  '963': { name: 'Vert Anglais', hex: '#0c3c2b' },
} as const;

export type PaintCode = keyof typeof PAINTS;
export type PanelColors = Record<Panel, PaintCode>;

/** The roof and rear wings always stay Vert Anglais, as on the real car. */
export const FIXED_PAINT: PaintCode = '963';

export const COLOR_SETS = {
  club: {
    name: 'Ma Clio',
    colors: {
      bonnet: '371',
      frontWings: '499',
      frontDoors: '727',
      rearDoors: '371',
      tailgate: '499',
      frontBumper: '727',
      rearBumper: '727',
    },
  },
  allGreen: {
    name: 'Tout vert',
    colors: {
      bonnet: '963',
      frontWings: '963',
      frontDoors: '963',
      rearDoors: '963',
      tailgate: '963',
      frontBumper: '963',
      rearBumper: '963',
    },
  },
  classic: {
    name: 'Arlequin classique',
    colors: {
      bonnet: '371',
      frontWings: '727',
      frontDoors: '499',
      rearDoors: '371',
      tailgate: '727',
      frontBumper: '499',
      rearBumper: '499',
    },
  },
  phase3: {
    name: 'Phase 3',
    colors: {
      bonnet: '727',
      frontWings: '471',
      frontDoors: '389',
      rearDoors: '471',
      tailgate: '389',
      frontBumper: '389',
      rearBumper: '727',
    },
  },
  nineties: {
    name: 'Années 90',
    colors: {
      bonnet: '716',
      frontWings: '376',
      frontDoors: '495',
      rearDoors: '744',
      tailgate: '376',
      frontBumper: '495',
      rearBumper: '716',
    },
  },
  blues: {
    name: 'Dégradé de bleus',
    colors: {
      bonnet: '468',
      frontWings: '471',
      frontDoors: '671',
      rearDoors: '499',
      tailgate: '471',
      frontBumper: '455',
      rearBumper: '455',
    },
  },
  chic: {
    name: 'Chic',
    colors: {
      bonnet: '186',
      frontWings: '640',
      frontDoors: '783',
      rearDoors: '186',
      tailgate: '640',
      frontBumper: '630',
      rearBumper: '630',
    },
  },
  sport: {
    name: 'Sport',
    colors: {
      bonnet: '432',
      frontWings: '371',
      frontDoors: '389',
      rearDoors: '432',
      tailgate: '371',
      frontBumper: '389',
      rearBumper: '432',
    },
  },
} as const satisfies Record<string, { name: string; colors: PanelColors }>;

export type ColorSet = keyof typeof COLOR_SETS;
