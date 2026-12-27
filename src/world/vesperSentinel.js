import * as THREE from 'three';

/**
 * A non-lethal ancient sentinel encounter for the Vesper-9 expedition.
 * The player resolves the encounter by scanning its exposed control core.
 */
export function createVesperSentinel(scene) {
  const group = new THREE.Group();
  group.name = 'VESPER-9 ANCIENT SENTINEL';
  group.position.set(0, 0, -62);

  const shell = new THREE.MeshStandardMaterial({ color: 0x303b49, metalness: 0.82, roughness: 0.28 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x9c6845, metalness: 0.72, roughness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x65e8ff, emissive: 0x1688b0, emissiveIntensity: 2.2, metalness: 0.35, roughness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111b25, metalness: 0.65, roughness: 0.42 });

  const core = new THREE.Group();
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1.55, 1), shell);
  body.scale.set(1.15, 0.82, 0.92);
  body.castShadow = true;
  core.add(body);

  const center = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 18), glow);
  center.position.y = 0.08;
  core.add(center);

  const eye = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.12), glow);
  eye.position.set(0, 0.52, 1.04);
  core.add(eye);

  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.position.set(Math.cos(angle) * 1.05, -0.12, Math.sin(angle) * 1.05);
    arm.rotation.y = -angle;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.85, 0.3), trim);
    strut.position.y = -0.82;
    strut.rotation.z = -0.42;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), dark);
    tip.position.set(0.34, -1.62, 0);
    arm.add(strut, tip);
    core.add(arm);
  }
  core.position.y = 3.1;
  group.add(core);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.075, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x55dfff, transparent: true, opacity: 0.75 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.05;
  group.add(halo);

  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.035, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffa05c, transparent: true, opacity: 0.5 })
  );
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.y = 0.12;
  group.add(scanRing);

  const light = new THREE.PointLight(0x4edbff, 2.8, 18);
  light.position.set(0, 3.2, 0);
  group.add(light);

  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.5, 8), trim);
  beacon.position.y = 0.75;
  group.add(beacon);

  group.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(group);

  let active = false;
  let disabled = false;
  let disposed = false;
  let scanProgress = 0;

  return {
    setScanProgress(value) {
      if (disposed) return;
      let numericProgress = 0;
      try {
        numericProgress = Number(value);
      } catch {
        numericProgress = 0;
      }
      scanProgress = Number.isFinite(numericProgress)
        ? Math.max(0, Math.min(3, Math.floor(numericProgress)))
        : 0;
      const ratio = scanProgress / 3;
      center.material.emissiveIntensity = 2.2 + ratio * 2.4;
      halo.material.opacity = 0.5 + ratio * 0.45;
      scanRing.material.opacity = 0.35 + ratio * 0.55;
      scanRing.scale.setScalar(1 + ratio * 0.12);
      light.intensity = 2.8 + ratio * 2.2;
    },
    setActive(value) {
      if (disposed) return;
      active = Boolean(value) && !disabled;
      group.visible = active;
    },
    update(dt, time) {
      if (!active || disabled || disposed || !Number.isFinite(dt) || !Number.isFinite(time)) return;
      dt = THREE.MathUtils.clamp(dt, 0, 0.1);
      time = Math.max(0, time);
      core.position.y = 3.1 + Math.sin(time * 1.7) * 0.22;
      core.rotation.y += dt * 0.38;
      core.rotation.z = Math.sin(time * 0.8) * 0.08;
      halo.rotation.z += dt * 0.7;
      scanRing.scale.setScalar(0.94 + Math.sin(time * 2.2) * 0.055);
      const scanPulse = 1 + Math.sin(time * (3.1 + scanProgress * 0.7)) * 0.12;
      light.intensity = (2.2 + scanProgress * 0.55 + Math.sin(time * 3.1) * 0.7) * scanPulse;
      center.material.emissiveIntensity = 2.2 + scanProgress * 0.8 + Math.sin(time * 2.4) * 0.18;
    },
    getNearby(position, range = 10) {
      if (!active || disabled || disposed || !position ||
          !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
          !Number.isFinite(position.z) || !Number.isFinite(range) || range < 0) return null;
      const queryPosition = new THREE.Vector3(position.x, position.y, position.z);
      const distanceSquared = queryPosition.distanceToSquared(group.position);
      if (!Number.isFinite(distanceSquared) || distanceSquared > range * range) return null;
      return { distance: Math.sqrt(distanceSquared), position: group.position.clone() };
    },
    deactivate() {
      if (!active || disabled || disposed) return false;
      disabled = true;
      active = false;
      group.visible = false;
      return true;
    },
    isDisabled() {
      return disabled;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      disabled = true;
      group.visible = false;
      scene.remove(group);
      const geometries = new Set();
      const materials = new Set();
      group.traverse(object => {
        if (!object.isMesh) return;
        if (object.geometry) geometries.add(object.geometry);
        const assigned = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of assigned) if (material) materials.add(material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    }
  };
}
