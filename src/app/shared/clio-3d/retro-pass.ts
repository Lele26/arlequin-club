import * as THREE from 'three';

/** Number of scanlines aimed for: close to a PlayStation 1 picture. */
const TARGET_LINES = 240;
const MIN_PIXEL = 2;

const VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** 15-bit colour with the 4x4 ordered dithering of the PS1. */
const FRAGMENT = `
uniform sampler2D picture;
varying vec2 vUv;
const mat4 BAYER = mat4(
  0.0, 12.0, 3.0, 15.0,
  8.0, 4.0, 11.0, 7.0,
  2.0, 14.0, 1.0, 13.0,
  10.0, 6.0, 9.0, 5.0
);
void main() {
  gl_FragColor = texture2D(picture, vUv);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ivec2 cell = ivec2(gl_FragCoord.xy) % 4;
  float threshold = (BAYER[cell.x][cell.y] + 0.5) / 16.0;
  gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + threshold) / 31.0;
  // The page shows through the shadow, so its opacity is dithered too, in 8 steps.
  gl_FragColor.a = floor(gl_FragColor.a * 8.0 + threshold) / 8.0;
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

/** Draws the scene like a PlayStation 1: low resolution, 15-bit colours and dithering. */
export class RetroPass {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.HalfFloatType,
  });
  private readonly material = new THREE.ShaderMaterial({
    uniforms: { picture: { value: this.target.texture } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
  private readonly camera = new THREE.Camera();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.quad.frustumCulled = false;
    // One canvas pixel per retro pixel: CSS scales the canvas up.
    renderer.setPixelRatio(1);
  }

  /** Takes the displayed size in CSS pixels, and returns the size of the retro picture. */
  setSize(width: number, height: number): THREE.Vector2 {
    const pixel = Math.max(MIN_PIXEL, Math.round(Math.min(width, height) / TARGET_LINES));
    const size = new THREE.Vector2(Math.ceil(width / pixel), Math.ceil(height / pixel));
    this.renderer.setSize(size.x, size.y, false);
    this.target.setSize(size.x, size.y);
    return size;
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quad, this.camera);
  }

  dispose(): void {
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}

/** Snaps the vertices to whole pixels, which gives the PS1 its trembling edges. */
export function snapVertices(
  material: THREE.Material,
  resolution: THREE.IUniform<THREE.Vector2>,
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms['retroResolution'] = resolution;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 retroResolution;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec2 retroGrid = retroResolution * 0.5;
        gl_Position.xy = floor(gl_Position.xy / gl_Position.w * retroGrid + 0.5) / retroGrid * gl_Position.w;`,
      );
  };
}
