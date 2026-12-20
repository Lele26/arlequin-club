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
    x: 320, y: 71, w: 150, h: 12, fs: 8, lw: 140, lh: 10 },
  { key: 'capot', where: 'sur le capot',
    x: 332, y: 162, w: 138, h: 22, fs: 14, lw: 128, lh: 16 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs avant, à gauche',
    x: 252, y: 242, w: 86, h: 11, fs: 7, lw: 80, lh: 9 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs avant, à droite',
    x: 462, y: 242, w: 86, h: 11, fs: 7, lw: 80, lh: 9 },
];

const ARRIERE_ZONES: ZoneDef[] = [
  { key: 'bandeau', where: 'sur le bandeau de la lunette arrière',
    x: 316, y: 60, w: 170, h: 11, fs: 8, lw: 160, lh: 9 },
  { key: 'hayon', where: 'sur le hayon',
    x: 280, y: 163, w: 200, h: 11, fs: 8, lw: 190, lh: 9 },
  { key: 'pare-chocs-gauche', where: 'sur le pare-chocs arrière, à gauche',
    x: 254, y: 258, w: 82, h: 12, fs: 7, lw: 76, lh: 9 },
  { key: 'pare-chocs-droit', where: 'sur le pare-chocs arrière, à droite',
    x: 464, y: 258, w: 82, h: 12, fs: 7, lw: 76, lh: 9 },
];

/* Repérés sur le dessin de la vue de gauche (l'avant est à gauche) ; la vue de droite est son miroir */
const SIDE_ZONES: ZoneDef[] = [
  { key: 'pare-chocs-av', where: 'sur le pare-chocs avant',
    x: 38, y: 238, w: 68, h: 28, fs: 9, lw: 60, lh: 20 },
  { key: 'aile-av', where: "sur l'aile avant",
    x: 112, y: 166, w: 108, h: 30, fs: 11, lw: 98, lh: 22 },
  { key: 'porte-av', where: 'sur la porte avant',
    x: 272, y: 188, w: 150, h: 30, fs: 15, lw: 138, lh: 22 },
  { key: 'porte-ar', where: 'sur la porte arrière',
    x: 470, y: 188, w: 150, h: 30, fs: 15, lw: 138, lh: 22 },
  { key: 'aile-ar', where: "sur l'aile arrière",
    x: 650, y: 152, w: 70, h: 26, fs: 9, lw: 62, lh: 18 },
  { key: 'pare-chocs-ar', where: 'sur le pare-chocs arrière',
    x: 728, y: 222, w: 34, h: 44, rot: -90, fs: 8, lw: 40, lh: 26 },
  { key: 'bas-de-caisse', where: 'sur le bas de caisse',
    x: 270, y: 280, w: 300, h: 11, fs: 8, lw: 290, lh: 9 },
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