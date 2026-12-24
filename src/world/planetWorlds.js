import * as THREE from 'three';

const PALETTES = {
  'vesper-9': { ground: 0x49372f, rock: 0x684338, glow: 0xff6b32, fog: 0x6b4638 },
  nacre: { ground: 0x315967, rock: 0x668b95, glow: 0x5ddcff, fog: 0x526b78 },
  orison: { ground: 0x9db8c8, rock: 0xd5e7ef, glow: 0x8be7ff, fog: 0x9db8c9 }
};

function seeded(index, scale=1) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return (value - Math.floor(value)) * scale;
}

export function createPlanetWorlds(scene) {
  const worlds = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    const group = new THREE.Group();
    group.name = id + ' surface biome';
    const collisionCircles = [];
    const protectedZones = [
      { x: 0, z: 12, radius: 18 },
      ...(id === 'vesper-9' ? [{ x: -18, z: -42, radius: 16 }] : []),
      ...(id === 'nacre' ? [{ x: 22, z: -50, radius: 18 }] : []),
      ...(id === 'orison' ? [{ x: -20, z: -58, radius: 18 }] : [])
    ];
    const terrainRoughness = { 'vesper-9': 0.2, nacre: 0.045, orison: 0.15 }[id] ?? 0.08;
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000, 128, 128);
    const terrainVertices = groundGeometry.attributes.position;
    for (let vertex = 0; vertex < terrainVertices.count; vertex += 1) {
      const worldX = terrainVertices.getX(vertex);
      const worldZ = -terrainVertices.getY(vertex);
      const broad = Math.sin(worldX * 0.075 + worldZ * 0.035) * Math.cos(worldZ * 0.06);
      const fine = Math.sin(worldX * 0.21 - worldZ * 0.16) * 0.32;
      terrainVertices.setZ(vertex, (broad + fine) * terrainRoughness);
    }
    terrainVertices.needsUpdate = true;
    groundGeometry.computeVertexNormals();
    const ground = new THREE.Mesh(
      groundGeometry,
      new THREE.MeshStandardMaterial({ color:p.ground, roughness:id==='nacre'?.32:.96, metalness:id==='nacre'?.12:0 })
    );
    ground.rotation.x = -Math.PI/2;
    ground.position.y = -.12;
    ground.receiveShadow = true;
    group.add(ground);

    for(let i=0;i<54;i++){
      const radius=1.5+seeded(i+3,5.5);
      let mesh;
      if(id==='orison') mesh=new THREE.Mesh(new THREE.ConeGeometry(radius,5+seeded(i+80,12),5),new THREE.MeshStandardMaterial({color:p.rock,roughness:.82}));
      else if(id==='nacre') mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(radius,1),new THREE.MeshStandardMaterial({color:i%3===0?0x8cb5bd:p.rock,roughness:.5}));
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
    for (let i = 0; i < 16; i += 1) {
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

    if(id==='vesper-9'){
      for(let i=0;i<7;i++){
        const vent=new THREE.Mesh(new THREE.ConeGeometry(2.8,5+i%3,7),new THREE.MeshStandardMaterial({color:0x292321,roughness:1}));
        vent.position.set(-34+i*11,2.2,-72-(i%2)*12); group.add(vent);
        const lava=new THREE.Mesh(new THREE.CircleGeometry(.9,16),new THREE.MeshBasicMaterial({color:p.glow}));
        lava.rotation.x=-Math.PI/2; lava.position.set(vent.position.x,4.1,vent.position.z); group.add(lava);
        const light=new THREE.PointLight(p.glow,1.4,18);light.position.copy(lava.position);group.add(light);
      }
    } else if(id==='nacre'){
      const water=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshPhysicalMaterial({color:0x287c9a,roughness:.2,metalness:.08,transparent:true,opacity:.48,clearcoat:.8}));
      water.rotation.x=-Math.PI/2;water.position.y=.08;group.add(water);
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
    }
    group.userData.collisionCircles = collisionCircles;
    group.visible=false;
    scene.add(group); worlds[id]=group;
  }
  return {
    setActive(id){ for(const [key,group] of Object.entries(worlds)) group.visible=key===id; },
    get(id){ return worlds[id] ?? null; },
    getCollisionCircles(id){ return worlds[id]?.userData.collisionCircles ?? []; }
  };
}
