import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { COLOR_SETS, Panel, PanelColors } from './clio-colors';
import type { ClioScene } from './clio-scene';

/**
 * Interactive 3D Clio. A still picture shows until the model is ready, and stays if WebGL is unavailable.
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
      aria-label="Clio 1 arlequin en 3D : capot jaune, ailes avant bleues, portes rouges et jaunes, toit vert"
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
    }
    canvas {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      opacity: 0;
    }
    canvas.ready {
      opacity: 1;
    }
  `,
})
export class Clio3d {
  readonly colors = input<PanelColors>(COLOR_SETS.club.colors);
  /** Lifted body, wider track, arch extensions and roof rack. */
  readonly raidReady = input(false);
  readonly autoRotate = input(false);
  /** A paintable panel was clicked. */
  readonly panelClick = output<Panel>();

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
      scene.onPanelClick = (panel) => this.panelClick.emit(panel);
      this.setups.set(setups);
      this.scene.set(scene);
      if (this.visible) scene.start();
      this.ready.set(true);
    } catch {
      // No WebGL or no model: the still picture stays in place.
    }
  }
}
