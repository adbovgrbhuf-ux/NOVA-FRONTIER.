import * as THREE from 'three';
import { getGroundSignalNodes } from '../systems/groundScanner.js';
import { getEnvironment, advanceWeather } from '../systems/planetEnvironment.js';

const PALETTES = {
  'vesper-9': { ground: 0x49372f, rock: 0x684338, glow: 0xff6b32, fog: 0x6b4638 },
  nacre: { ground: 0x315967, rock: 0x668b95, glow: 0x5ddcff, fog: 0x526b78 },
  orison: { ground: 0x9db8c8, rock: 0xd5e7ef, glow: 0x8be7ff, fog: 0x9db8c9 }
};

function seeded(index, scale=1) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return (value - Math.floor(value)) * scale;
}

function addPlanetAtmosphere(group, planetId, palette) {
  const skyColors = {
    'vesper-9': { zenith: 0x171d2b, horizon: 0x9a573d, peak: 0xffa05a },
    nacre: { zenith: 0x102d49, horizon: 0x79b9c8, peak: 0xe0f8ff },
    orison: { zenith: 0x172b49, horizon: 0xa9cbdc, peak: 0xe6f7ff }
  };
  const colors = skyColors[planetId];
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(490, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: {
        zenithColor: { value: new THREE.Color(colors.zenith) },
        horizonColor: { value: new THREE.Color(colors.horizon) },
        glowColor: { value: new THREE.Color(colors.peak) }
      },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 zenithColor;
        uniform vec3 horizonColor;
        uniform vec3 glowColor;
        varying vec3 vDirection;
        void main() {
          float h = clamp(vDirection.y * 1.8 + 0.12, 0.0, 1.0);
          vec3 base = mix(horizonColor, zenithColor, smoothstep(0.08, 0.82, h));
          float horizonGlow = pow(1.0 - abs(vDirection.y), 7.0);
          base = mix(base, glowColor, horizonGlow * 0.22);
          gl_FragColor = vec4(base, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    })
  );
  sky.name = planetId + ' atmospheric sky dome';
  sky.renderOrder = -20;
  group.add(sky);

  // Distant mountain silhouettes create a readable planetary horizon.
  const ridgeMaterial = new THREE.MeshStandardMaterial({
    color: palette.rock,
    roughness: 1,
    metalness: 0,
    fog: true
  });
  const ridgeCount = 42;
  const ridgeGeometry = new THREE.ConeGeometry(1, 1, 6);
  const ridgeInstances = new THREE.InstancedMesh(ridgeGeometry, ridgeMaterial, ridgeCount);
  ridgeInstances.name = planetId + ' distant mountain ridge instances';
  ridgeInstances.castShadow = false;
  ridgeInstances.receiveShadow = true;
  const ridgeDummy = new THREE.Object3D();
  for (let index = 0; index < ridgeCount; index += 1) {
    const angle = (index / ridgeCount) * Math.PI * 2;
    const height = 24 + seeded(index + 3200, 38);
    const width = 18 + seeded(index + 3300, 26);
    const distance = 300 + seeded(index + 3400, 65);
    ridgeDummy.position.set(
      Math.cos(angle) * distance,
      height * 0.46 - 2,
      Math.sin(angle) * distance - 25
    );
    ridgeDummy.rotation.set(0, angle + seeded(index + 3500, 0.7), 0);
    ridgeDummy.scale.set(width, height, width * (0.58 + seeded(index + 3600, 0.5)));
    ridgeDummy.updateMatrix();
    ridgeInstances.setMatrixAt(index, ridgeDummy.matrix);
  }
  ridgeInstances.instanceMatrix.needsUpdate = true;
  group.add(ridgeInstances);

  // A soft planetary light source gives the skyline a strong visual focal point.
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(9, 20, 14),
    new THREE.MeshBasicMaterial({ color: colors.peak, fog: false })
  );
  sun.name = planetId + ' distant sun';
  sun.position.set(145, 112, -330);
  group.add(sun);
  const sunGlow = new THREE.PointLight(colors.peak, 1.1, 260);
  sunGlow.position.copy(sun.position);
  group.add(sunGlow);
}


function addPlanetWeather(group, planetId) {
  const count = planetId === 'nacre' ? 420 : 560;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const snow = planetId === 'orison';
  const mist = planetId === 'nacre';
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = seeded(i + 7200, 220) - 110;
    positions[i * 3 + 1] = 2 + seeded(i + 7300, 42);
    positions[i * 3 + 2] = seeded(i + 7400, 220) - 150;
    velocities[i * 3] = snow ? (seeded(i + 7500) - 0.5) * 1.4 : (seeded(i + 7500) - 0.5) * 0.35;
    velocities[i * 3 + 1] = snow ? -(0.9 + seeded(i + 7600) * 1.2) : mist ? 0.12 + seeded(i + 7600) * 0.22 : -(0.18 + seeded(i + 7600) * 0.48);
    velocities[i * 3 + 2] = snow ? 0.18 : (seeded(i + 7700) - 0.5) * 0.8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: snow ? 0xe7f6ff : mist ? 0xa6e5ef : 0xd18b68,
    size: snow ? 0.22 : mist ? 0.16 : 0.12,
    transparent: true,
    opacity: snow ? 0.58 : mist ? 0.24 : 0.3,
    depthWrite: false,
    sizeAttenuation: true
  });
  const particles = new THREE.Points(geometry, material);
  particles.name = planetId + ' atmospheric weather particles';
  particles.frustumCulled = false;
  group.add(particles);
  return { geometry, positions, velocities, count, snow, mist, material };
}

function addResourceDepositMarkers(group, planetId, roughness) {
  const animatedMarkers = [];
  const styles = {
    alloy: { color: 0x9bd5e8, emissive: 0x24576b },
    crystal: { color: 0x83fff0, emissive: 0x167c70 },
    artifact: { color: 0xffd58a, emissive: 0x8d5517 }
  };
  for (const node of getGroundSignalNodes(planetId)) {
    const style = styles[node.kind] ?? styles.alloy;
    const marker = new THREE.Group();
    const animatedParts = [];
    marker.name = node.id + ' visible deposit marker';
    marker.position.set(node.x, 0, node.z);
    const broad = Math.sin(node.x * 0.075 + node.z * 0.035) * Math.cos(node.z * 0.06);
    const fine = Math.sin(node.x * 0.21 - node.z * 0.16) * 0.32;
    marker.position.y = (broad + fine) * roughness + 0.08;

    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x263640, metalness: 0.68, roughness: 0.42
    });
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: style.color, transparent: true, opacity: 0.72
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.055, 8, 32), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    marker.add(ring);
    animatedParts.push({ object: ring, type: 'ring', material: ringMaterial });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.35, 0.24, 12), baseMaterial);
    base.position.y = 0.12;
    marker.add(base);

    const depositMaterial = new THREE.MeshStandardMaterial({
      color: style.color, emissive: style.emissive, emissiveIntensity: 1.15,
      metalness: node.kind === 'alloy' ? 0.72 : 0.22, roughness: 0.28
    });
    if (node.kind === 'artifact') {
      const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 1), depositMaterial);
      relic.position.y = 1.05;
      relic.rotation.set(0.22, 0.4, 0.18);
      marker.add(relic);
      animatedParts.push({ object: relic, type: 'relic' });
      const prongs = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.045, 8, 32), ringMaterial);
      prongs.position.y = 1.02;
      prongs.rotation.x = Math.PI / 2.7;
      marker.add(prongs);
      animatedParts.push({ object: prongs, type: 'prongs' });
    } else {
      for (let index = 0; index < 3; index += 1) {
        const height = 0.85 + index * 0.22;
        const shard = new THREE.Mesh(
          node.kind === 'crystal'
            ? new THREE.ConeGeometry(0.34 + index * 0.07, height, 6)
            : new THREE.DodecahedronGeometry(0.42 + index * 0.06, 0),
          depositMaterial
        );
        shard.position.set((index - 1) * 0.48, 0.24 + height * 0.42, (index % 2) * 0.34 - 0.17);
        if (node.kind === 'alloy') shard.rotation.set(0.25 * index, 0.6 * index, 0.18);
        marker.add(shard);
        animatedParts.push({ object: shard, type: 'shard', baseY: shard.position.y, phase: index * 0.9 });
      }
    }
    group.add(marker);
    animatedMarkers.push({ marker, parts: animatedParts, phase: node.x * 0.07 + node.z * 0.03 });
  }
  return animatedMarkers;
}


/**
 * Dense biome micro-geometry built as instanced meshes.
 * Adds visible ground breakup without hundreds of extra draw calls.
 */
function addSurfaceDetailInstances(group, planetId, protectedZones) {
  const presets = planetId === 'vesper-9'
    ? [
        { geometry: new THREE.DodecahedronGeometry(0.82, 1), color: 0x302622, count: 168 },
        { geometry: new THREE.TetrahedronGeometry(0.68, 1), color: 0x654438, count: 128 },
        { geometry: new THREE.BoxGeometry(0.62, 0.28, 0.46), color: 0x9a5135, count: 96 }
      ]
    : planetId === 'nacre'
    ? [
        { geometry: new THREE.DodecahedronGeometry(0.72, 1), color: 0x8bb7c1, count: 168 },
        { geometry: new THREE.IcosahedronGeometry(0.52, 1), color: 0xc1e2e8, count: 128 },
        { geometry: new THREE.BoxGeometry(0.58, 0.24, 0.42), color: 0x547f8c, count: 96 }
      ]
    : [
        { geometry: new THREE.ConeGeometry(0.5, 1.45, 7), color: 0xc9e1ed, count: 168 },
        { geometry: new THREE.DodecahedronGeometry(0.68, 1), color: 0x8eaebf, count: 128 },
        { geometry: new THREE.TetrahedronGeometry(0.58, 1), color: 0xe8f5fa, count: 96 }
      ];

  const dummy = new THREE.Object3D();
  let seedOffset = planetId === 'vesper-9' ? 4100 : planetId === 'nacre' ? 5100 : 6100;
  presets.forEach((preset, presetIndex) => {
    const material = new THREE.MeshStandardMaterial({
      color: preset.color,
      roughness: planetId === 'nacre' ? 0.48 : 0.94,
      metalness: planetId === 'nacre' ? 0.08 : 0.015
    });
    const instances = new THREE.InstancedMesh(preset.geometry, material, preset.count);
    instances.name = planetId + ' instanced surface detail ' + presetIndex;
    instances.frustumCulled = true;
    instances.castShadow = false;
    instances.receiveShadow = true;
    let placed = 0;
    let attempts = 0;
    while (placed < preset.count && attempts < preset.count * 5) {
      const index = attempts++;
      const angle = seeded(seedOffset + index * 7 + presetIndex * 101) * Math.PI * 2;
      const distance = 24 + seeded(seedOffset + index * 11 + 31) * 164;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance - 42;
      if (protectedZones.some(zone => Math.hypot(x - zone.x, z - zone.z) < zone.radius + 5)) continue;
      const size = 0.35 + seeded(seedOffset + index * 13 + 61) * 1.15;
      dummy.position.set(x, size * (planetId === 'orison' ? 0.42 : 0.24), z);
      dummy.rotation.set(
        seeded(seedOffset + index * 17 + 71) * 2.8,
        seeded(seedOffset + index * 19 + 83) * Math.PI * 2,
        seeded(seedOffset + index * 23 + 97) * 2.2
      );
      dummy.scale.set(
        size * (0.72 + seeded(seedOffset + index * 29) * 0.65),
        size * (0.45 + seeded(seedOffset + index * 31) * 0.8),
        size * (0.72 + seeded(seedOffset + index * 37) * 0.65)
      );
      dummy.updateMatrix();
      instances.setMatrixAt(placed++, dummy.matrix);
    }
    instances.count = placed;
    instances.instanceMatrix.needsUpdate = true;
    group.add(instances);
  });
}

export function createPlanetWorlds(scene) {
  const worlds = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    const group = new THREE.Group();
    group.name = id + ' surface biome';
    const collisionCircles = [];
    addPlanetAtmosphere(group, id, p);
    const protectedZones = [
      { x: 0, z: 12, radius: 18 },
      ...(id === 'vesper-9' ? [{ x: -18, z: -42, radius: 16 }] : []),
      ...(id === 'nacre' ? [{ x: 22, z: -50, radius: 18 }] : []),
      ...(id === 'orison' ? [{ x: -20, z: -58, radius: 18 }] : [])
    ];
    const terrainRoughness = { 'vesper-9': 0.2, nacre: 0.045, orison: 0.15 }[id] ?? 0.08;
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000, 256, 256);
    const terrainVertices = groundGeometry.attributes.position;
    const terrainColors = [];
    const terrainBaseColor = new THREE.Color(p.ground);
    // Reuse biome tint colors across all terrain vertices instead of allocating
    // several THREE.Color objects for every vertex during world generation.
    const terrainAccentColor = new THREE.Color(
      id === 'vesper-9' ? 0x9b6248 : id === 'nacre' ? 0x8bc2c9 : 0xd9edf5
    );
    const frostTint = new THREE.Color(0xf0fbff);
    const oxidationTint = new THREE.Color(0x392b29);
    const wetSedimentTint = new THREE.Color(0x244e63);
    const terrainVertexColor = new THREE.Color();
    for (let vertex = 0; vertex < terrainVertices.count; vertex += 1) {
      const worldX = terrainVertices.getX(vertex);
      const worldZ = -terrainVertices.getY(vertex);
      const broad = Math.sin(worldX * 0.075 + worldZ * 0.035) * Math.cos(worldZ * 0.06);
      const fine = Math.sin(worldX * 0.21 - worldZ * 0.16) * 0.32;
      const heightSignal = broad + fine;
      terrainVertices.setZ(vertex, heightSignal * terrainRoughness);

      // Layered biome albedo: broad geological bands, weathered deposits and fine surface grain.
      const patchA = Math.sin(worldX * 0.018 + worldZ * 0.011 + (id === 'nacre' ? 1.4 : 0));
      const patchB = Math.cos(worldX * 0.043 - worldZ * 0.027);
      const mineralVein = Math.sin(worldX * 0.092 + Math.sin(worldZ * 0.047) * 2.4);
      const fineGrain = Math.sin(worldX * 0.19 + worldZ * 0.17) * 0.5
        + Math.cos(worldX * 0.31 - worldZ * 0.23) * 0.5;
      const variation = THREE.MathUtils.clamp(
        0.94 + patchA * 0.045 + patchB * 0.025 + heightSignal * 0.035 + fineGrain * 0.018,
        0.78,
        1.12
      );
      const vertexColor = terrainVertexColor.copy(terrainBaseColor).multiplyScalar(variation);
      const veinMask = THREE.MathUtils.smoothstep(mineralVein + patchA * 0.24, 0.48, 0.91);
      const sedimentMask = THREE.MathUtils.smoothstep(patchB - patchA * 0.18, 0.42, 0.94) * 0.22;
      vertexColor.lerp(terrainAccentColor, veinMask * (id === 'vesper-9' ? 0.28 : id === 'nacre' ? 0.2 : 0.16));
      vertexColor.lerp(terrainAccentColor, sedimentMask);
      if (id === 'orison') {
        const frostMask = THREE.MathUtils.smoothstep(heightSignal + fineGrain * 0.18, 0.12, 0.78);
        vertexColor.lerp(frostTint, frostMask * 0.2);
      } else if (id === 'vesper-9') {
        const oxidationMask = THREE.MathUtils.smoothstep(-mineralVein + patchB * 0.2, 0.3, 0.9);
        vertexColor.lerp(oxidationTint, oxidationMask * 0.13);
      } else {
        const wetSediment = THREE.MathUtils.smoothstep(patchA - patchB * 0.22, 0.28, 0.88);
        vertexColor.lerp(wetSedimentTint, wetSediment * 0.16);
      }
      terrainColors.push(vertexColor.r, vertexColor.g, vertexColor.b);
    }
    terrainVertices.needsUpdate = true;
    groundGeometry.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
    groundGeometry.computeVertexNormals();
    const ground = new THREE.Mesh(
      groundGeometry,
      new THREE.MeshStandardMaterial({ color:0xffffff, vertexColors:true, roughness:id==='nacre'?.32:.96, metalness:id==='nacre'?.12:0 })
    );
    ground.rotation.x = -Math.PI/2;
    ground.position.y = -.12;
    ground.receiveShadow = true;
    group.add(ground);
    const resourceMarkers = addResourceDepositMarkers(group, id, terrainRoughness);
    addSurfaceDetailInstances(group, id, protectedZones);
    const weatherField = addPlanetWeather(group, id);

    for(let i=0;i<84;i++){
      const radius=1.5+seeded(i+3,5.5);
      let mesh;
      if(id==='orison') mesh=new THREE.Mesh(new THREE.ConeGeometry(radius,5+seeded(i+80,12),5),new THREE.MeshStandardMaterial({color:p.rock,roughness:.82}));
      else if(id==='nacre') mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(radius,2),new THREE.MeshStandardMaterial({color:i%3===0?0x8cb5bd:p.rock,roughness:.5}));
      else mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(radius,0),new THREE.MeshStandardMaterial({color:p.rock,roughness:.95}));
      const angle=seeded(i+200)*Math.PI*2, distance=18+seeded(i+400)*135;
      const rockX=Math.cos(angle)*distance, rockZ=Math.sin(angle)*distance-42;
      if (protectedZones.some(zone => Math.hypot(rockX-zone.x, rockZ-zone.z) < zone.radius)) continue;
      mesh.position.set(rockX,radius*.35,rockZ);
      mesh.rotation.set(seeded(i+500)*2,seeded(i+600)*3,seeded(i+700)*2);
      mesh.scale.y=id==='orison'?1.8:.55+seeded(i+800);
      mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh);
      collisionCircles.push({ x: rockX, z: rockZ, radius: radius + 1.25 });
    }

    // Planet-specific geological formations add larger landmarks between the existing rock fields.
    for (let i = 0; i < 24; i += 1) {
      const angle = seeded(i + 1700) * Math.PI * 2;
      const distance = 34 + seeded(i + 1800) * 112;
      const formationX = Math.cos(angle) * distance;
      const formationZ = Math.sin(angle) * distance - 42;
      const protectedFromSite = protectedZones.some(zone =>
        Math.hypot(formationX - zone.x, formationZ - zone.z) < zone.radius + 5
      );
      if (protectedFromSite) continue;

      const height = 5 + seeded(i + 1900) * (id === 'orison' ? 13 : 8);
      const width = 2.2 + seeded(i + 2000) * 3.4;
      let formation;
      if (id === 'orison') {
        formation = new THREE.Mesh(
          new THREE.ConeGeometry(width, height, 5 + (i % 3)),
          new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd7edf5 : 0xa9c9d8, roughness: .3, metalness: .04 })
        );
      } else if (id === 'nacre') {
        formation = new THREE.Mesh(
          new THREE.CylinderGeometry(width * .45, width, height, 7, 1),
          new THREE.MeshStandardMaterial({ color: i % 2 ? 0x6eabb5 : 0x477f91, roughness: .42, metalness: .12 })
        );
      } else {
        formation = new THREE.Mesh(
          new THREE.DodecahedronGeometry(width, 1),
          new THREE.MeshStandardMaterial({ color: i % 2 ? 0x735044 : 0x382d2a, roughness: .98 })
        );
        formation.scale.y = 1.1 + seeded(i + 2100) * 1.8;
      }
      formation.position.set(formationX, height * .42, formationZ);
      formation.rotation.y = angle;
      formation.castShadow = true;
      formation.receiveShadow = true;
      group.add(formation);
      collisionCircles.push({ x: formationX, z: formationZ, radius: width + 1.8 });
    }

    const environmentEffects = [];
    if(id==='vesper-9'){
      // Three drifting volcanic dust vortices create moving, layered storm columns.
      for (let vortexIndex = 0; vortexIndex < 3; vortexIndex += 1) {
        const particleCount = 72;
        const vortexX = -72 + vortexIndex * 68;
        const vortexZ = -118 - (vortexIndex % 2) * 34;
        const vortexPositions = new Float32Array(particleCount * 3);
        const vortexSeeds = new Float32Array(particleCount);
        for (let particle = 0; particle < particleCount; particle += 1) {
          vortexSeeds[particle] = seeded(vortexIndex * 911 + particle * 17 + 9200, 1);
          vortexPositions[particle * 3] = vortexX;
          vortexPositions[particle * 3 + 1] = 0.5;
          vortexPositions[particle * 3 + 2] = vortexZ;
        }
        const vortexGeometry = new THREE.BufferGeometry();
        vortexGeometry.setAttribute('position', new THREE.BufferAttribute(vortexPositions, 3));
        const vortexMaterial = new THREE.PointsMaterial({
          color: vortexIndex === 1 ? 0xc58a69 : 0x9c715d,
          size: 0.62, transparent: true, opacity: 0.34,
          depthWrite: false, blending: THREE.NormalBlending, sizeAttenuation: true
        });
        const vortexParticles = new THREE.Points(vortexGeometry, vortexMaterial);
        vortexParticles.frustumCulled = false;
        vortexParticles.name = 'Vesper-9 drifting ash vortex ' + (vortexIndex + 1);
        group.add(vortexParticles);
        const vortexCoreMaterial = new THREE.MeshBasicMaterial({
          color: 0x6e5147, transparent: true, opacity: 0.055,
          side: THREE.DoubleSide, depthWrite: false
        });
        const vortexCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 3.6, 17, 20, 1, true),
          vortexCoreMaterial
        );
        vortexCore.position.set(vortexX, 8.5, vortexZ);
        group.add(vortexCore);
        environmentEffects.push({
          kind: 'dust-vortex', particles: vortexParticles, geometry: vortexGeometry,
          positions: vortexPositions, seeds: vortexSeeds, count: particleCount,
          material: vortexMaterial, core: vortexCore, coreMaterial: vortexCoreMaterial,
          originX: vortexX, originZ: vortexZ, phase: vortexIndex * 2.1
        });
      }
      for(let i=0;i<7;i++){
        const vent=new THREE.Mesh(new THREE.ConeGeometry(2.8,5+i%3,7),new THREE.MeshStandardMaterial({color:0x292321,roughness:1}));
        vent.position.set(-34+i*11,2.2,-72-(i%2)*12); group.add(vent);
        const lavaMaterial = new THREE.MeshBasicMaterial({color:p.glow, transparent:true, opacity:0.82});
        const lava=new THREE.Mesh(new THREE.CircleGeometry(.9,16),lavaMaterial);
        lava.rotation.x=-Math.PI/2; lava.position.set(vent.position.x,4.1,vent.position.z); group.add(lava);
        const light=new THREE.PointLight(p.glow,1.4,18);light.position.copy(lava.position);group.add(light);
        // Rising ember plume above each thermal fissure.
        const plumeCount = 22;
        const plumePositions = new Float32Array(plumeCount * 3);
        const plumeSeeds = new Float32Array(plumeCount);
        for (let particle = 0; particle < plumeCount; particle += 1) {
          const angle = seeded(i * 71 + particle * 3 + 4100, Math.PI * 2);
          const radius = 0.35 + seeded(i * 97 + particle * 5 + 4200, 1.35);
          plumePositions[particle * 3] = vent.position.x + Math.cos(angle) * radius;
          plumePositions[particle * 3 + 1] = 1.8 + seeded(i * 113 + particle * 7 + 4300, 4.2);
          plumePositions[particle * 3 + 2] = vent.position.z + Math.sin(angle) * radius;
          plumeSeeds[particle] = seeded(i * 127 + particle * 11 + 4400, 1);
        }
        const plumeGeometry = new THREE.BufferGeometry();
        plumeGeometry.setAttribute('position', new THREE.BufferAttribute(plumePositions, 3));
        const plumeMaterial = new THREE.PointsMaterial({
          color: p.glow, size: 0.34, transparent: true, opacity: 0.78,
          depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
        });
        const plume = new THREE.Points(plumeGeometry, plumeMaterial);
        plume.frustumCulled = false;
        group.add(plume);
        const plumeHazeMaterial = new THREE.MeshBasicMaterial({
          color: 0xff8a45, transparent: true, opacity: 0.13,
          side: THREE.DoubleSide, depthWrite: false
        });
        const plumeHaze = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.075, 8, 36), plumeHazeMaterial);
        plumeHaze.rotation.x = Math.PI / 2;
        plumeHaze.position.set(vent.position.x, 2.25, vent.position.z);
        group.add(plumeHaze);
        const upperHazeMaterial = new THREE.MeshBasicMaterial({
          color: 0xffb06a, transparent: true, opacity: 0.08,
          side: THREE.DoubleSide, depthWrite: false
        });
        const upperHaze = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 8, 36), upperHazeMaterial);
        upperHaze.rotation.x = Math.PI / 2;
        upperHaze.position.set(vent.position.x, 3.15, vent.position.z);
        group.add(upperHaze);
        environmentEffects.push({
          kind:'thermal-vent',light,lavaMaterial,plume,plumeMaterial,plumeGeometry,plumePositions,plumeSeeds,
          plumeHaze,plumeHazeMaterial,upperHaze,upperHazeMaterial,
          plumeCount,originX:vent.position.x,originZ:vent.position.z,phase:i*1.37,baseIntensity:1.4
        });
      }
    } else if(id==='nacre'){
      const waterMaterial = new THREE.MeshPhysicalMaterial({color:0x287c9a,roughness:.2,metalness:.08,transparent:true,opacity:.48,clearcoat:.8});
      const water=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),waterMaterial);
      water.rotation.x=-Math.PI/2;water.position.y=.08;group.add(water);
      const rippleEffects = [];
      for (let i = 0; i < 6; i += 1) {
        const rippleMaterial = new THREE.MeshBasicMaterial({
          color: 0x9ceeff, transparent: true, opacity: 0.2, depthWrite: false
        });
        const ripple = new THREE.Mesh(
          new THREE.TorusGeometry(2.4 + (i % 3) * 0.55, 0.035, 6, 48),
          rippleMaterial
        );
        ripple.rotation.x = -Math.PI / 2;
        ripple.position.set(-38 + i * 15, 0.105, -76 - (i % 2) * 11);
        group.add(ripple);
        rippleEffects.push({ mesh: ripple, material: rippleMaterial, phase: i * 1.05 });
      }
      // Moving caustic light patterns shimmer across the shallow Nacre seabed.
      const causticFields = [];
      for (let i = 0; i < 9; i += 1) {
        const field = new THREE.Group();
        const fieldX = -62 + (i % 3) * 61;
        const fieldZ = -108 + Math.floor(i / 3) * 43;
        field.position.set(fieldX, -0.015, fieldZ);
        const loops = [];
        for (let layer = 0; layer < 3; layer += 1) {
          const causticMaterial = new THREE.MeshBasicMaterial({
            color: layer === 1 ? 0x8cecff : 0x56cde8,
            transparent: true, opacity: 0.12 - layer * 0.025,
            depthWrite: false, blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
          });
          const loop = new THREE.Mesh(
            new THREE.TorusGeometry(2.1 + layer * 1.05, 0.045, 5, 48),
            causticMaterial
          );
          loop.rotation.x = -Math.PI / 2;
          loop.rotation.z = layer * 0.72;
          loop.scale.set(1.5 - layer * 0.18, 0.72 + layer * 0.12, 1);
          field.add(loop);
          loops.push({ mesh: loop, material: causticMaterial, phase: layer * 1.4 });
        }
        group.add(field);
        causticFields.push({ field, loops, phase: i * 0.83, baseX: fieldX, baseZ: fieldZ });
      }
      // Bioluminescent plankton drift beneath Nacre's clear ocean surface.
      const planktonCount = 180;
      const planktonGeometry = new THREE.BufferGeometry();
      const planktonPositions = new Float32Array(planktonCount * 3);
      const planktonSeeds = new Float32Array(planktonCount);
      const planktonBase = new Float32Array(planktonCount * 3);
      for (let particle = 0; particle < planktonCount; particle += 1) {
        const offset = particle * 3;
        const seed = seeded(particle + 15100);
        const x = seeded(particle + 15200, 190) - 95;
        const y = -1.4 - seeded(particle + 15300, 6.8);
        const z = seeded(particle + 15400, 210) - 105;
        planktonSeeds[particle] = seed;
        planktonBase[offset] = x;
        planktonBase[offset + 1] = y;
        planktonBase[offset + 2] = z;
        planktonPositions[offset] = x;
        planktonPositions[offset + 1] = y;
        planktonPositions[offset + 2] = z;
      }
      planktonGeometry.setAttribute('position', new THREE.BufferAttribute(planktonPositions, 3));
      const planktonMaterial = new THREE.PointsMaterial({
        color: 0x8df4e8, size: 0.24, transparent: true,
        opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending,
        sizeAttenuation: true
      });
      const plankton = new THREE.Points(planktonGeometry, planktonMaterial);
      plankton.name = 'Nacre bioluminescent ocean plankton';
      group.add(plankton);
      // Natural bubble columns rise from submerged vents and fracture pockets.
      const bubbleCount = 72;
      const bubbleGeometry = new THREE.BufferGeometry();
      const bubblePositions = new Float32Array(bubbleCount * 3);
      const bubbleSeeds = new Float32Array(bubbleCount);
      const bubbleOrigins = new Float32Array(bubbleCount * 2);
      for (let bubbleIndex = 0; bubbleIndex < bubbleCount; bubbleIndex += 1) {
        const offset = bubbleIndex * 3;
        const seed = seeded(bubbleIndex + 16100);
        const ventIndex = bubbleIndex % 4;
        const originX = [-48, -14, 27, 58][ventIndex] + (seed - 0.5) * 5;
        const originZ = [-72, -38, -91, -55][ventIndex] + (seeded(bubbleIndex + 16200) - 0.5) * 6;
        bubbleSeeds[bubbleIndex] = seed;
        bubbleOrigins[bubbleIndex * 2] = originX;
        bubbleOrigins[bubbleIndex * 2 + 1] = originZ;
        bubblePositions[offset] = originX;
        bubblePositions[offset + 1] = -0.6 - seeded(bubbleIndex + 16300, 6.2);
        bubblePositions[offset + 2] = originZ;
      }
      bubbleGeometry.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
      const bubbleMaterial = new THREE.PointsMaterial({
        color: 0xc8f7ff, size: 0.19, transparent: true,
        opacity: 0.58, depthWrite: false, sizeAttenuation: true
      });
      const bubbles = new THREE.Points(bubbleGeometry, bubbleMaterial);
      bubbles.name = 'Nacre rising underwater bubble columns';
      group.add(bubbles);
      // Flexible kelp-like fronds rooted across Nacre's shallow seabed.
      const kelpPatches = [];
      for (let patchIndex = 0; patchIndex < 8; patchIndex += 1) {
        const patch = new THREE.Group();
        const patchX = -76 + (patchIndex % 4) * 49 + (seeded(patchIndex + 17100) - 0.5) * 12;
        const patchZ = -96 + Math.floor(patchIndex / 4) * 74 + (seeded(patchIndex + 17200) - 0.5) * 14;
        patch.position.set(patchX, -0.12, patchZ);
        const fronds = [];
        for (let frondIndex = 0; frondIndex < 3; frondIndex += 1) {
          const height = 2.8 + seeded(patchIndex * 9 + frondIndex + 17300, 2.6);
          const lean = (seeded(patchIndex * 11 + frondIndex + 17400) - 0.5) * 1.6;
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(lean * 0.25, height * 0.32, 0.08),
            new THREE.Vector3(lean * 0.72, height * 0.68, Math.sin(frondIndex) * 0.22),
            new THREE.Vector3(lean, height, 0.12)
          ]);
          const frondMaterial = new THREE.MeshStandardMaterial({
            color: frondIndex === 1 ? 0x38b9a5 : 0x247f79,
            roughness: 0.42, metalness: 0.04,
            transparent: true, opacity: 0.88,
            side: THREE.DoubleSide
          });
          const frond = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 18, 0.075 + frondIndex * 0.012, 6, false),
            frondMaterial
          );
          frond.position.set((frondIndex - 1) * 0.32, 0, (frondIndex - 1) * 0.24);
          patch.add(frond);
          fronds.push({ mesh: frond, material: frondMaterial, phase: frondIndex * 1.3, lean });
        }
        group.add(patch);
        kelpPatches.push({ patch, fronds, phase: patchIndex * 0.91 });
      }
      // Small non-hostile reef fish travel in coordinated schools through Nacre's shallows.
      const fishSchools = [];
      const fishBodyGeometry = new THREE.SphereGeometry(0.42, 10, 7);
      const fishTailGeometry = new THREE.ConeGeometry(0.2, 0.48, 4);
      const fishColors = [0x69d9d0, 0x8ac8ff, 0xd1c7ff, 0xf2c77d];
      for (let schoolIndex = 0; schoolIndex < 5; schoolIndex += 1) {
        const school = new THREE.Group();
        const fish = [];
        const schoolColor = fishColors[schoolIndex % fishColors.length];
        for (let fishIndex = 0; fishIndex < 7; fishIndex += 1) {
          const swimmer = new THREE.Group();
          const bodyMaterial = new THREE.MeshStandardMaterial({
            color: schoolColor, roughness: 0.34, metalness: 0.08,
            emissive: schoolColor, emissiveIntensity: 0.12
          });
          const body = new THREE.Mesh(fishBodyGeometry, bodyMaterial);
          body.scale.set(1.35, 0.48, 0.58);
          swimmer.add(body);
          const tailMaterial = new THREE.MeshStandardMaterial({
            color: schoolColor, roughness: 0.4, metalness: 0.04
          });
          const tail = new THREE.Mesh(fishTailGeometry, tailMaterial);
          tail.rotation.z = Math.PI / 2;
          tail.position.x = -0.58;
          tail.scale.set(0.8, 0.9, 0.72);
          swimmer.add(tail);
          const eyeGeometry = new THREE.SphereGeometry(0.045, 6, 5);
          const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x102b3c });
          for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            eye.position.set(0.34, 0.075, side * 0.245);
            swimmer.add(eye);
          }
          swimmer.position.set((fishIndex - 3) * 1.05, (seeded(schoolIndex * 13 + fishIndex + 17500) - 0.5) * 1.2, (seeded(schoolIndex * 17 + fishIndex + 17600) - 0.5) * 2.4);
          school.add(swimmer);
          fish.push({ swimmer, tail, phase: fishIndex * 0.73, baseX: swimmer.position.x, baseY: swimmer.position.y, baseZ: swimmer.position.z });
        }
        const centerX = -65 + seeded(schoolIndex + 17700, 130);
        const centerZ = -104 + seeded(schoolIndex + 17800, 112);
        school.position.set(centerX, -2.4 - seeded(schoolIndex + 17900, 2.2), centerZ);
        group.add(school);
        fishSchools.push({ school, fish, centerX, centerZ, phase: schoolIndex * 1.37, radius: 5 + seeded(schoolIndex + 18000, 5), speed: 0.12 + seeded(schoolIndex + 18100, 0.09) });
      }
      environmentEffects.push({
        kind:'ocean-surface',water,waterMaterial,rippleEffects,causticFields,
        plankton,planktonMaterial,planktonGeometry,planktonPositions,planktonBase,planktonSeeds,
        planktonCount,bubbles,bubbleMaterial,bubbleGeometry,bubblePositions,bubbleSeeds,bubbleOrigins,bubbleCount,
        kelpPatches,fishSchools,phase:0
      });
      for(let i=0;i<8;i++){
        const ice=new THREE.Mesh(new THREE.ConeGeometry(3,5+seeded(i+900,8),5),new THREE.MeshStandardMaterial({color:0x9bd5e2,roughness:.3,transparent:true,opacity:.82}));
        ice.position.set(-55+i*15,2.5,-90-seeded(i+950,35));group.add(ice);
      }
    } else {
      for(let i=0;i<18;i++){
        const shard=new THREE.Mesh(new THREE.ConeGeometry(1.2+seeded(i+1000,2),6+seeded(i+1100,12),5),new THREE.MeshStandardMaterial({color:0xe3f5fb,roughness:.25,metalness:.08}));
        shard.position.set(-65+seeded(i+1200,130),2.8,-35-seeded(i+1300,130));shard.rotation.z=(seeded(i+1400)-.5)*.25;group.add(shard);
      }
      const moonGlow=new THREE.PointLight(0xb4dfff,1.2,220);moonGlow.position.set(20,40,-90);group.add(moonGlow);
      const auroraBands = [];
      const auroraColors = [0x78f4dc, 0x78cfff, 0xb4a7ff];
      for (let i = 0; i < 3; i += 1) {
        const auroraMaterial = new THREE.MeshBasicMaterial({
          color: auroraColors[i], transparent: true, opacity: 0.13,
          side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
        });
        const aurora = new THREE.Mesh(
          new THREE.TorusGeometry(48 + i * 11, 0.42 + i * 0.12, 5, 96, Math.PI * 1.22),
          auroraMaterial
        );
        aurora.position.set(-12 + i * 13, 39 + i * 4, -112 - i * 7);
        aurora.rotation.set(0.12 + i * 0.08, -0.45 + i * 0.32, 0.16 + i * 0.09);
        aurora.name = 'Orison polar aurora band ' + (i + 1);
        group.add(aurora);
        auroraBands.push({
          mesh: aurora, material: auroraMaterial, phase: i * 1.7,
          baseY: aurora.position.y, baseRotationY: aurora.rotation.y
        });
      }
      // Faceted ice-crystal clusters catch the aurora and cast animated glacial glints.
      const glacialClusters = [];
      for (let clusterIndex = 0; clusterIndex < 6; clusterIndex += 1) {
        const cluster = new THREE.Group();
        const clusterX = -82 + (clusterIndex % 3) * 78;
        const clusterZ = -112 + Math.floor(clusterIndex / 3) * 72;
        cluster.position.set(clusterX, 0, clusterZ);
        const crystals = [];
        for (let crystalIndex = 0; crystalIndex < 5; crystalIndex += 1) {
          const height = 3.8 + seeded(clusterIndex * 31 + crystalIndex * 7 + 12000, 6.5);
          const crystalMaterial = new THREE.MeshPhysicalMaterial({
            color: crystalIndex % 2 ? 0xb9eaff : 0xe7f8ff,
            emissive: 0x3e9bc5, emissiveIntensity: 0.22,
            roughness: 0.18, metalness: 0.08,
            transparent: true, opacity: 0.88, clearcoat: 0.9,
            transmission: 0.12, thickness: 0.8
          });
          const crystal = new THREE.Mesh(
            new THREE.ConeGeometry(0.72 + crystalIndex * 0.08, height, 6),
            crystalMaterial
          );
          crystal.position.set(
            (crystalIndex - 2) * 1.05,
            height * 0.46,
            Math.sin(crystalIndex * 2.1) * 0.8
          );
          crystal.rotation.z = (seeded(clusterIndex * 41 + crystalIndex * 13 + 12100) - 0.5) * 0.22;
          crystal.rotation.y = crystalIndex * 0.83;
          cluster.add(crystal);
          crystals.push({ mesh: crystal, material: crystalMaterial, phase: crystalIndex * 1.1, baseY: crystal.position.y });
        }
        const glint = new THREE.PointLight(0x8edcff, 0.65, 18);
        glint.position.set(0, 3.2, 0);
        cluster.add(glint);
        group.add(cluster);
        glacialClusters.push({ cluster, crystals, glint, phase: clusterIndex * 0.91, baseX: clusterX, baseZ: clusterZ });
      }
      // Subsurface fracture lines reveal luminous blue ice beneath Orison's snow crust.
      const iceFractures = [];
      for (let fractureIndex = 0; fractureIndex < 10; fractureIndex += 1) {
        const originX = -92 + seeded(fractureIndex + 13200, 184);
        const originZ = -132 + seeded(fractureIndex + 13300, 166);
        const direction = seeded(fractureIndex + 13400, Math.PI * 2);
        const length = 10 + seeded(fractureIndex + 13500, 17);
        const points = [];
        for (let pointIndex = 0; pointIndex < 5; pointIndex += 1) {
          const along = (pointIndex / 4 - 0.5) * length;
          const bend = Math.sin(pointIndex * 1.7 + fractureIndex) * 1.15;
          points.push(new THREE.Vector3(
            originX + Math.cos(direction) * along - Math.sin(direction) * bend,
            0.018,
            originZ + Math.sin(direction) * along + Math.cos(direction) * bend
          ));
        }
        const curve = new THREE.CatmullRomCurve3(points);
        const fractureMaterial = new THREE.MeshBasicMaterial({
          color: fractureIndex % 3 === 0 ? 0xa9f2ff : 0x65cce9,
          transparent: true, opacity: 0.22,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const fracture = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 28, 0.045 + seeded(fractureIndex + 13600, 0.035), 5, false),
          fractureMaterial
        );
        fracture.name = 'Orison luminous subsurface ice fracture ' + (fractureIndex + 1);
        group.add(fracture);
        iceFractures.push({ mesh: fracture, material: fractureMaterial, phase: fractureIndex * 0.73 });
      }
      // Low drifting snow veils sweep across the ice in layered, wind-driven sheets.
      const snowDrifts = [];
      for (let driftIndex = 0; driftIndex < 5; driftIndex += 1) {
        const drift = new THREE.Group();
        const driftX = -96 + seeded(driftIndex + 14100, 192);
        const driftZ = -126 + seeded(driftIndex + 14200, 178);
        drift.position.set(driftX, 0.16 + driftIndex * 0.018, driftZ);
        const layers = [];
        for (let layerIndex = 0; layerIndex < 2; layerIndex += 1) {
          const driftMaterial = new THREE.MeshBasicMaterial({
            color: layerIndex === 0 ? 0xdaf5ff : 0x91d7ef,
            transparent: true,
            opacity: layerIndex === 0 ? 0.095 : 0.055,
            depthWrite: false,
            side: THREE.DoubleSide
          });
          const veil = new THREE.Mesh(
            new THREE.PlaneGeometry(18 + layerIndex * 9, 2.1 + layerIndex * 1.4, 1, 1),
            driftMaterial
          );
          veil.rotation.x = -Math.PI / 2;
          veil.rotation.z = (seeded(driftIndex * 13 + layerIndex + 14300) - 0.5) * 0.32;
          veil.position.set(0, layerIndex * 0.012, (layerIndex - 0.5) * 1.2);
          drift.add(veil);
          layers.push({ mesh: veil, material: driftMaterial, phase: layerIndex * 1.6 });
        }
        group.add(drift);
        snowDrifts.push({
          drift, layers, phase: driftIndex * 1.17,
          baseX: driftX, baseZ: driftZ,
          speed: 1.8 + seeded(driftIndex + 14400, 2.2),
          span: 210 + seeded(driftIndex + 14500, 45)
        });
      }
      environmentEffects.push({kind:'polar-glow',light:moonGlow,auroraBands,glacialClusters,iceFractures,snowDrifts,phase:0,baseIntensity:1.2});
    }
    group.userData.collisionCircles = collisionCircles;
    group.userData.weatherField = weatherField;
    group.userData.environmentProfile = getEnvironment(id);
    group.userData.weatherState = {};
    group.userData.resourceMarkers = resourceMarkers;
    group.userData.environmentEffects = environmentEffects;
    group.visible=false;
    scene.add(group); worlds[id]=group;
  }
  const keplerDepositGroup = new THREE.Group();
  keplerDepositGroup.name = 'Kepler Outpost visible resource deposits';
  keplerDepositGroup.userData.resourceMarkers = addResourceDepositMarkers(keplerDepositGroup, 'kepler-outpost', 0.08);
  keplerDepositGroup.visible = false;
  scene.add(keplerDepositGroup);
  worlds['kepler-outpost'] = keplerDepositGroup;

  // Keep a reusable list of active scene groups; the render loop must not
  // allocate Object.entries/values arrays every frame.
  const activeGroups = [];

  return {
    setActive(id){
      activeGroups.length = 0;
      for (const [key, group] of Object.entries(worlds)) {
        const isActive = key === id;
        group.visible = isActive;
        if (isActive) activeGroups.push(group);
      }
    },
    get(id){ return worlds[id] ?? null; },
    getSurfaceHeight(id, x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
      const roughness = { 'kepler-outpost': 0.07, 'vesper-9': 0.2, nacre: 0.045, orison: 0.15 }[id];
      if (roughness === undefined) return 0;
      const broad = Math.sin(x * 0.075 + z * 0.035) * Math.cos(z * 0.06);
      const fine = Math.sin(x * 0.21 - z * 0.16) * 0.32;
      const terrainOffset = id === 'kepler-outpost' ? 0 : -0.12;
      return (broad + fine) * roughness + terrainOffset;
    },
    getCollisionCircles(id){ return worlds[id]?.userData.collisionCircles ?? []; },
    setDiscoveredEntries(entries = []) {
      const discovered = new Set(
        Array.isArray(entries) ? entries.filter(entry => typeof entry === 'string') : []
      );
      for (const group of Object.values(worlds)) {
        for (const entry of group.userData.resourceMarkers ?? []) {
          entry.marker.visible = !discovered.has(entry.marker.name.replace(' visible deposit marker', ''));
        }
      }
    },
    update(delta, elapsed) {
      const safeDelta = Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.1) : 0;
      const safeElapsed = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
      for (const group of activeGroups) {
        for (const effect of group.userData.environmentEffects ?? []) {
          if (effect.kind === 'dust-vortex') {
            const driftX = Math.sin(safeElapsed * 0.075 + effect.phase) * 13;
            const driftZ = Math.cos(safeElapsed * 0.061 + effect.phase) * 8;
            for (let particle = 0; particle < effect.count; particle += 1) {
              const offset = particle * 3;
              const seed = effect.seeds[particle];
              const age = (safeElapsed * (0.11 + seed * 0.045) + seed * 5.7 + effect.phase) % 1;
              const angle = age * Math.PI * 2 * 4.2 + seed * Math.PI * 2;
              const radius = 0.65 + age * (2.8 + seed * 2.2);
              effect.positions[offset] = effect.originX + driftX + Math.cos(angle) * radius;
              effect.positions[offset + 1] = 0.35 + age * (15 + seed * 5);
              effect.positions[offset + 2] = effect.originZ + driftZ + Math.sin(angle) * radius;
            }
            effect.geometry.attributes.position.needsUpdate = true;
            const pulse = 0.5 + 0.5 * Math.sin(safeElapsed * 0.7 + effect.phase);
            effect.material.opacity = 0.2 + pulse * 0.19;
            effect.core.position.x = effect.originX + driftX;
            effect.core.position.z = effect.originZ + driftZ;
            effect.core.rotation.y += safeDelta * 0.16;
            effect.coreMaterial.opacity = 0.025 + pulse * 0.045;
          } else if (effect.kind === 'thermal-vent') {
            const flicker = 0.82 + Math.sin(safeElapsed * 4.1 + effect.phase) * 0.12 + Math.sin(safeElapsed * 11.7 + effect.phase * 1.8) * 0.06;
            effect.light.intensity = effect.baseIntensity * flicker;
            effect.lavaMaterial.opacity = 0.68 + flicker * 0.2;
            effect.plumeMaterial && (effect.plumeMaterial.opacity = 0.42 + flicker * 0.38);
            for (let particle = 0; particle < effect.plumeCount; particle += 1) {
              const offset = particle * 3;
              const seed = effect.plumeSeeds[particle];
              const age = (safeElapsed * (0.42 + seed * 0.34) + seed * 7.3 + effect.phase) % 1;
              const drift = Math.sin(safeElapsed * 1.4 + seed * 13 + effect.phase) * (0.25 + age * 1.1);
              effect.plumePositions[offset] = effect.originX + Math.cos(seed * 19) * (0.3 + age * 1.5) + drift;
              effect.plumePositions[offset + 1] = 1.8 + age * (5.2 + seed * 2.1);
              effect.plumePositions[offset + 2] = effect.originZ + Math.sin(seed * 19) * (0.3 + age * 1.5) + Math.cos(safeElapsed * 1.1 + seed * 9) * age * 0.8;
            }
            effect.plumeGeometry.attributes.position.needsUpdate = true;
            effect.plumeMaterial.opacity = 0.38 + flicker * 0.42;
            const hazePulse = 0.5 + 0.5 * Math.sin(safeElapsed * 1.9 + effect.phase);
            const hazeScale = 0.78 + hazePulse * 0.52;
            effect.plumeHaze.scale.set(hazeScale, hazeScale, hazeScale);
            effect.plumeHaze.rotation.z += safeDelta * 0.18;
            effect.plumeHazeMaterial.opacity = 0.055 + hazePulse * 0.11;
            effect.upperHaze.scale.set(0.72 + hazePulse * 0.72, 0.72 + hazePulse * 0.72, 0.72 + hazePulse * 0.72);
            effect.upperHaze.rotation.z -= safeDelta * 0.14;
            effect.upperHazeMaterial.opacity = 0.025 + hazePulse * 0.075;
          } else if (effect.kind === 'ocean-surface') {
            effect.waterMaterial.opacity = 0.45 + Math.sin(safeElapsed * 0.48) * 0.025;
            effect.water.position.y = 0.08 + Math.sin(safeElapsed * 0.72) * 0.018;
            for (const school of effect.fishSchools ?? []) {
              const swimPhase = safeElapsed * school.speed + school.phase;
              const angle = swimPhase;
              school.school.position.x = school.centerX + Math.cos(angle) * school.radius;
              school.school.position.z = school.centerZ + Math.sin(angle * 0.72) * school.radius * 0.72;
              school.school.position.y += Math.sin(safeElapsed * 0.36 + school.phase) * safeDelta * 0.16;
              school.school.rotation.y = -Math.atan2(Math.cos(angle * 0.72) * 0.72, -Math.sin(angle));
              for (const fish of school.fish) {
                const finBeat = safeElapsed * 5.2 + fish.phase;
                fish.tail.rotation.y = Math.sin(finBeat) * 0.48;
                fish.swimmer.position.x = fish.baseX + Math.sin(finBeat * 0.32) * 0.16;
                fish.swimmer.position.y = fish.baseY + Math.sin(finBeat * 0.58) * 0.12;
                fish.swimmer.position.z = fish.baseZ + Math.cos(finBeat * 0.4) * 0.14;
              }
            }
            for (const patch of effect.kelpPatches ?? []) {
              const current = safeElapsed * 0.42 + patch.phase;
              patch.patch.rotation.z = Math.sin(current) * 0.075;
              patch.patch.rotation.x = Math.cos(current * 0.78) * 0.045;
              for (const frond of patch.fronds) {
                frond.mesh.rotation.z = Math.sin(current + frond.phase) * 0.11;
                frond.mesh.rotation.x = Math.cos(current * 0.82 + frond.phase) * 0.055;
                frond.material.opacity = 0.78 + (0.5 + 0.5 * Math.sin(current + frond.phase)) * 0.14;
              }
            }
            if (effect.bubblePositions) {
              for (let bubbleIndex = 0; bubbleIndex < effect.bubbleCount; bubbleIndex += 1) {
                const offset = bubbleIndex * 3;
                const seed = effect.bubbleSeeds[bubbleIndex];
                const rise = 0.42 + seed * 0.58;
                effect.bubblePositions[offset + 1] += safeDelta * rise;
                const phase = safeElapsed * (0.7 + seed * 0.9) + seed * Math.PI * 2;
                effect.bubblePositions[offset] = effect.bubbleOrigins[bubbleIndex * 2] + Math.sin(phase) * (0.18 + seed * 0.22);
                effect.bubblePositions[offset + 2] = effect.bubbleOrigins[bubbleIndex * 2 + 1] + Math.cos(phase * 0.83) * (0.16 + seed * 0.2);
                if (effect.bubblePositions[offset + 1] > -0.24) {
                  effect.bubblePositions[offset + 1] = -6.2 - seed * 0.8;
                }
              }
              effect.bubbleGeometry.attributes.position.needsUpdate = true;
              effect.bubbleMaterial && (effect.bubbleMaterial.opacity = 0.38 + (0.5 + 0.5 * Math.sin(safeElapsed * 0.76)) * 0.26);
            }
            if (effect.planktonPositions) {
              for (let particle = 0; particle < effect.planktonCount; particle += 1) {
                const offset = particle * 3;
                const seed = effect.planktonSeeds[particle];
                const phase = safeElapsed * (0.24 + seed * 0.42) + seed * Math.PI * 2;
                effect.planktonPositions[offset] = effect.planktonBase[offset] + Math.sin(phase * 0.72) * (0.45 + seed * 0.7);
                effect.planktonPositions[offset + 1] = effect.planktonBase[offset + 1] + Math.sin(phase * 0.48) * 0.42;
                effect.planktonPositions[offset + 2] = effect.planktonBase[offset + 2] + Math.cos(phase * 0.61) * (0.38 + seed * 0.6);
              }
              effect.planktonGeometry.attributes.position.needsUpdate = true;
              effect.planktonMaterial && (effect.planktonMaterial.opacity = 0.42 + (0.5 + 0.5 * Math.sin(safeElapsed * 0.62)) * 0.28);
            }
            for (const field of effect.causticFields ?? []) {
              const drift = safeElapsed * 0.11 + field.phase;
              field.field.position.x = field.baseX + Math.sin(drift) * 1.8;
              field.field.position.z = field.baseZ + Math.cos(drift * 0.73) * 1.25;
              for (const loop of field.loops) {
                const shimmer = 0.5 + 0.5 * Math.sin(safeElapsed * 1.15 + field.phase + loop.phase);
                const scale = 0.82 + shimmer * 0.42;
                loop.mesh.scale.set(1.5 * scale, (0.72 + loop.phase * 0.12) * scale, 1);
                loop.mesh.rotation.z += safeDelta * (0.035 + loop.phase * 0.012);
                loop.material.opacity = 0.035 + shimmer * 0.105;
              }
            }
            for (const ripple of effect.rippleEffects ?? []) {
              const wave = 0.5 + 0.5 * Math.sin(safeElapsed * 0.82 + ripple.phase);
              const scale = 0.88 + wave * 0.34;
              ripple.mesh.scale.set(scale, scale, scale);
              ripple.material.opacity = 0.08 + wave * 0.2;
            }
          } else if (effect.kind === 'polar-glow') {
            effect.light.intensity = effect.baseIntensity * (0.88 + Math.sin(safeElapsed * 0.34) * 0.12);
            for (const drift of effect.snowDrifts ?? []) {
              const windPhase = safeElapsed * drift.speed + drift.phase;
              drift.drift.position.x = drift.baseX + Math.sin(windPhase * 0.34) * 4.2 + Math.cos(windPhase * 0.13) * 2.1;
              drift.drift.position.z = drift.baseZ + ((windPhase * 2.8) % drift.span) - drift.span * 0.5;
              drift.drift.rotation.y = Math.sin(windPhase * 0.21) * 0.12;
              for (const layer of drift.layers) {
                const gust = 0.5 + 0.5 * Math.sin(windPhase * 0.8 + layer.phase);
                layer.material.opacity = (layer.phase < 1 ? 0.055 : 0.028) + gust * 0.075;
                layer.mesh.scale.x = 0.82 + gust * 0.38;
              }
            }
            for (const fracture of effect.iceFractures ?? []) {
              const pulse = 0.5 + 0.5 * Math.sin(safeElapsed * 0.56 + fracture.phase);
              fracture.material.opacity = 0.09 + pulse * 0.25;
              fracture.mesh.scale.y = 0.82 + pulse * 0.36;
            }
            for (const cluster of effect.glacialClusters ?? []) {
              const shimmer = 0.5 + 0.5 * Math.sin(safeElapsed * 0.82 + cluster.phase);
              cluster.cluster.position.x = cluster.baseX + Math.sin(safeElapsed * 0.09 + cluster.phase) * 0.55;
              cluster.cluster.position.z = cluster.baseZ + Math.cos(safeElapsed * 0.075 + cluster.phase) * 0.42;
              cluster.glint.intensity = 0.28 + shimmer * 0.72;
              for (const crystal of cluster.crystals) {
                crystal.mesh.rotation.y += safeDelta * (0.035 + crystal.phase * 0.009);
                crystal.mesh.position.y = crystal.baseY + Math.sin(safeElapsed * 0.48 + crystal.phase + cluster.phase) * 0.045;
                crystal.material.emissiveIntensity = 0.12 + shimmer * 0.42;
                crystal.material.opacity = 0.72 + shimmer * 0.2;
              }
            }
            for (const band of effect.auroraBands ?? []) {
              const wave = 0.5 + 0.5 * Math.sin(safeElapsed * 0.22 + band.phase);
              band.material.opacity = 0.07 + wave * 0.13;
              band.mesh.rotation.y = band.baseRotationY + Math.sin(safeElapsed * 0.12 + band.phase) * 0.055;
              band.mesh.position.y = band.baseY + Math.sin(safeElapsed * 0.18 + band.phase) * 1.15;
            }
          }
        }
        const weather = group.userData.weatherField;
        if (weather) {
          const conditions = advanceWeather(group.userData.environmentProfile, safeElapsed, group.userData.weatherState);
          const windX = Math.cos(conditions.windDirection) * conditions.gustStrength;
          const windZ = Math.sin(conditions.windDirection) * conditions.gustStrength;
          const stormFactor = 0.55 + conditions.stormIntensity * 0.9;
          if (weather.snow) {
            for (const effect of group.userData.environmentEffects ?? []) {
              if (effect.kind !== 'polar-glow') continue;
              const windHeading = conditions.windDirection;
              const gustStrength = Math.min(1, conditions.gustStrength / 8);
              for (const drift of effect.snowDrifts ?? []) {
                drift.drift.rotation.y = windHeading + Math.sin(safeElapsed * 0.21 + drift.phase) * 0.08;
                for (const layer of drift.layers) {
                  const gustPulse = 0.5 + 0.5 * Math.sin(safeElapsed * 0.9 + drift.phase + layer.phase);
                  const baseOpacity = layer.phase < 1 ? 0.045 : 0.022;
                  layer.material.opacity = baseOpacity + gustStrength * (0.045 + gustPulse * 0.055) * (0.65 + conditions.stormIntensity * 0.35);
                  layer.mesh.scale.x = 0.9 + gustStrength * (0.22 + gustPulse * 0.32);
                }
              }
            }
          }
          weather.material.opacity = (weather.snow ? 0.58 : weather.mist ? 0.24 : 0.3) * stormFactor;
          weather.material.size = (weather.snow ? 0.22 : weather.mist ? 0.16 : 0.12) * (0.88 + conditions.precipitation * 0.34);
          for (let index = 0; index < weather.count; index += 1) {
            const offset = index * 3;
            const particlePhase = index * 0.173;
            const gust = Math.sin(safeElapsed * (weather.snow ? 0.72 : weather.mist ? 0.24 : 0.46) + particlePhase);
            const crossWind = Math.cos(safeElapsed * 0.31 + particlePhase * 0.63);
            const particleWind = weather.snow ? 1.25 : weather.mist ? 0.42 : 1.8;
            weather.positions[offset] += (weather.velocities[offset] + windX * particleWind + gust * conditions.gustStrength * 0.35) * safeDelta;
            weather.positions[offset + 1] += weather.velocities[offset + 1] * (0.72 + conditions.precipitation * 0.56) * safeDelta;
            weather.positions[offset + 2] += (weather.velocities[offset + 2] + windZ * particleWind * (weather.snow ? 0.42 : 0.18) + crossWind * conditions.gustStrength * 0.12) * safeDelta;
            if (weather.positions[offset + 1] < -1) {
              weather.positions[offset] = seeded(index + Math.floor(safeElapsed * 3) + 7800, 220) - 110;
              weather.positions[offset + 1] = 34 + seeded(index + 7900, 12);
              weather.positions[offset + 2] = seeded(index + Math.floor(safeElapsed * 2) + 8000, 220) - 150;
            } else if (weather.positions[offset + 1] > 48) {
              weather.positions[offset + 1] = 1;
            }
            if (weather.positions[offset] < -125) weather.positions[offset] = 125;
            else if (weather.positions[offset] > 125) weather.positions[offset] = -125;
            if (weather.positions[offset + 2] < -175) weather.positions[offset + 2] = 75;
            else if (weather.positions[offset + 2] > 75) weather.positions[offset + 2] = -175;
          }
          weather.geometry.attributes.position.needsUpdate = true;
        }
        for (const entry of group.userData.resourceMarkers ?? []) {
          const pulse = 0.5 + 0.5 * Math.sin(safeElapsed * 2.1 + entry.phase);
          for (const part of entry.parts) {
            if (part.type === 'ring') {
              part.object.rotation.z += safeDelta * 0.22;
              const scale = 0.94 + pulse * 0.13;
              part.object.scale.setScalar(scale);
              part.material.opacity = 0.42 + pulse * 0.42;
            } else if (part.type === 'relic') {
              part.object.rotation.y += safeDelta * 0.42;
              part.object.position.y = 1.02 + pulse * 0.12;
            } else if (part.type === 'prongs') {
              part.object.rotation.y -= safeDelta * 0.28;
            } else if (part.type === 'shard') {
              part.object.rotation.y += safeDelta * 0.12;
              part.object.position.y = part.baseY + Math.sin(safeElapsed * 1.4 + part.phase + entry.phase) * 0.035;
            }
          }
        }
      }
    }
  };
}
