import { ColorName } from '../palette';
import type { SiteColorValues } from '../site-colors.service';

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
/** Screen colour (`#rrggbb`) of each panel. */
export type PanelColors = Readonly<Record<Panel, string>>;

/** The roof and rear wings always stay Vert Anglais (Renault 963), as on the real car. */
export const FIXED_COLOR = '#0c3c2b';

/** Site colour followed by each panel, laid out as on the real car. */
export const PANEL_SITE_COLOR: Readonly<Record<Panel, ColorName>> = {
  bonnet: 'jaune',
  frontWings: 'bleu',
  frontDoors: 'rouge',
  rearDoors: 'jaune',
  tailgate: 'bleu',
  frontBumper: 'rouge',
  rearBumper: 'rouge',
};

export function panelColors(site: SiteColorValues): PanelColors {
  return {
    bonnet: site[PANEL_SITE_COLOR.bonnet],
    frontWings: site[PANEL_SITE_COLOR.frontWings],
    frontDoors: site[PANEL_SITE_COLOR.frontDoors],
    rearDoors: site[PANEL_SITE_COLOR.rearDoors],
    tailgate: site[PANEL_SITE_COLOR.tailgate],
    frontBumper: site[PANEL_SITE_COLOR.frontBumper],
    rearBumper: site[PANEL_SITE_COLOR.rearBumper],
  };
}
