import * as THREE from 'three';

/**
 * Procedural third-person EVA explorer with articulated limbs.
 * All geometry is generated locally: no external assets or network requests.
 */
export function createPlayerAvatar(scene) {
  if (!scene || typeof scene.add !== 'function') throw new TypeError('A valid THREE scene is required.');
  const root = new THREE.Group();
  root.name = 'NOVA FRONTIER - articulated explorer';

  const suit = new THREE.MeshStandardMaterial({ color: 0x202a34, roughness: 0.68, metalness: 0.2 });
  const armor = new THREE.MeshStandardMaterial({ color: 0x71818d, roughness: 0.4, metalness: 0.58 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.58, metalness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x70e7ff, emissive: 0x1686aa, emissiveIntensity: 1.5, metalness: 0.35, roughness: 0.22 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x080e14, roughness: 0.96 });

  const addMesh = (parent, geometry, material, position, scale) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (parent, size, material, position, bevel = 0) => {
    const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
    return addMesh(parent, geometry, material, position);
  };
  const capsule = (parent, radius, length, material, position, radial = 10) => {
    const geometry = new THREE.CapsuleGeometry(radius, length, 4, radial);
    return addMesh(parent, geometry, material, position);
  };

  // Backpack, life-support tanks and layered torso armor.
  box(root, [0.82, 1.02, 0.38], dark, [0, 1.48, 0.25]);
  box(root, [0.22, 0.78, 0.16], armor, [-0.34, 1.5, 0.34]);
  box(root, [0.22, 0.78, 0.16], armor, [0.34, 1.5, 0.34]);
  const torsoMesh = box(root, [0.9, 0.92, 0.5], suit, [0, 1.48, 0]);
  box(root, [0.68, 0.25, 0.53], armor, [0, 1.88, -0.015]);
  box(root, [0.54, 0.3, 0.055], glow, [0, 1.52, -0.276]);
  box(root, [0.22, 0.48, 0.1], dark, [-0.27, 1.25, -0.27]);
  box(root, [0.22, 0.48, 0.1], dark, [0.27, 1.25, -0.27]);
  box(root, [0.25, 0.62, 0.28], armor, [0, 1.5, 0.48]);
  for (const side of [-1, 1]) {
    const tank = addMesh(root, new THREE.CylinderGeometry(0.13, 0.16, 0.76, 12), armor, [side * 0.39, 1.53, 0.36]);
    tank.rotation.z = side * -0.08;
    addMesh(root, new THREE.SphereGeometry(0.13, 12, 10), glow, [side * 0.39, 1.92, 0.36]);
    box(root, [0.12, 0.34, 0.13], dark, [side * 0.39, 1.15, 0.36]);
  }

  // EVA backpack telemetry beacon: a visible 3D status assembly with a pulsing core.
  const beaconGroup = new THREE.Group();
  beaconGroup.name = 'EVA life-support telemetry beacon';
  beaconGroup.position.set(0, 1.82, 0.53);
  root.add(beaconGroup);
  const beaconHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.13, 0.16, 12),
    armor
  );
  beaconHousing.rotation.x = Math.PI / 2;
  beaconGroup.add(beaconHousing);
  const beaconCoreMaterial = new THREE.MeshStandardMaterial({
    color: 0x7cecff, emissive: 0x20bce8, emissiveIntensity: 1.8,
    metalness: 0.25, roughness: 0.22
  });
  const beaconCore = new THREE.Mesh(new THREE.SphereGeometry(0.067, 14, 12), beaconCoreMaterial);
  beaconCore.position.z = 0.085;
  beaconGroup.add(beaconCore);
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.018, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x8da9b5, metalness: 0.72, roughness: 0.3 })
  );
  beaconRing.position.z = 0.09;
  beaconGroup.add(beaconRing);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 8), armor);
  antenna.position.set(0.17, 0.12, -0.02);
  antenna.rotation.z = -0.24;
  beaconGroup.add(antenna);

  // Commander Abdullah's uncovered face, preserving the supplied reference traits.
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98264, roughness: 0.82 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x171514, roughness: 0.96 });
  const eyes = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.4 });
  const face = addMesh(root, new THREE.SphereGeometry(0.255, 24, 20), skin, [0, 2.34, -0.015], [0.88, 1.08, 0.78]);
  const eyeMeshes = [];
  addMesh(root, new THREE.SphereGeometry(0.27, 24, 18), hair, [0, 2.52, 0.025], [1.03, 0.63, 0.94]);
  // Thick wavy hairline and side curls.
  for (let i = 0; i < 7; i++) {
    addMesh(root, new THREE.SphereGeometry(0.075, 12, 10), hair,
      [-0.19 + i * 0.063, 2.69 + Math.sin(i * 1.25) * 0.035, -0.035], [1, 0.85, 1]);
  }
  for (const side of [-1, 1]) {
    addMesh(root, new THREE.SphereGeometry(0.045, 12, 10), skin, [side * 0.235, 2.32, -0.005]);
    eyeMeshes.push(addMesh(root, new THREE.SphereGeometry(0.031, 10, 8), eyes, [side * 0.095, 2.38, -0.205]));
    addMesh(root, new THREE.SphereGeometry(0.072, 12, 8), hair, [side * 0.055, 2.245, -0.205], [1.1, 0.38, 0.5]);
  }
  addMesh(root, new THREE.ConeGeometry(0.047, 0.105, 8), skin, [0, 2.31, -0.22], [0.72, 1, 0.8]);
  // Light moustache, kept subtle to match the approved Abdullah portrait.
  addMesh(root, new THREE.SphereGeometry(0.061, 12, 8), hair, [-0.047, 2.255, -0.235], [1.1, 0.35, 0.45]);
  addMesh(root, new THREE.SphereGeometry(0.061, 12, 8), hair, [0.047, 2.255, -0.235], [1.1, 0.35, 0.45]);
  // Captain collar and small chest insignia.
  box(root, [0.68, 0.14, 0.55], armor, [0, 1.99, 0]);
  box(root, [0.16, 0.12, 0.045], glow, [0.28, 1.78, -0.28]);

  // Articulated shoulder, elbow and wrist pivots. Forward is local -Z.
  const armPivots = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.55, 1.78, 0);
    root.add(shoulder);
    addMesh(shoulder, new THREE.SphereGeometry(0.235, 14, 12), armor, [0, 0, 0]);
    capsule(shoulder, 0.135, 0.42, suit, [side * 0.025, -0.34, 0]);
    box(shoulder, [0.28, 0.16, 0.31], armor, [0, -0.12, -0.02]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.59, 0);
    shoulder.add(elbow);
    addMesh(elbow, new THREE.SphereGeometry(0.14, 12, 10), dark, [0, 0, 0]);
    capsule(elbow, 0.115, 0.34, armor, [0, -0.25, -0.015]);
    const glove = addMesh(elbow, new THREE.SphereGeometry(0.145, 12, 10), rubber, [0, -0.52, -0.035]);
    glove.scale.set(0.9, 1.05, 0.85);
    box(elbow, [0.2, 0.1, 0.16], glow, [0, -0.4, -0.13]);
    armPivots.push({ shoulder, elbow, side });
  }

  // Hip and knee pivots provide a readable walking cycle.
  const legPivots = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.235, 1.04, 0);
    root.add(hip);
    capsule(hip, 0.17, 0.42, suit, [0, -0.29, 0]);
    box(hip, [0.34, 0.18, 0.36], armor, [0, -0.08, -0.015]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.57, 0);
    hip.add(knee);
    addMesh(knee, new THREE.SphereGeometry(0.17, 12, 10), armor, [0, 0, -0.015]);
    capsule(knee, 0.145, 0.34, dark, [0, -0.27, 0.015]);
    box(knee, [0.36, 0.13, 0.39], armor, [0, -0.48, -0.08]);
    box(knee, [0.32, 0.18, 0.5], rubber, [0, -0.59, -0.11]);
    box(knee, [0.12, 0.055, 0.04], glow, [0, -0.48, -0.285]);
    legPivots.push({ hip, knee, side });
  }

  // Small utility details and a soft ground contact shadow.
  for (const side of [-1, 1]) {
    box(root, [0.16, 0.2, 0.12], armor, [side * 0.48, 1.24, -0.05]);
    box(root, [0.09, 0.28, 0.1], glow, [side * 0.47, 1.5, -0.27]);
  }
  const shadow = addMesh(root, new THREE.CircleGeometry(0.72, 28), new THREE.MeshBasicMaterial({ color: 0x071018, transparent: true, opacity: 0.32, depthWrite: false }), [0, 0.025, 0]);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(root);

  root.userData.characterIdentity = 'Abdullah - commander face reference traits';

  let walkTime = 0;
  let disposed = false;
  return {
    group: root,
    update(cameraAnchor, yaw, delta, speed, hidden = false, jumpHeight = 0) {
      if (disposed) return;
      const anchor = cameraAnchor && typeof cameraAnchor === 'object' ? cameraAnchor : root.position;
      const anchorX = Number.isFinite(anchor.x) ? anchor.x : 0;
      const anchorZ = Number.isFinite(anchor.z) ? anchor.z : 0;
      const safeYaw = Number.isFinite(yaw) ? yaw : 0;
      const safeDelta = Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.05) : 0;
      const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 0;
      const safeJumpHeight = Number.isFinite(jumpHeight) ? Math.max(0, jumpHeight) : 0;
      const forwardX = -Math.sin(safeYaw);
      const forwardZ = -Math.cos(safeYaw);
      root.position.set(anchorX + forwardX * 3.25, 0, anchorZ + forwardZ * 3.25);
      root.rotation.y = safeYaw;
      root.visible = !hidden;
      if (hidden) return;

      const movement = THREE.MathUtils.clamp(safeSpeed / 5.5, 0, 1);
      // Keep procedural animation stable after app suspension or a long frame.
      const animationDelta = safeDelta;
      walkTime += animationDelta * (2.8 + movement * 8.5);
      const breathing = Math.sin(walkTime * 0.42) * 0.012;
      torsoMesh.scale.y = 1 + breathing;
      const stride = Math.sin(walkTime) * 0.62 * movement;
      const counterStride = Math.sin(walkTime + Math.PI) * 0.62 * movement;
      const airborne = THREE.MathUtils.clamp(safeJumpHeight / 1.35, 0, 1);
      for (const leg of legPivots) {
        const swing = leg.side < 0 ? stride : counterStride;
        leg.hip.rotation.x = swing + airborne * 0.42;
        leg.knee.rotation.x = Math.max(0, -swing) * 0.9 + airborne * 0.72;
      }
      for (const arm of armPivots) {
        const swing = arm.side < 0 ? counterStride : stride;
        arm.shoulder.rotation.x = swing * 0.62 - 0.08 - airborne * 0.62;
        arm.elbow.rotation.x = -0.12 - Math.max(0, swing) * 0.35 - airborne * 0.22;
      }
      root.position.y = safeJumpHeight + Math.abs(Math.sin(walkTime * 2)) * 0.035 * movement;
      root.rotation.z = Math.sin(walkTime) * 0.025 * movement;
      face.rotation.y = Math.sin(walkTime * 0.35) * 0.012;
      const blinkCycle = (walkTime * 0.12 + 1.7) % 5.2;
      const blink = Math.max(0, 1 - Math.abs(blinkCycle - 0.1) / 0.1);
      for (const eye of eyeMeshes) eye.scale.y = 1 - blink * 0.88;
      const beaconPulse = 0.5 + 0.5 * Math.sin(walkTime * 1.8);
      beaconCoreMaterial.emissiveIntensity = 1.1 + beaconPulse * 1.35;
      beaconCore.scale.setScalar(0.92 + beaconPulse * 0.12);
      beaconRing.rotation.z += animationDelta * 0.18;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.visible = false;
      const geometries = new Set();
      const materials = new Set();
      root.traverse(object => {
        if (!object.isMesh) return;
        if (object.geometry) geometries.add(object.geometry);
        if (Array.isArray(object.material)) {
          for (const material of object.material) if (material) materials.add(material);
        } else if (object.material) {
          materials.add(object.material);
        }
      });
      if (root.parent) root.parent.remove(root);
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    }
  };
}
