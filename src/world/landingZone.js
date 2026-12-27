import * as THREE from 'three';

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createLandingZone(scene) {
  const group = new THREE.Group();
  // Keep procedural landmarks and their collision data identical across reloads.
  const random = createSeededRandom(0x4e4f5641);
  const rockMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x555d5c, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x424d50, roughness: 0.95 })
  ];
  const collisionCircles = [];
  let disposed = false;
  const protectedZones = [{ x: 0, z: -24, radius: 15 }, { x: 24, z: -75, radius: 12 }];

  for (let i = 0; i < 64; i++) {
    const radius = 0.5 + random() * 2.6;
    const geometry = new THREE.DodecahedronGeometry(radius, 0);
    const rock = new THREE.Mesh(geometry, rockMaterials[i % rockMaterials.length]);
    const angle = random() * Math.PI * 2;
    const distance = 13 + random() * 115;
    const rockX = Math.cos(angle) * distance;
    const rockZ = Math.sin(angle) * distance - 30;
    if (protectedZones.some(zone => Math.hypot(rockX-zone.x, rockZ-zone.z) < zone.radius)) continue;
    rock.position.set(rockX, radius * 0.38, rockZ);
    collisionCircles.push({ x: rockX, z: rockZ, radius: radius * 1.25 + 1.1 });
    rock.rotation.set(random() * 2, random() * 2, random() * 2);
    rock.scale.y = 0.45 + random() * 0.7;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  const ruinMaterial = new THREE.MeshStandardMaterial({ color: 0x59656a, metalness: 0.32, roughness: 0.72 });
  const accentMaterial = new THREE.MeshStandardMaterial({ color: 0x286d80, emissive: 0x073747, emissiveIntensity: 0.7, metalness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9 + (i % 2) * 2, 2.2), ruinMaterial);
    pillar.position.set(-17 + i * 11, 4.5, -48 - (i % 2) * 4);
    pillar.rotation.z = (i % 2 ? 1 : -1) * 0.07;
    pillar.castShadow = true;
    group.add(pillar);
    const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.14), accentMaterial);
    glyph.position.set(pillar.position.x + 1.16, 4.8, pillar.position.z + 1.13);
    group.add(glyph);
  }

  const arch = new THREE.Group();
  const left = new THREE.Mesh(new THREE.BoxGeometry(1.8, 11, 2), ruinMaterial);
  const right = left.clone();
  left.position.set(-7, 5.5, 0);
  right.position.set(7, 5.5, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 2), ruinMaterial);
  lintel.position.set(0, 11, 0);
  arch.add(left, right, lintel);
  arch.position.set(24, 0, -78);
  arch.rotation.y = -0.28;
  group.add(arch);

  group.userData.collisionCircles = collisionCircles;
  // Keep the generated landing zone removable without leaking GPU resources.
  group.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    const geometries = new Set();
    const materials = new Set();
    group.traverse(object => {
      if (!object.isMesh) return;
      if (object.geometry) geometries.add(object.geometry);
      const assignedMaterials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of assignedMaterials) {
        if (material) materials.add(material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    collisionCircles.length = 0;
  };
  scene.add(group);
  return group;
}
