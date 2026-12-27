import * as THREE from 'three';

const SITE_DEFINITIONS = {
  'vesper-9': {
    id: 'vesper-relay', label: 'ABANDONED RESEARCH RELAY', discovery: 'vesper-relay-record',
    position: [-18, 0, -62], color: 0x8d563d, accent: 0xff8a45, kind: 'relay'
  },
  nacre: {
    id: 'nacre-observatory', label: 'SUBMERGED OCEAN OBSERVATORY', discovery: 'nacre-observatory-record',
    position: [22, 0, -68], color: 0x527d8c, accent: 0x63ddf5, kind: 'observatory'
  },
  orison: {
    id: 'orison-cave', label: 'SUBSURFACE ICE CAVE', discovery: 'orison-cave-record',
    position: [-20, 0, -58], color: 0x9ebdca, accent: 0xc5f5ff, kind: 'cave'
  }
};


function addSiteHardware(group, stone, glow, accent, kind) {
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x273640, metalness: .82, roughness: .34 });
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: kind === 'observatory' ? 0x174d68 : 0x1d344a,
    metalness: .72, roughness: .28, emissive: kind === 'observatory' ? 0x082638 : 0x071321,
    emissiveIntensity: .28
  });
  // Two framed solar wings with visible segmented photovoltaic cells.
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 8.1, 2.25, -2.4);
    wing.rotation.z = side * -.08;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.8, .16, 2.9), frameMaterial);
    wing.add(frame);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.55, .08, 2.65), panelMaterial);
    panel.position.y = .12;
    wing.add(panel);
    for (let x = 0; x < 5; x += 1) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, 2.62), glow);
      rail.position.set(-1.82 + x * .91, .18, 0);
      wing.add(rail);
    }
    for (let z = 0; z < 3; z += 1) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.5, .035, .035), glow);
      rail.position.set(0, .18, -0.86 + z * .86);
      wing.add(rail);
    }
    for (const legX of [-1.8, 1.8]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.11, .15, 1.55, 8), frameMaterial);
      leg.position.set(legX, -.72, 0);
      wing.add(leg);
    }
    group.add(wing);
  }

  // Communications mast and a shallow dish antenna.
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.09, .16, 7.4, 10), frameMaterial);
  mast.position.set(0, 4.2, -7.8);
  group.add(mast);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 20, 12, 0, Math.PI * 2, 0, Math.PI * .52),
    new THREE.MeshStandardMaterial({ color: 0xb9c7cf, metalness: .72, roughness: .28, side: THREE.DoubleSide })
  );
  dish.position.set(0, 7.1, -7.8);
  dish.rotation.x = Math.PI;
  group.add(dish);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1.2, 8), glow);
  feed.position.set(0, 6.55, -6.85);
  feed.rotation.x = -.65;
  group.add(feed);

  // Protected equipment cases and exposed conduit runs.
  for (let i = 0; i < 4; i += 1) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, .82, .9), stone);
    crate.position.set(-2.7 + i * 1.8, .42, 5.7);
    group.add(crate);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.72, .08, .035), glow);
    stripe.position.set(crate.position.x, .55, 6.17);
    group.add(stripe);
  }
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.5, .18, 3.8),
    new THREE.Vector3(-3.2, .22, 4.6),
    new THREE.Vector3(0, .2, 4.2),
    new THREE.Vector3(3.6, .2, 4.8),
    new THREE.Vector3(5.8, .18, 3.5)
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 28, .075, 6, false), frameMaterial);
  group.add(cable);
  group.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
}

function addPerimeterDetails(group, stone, glow, accent, seedOffset) {
  // Low-profile approach markers make each landmark readable from a distance.
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const marker = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 1.45, 8), stone);
    post.position.y = .72;
    marker.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), glow);
    lamp.position.y = 1.5;
    marker.add(lamp);
    const light = new THREE.PointLight(accent, .32, 5);
    light.position.y = 1.55;
    marker.add(light);
    marker.position.set(Math.cos(angle) * 9.5, 0, Math.sin(angle) * 7.5);
    marker.rotation.y = angle;
    group.add(marker);
  }

  // Service crates and cable runs add scale without blocking the existing approach.
  for (let i = 0; i < 3; i += 1) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.1, 1.15),
      stone
    );
    crate.position.set(-7.2 + i * 1.45, .55, 5.2 + (i % 2) * .45);
    crate.rotation.y = (i - 1) * .12;
    group.add(crate);
    const status = new THREE.Mesh(new THREE.BoxGeometry(.42, .12, .06), glow);
    status.position.set(crate.position.x, .78, crate.position.z + .59);
    group.add(status);
  }

  const cable = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, .07, 6, 28, Math.PI),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .22 })
  );
  cable.rotation.x = Math.PI / 2;
  cable.position.set(0, .12, 6.4 + (seedOffset % 2) * .35);
  group.add(cable);
}

export function createPlanetSites(scene) {
  let disposed = false;
  const groups = {};
  const targets = [];
  const animatedHardware = [];
  for (const [planetId, data] of Object.entries(SITE_DEFINITIONS)) {
    const group = new THREE.Group();
    group.name = data.label;
    const stone = new THREE.MeshStandardMaterial({ color: data.color, roughness: .82, metalness: .16 });
    const glow = new THREE.MeshStandardMaterial({ color: data.accent, emissive: data.accent, emissiveIntensity: 1.2, roughness: .3 });
    if (data.kind === 'relay') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 8), stone); base.position.y = .6; group.add(base);
      for (let i=0;i<3;i++) { const wall=new THREE.Mesh(new THREE.BoxGeometry(1,5,7),stone);wall.position.set(-4+i*4,3,-1);group.add(wall); }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18,.35,10,8),stone);mast.position.set(0,5,0);group.add(mast);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.1,1),glow);beacon.position.set(0,9.7,0);group.add(beacon);
    } else if (data.kind === 'observatory') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5,24,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhysicalMaterial({color:data.accent,transparent:true,opacity:.42,roughness:.15,metalness:.2,side:THREE.DoubleSide}));
      dome.position.y=1.2;group.add(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5,.28,10,36),stone);ring.rotation.x=Math.PI/2;ring.position.y=1.2;group.add(ring);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,4,12),glow);core.position.y=2;group.add(core);
    } else {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5,.85,8,20,Math.PI),stone);arch.rotation.z=Math.PI;arch.position.y=2.8;group.add(arch);
      const left = new THREE.Mesh(new THREE.BoxGeometry(2,5,2),stone);left.position.set(-5,2.5,0);
      const right = left.clone();right.position.x=5;group.add(left,right);
      for(let i=0;i<3;i++){const crystal=new THREE.Mesh(new THREE.ConeGeometry(.8,4+i,5),glow);crystal.position.set(-2+i*2,2,-1);group.add(crystal);}
    }
    addPerimeterDetails(group, stone, glow, data.accent, planetId.length);
    addSiteHardware(group, stone, glow, data.accent, data.kind);

    // Rotating navigation beacon ring gives every landmark a distinct animated silhouette.
    const beaconAssembly = new THREE.Group();
    beaconAssembly.position.set(0, data.kind === 'cave' ? 6.2 : 7.8, -7.8);
    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, .075, 8, 36),
      new THREE.MeshStandardMaterial({
        color: data.accent,
        emissive: data.accent,
        emissiveIntensity: 1.35,
        metalness: .35,
        roughness: .28
      })
    );
    beaconRing.rotation.x = Math.PI / 2;
    beaconAssembly.add(beaconRing);
    const beaconCore = new THREE.Mesh(
      new THREE.SphereGeometry(.24, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: data.accent,
        emissiveIntensity: 2.1
      })
    );
    beaconAssembly.add(beaconCore);
    const beaconLight = new THREE.PointLight(data.accent, 1.1, 16);
    beaconAssembly.add(beaconLight);
    group.add(beaconAssembly);
    animatedHardware.push({ beaconAssembly, beaconRing, beaconCore, beaconLight, phase: planetId.length * .73 });
    group.position.set(...data.position);
    group.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
    group.visible=false;scene.add(group);groups[planetId]=group;
    targets.push({planetId,id:data.id,label:data.label,discovery:data.discovery,position:group.position,radius:16});
  }
  return {
    setActive(planetId) {
      if (disposed) return;
      for (const [id, group] of Object.entries(groups)) group.visible = id === planetId;
    },
    update(elapsed = 0) {
      if (disposed || !Number.isFinite(elapsed)) return;
      elapsed = Math.max(0, elapsed);
      for (const item of animatedHardware) {
        const pulse = .72 + (Math.sin(elapsed * 2.1 + item.phase) + 1) * .22;
        item.beaconAssembly.rotation.y = elapsed * .42 + item.phase;
        item.beaconRing.rotation.z = elapsed * .9;
        item.beaconCore.scale.setScalar(.88 + pulse * .18);
        item.beaconLight.intensity = pulse * 1.35;
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const geometries = new Set();
      const materials = new Set();
      for (const group of Object.values(groups)) {
        scene.remove(group);
        group.traverse(object => {
          if (!object.isMesh) return;
          if (object.geometry) geometries.add(object.geometry);
          const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of meshMaterials) if (material) materials.add(material);
        });
      }
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const key of Object.keys(groups)) delete groups[key];
      targets.length = 0;
      animatedHardware.length = 0;
    },
    getTargets() {
      if (disposed) return [];
      return targets.map(target => ({ ...target, position: target.position.clone() }));
    }
  };
}
