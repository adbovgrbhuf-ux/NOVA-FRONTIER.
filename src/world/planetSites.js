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
  const groups = {};
  const targets = [];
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
    group.position.set(...data.position);
    group.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
    group.visible=false;scene.add(group);groups[planetId]=group;
    targets.push({planetId,id:data.id,label:data.label,discovery:data.discovery,position:group.position,radius:16});
  }
  return {
    setActive(planetId){for(const [id,group] of Object.entries(groups))group.visible=id===planetId;},
    getTargets(){return targets;}
  };
}
