import { Component, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ColorName, PALETTE, hexOf, pickOtherColor } from '../palette';

interface Panel {
  id: string;
  label: string;
  hex: string;
  clicked: boolean;
  d: string;     // tracé SVG de la pièce
  lx: number;    // position du libellé
  ly: number;
  rot: number;   // rotation du libellé (les pièces étroites sont lues à la verticale)
}

/** décalage maximal d'une pièce (en unités du SVG) */
const MAX_PARALLAX = 10;

const make = (
  id: string, label: string, color: ColorName,
  d: string, lx: number, ly: number, rot = 0,
): Panel => ({ id, label, hex: hexOf(color), clicked: false, d, lx, ly, rot });

@Component({
  selector: 'app-car-panels',
  templateUrl: './car-panels.html',
  styleUrl: './car-panels.scss',
  host: { '(window:scroll)': 'onScroll()' },
})
export class CarPanels {
  private document = inject(DOCUMENT);

  panels = signal<Panel[]>([
    make('aile-avg', 'AILE AVG', 'rouge',
      'M86 30 L78 165 L38 165 Q28 165 28 155 L28 100 Q30 50 66 32 Q76 28 86 30 Z', 55, 98, -90),
    make('capot', 'CAPOT', 'bleu',
      'M92 26 Q150 18 208 26 L216 165 L84 165 Z', 150, 95),
    make('aile-avd', 'AILE AVD', 'jaune',
      'M214 30 L222 165 L262 165 Q272 165 272 155 L272 100 Q270 50 234 32 Q224 28 214 30 Z', 245, 98, 90),

    make('porte-avg', 'PORTE AVG', 'vert',
      'M76 171 L38 171 Q28 171 28 181 L28 312 L76 312 Z', 52, 242, -90),
    make('toit', 'TOIT', 'orange',
      'M84 171 L216 171 L218 422 L82 422 Z', 150, 296),
    make('porte-avd', 'PORTE AVD', 'violet',
      'M224 171 L262 171 Q272 171 272 181 L272 312 L224 312 Z', 248, 242, 90),

    make('porte-arg', 'PORTE ARG', 'bleu',
      'M76 318 L28 318 L28 422 L76 422 Z', 52, 370, -90),
    make('porte-ard', 'PORTE ARD', 'rouge',
      'M224 318 L272 318 L272 422 L224 422 Z', 248, 370, 90),

    make('aile-arg', 'AILE ARG', 'jaune',
      'M28 428 L76 428 L80 522 Q45 518 34 480 Q28 455 28 428 Z', 52, 468, -90),
    make('hayon', 'HAYON', 'violet',
      'M84 428 L216 428 L212 522 Q150 534 88 522 Z', 150, 472),
    make('aile-ard', 'AILE ARD', 'vert',
      'M272 428 L224 428 L220 522 Q255 518 266 480 Q272 455 272 428 Z', 248, 468, 90),
  ]);

  onPanelClick(index: number): void {
    const next = pickOtherColor(this.panels()[index].hex);

    this.panels.update(list =>
      list.map((p, i) => (i === index ? { ...p, hex: next.hex, clicked: true } : p)),
    );
    setTimeout(() => {
      this.panels.update(list => list.map((p, i) => (i === index ? { ...p, clicked: false } : p)));
    }, 350);

    // un groupe de couleur tiré au hasard prend la même couleur (texte + ticker)
    const group = PALETTE[Math.floor(Math.random() * PALETTE.length)].name;
    this.document.documentElement.style.setProperty(`--${group}`, next.hex);
  }

  /* Parallaxe */
  /** progression du défilement dans le hero, de 0 à 1 */
  scrollY = signal(0);
  private ticking = false;
  private reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  onScroll(): void {
    if (this.reduceMotion || this.ticking) return;
    this.ticking = true;
    requestAnimationFrame(() => {
      // progression 0 → 1 pendant le défilement du hero, puis figée
      this.scrollY.set(Math.min(window.scrollY / window.innerHeight, 1));
      this.ticking = false;
    });
  }

  parallax(index: number): string {
    const dir = index % 2 === 0 ? 1 : -1;
    return `translateY(${dir * this.scrollY() * MAX_PARALLAX}px)`;
  }
}