import * as THREE from 'three';

const ROUGHNESS = { 'vesper-9': 0.2, nacre: 0.045, orison: 0.15, 'kepler-outpost': 0.08 };

export function createRoverScannerGuide(scene) {
  const group = new THREE.Group();
  group.name = 'Survey Rover scanner bearing guide';
  group.visible = false;

  const beamGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(), new THREE.Vector3(0, 1, 0)
  ]);
  const beamMaterial = new THREE.LineDashedMaterial({
    color: 0x70f4d0, dashSize: 1.2, gapSize: 0.65,
    transparent: true, opacity: 0.72, depthWrite: false
  });
  const beam = new THREE.Line(beamGeometry, beamMaterial);
  beam.computeLineDistances();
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

  function terrainHeight(x, z, planetId) {
    const roughness = ROUGHNESS[planetId] ?? 0.08;
    const broad = Math.sin(x * 0.075 + z * 0.035) * Math.cos(z * 0.06);
    const fine = Math.sin(x * 0.21 - z * 0.16) * 0.32;
    return (broad + fine) * roughness;
  }

  return {
    update(roverPosition, signal, planetId, active, elapsed) {
      if (!active || !signal || signal.distance > 48) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const targetY = terrainHeight(signal.x, signal.z, planetId);
      const start = new THREE.Vector3(roverPosition.x, roverPosition.y + 1.25, roverPosition.z);
      const end = new THREE.Vector3(signal.x, targetY + 0.35, signal.z);
      beam.geometry.setFromPoints([start, end]);
      beam.computeLineDistances();
      ring.position.set(signal.x, targetY + 0.12, signal.z);
      const pulse = 0.92 + (0.5 + 0.5 * Math.sin(elapsed * 3.2)) * 0.18;
      ring.scale.setScalar(pulse);
      ring.material.opacity = 0.42 + pulse * 0.28;
      beacon.position.set(signal.x, targetY + 1.25, signal.z);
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
