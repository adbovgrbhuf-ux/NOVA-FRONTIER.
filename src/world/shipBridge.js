import { createCrewCharacters } from './crewCharacters.js';
import * as THREE from 'three';

export function createShipBridge(scene) {
  let disposed = false;
  const bridge = new THREE.Group();
  bridge.name = 'NOVA-01 Command Bridge';
  const crewCharacters = createCrewCharacters();
  bridge.add(crewCharacters.group);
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

  // Physical command keys and status indicators around the central navigation display.
  const keyMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x163b4a, emissive: 0x087b9d, emissiveIntensity: 0.9, metalness: 0.55, roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0x4a3218, emissive: 0x9b5b12, emissiveIntensity: 0.8, metalness: 0.45, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0x183b2c, emissive: 0x087b43, emissiveIntensity: 0.8, metalness: 0.45, roughness: 0.35 })
  ];
  for (let i = 0; i < 10; i++) {
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.34), keyMaterials[i % keyMaterials.length]);
    key.position.set(-2.7 + i * 0.6, 1.76, -3.02);
    bridge.add(key);
  }
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 3; i++) {
      const status = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), keyMaterials[(i + (side > 0 ? 1 : 0)) % keyMaterials.length]);
      status.position.set(side * (3.35 + i * 0.22), 1.79, -5.75);
      bridge.add(status);
    }
  }

  const telemetryBars = [];
  const monitorIndicators = [];
  const monitorScanLines = [];
  const monitorWaveSamples = [];
  const scanLineMaterial = new THREE.MeshStandardMaterial({ color: 0x9af4ff, emissive: 0x27b9e2, emissiveIntensity: 1.6, transparent: true, opacity: 0.82 });
  const waveformMaterial = new THREE.MeshStandardMaterial({ color: 0x56d9f2, emissive: 0x087b9d, emissiveIntensity: 1.25 });
  for (let i = 0; i < 5; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 0.45), hull);
    panel.position.set(-9 + i * 4.5, 2.3, -10.8);
    bridge.add(panel);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), glow);
    display.position.set(panel.position.x, 2.5, -10.53);
    bridge.add(display);
    // Layered telemetry bars make each bridge monitor read as an active instrument.
    for (let row = 0; row < 3; row++) {
      const width = 0.48 + ((i * 3 + row * 2) % 5) * 0.19;
      const telemetry = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.045, 0.035),
        glow
      );
      telemetry.position.set(panel.position.x - 0.55 + width / 2, 2.83 - row * 0.27, -10.25);
      telemetry.userData.baseScaleX = 1;
      telemetry.userData.phase = i * 0.7 + row * 1.1;
      telemetryBars.push(telemetry);
      bridge.add(telemetry);
    }
    // A moving scan line gives each instrument a readable active display surface.
    const scanLine = new THREE.Mesh(
      new THREE.BoxGeometry(1.58, 0.025, 0.025),
      scanLineMaterial
    );
    scanLine.position.set(panel.position.x, 2.98, -10.22);
    scanLine.userData.phase = i * 0.83;
    monitorScanLines.push(scanLine);
    bridge.add(scanLine);

    // Three-dimensional signal waveform, unique phase and amplitude per monitor.
    const waveform = new THREE.Group();
    for (let point = 0; point < 18; point++) {
      const sample = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.035, 0.035),
        waveformMaterial
      );
      sample.position.set(-0.72 + point * 0.085, 0, 0);
      sample.userData.point = point;
      sample.userData.phase = i * 0.65;
      monitorWaveSamples.push(sample);
      waveform.add(sample);
    }
    waveform.position.set(panel.position.x, 2.08, -10.2);
    bridge.add(waveform);

    for (let dot = 0; dot < 3; dot++) {
      const indicator = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), glow);
      indicator.position.set(panel.position.x - 0.52 + dot * 0.22, 1.82, -10.24);
      indicator.userData.phase = i * 0.9 + dot * 1.4;
      monitorIndicators.push(indicator);
      bridge.add(indicator);
    }
  }

  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.3), trim);
  seat.position.y = 1.4;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2, 0.35), hull);
  back.position.set(0, 2.5, 0.45);
  chair.add(seat, back);
  chair.position.set(0, 0, 1.2);
  bridge.add(chair);

  // Command hologram table with a rotating planetary projection.
  const holoBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 1.8, 16), trim);
  holoBase.position.set(0, 0.95, -1.0);
  bridge.add(holoBase);
  const holoColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.4, 12), glow);
  holoColumn.position.set(0, 2.75, -1.0);
  bridge.add(holoColumn);
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.075, 10, 64), glow);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0, 3.65, -1.0);
  bridge.add(holoRing);
  const holoPlanet = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0x3aa9c7, emissive: 0x07506a, emissiveIntensity: 1.15, wireframe: true, transparent: true, opacity: 0.72 })
  );
  holoPlanet.position.set(0, 3.65, -1.0);
  bridge.add(holoPlanet);
  const holoOrbits = [];
  for (let i = 0; i < 4; i++) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.85 + i * 0.32, 0.025, 6, 48), glow);
    orbit.rotation.set(Math.PI / 2 + i * 0.22, i * 0.55, i * 0.34);
    orbit.position.set(0, 3.65, -1.0);
    holoOrbits.push(orbit);
    bridge.add(orbit);
  }

  // Two staffed navigation stations with articulated control arms and seats.
  for (const side of [-1, 1]) {
    const station = new THREE.Group();
    station.position.set(side * 7.2, 0, 2.4);
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 2.2), hull);
    pedestal.position.y = 1.0;
    station.add(pedestal);
    const surface = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 2.0), trim);
    surface.position.set(0, 1.92, -0.05);
    station.add(surface);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.05), glow);
    display.position.set(0, 2.03, -0.55);
    display.rotation.x = -0.28;
    station.add(display);
    const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.28, 16), trim);
    seatBase.position.set(0, 0.8, 2.1);
    station.add(seatBase);
    const seatPad = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 1.5), hull);
    seatPad.position.set(0, 1.1, 2.1);
    station.add(seatPad);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.7, 0.32), trim);
    seatBack.position.set(0, 1.95, 2.75);
    station.add(seatBack);
    const controlStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 8), trim);
    controlStem.position.set(side * 0.9, 2.28, 0.55);
    station.add(controlStem);
    const controlGrip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow);
    controlGrip.position.set(side * 0.9, 2.68, 0.55);
    station.add(controlGrip);
    bridge.add(station);
  }

  const light = new THREE.PointLight(0x42ccee, 30, 30);
  light.position.set(0, 7, 0);
  bridge.add(light);
  bridge.userData.update = (delta, elapsed) => {
    if (disposed) return;
    const safeDelta = Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.1) : 0;
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    crewCharacters.update(safeDelta, safeElapsed);
    holoRing.rotation.z += safeDelta * 0.18;
    holoPlanet.rotation.y += safeDelta * 0.32;
    telemetryBars.forEach((bar) => {
      const pulse = 0.72 + (Math.sin(safeElapsed * 1.8 + bar.userData.phase) + 1) * 0.14;
      bar.scale.x = pulse;
    });
    monitorIndicators.forEach((indicator) => {
      const pulse = 0.55 + (Math.sin(safeElapsed * 2.4 + indicator.userData.phase) + 1) * 0.42;
      indicator.material.emissiveIntensity = pulse;
      indicator.scale.setScalar(0.82 + pulse * 0.18);
    });
    monitorScanLines.forEach((line) => {
      const phase = (safeElapsed * 0.42 + line.userData.phase) % 1;
      line.position.y = 2.12 + phase * 0.88;
      line.material.opacity = 0.48 + Math.sin(phase * Math.PI) * 0.42;
    });
    for (const sample of monitorWaveSamples) {
      const point = sample.userData.point;
      const phase = sample.userData.phase;
      const signal = Math.sin(safeElapsed * 2.8 - point * 0.42 + phase) * 0.22
        + Math.sin(safeElapsed * 1.15 + point * 0.19 + phase) * 0.09;
      sample.position.y = signal;
      sample.scale.y = 0.65 + Math.abs(signal) * 2.4;
    }
    holoOrbits.forEach((orbit, index) => {
      orbit.rotation.y += safeDelta * (0.08 + index * 0.012);
    });
  };
  bridge.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    bridge.removeFromParent();
    bridge.traverse(object => {
      if (!object.isMesh) return;
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material?.dispose?.();
    });
  };
  bridge.visible = false;
  scene.add(bridge);
  bridge.userData.updateCrew = (delta, elapsed) => crewCharacters.update(delta, elapsed);
  bridge.userData.setCrewActivity = (memberId, taskId = null, progress = 0) => crewCharacters.setActivity(memberId, taskId, progress);
  return bridge;
}
