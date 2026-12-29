import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { ColorName, hexOf } from './palette';

export type SiteColorValues = Readonly<Record<ColorName, string>>;

/** Colours that can be swapped. Green stays out: on the car it belongs to the roof and rear wings only. */
export const SWAPPABLE = ['rouge', 'bleu', 'jaune'] as const satisfies readonly ColorName[];
export type SwappableColor = (typeof SWAPPABLE)[number];

/** The four live colours of the site. Everything using `var(--rouge)` and friends follows them, and so does the 3D Clio. */
@Service()
export class SiteColors {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly values = signal<SiteColorValues>({
    rouge: hexOf('rouge'),
    bleu: hexOf('bleu'),
    jaune: hexOf('jaune'),
    vert: hexOf('vert'),
  });
  readonly current = this.values.asReadonly();

  set(name: ColorName, hex: string): void {
    this.values.update((values) => ({ ...values, [name]: hex }));
    this.root.style.setProperty(`--${name}`, hex);
    this.root.style.setProperty(`--on-${name}`, `var(--${readableOn(hex)})`);
  }

  /** Swaps this colour with another swappable one at random. */
  shuffle(name: SwappableColor): void {
    const values = this.values();
    const others = SWAPPABLE.filter((color) => values[color] !== values[name]);
    if (!others.length) return;
    const other = others[Math.floor(Math.random() * others.length)];
    this.set(name, values[other]);
    this.set(other, values[name]);
  }
}

/** Black or white, whichever contrasts most with this background (WCAG relative luminance). */
function readableOn(hex: string): 'noir' | 'blanc' {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? 'noir' : 'blanc';
}
