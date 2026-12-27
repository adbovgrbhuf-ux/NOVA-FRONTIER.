import * as THREE from 'three';

const ROUGHNESS = { 'vesper-9': 0.2, nacre: 0.045, orison: 0.15, 'kepler-outpost': 0.08 };

export function createRoverScannerGuide(scene) {
  const group = new THREE.Group();
  group.name = 'Survey Rover scanner bearing guide';
  group.visible = false;

  // Keep a fixed two-vertex buffer: the guide updates every frame, so
  // replacing its position attribute would create avoidable garbage.
  const beamGeometry = new THREE.BufferGeometry();
  const beamPositions = new Float32Array(6);
  const beamPositionAttribute = new THREE.BufferAttribute(beamPositions, 3);
  beamPositionAttribute.setUsage(THREE.DynamicDrawUsage);
  beamGeometry.setAttribute('position', beamPositionAttribute);
  beamGeometry.setDrawRange(0, 2);
  const beamMaterial = new THREE.LineBasicMaterial({
    color: 0x70f4d0, transparent: true, opacity: 0.72, depthWrite: false
  });
  const beam = new THREE.Line(beamGeometry, beamMaterial);
  beam.frustumCulled = false;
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
  let disposed = false;

  function terrainHeight(x, z, planetId) {
    const roughness = ROUGHNESS[planetId] ?? 0.08;
    const broad = Math.sin(x * 0.075 + z * 0.035) * Math.cos(z * 0.06);
    const fine = Math.sin(x * 0.21 - z * 0.16) * 0.32;
    return (broad + fine) * roughness;
  }

  return {
    update(roverPosition, signal, planetId, active, elapsed, scanRange = 48) {
      if (disposed) return;
      const validPosition = roverPosition &&
        Number.isFinite(roverPosition.x) &&
        Number.isFinite(roverPosition.y) &&
        Number.isFinite(roverPosition.z);
      const validSignal = signal &&
        Number.isFinite(signal.x) &&
        Number.isFinite(signal.z) &&
        Number.isFinite(signal.distance) &&
        signal.distance >= 0;
      const safeElapsed = Number.isFinite(elapsed) ? Math.max(previousElapsed, 0, elapsed) : previousElapsed;
      const safeRange = Number.isFinite(scanRange) && scanRange >= 0 ? scanRange : 48;
      if (!active || !validPosition || !validSignal || signal.distance > safeRange || !Number.isFinite(elapsed)) {
        group.visible = false;
        targetInitialized = false;
        previousElapsed = safeElapsed;
        return;
      }
      group.visible = true;
      const targetY = terrainHeight(signal.x, signal.z, planetId);
      const delta = THREE.MathUtils.clamp(safeElapsed - previousElapsed, 0, 0.1);
      previousElapsed = safeElapsed;
      if (!targetInitialized) {
        smoothedTarget.set(signal.x, targetY, signal.z);
        targetInitialized = true;
      } else {
        const follow = 1 - Math.exp(-delta * 9);
        smoothedTarget.x += (signal.x - smoothedTarget.x) * follow;
        smoothedTarget.y += (targetY - smoothedTarget.y) * follow;
        smoothedTarget.z += (signal.z - smoothedTarget.z) * follow;
      }
      const targetX = smoothedTarget.x;
      const targetZ = smoothedTarget.z;
      const smoothedY = smoothedTarget.y;
      beamPositions[0] = roverPosition.x;
      beamPositions[1] = roverPosition.y + 1.25;
      beamPositions[2] = roverPosition.z;
      beamPositions[3] = targetX;
      beamPositions[4] = smoothedY + 0.35;
      beamPositions[5] = targetZ;
      beamPositionAttribute.needsUpdate = true;
      ring.position.set(targetX, smoothedY + 0.12, targetZ);
      const pulse = 0.92 + (0.5 + 0.5 * Math.sin(safeElapsed * 3.2)) * 0.18;
      ring.scale.setScalar(pulse);
      ring.material.opacity = 0.42 + pulse * 0.28;
      beacon.position.set(targetX, smoothedY + 1.25, targetZ);
      beacon.rotation.y = safeElapsed * 0.65;
      beacon.scale.y = 0.88 + pulse * 0.22;
      beam.material.opacity = 0.45 + pulse * 0.25;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.visible = false;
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
