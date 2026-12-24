import * as THREE from 'three';

/**
 * Procedural third-person exploration suit.
 * Built from optimized Three.js primitives so it works offline and needs no external assets.
 */
export function createPlayerAvatar(scene) {
  const root = new THREE.Group();
  root.name = 'Abdullah - third person explorer';
  const suit = new THREE.MeshStandardMaterial({ color: 0x202a34, roughness: 0.76, metalness: 0.16 });
  const armor = new THREE.MeshStandardMaterial({ color: 0x52616d, roughness: 0.48, metalness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.62, metalness: 0.22 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0x163e50, metalness: 0.72, roughness: 0.16, clearcoat: 1, emissive: 0x062333, emissiveIntensity: 0.45 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x55d9ff, emissive: 0x1686aa, emissiveIntensity: 1.35, metalness: 0.35, roughness: 0.25 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a7058, roughness: 0.82 });
  const parts = [];
  function add(geometry, material, position, scale, parent = root) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    parts.push(mesh);
    return mesh;
  }
  // Backpack and torso silhouette.
  add(new THREE.BoxGeometry(0.82, 1.0, 0.38), dark, [0, 1.45, 0.23]);
  add(new THREE.BoxGeometry(0.88, 0.88, 0.48), suit, [0, 1.48, 0]);
  add(new THREE.BoxGeometry(0.68, 0.25, 0.5), armor, [0, 1.87, -0.015]);
  add(new THREE.BoxGeometry(0.54, 0.28, 0.08), glow, [0, 1.53, -0.255]);
  // Helmet, face plate and collar.
  add(new THREE.CylinderGeometry(0.25, 0.28, 0.16, 12), armor, [0, 2.0, 0]);
  add(new THREE.SphereGeometry(0.29, 20, 16), suit, [0, 2.34, 0]);
  add(new THREE.SphereGeometry(0.235, 20, 14), visor, [0, 2.35, -0.105], [1, 0.78, 0.62]);
  add(new THREE.BoxGeometry(0.12, 0.035, 0.035), glow, [0, 2.48, -0.27]);
  // Shoulder guards and articulated arms.
  for (const side of [-1, 1]) {
    add(new THREE.SphereGeometry(0.23, 12, 10), armor, [side * 0.55, 1.78, 0]);
    const upper = add(new THREE.CylinderGeometry(0.115, 0.14, 0.52, 10), suit, [side * 0.62, 1.43, -0.01]);
    upper.rotation.z = side * -0.12;
    add(new THREE.SphereGeometry(0.13, 10, 8), dark, [side * 0.66, 1.15, -0.03]);
    add(new THREE.CylinderGeometry(0.105, 0.12, 0.43, 10), armor, [side * 0.68, 0.91, -0.04]);
    add(new THREE.SphereGeometry(0.12, 10, 8), dark, [side * 0.68, 0.66, -0.04]);
    // Thighs, knee plates and boots.
    add(new THREE.BoxGeometry(0.31, 0.55, 0.34), suit, [side * 0.23, 0.91, 0]);
    add(new THREE.SphereGeometry(0.17, 10, 8), armor, [side * 0.23, 0.62, -0.015]);
    add(new THREE.BoxGeometry(0.29, 0.52, 0.31), dark, [side * 0.23, 0.34, 0.01]);
    add(new THREE.BoxGeometry(0.34, 0.16, 0.48), armor, [side * 0.23, 0.09, -0.07]);
    add(new THREE.BoxGeometry(0.07, 0.12, 0.08), glow, [side * 0.23, 1.46, -0.16]);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshBasicMaterial({ color: 0x071018, transparent: true, opacity: 0.34, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);
  scene.add(root);

  let walkTime = 0;
  return {
    group: root,
    update(cameraAnchor, yaw, delta, speed, hidden = false) {
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      root.position.set(cameraAnchor.x + forwardX * 3.25, 0, cameraAnchor.z + forwardZ * 3.25);
      root.rotation.y = yaw;
      root.visible = !hidden;
      if (hidden) return;
      const moving = Math.min(speed / 8, 1);
      walkTime += delta * (3.5 + moving * 8);
      const swing = Math.sin(walkTime) * 0.34 * moving;
      // Gentle procedural gait without skeleton dependencies.
      parts.forEach((part) => {
        if (part.geometry.type === 'BoxGeometry' && part.position.y < 1.2 && Math.abs(part.position.x) < 0.4) {
          part.rotation.x = swing * (part.position.x < 0 ? 1 : -1);
        }
      });
      root.position.y = Math.abs(Math.sin(walkTime * 2)) * 0.045 * moving;
    }
  };
}
