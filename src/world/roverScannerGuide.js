import * as THREE from 'three';

const ROUGHNESS = { 'vesper-9': 0.2, nacre: 0.045, orison: 0.15, 'kepler-outpost': 0.08 };

export function createRoverScannerGuide(scene) {
  const group = new THREE.Group();
  group.name = 'Survey Rover scanner bearing guide';
  group.visible = false;

  const beamGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(), new THREE.Vector3(0, 1, 0)
  ]);
  const beamMaterial = new THREE.LineBasicMaterial({
    color: 0x70f4d0, transparent: true, opacity: 0.72, depthWrite: false
  });
  const beam = new THREE.Line(beamGeometry, beamMaterial);
  group.add(beam);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x70f4d0, transparent: true, opacity: 0.82,
    side: THREE.DoubleSide, depthWrite: false
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.075, 8, 40), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const beaconMaterial = new THREE.MeshBasicMaterial({
    color: 0x9affdf, transparent: true, opacity: 0.88
  });
  const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 6), beaconMaterial);
  beacon.position.y = 1.55;
  group.add(beacon);

  scene.add(group);

  // Smooth target motion so a changing scanner solution does not make the
  // world-space bearing beam and beacon visibly jump between frames.
  const smoothedTarget = new THREE.Vector3();
  let targetInitialized = false;
  let previousElapsed = 0;

  function terrainHeight(x, z, planetId) {
    const roughness = ROUGHNESS[planetId] ?? 0.08;
    const broad = Math.sin(x * 0.075 + z * 0.035) * Math.cos(z * 0.06);
    const fine = Math.sin(x * 0.21 - z * 0.16) * 0.32;
    return (broad + fine) * roughness;
  }

  return {
    update(roverPosition, signal, planetId, active, elapsed, scanRange = 48) {
      if (!active || !signal || signal.distance > scanRange) {
        group.visible = false;
        targetInitialized = false;
        previousElapsed = elapsed;
        return;
      }
      group.visible = true;
      const targetY = terrainHeight(signal.x, signal.z, planetId);
      const delta = THREE.MathUtils.clamp(elapsed - previousElapsed, 0, 0.1);
      previousElapsed = elapsed;
      const target = new THREE.Vector3(signal.x, targetY, signal.z);
      if (!targetInitialized) {
        smoothedTarget.copy(target);
        targetInitialized = true;
      } else {
        const follow = 1 - Math.exp(-delta * 9);
        smoothedTarget.lerp(target, follow);
      }
      const targetX = smoothedTarget.x;
      const targetZ = smoothedTarget.z;
      const smoothedY = smoothedTarget.y;
      const start = new THREE.Vector3(roverPosition.x, roverPosition.y + 1.25, roverPosition.z);
      const end = new THREE.Vector3(targetX, smoothedY + 0.35, targetZ);
      beam.geometry.setFromPoints([start, end]);
      ring.position.set(targetX, smoothedY + 0.12, targetZ);
      const pulse = 0.92 + (0.5 + 0.5 * Math.sin(elapsed * 3.2)) * 0.18;
      ring.scale.setScalar(pulse);
      ring.material.opacity = 0.42 + pulse * 0.28;
      beacon.position.set(targetX, smoothedY + 1.25, targetZ);
      beacon.rotation.y = elapsed * 0.65;
      beacon.scale.y = 0.88 + pulse * 0.22;
      beam.material.opacity = 0.45 + pulse * 0.25;
    },
    dispose() {
      scene.remove(group);
      beam.geometry.dispose();
      beam.material.dispose();
      ring.geometry.dispose();
      ring.material.dispose();
      beacon.geometry.dispose();
      beacon.material.dispose();
    }
  };
}
