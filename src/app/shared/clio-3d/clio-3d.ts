import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { SiteColors, SWAPPABLE } from '../site-colors.service';
import { PANEL_SITE_COLOR, panelColors } from './clio-colors';
import type { ClioScene } from './clio-scene';

/**
 * Interactive 3D Clio in PS1 style, painted with the live site colours: clicking a panel changes the car and the site together.
 * The camera rushes in on arrival. A still picture replaces the car if WebGL is unavailable.
 * The parent sets the size: the car always fits inside the host element.
 */
@Component({
  selector: 'app-clio-3d',
  imports: [NgOptimizedImage],
  template: `
    @if (failed() || (!ready() && reducedMotion)) {
      <img
        ngSrc="clio3d/poster.webp"
        fill
        alt="Clio 1 arlequin : capot jaune, ailes avant bleues, portes rouges et jaunes, toit vert"
      />
    }
    <canvas
      #canvas
      role="img"
      aria-label="Clio 1 arlequin multicolore en 3D"
      [class.ready]="ready()"
      [attr.aria-hidden]="ready() ? null : true"
    ></canvas>
    @if (ready()) {
      <button
        type="button"
        [attr.aria-label]="
          spinning() ? 'Arrêter la rotation de la voiture' : 'Faire tourner la voiture'
        "
        (click)="spinning.set(!spinning())"
      >
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path
            [attr.d]="spinning() ? 'M1 1h2v6H1zM5 1h2v6H5z' : 'M2 0h1v1h1v1h1v1h1v2H5v1H4v1H3v1H2z'"
          />
        </svg>
      </button>
      <!-- Keyboard counterpart of clicking a panel: shows up on focus only -->
      <button type="button" class="shuffle" (click)="shuffleColors()">changer les couleurs</button>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
    }
    img {
      object-fit: contain;
      image-rendering: pixelated;
    }
    canvas {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      image-rendering: pixelated;
      opacity: 0;
    }
    canvas.ready {
      opacity: 1;
    }
    button {
      position: absolute;
      top: 30%;
      right: 1rem;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 2px solid var(--blanc);
      background: var(--noir);
      color: var(--blanc);
      cursor: none; /* the site draws its own cursor */
    }
    @media (max-width: 900px) and (orientation: portrait) {
      button {
        top: auto;
        bottom: 0;
      }
    }
    @media (max-width: 900px) and (orientation: landscape) {
      button {
        top: 0; /* clear of the page's own button, just below */
      }
    }
    button.shuffle {
      right: calc(1rem + 52px); /* beside the pause button */
      width: auto;
      padding-inline: 1rem;
      font:
        700 0.75rem 'Space Mono',
        monospace;
    }
    button.shuffle:not(:focus-visible) {
      opacity: 0;
      pointer-events: none;
    }
    button:hover {
      background: var(--blanc);
      color: var(--noir);
    }
    svg {
      width: 16px;
      fill: currentColor;
      shape-rendering: crispEdges;
    }
  `,
})
export class Clio3d {
  private readonly siteColors = inject(SiteColors);
  private readonly colors = computed(() => panelColors(this.siteColors.current()));
  protected readonly reducedMotion = prefersReducedMotion();
  protected readonly ready = signal(false);
  protected readonly failed = signal(false);
  /** The car turns by itself, unless the visitor asked their system for less motion. */
  protected readonly spinning = signal(!this.reducedMotion);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly scene = signal<ClioScene | null>(null);
  private destroyed = false;
  private visible = false;
  private loading = false;

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const scene = this.scene();
      if (scene) scene.autoRotate = this.spinning();
    });
    effect(() => {
      // If a paint layer fails to download, the car simply keeps its current colours.
      this.scene()
        ?.car.paint(this.colors())
        .catch(() => undefined);
    });

    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      if (typeof IntersectionObserver === 'undefined') {
        this.failed.set(true);
        return;
      }
      // Load when the car gets close to the screen, and stop drawing when it leaves it.
      const observer = new IntersectionObserver(
        (entries) => {
          this.visible = entries[entries.length - 1].isIntersecting;
          if (this.visible) void this.load(canvas);
          if (this.visible) this.scene()?.start();
          else this.scene()?.stop();
        },
        { rootMargin: '200px' },
      );
      observer.observe(canvas);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.scene()?.dispose();
    });
  }

  protected shuffleColors(): void {
    this.siteColors.shuffle(SWAPPABLE[Math.floor(Math.random() * SWAPPABLE.length)]);
  }

  private async load(canvas: HTMLCanvasElement): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    try {
      const { createClioScene } = await import('./clio-scene');
      if (this.destroyed) return;
      const scene = await createClioScene(canvas);
      if (this.destroyed) {
        scene.dispose();
        return;
      }
      scene.onPanelClick = (panel) => this.siteColors.shuffle(PANEL_SITE_COLOR[panel]);
      // Paint before showing the car, to avoid a flash of the colours baked in the model.
      await scene.car.paint(this.colors()).catch(() => undefined);
      if (this.destroyed) {
        scene.dispose();
        return;
      }
      this.scene.set(scene);
      if (!this.reducedMotion) scene.playArrival();
      if (this.visible) scene.start();
      this.ready.set(true);
    } catch {
      // No WebGL or no model
      this.failed.set(true);
    }
  }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
