import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { ColorName, PALETTE, hexOf } from './palette';

export type SiteColorValues = Readonly<Record<ColorName, string>>;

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
  }

  /** Swaps this colour with another one at random. */
  shuffle(name: ColorName): void {
    const values = this.values();
    const others = PALETTE.filter((color) => values[color.name] !== values[name]);
    if (!others.length) return;
    const other = others[Math.floor(Math.random() * others.length)].name;
    this.set(name, values[other]);
    this.set(other, values[name]);
  }
}
