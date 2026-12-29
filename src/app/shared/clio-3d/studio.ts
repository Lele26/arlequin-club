import * as THREE from 'three';

/** Studio lighting: soft-box reflections, a key light and the shadow on the ground. Returns the teardown. */
export function installStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene): () => void {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const environment = bakeReflections(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.75;

  const light = new THREE.DirectionalLight(0xfff4e8, 1.5);
  light.position.set(3.2, 8, 3);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, {
    left: -3.4,
    right: 3.4,
    top: 3.4,
    bottom: -3.4,
    near: 2,
    far: 16,
  });
  Object.assign(light.shadow, { radius: 9, bias: -0.0006, normalBias: 0.012 });

  // The ground only shows the shadow, so the page stays visible behind the car.
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(12, 48).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.42 }),
  );
  ground.receiveShadow = true;

  const contactTexture = new THREE.CanvasTexture(contactShadow());
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: contactTexture,
      color: 0,
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.position.y = 0.003;

  scene.add(light, ground, contact);

  return () => {
    scene.remove(light, ground, contact);
    light.dispose();
    for (const mesh of [ground, contact]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    contactTexture.dispose();
    scene.environment = null;
    environment.dispose();
  };
}

function bakeReflections(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.035, 0.037, 0.04);

  const softBox = (
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    power: number,
  ) => {
    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(power, power, power * 1.02),
        side: THREE.DoubleSide,
      }),
    );
    box.position.set(x, y, z);
    box.lookAt(0, 0.5, 0);
    room.add(box);
  };
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.11, 0.112, 0.115) }),
  );
  floor.position.y = -1.4;
  room.add(floor);
  softBox(7, 3.4, 0, 8, 0, 2); // kept soft: a strong one turns the green roof pale
  for (const side of [1, -1]) {
    softBox(14, 1.5, 11 * side, 3.4, 0, 5);
    softBox(9, 1, 0, 3.6, 12 * side, 2.4);
    for (const x of [9, -9]) softBox(1.2, 5, x, 2.4, 9 * side, 2.6);
  }

  const toneMapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.008);
  generator.dispose();
  renderer.toneMapping = toneMapping;

  room.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return target;
}

/** Soft dark rectangle under the car. */
function contactShadow(): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.max(0, Math.abs(x - 63.5) - 28) / 30;
      const dy = Math.max(0, Math.abs(y - 63.5) - 36) / 24;
      const t = Math.max(0, 1 - Math.hypot(dx, dy));
      image.data[(y * size + x) * 4 + 3] = 235 * t * t * (3 - 2 * t);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
