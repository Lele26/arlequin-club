import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FIXED_COLOR, Panel, PanelColors, PANELS } from './clio-colors';

const BASE = 'clio3d/';
const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 960;
/** Grey level used to bake `paint-shading.jpg`. */
const SHADING_GREY = 188;
/** Grey step between two panel indexes in `paint-panels.png`. */
const PANEL_STEP = 30;

export interface ClioSetup {
  /** Body lift, in millimetres. */
  lift: number;
  /** Extra track width per side, in millimetres. */
  track: number;
  /** Black plastic wheel-arch extensions. */
  archExtensions: boolean;
  roofRack: boolean;
}

export const STOCK_SETUP: ClioSetup = { lift: 0, track: 0, archExtensions: false, roofRack: false };
export const RAID_SETUP: ClioSetup = { lift: 60, track: 35, archExtensions: true, roofRack: true };

const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const x = i / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
});
const TO_SRGB = Uint8ClampedArray.from({ length: 4097 }, (_, i) => {
  const x = i / 4096;
  return 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) + 0.5;
});

interface PaintLayers {
  base: Uint8ClampedArray;
  shading: Uint8ClampedArray;
  panels: Uint8ClampedArray;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  canvas.width = TEXTURE_WIDTH;
  canvas.height = TEXTURE_HEIGHT;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas unavailable');
  return context;
}

async function readPixels(file: string): Promise<Uint8ClampedArray> {
  const image = new Image();
  image.src = BASE + file;
  await image.decode();
  const context = context2d(document.createElement('canvas'));
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT).data;
}

function find(root: THREE.Object3D, name: string): THREE.Object3D {
  const object = root.getObjectByName(name);
  if (!object) throw new Error(`Missing node in clio.glb: ${name}`);
  return object;
}

function meshesOf(
  root: THREE.Object3D,
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] {
  const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  return meshes;
}

export async function loadClio(): Promise<ClioModel> {
  const { scene } = await new GLTFLoader().loadAsync(`${BASE}clio.glb`);
  return new ClioModel(scene);
}

/** The Clio itself: metres, Y up, front towards +Z, origin on the ground at the centre. */
export class ClioModel {
  private readonly body: THREE.Object3D;
  private readonly arches: THREE.Object3D;
  private readonly rack: THREE.Object3D;
  private readonly wheels: { object: THREE.Object3D; x: number }[];
  private readonly meshes;
  private readonly painted: Set<THREE.MeshStandardMaterial>;

  private setup = STOCK_SETUP;
  private lift = 0;
  private track = 0;

  private colors?: PanelColors;
  private layers?: Promise<PaintLayers>;
  private texture?: THREE.CanvasTexture;
  private paintRequest = 0;
  private disposed = false;

  constructor(readonly object: THREE.Object3D) {
    this.body = find(object, 'carrosserie');
    this.arches = find(object, 'elargisseurs');
    this.rack = find(object, 'galerie');
    this.wheels = ['roue_AVG', 'roue_AVD', 'roue_ARG', 'roue_ARD'].map((name) => {
      const wheel = find(object, name);
      return { object: wheel, x: wheel.position.x };
    });
    this.meshes = meshesOf(object);
    this.painted = new Set(
      this.meshes.map((mesh) => mesh.material).filter((material) => material.map),
    );
    for (const mesh of this.meshes) mesh.castShadow = mesh.receiveShadow = true;
    for (const { map } of this.painted) if (map) sharpen(map);
    this.applySetup(STOCK_SETUP);
  }

  get materials(): Set<THREE.Material> {
    return new Set(this.meshes.map((mesh) => mesh.material));
  }

  applySetup(setup: ClioSetup): void {
    this.setup = setup;
    this.arches.visible = setup.archExtensions;
    this.rack.visible = setup.roofRack;
  }

  /** Eases the body and wheels towards the current setup. Pass `Infinity` to jump there. */
  update(seconds: number): void {
    const ratio = 1 - Math.exp(-seconds * 7);
    this.lift += (this.setup.lift / 1000 - this.lift) * ratio;
    this.track += (this.setup.track / 1000 - this.track) * ratio;
    this.body.position.y = this.lift;
    for (const wheel of this.wheels)
      wheel.object.position.x = wheel.x + Math.sign(wheel.x) * this.track;
  }

  async paint(colors: PanelColors): Promise<void> {
    if (colors === this.colors) return;
    const request = ++this.paintRequest;
    const { base, shading, panels } = await this.loadLayers();
    if (request !== this.paintRequest || this.disposed) return;
    this.colors = colors;

    const tints = [FIXED_COLOR, ...PANELS.map((panel) => colors[panel])].map((hex) =>
      [1, 3, 5].map((i) => TO_LINEAR[parseInt(hex.slice(i, i + 2), 16)] / TO_LINEAR[SHADING_GREY]),
    );
    const canvas: HTMLCanvasElement = this.texture?.image ?? document.createElement('canvas');
    const context = context2d(canvas);
    const image = context.createImageData(TEXTURE_WIDTH, TEXTURE_HEIGHT);
    const out = image.data;
    // final colour = base + shading x panel tint, in linear space
    for (let i = 0; i < out.length; i += 4) {
      const tint = tints[Math.min(PANELS.length, Math.round(panels[i] / PANEL_STEP))];
      for (let c = 0; c < 3; c++) {
        const dark = TO_LINEAR[base[i + c]];
        const lit = dark + Math.max(0, TO_LINEAR[shading[i + c]] - dark) * tint[c];
        out[i + c] = TO_SRGB[Math.min(4096, Math.max(0, (lit * 4096) | 0))];
      }
      out[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);

    if (!this.texture) {
      this.texture = new THREE.CanvasTexture(canvas);
      this.texture.flipY = false;
      this.texture.colorSpace = THREE.SRGBColorSpace;
      sharpen(this.texture);
      for (const material of this.painted) {
        material.map?.dispose();
        material.map = this.texture;
      }
    }
    this.texture.needsUpdate = true;
  }

  /** The paintable panel hit by the ray, or null (glass, wheels, fixed green areas, empty space). */
  async panelAt(raycaster: THREE.Raycaster): Promise<Panel | null> {
    const hit = raycaster.intersectObject(this.object).find(({ object }) => isShown(object));
    if (!hit?.uv || !(hit.object instanceof THREE.Mesh) || !this.painted.has(hit.object.material))
      return null;
    const { base, shading, panels } = await this.loadLayers();
    const x = Math.min(TEXTURE_WIDTH - 1, Math.max(0, Math.floor(hit.uv.x * TEXTURE_WIDTH)));
    const y = Math.min(TEXTURE_HEIGHT - 1, Math.max(0, Math.floor(hit.uv.y * TEXTURE_HEIGHT)));
    const i = (y * TEXTURE_WIDTH + x) * 4;
    // Glass, lights and trim take no paint: their shading layer equals the base layer.
    if (shading[i + 1] - base[i + 1] < 12) return null;
    return PANELS[Math.round(panels[i] / PANEL_STEP) - 1] ?? null;
  }

  dispose(): void {
    this.disposed = true;
    this.object.removeFromParent();
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    this.texture?.dispose();
  }

  private loadLayers(): Promise<PaintLayers> {
    this.layers ??= Promise.all([
      readPixels('paint-base.jpg'),
      readPixels('paint-shading.jpg'),
      readPixels('paint-panels.png'),
    ])
      .then(([base, shading, panels]) => ({ base, shading, panels }))
      .catch((error: unknown) => {
        this.layers = undefined; // allow a retry
        throw error;
      });
    return this.layers;
  }
}

/** Raw texels, without the smoothing that the PS1 did not have. */
function sharpen(texture: THREE.Texture): void {
  texture.magFilter = THREE.NearestFilter;
  // No mipmaps either: they would bleed across the seams of the texture atlas.
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
}

/** Raycasting ignores visibility, so hidden options have to be skipped by hand. */
function isShown(object: THREE.Object3D | null): boolean {
  for (let o = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}
