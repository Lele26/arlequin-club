import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

type ViewId = 'avant' | 'arriere' | 'droite' | 'gauche';

interface ZoneDef {
  key: string;
  where: string;   // « sur le capot »
  x: number;       // position de l'autocollant dans la vue (repère 800 × 340)
  y: number;
  w: number;
  h: number;
  rot?: number;    // rotation du texte (texte vertical sur le pare-chocs arrière)
  fs: number;      // taille de police maximale
  lw: number;      // place disponible pour le nom / le logo (avant rotation)
  lh: number;
}

interface ViewDef {
  id: ViewId;
  title: string;
  suffix: string;
  mirror: boolean;
  zones: ZoneDef[];
}

interface Sponsor {
  id: string;
  name: string;
  zone: string;    // « <vue>-<emplacement> », voir le tableau plus bas
  level: 'principal' | 'partenaire' | 'soutien';
  color: string;   // couleur de l'autocollant
  ink: string;     // couleur du texte dessus
  logo?: string;   // ex. 'images/sponsors/garage-dupont.png'
  quote: string;
  author: string;
}

interface Slot extends ZoneDef {
  id: string;
  view: ViewId;
  place: string;
  sponsor: Sponsor | null;
  label: string;
  sx: number;      // x réel (inversé pour la vue de droite)
  cx: number;
  cy: number;
  fontSize: number;
}

/* ── Emplacements ────────────────────────────────────────────── */

const AVANT_ZONES: ZoneDef[] = [
  { key: 'bandeau', where: 'sur le bandeau du pare-brise',
    x: 314, y: 62, w: 172, h: 18, fs: 11, lw: 162, lh: 14 },
  { key: 'capot', where: 'sur le capot',
    x: 304, y: 160, w: 192, h: 56, fs: 22, lw: 176, lh: 44 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs avant, à gauche',
    x: 228, y: 270, w: 132, h: 22, fs: 11, lw: 122, lh: 16 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs avant, à droite',
    x: 440, y: 270, w: 132, h: 22, fs: 11, lw: 122, lh: 16 },
];

const ARRIERE_ZONES: ZoneDef[] = [
  { key: 'bandeau', where: 'sur le bandeau de la lunette arrière',
    x: 314, y: 62, w: 172, h: 18, fs: 11, lw: 162, lh: 14 },
  { key: 'hayon', where: 'sur le hayon',
    x: 318, y: 160, w: 164, h: 54, fs: 20, lw: 150, lh: 42 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs arrière, à gauche',
    x: 228, y: 270, w: 128, h: 22, fs: 11, lw: 118, lh: 16 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs arrière, à droite',
    x: 444, y: 270, w: 128, h: 22, fs: 11, lw: 118, lh: 16 },
];

/* Dessinés pour la vue de gauche (l'avant est à gauche) ; la vue de droite est son miroir */
const SIDE_ZONES: ZoneDef[] = [
  { key: 'pare-chocs-av', where: 'sur le pare-chocs avant',
    x: 46, y: 222, w: 74, h: 30, fs: 10, lw: 66, lh: 22 },
  { key: 'aile-av', where: "sur l'aile avant",
    x: 140, y: 152, w: 104, h: 46, fs: 12, lw: 94, lh: 36 },
  { key: 'porte-av', where: 'sur la porte avant',
    x: 282, y: 160, w: 130, h: 46, fs: 16, lw: 118, lh: 36 },
  { key: 'porte-ar', where: 'sur la porte arrière',
    x: 452, y: 160, w: 96, h: 46, fs: 14, lw: 86, lh: 36 },
  { key: 'aile-ar', where: "sur l'aile arrière",
    x: 590, y: 152, w: 100, h: 46, fs: 12, lw: 90, lh: 36 },
  { key: 'pare-chocs-ar', where: 'sur le pare-chocs arrière',
    x: 706, y: 208, w: 46, h: 58, rot: -90, fs: 9, lw: 50, lh: 34 },
  { key: 'bas-de-caisse', where: 'sur le bas de caisse',
    x: 266, y: 228, w: 292, h: 20, fs: 11, lw: 280, lh: 14 },
];

/* L'ordre de cette liste est l'ordre du carrousel */
const VIEWS: ViewDef[] = [
  { id: 'avant',   title: 'avant.',       suffix: '',               mirror: false, zones: AVANT_ZONES },
  { id: 'arriere', title: 'arrière.',     suffix: '',               mirror: false, zones: ARRIERE_ZONES },
  { id: 'droite',  title: 'côté droit.',  suffix: ', côté droit',   mirror: true,  zones: SIDE_ZONES },
  { id: 'gauche',  title: 'côté gauche.', suffix: ', côté gauche',  mirror: false, zones: SIDE_ZONES },
];

/* ── Sponsors ────────────────────────────────────────────────── */
// Ajouter ici les vrais sponsors. `zone` = « <vue>-<emplacement> » (ex. 'avant-capot').
// Sur une voiture bleue, évite le bleu pour les autocollants.
const SPONSORS: Sponsor[] = [];

@Component({
  selector: 'app-sponsors',
  imports: [RouterLink],
  templateUrl: './sponsors.html',
  styleUrl: './sponsors.scss',
})
export class Sponsors {
  private router = inject(Router);

  sponsors = SPONSORS;
  wheels = [190, 610];
  ribs = [0, 45, 90, 135, 180, 225, 270, 315];
  pair: (string | null)[] = [null, 'translate(800 0) scale(-1 1)'];   // élément + son symétrique

  hovered = signal<string | null>(null);
  selected = signal<string | null>(null);
  index = signal(0);

  views = VIEWS.map(v => ({
    ...v,
    t: v.mirror ? 'translate(800 0) scale(-1 1)' : null,
    slots: v.zones.map((z): Slot => {
      const id = `${v.id}-${z.key}`;
      const sponsor = SPONSORS.find(s => s.zone === id) ?? null;
      const label = sponsor ? sponsor.name : 'ta marque ici';
      const sx = v.mirror ? 800 - (z.x + z.w) : z.x;   // le texte n'est jamais en miroir
      return {
        ...z,
        id,
        view: v.id,
        sponsor,
        label,
        place: `${z.where}${v.suffix}`,
        sx,
        cx: sx + z.w / 2,
        cy: z.y + z.h / 2,
        fontSize: Math.min(z.fs, z.lw / (label.length * 0.66)),   // le nom s'adapte à la place
      };
    }),
  }));

  current = computed(() => this.views[this.index()]);

  private allSlots = this.views.flatMap(v => v.slots);
  freeCount = this.allSlots.filter(s => !s.sponsor).length;

  /* carrousel */
  go(i: number): void { this.index.set(i); }
  next(): void { this.index.update(i => (i + 1) % this.views.length); }
  prev(): void { this.index.update(i => (i - 1 + this.views.length) % this.views.length); }

  placeOf(sponsor: Sponsor): string {
    return this.allSlots.find(s => s.id === sponsor.zone)?.place ?? '';
  }

  isActive(id: string): boolean {
    return this.hovered() === id || this.selected() === id;
  }

  onZone(slot: Slot): void {
    if (!slot.sponsor) {
      this.router.navigate(['/contact']);
      return;
    }
    const id = slot.sponsor.id;
    this.selected.set(this.selected() === id ? null : id);
    document.getElementById('sponsor-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  showOnCar(sponsor: Sponsor): void {
    const slot = this.allSlots.find(s => s.id === sponsor.zone);
    if (!slot) return;
    this.index.set(this.views.findIndex(v => v.id === slot.view));
    this.selected.set(sponsor.id);
    document.getElementById('car-carousel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}