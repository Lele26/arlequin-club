import { Component, HostListener, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ColorName, PALETTE, hexOf, pickOtherColor } from '../palette';

interface Panel {
  pos: string;       // nom de la zone de la grille
  label: string;
  hex: string;       // couleur actuelle
  clicked: boolean;
}

const makePanel = (pos: string, label: string, color: ColorName): Panel => ({
  pos, label, hex: hexOf(color), clicked: false,
});

@Component({
  selector: 'app-car-panels',
  templateUrl: './car-panels.html',
  styleUrl: './car-panels.scss',
})
export class CarPanels {
  private document = inject(DOCUMENT);

  panels = signal<Panel[]>([
    makePanel('aile-avg',  'AILE AVG',  'rouge'),
    makePanel('capot',     'CAPOT',     'bleu'),
    makePanel('aile-avd',  'AILE AVD',  'jaune'),
    makePanel('porte-avg', 'PORTE AVG', 'vert'),
    makePanel('toit',      'TOIT',      'orange'),
    makePanel('porte-avd', 'PORTE AVD', 'violet'),
    makePanel('porte-arg', 'PORTE ARG', 'bleu'),
    makePanel('porte-ard', 'PORTE ARD', 'rouge'),
    makePanel('aile-arg',  'AILE ARG',  'jaune'),
    makePanel('hayon',     'HAYON',     'violet'),
    makePanel('aile-ard',  'AILE ARD',  'vert'),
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
  scrollY = signal(0);
  private ticking = false;

  @HostListener('window:scroll')
  onScroll(): void {
    if (this.ticking) return;
    this.ticking = true;
    requestAnimationFrame(() => {
      this.scrollY.set(window.scrollY);
      this.ticking = false;
    });
  }

  parallax(index: number): string {
    const dir = index % 2 === 0 ? 1 : -1;
    return `translateY(${dir * this.scrollY() * 0.04}px)`;
  }
}