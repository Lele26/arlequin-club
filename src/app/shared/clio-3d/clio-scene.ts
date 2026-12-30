import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Panel } from './clio-colors';
import { ClioModel, loadClio } from './clio-model';
import { RetroPass, snapVertices } from './retro-pass';
import { installStudio } from './studio';

/** Space the car needs whatever its angle, roof rack and antenna included, in metres. */
const FRAME = { width: 4.3, height: 2.3, nearSide: 1.3 };
/** Close to the car selection screen of Gran Turismo. */
const SECONDS_PER_TURN = 10;
/** Arrival zoom: starts this many times further away, and lasts this many seconds. */
const ARRIVAL = { distance: 4, seconds: 1.8 };
/** Pointer travel, in pixels, above which a press is a drag and not a click. */
const CLICK_TOLERANCE = 6;

/** Creates the scene in `canvas`. Rejects when WebGL or the model is unavailable. */
export async function createClioScene(canvas: HTMLCanvasElement): Promise<ClioScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  try {
    return new ClioScene(renderer, await loadClio());
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
}

/** PS1-style renderer, camera and controls around the car. Loaded on demand so three.js stays out of the main bundle. */
export class ClioScene {
  onPanelClick?: (panel: Panel) => void;

  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(27, 1, 0.1, 120);
  private readonly retro: RetroPass;
  private readonly resolution = { value: new THREE.Vector2(1, 1) };
  private readonly controls: OrbitControls;
  private removeStudio: () => void;
  private readonly resizeObserver: ResizeObserver;
  private readonly listeners = new AbortController();
  private lastFrame = 0;
  private fitDistance = 1;
  /** Progress of the arrival zoom, from 0 to 1. */
  private arrival = 1;
  private press?: { x: number; y: number };

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    readonly car: ClioModel,
  ) {
    this.canvas = renderer.domElement;
    this.retro = new RetroPass(renderer);
    for (const material of car.materials) snapVertices(material, this.resolution);
    this.removeStudio = installStudio(renderer, this.scene);
    this.scene.add(car.object);

    this.camera.position.set(4.5, 1.9, 5.6);
    // OrbitControls listens to keydown on the root node and looks the root up again to stop listening.
    // Angular has detached the view by then, so the listener would stay on the document and keep the scene alive.
    this.canvas.getRootNode = () => this.canvas.ownerDocument;
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.enableDamping = true;
    this.controls.minPolarAngle = 0.6;
    this.controls.maxPolarAngle = 1.52;
    this.controls.autoRotateSpeed = 60 / SECONDS_PER_TURN;
    this.controls.target.set(0, 0.75, 0);
    // OrbitControls would otherwise block page scrolling on touch screens
    this.canvas.style.touchAction = 'pan-y';

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();

    const { signal } = this.listeners;
    this.canvas.addEventListener(
      'pointerdown',
      (event) => (this.press = { x: event.clientX, y: event.clientY }),
      { signal },
    );
    // The reflections live on the GPU only: bake them again when the browser gives the context back.
    this.canvas.addEventListener(
      'webglcontextrestored',
      () => {
        this.removeStudio();
        this.removeStudio = installStudio(this.renderer, this.scene);
      },
      { signal },
    );
    this.canvas.addEventListener('click', (event) => void this.pick(event), { signal });
  }

  set autoRotate(value: boolean) {
    this.controls.autoRotate = value;
  }

  /** Starts far away, then rushes to the car like the car selection of the first Gran Turismo games. */
  playArrival(): void {
    this.arrival = 0;
    this.placeCamera();
    this.retro.render(this.scene, this.camera);
  }

  start(): void {
    this.lastFrame = performance.now();
    this.renderer.setAnimationLoop((time) => {
      const seconds = Math.min(0.05, Math.max(0, time - this.lastFrame) / 1000);
      this.lastFrame = time;
      this.controls.update(seconds);
      if (this.arrival < 1) {
        this.arrival = Math.min(1, this.arrival + seconds / ARRIVAL.seconds);
        this.placeCamera();
      }
      this.retro.render(this.scene, this.camera);
    });
  }

  stop(): void {
    this.renderer.setAnimationLoop(null);
  }

  dispose(): void {
    this.stop();
    this.listeners.abort();
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.car.dispose();
    this.removeStudio();
    this.retro.dispose();
    this.renderer.dispose();
    // Frees the GPU slot at once: browsers only allow a few contexts per page.
    this.renderer.forceContextLoss();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    this.resolution.value = this.retro.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.fitDistance =
      FRAME.nearSide +
      Math.max(FRAME.height / 2 / halfHeight, FRAME.width / 2 / (halfHeight * this.camera.aspect));
    this.placeCamera();
    // Resizing clears the canvas: redraw at once to avoid a flash.
    this.retro.render(this.scene, this.camera);
  }

  private placeCamera(): void {
    const eased = (1 - this.arrival) ** 3;
    const distance = this.fitDistance * (1 + (ARRIVAL.distance - 1) * eased);
    const { target } = this.controls;
    this.camera.position.sub(target).setLength(distance).add(target);
  }

  private async pick(event: MouseEvent): Promise<void> {
    if (!this.onPanelClick) return;
    const { press } = this;
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_TOLERANCE)
      return;
    const box = this.canvas.getBoundingClientRect();
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ),
      this.camera,
    );
    const panel = await this.car.panelAt(raycaster).catch(() => null);
    if (panel) this.onPanelClick?.(panel);
  }
}
