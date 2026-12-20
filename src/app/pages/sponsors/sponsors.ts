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

/* Les coordonnées suivent les dessins de public/images/sponsors (repère 800 × 340) */
const AVANT_ZONES: ZoneDef[] = [
  { key: 'bandeau', where: 'sur le bandeau du pare-brise',
    x: 316, y: 67, w: 150, h: 12, fs: 9, lw: 140, lh: 10 },
  { key: 'capot', where: 'sur le capot',
    x: 322, y: 158, w: 140, h: 24, fs: 16, lw: 130, lh: 18 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs avant, à gauche',
    x: 258, y: 236, w: 80, h: 13, fs: 8, lw: 74, lh: 10 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs avant, à droite',
    x: 448, y: 236, w: 80, h: 13, fs: 8, lw: 74, lh: 10 },
];

const ARRIERE_ZONES: ZoneDef[] = [
  { key: 'bandeau', where: 'sur le bandeau de la lunette arrière',
    x: 332, y: 64, w: 138, h: 14, fs: 9, lw: 128, lh: 11 },
  { key: 'hayon', where: 'sur le hayon',
    x: 300, y: 156, w: 190, h: 12, fs: 9, lw: 180, lh: 10 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs arrière, à gauche',
    x: 290, y: 248, w: 104, h: 13, fs: 8, lw: 96, lh: 10 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs arrière, à droite',
    x: 406, y: 248, w: 104, h: 13, fs: 8, lw: 96, lh: 10 },
];

/* Dessinés pour la vue de gauche (l'avant est à gauche) ; la vue de droite est son miroir */
const SIDE_ZONES: ZoneDef[] = [
  { key: 'pare-chocs-av', where: 'sur le pare-chocs avant',
    x: 40, y: 224, w: 68, h: 28, fs: 9, lw: 60, lh: 20 },
  { key: 'aile-av', where: "sur l'aile avant",
    x: 92, y: 150, w: 112, h: 38, fs: 12, lw: 102, lh: 30 },
  { key: 'porte-av', where: 'sur la porte avant',
    x: 276, y: 162, w: 130, h: 38, fs: 16, lw: 118, lh: 30 },
  { key: 'porte-ar', where: 'sur la porte arrière',
    x: 480, y: 166, w: 112, h: 36, fs: 14, lw: 102, lh: 28 },
  { key: 'aile-ar', where: "sur l'aile arrière",
    x: 646, y: 142, w: 82, h: 38, fs: 10, lw: 72, lh: 30 },
  { key: 'pare-chocs-ar', where: 'sur le pare-chocs arrière',
    x: 704, y: 206, w: 40, h: 50, rot: -90, fs: 8, lw: 44, lh: 30 },
  { key: 'bas-de-caisse', where: 'sur le bas de caisse',
    x: 268, y: 206, w: 296, h: 15, fs: 10, lw: 284, lh: 11 },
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