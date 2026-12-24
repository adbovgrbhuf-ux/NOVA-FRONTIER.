import * as THREE from 'three';

export function createShipBridge(scene) {
  const bridge = new THREE.Group();
  bridge.name = 'NOVA-01 Command Bridge';
  const hull = new THREE.MeshStandardMaterial({ color: 0x172a37, metalness: 0.72, roughness: 0.38 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x3b5968, metalness: 0.82, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x102c3c, emissive: 0x0b3448, emissiveIntensity: 0.65, metalness: 0.55, roughness: 0.18 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x45dafa, emissive: 0x087b9d, emissiveIntensity: 1.7, metalness: 0.4, roughness: 0.25 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.7, 48), hull);
  floor.position.y = -0.35;
  bridge.add(floor);
  const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.5, 48), hull);
  ceiling.position.y = 9.2;
  bridge.add(ceiling);

  for (let i = 0; i < 16; i++) {
    const angle = i / 16 * Math.PI * 2;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 8.7, 5.9), hull);
    wall.position.set(Math.cos(angle) * 13.8, 4.25, Math.sin(angle) * 13.8);
    wall.rotation.y = -angle + Math.PI / 2;
    bridge.add(wall);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.8, 0.13), glow);
    strip.position.copy(wall.position);
    strip.y = 4.2;
    strip.rotation.copy(wall.rotation);
    bridge.add(strip);
  }

  const viewport = new THREE.Mesh(new THREE.SphereGeometry(13.1, 48, 32, 0, Math.PI * 2, 0.45, 1.05), glass);
  viewport.position.y = 4.4;
  viewport.scale.set(1, 0.72, 1);
  bridge.add(viewport);

  const centralConsole = new THREE.Mesh(new THREE.BoxGeometry(8, 1.1, 3.2), trim);
  centralConsole.position.set(0, 1.15, -4.5);
  bridge.add(centralConsole);
  const consoleScreen = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.06, 1.8), glow);
  consoleScreen.position.set(0, 1.75, -4.5);
  bridge.add(consoleScreen);

  for (let i = 0; i < 5; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 0.45), hull);
    panel.position.set(-9 + i * 4.5, 2.3, -10.8);
    bridge.add(panel);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), glow);
    display.position.set(panel.position.x, 2.5, -10.53);
    bridge.add(display);
  }

  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.3), trim);
  seat.position.y = 1.4;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2, 0.35), hull);
  back.position.set(0, 2.5, 0.45);
  chair.add(seat, back);
  chair.position.set(0, 0, 1.2);
  bridge.add(chair);

  const light = new THREE.PointLight(0x42ccee, 30, 30);
  light.position.set(0, 7, 0);
  bridge.add(light);
  bridge.visible = false;
  scene.add(bridge);
  return bridge;
}
