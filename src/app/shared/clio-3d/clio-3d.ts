import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { SiteColors } from '../site-colors.service';
import { PANEL_SITE_COLOR, panelColors } from './clio-colors';
import type { ClioScene } from './clio-scene';

/**
 * Interactive 3D Clio in PS1 style, painted with the live site colours: clicking a panel changes the car and the site together.
 * A still picture shows until the model is ready, and stays if WebGL is unavailable.
 * The parent sets the size: the car always fits inside the host element.
 */
@Component({
  selector: 'app-clio-3d',
  imports: [NgOptimizedImage],
  template: `
    @if (!ready()) {
      <img
        ngSrc="clio3d/poster.webp"
        fill
        priority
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
  `,
})
export class Clio3d {
  /** Lifted body, wider track, arch extensions and roof rack. */
  readonly raidReady = input(false);
  readonly autoRotate = input(false);

  private readonly siteColors = inject(SiteColors);
  private readonly colors = computed(() => panelColors(this.siteColors.current()));
  protected readonly ready = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly scene = signal<ClioScene | null>(null);
  private readonly setups = signal<typeof import('./clio-model') | null>(null);
  private destroyed = false;
  private visible = false;
  private loading = false;

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const scene = this.scene();
      if (scene) scene.autoRotate = this.autoRotate();
    });
    effect(() => {
      const setups = this.setups();
      if (setups)
        this.scene()?.car.applySetup(this.raidReady() ? setups.RAID_SETUP : setups.STOCK_SETUP);
    });
    effect(() => {
      // If a paint layer fails to download, the car simply keeps its current colours.
      this.scene()
        ?.car.paint(this.colors())
        .catch(() => undefined);
    });

    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      if (typeof IntersectionObserver === 'undefined') return;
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

  private async load(canvas: HTMLCanvasElement): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    try {
      const [{ createClioScene }, setups] = await Promise.all([
        import('./clio-scene'),
        import('./clio-model'),
      ]);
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
      this.setups.set(setups);
      this.scene.set(scene);
      if (this.visible) scene.start();
      this.ready.set(true);
    } catch {
      // No WebGL or no model: the still picture stays in place.
    }
  }
}
