import * as THREE from 'three';

const ROOM_INFO = {
  bridge: { label: 'COMMAND BRIDGE', accent: 0x45dafa },
  engine: { label: 'ENGINE ROOM', accent: 0xffa45c },
  quarters: { label: 'CREW QUARTERS', accent: 0x83d8b8 },
  hangar: { label: 'VEHICLE HANGAR', accent: 0x9d9cff }
};

export function createShipInterior(scene) {
  const rooms = new Map();
  const sharedHull = new THREE.MeshStandardMaterial({ color: 0x172a37, metalness: 0.72, roughness: 0.42 });
  const sharedTrim = new THREE.MeshStandardMaterial({ color: 0x385767, metalness: 0.78, roughness: 0.34 });

  let surveyRover = null;

  function makeRoom(id, label, accentColor, details = 4) {
    const group = new THREE.Group();
    group.name = `NOVA-01 ${label}`;
    group.position.set(0, 0, 45);
    const accent = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 1.1, metalness: 0.35, roughness: 0.28 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(25, 0.7, 25), sharedHull);
    floor.position.y = -0.35;
    floor.receiveShadow = true;
    group.add(floor);
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(25, 0.6, 25), sharedHull);
    ceiling.position.y = 8.7;
    group.add(ceiling);
    for (const [x,z] of [[-12,0],[12,0],[0,-12],[0,12]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(x === 0 ? 25 : 0.7, 8.8, z === 0 ? 0.7 : 25), sharedHull);
      wall.position.set(x,4.1,z);
      group.add(wall);
      const light = new THREE.Mesh(new THREE.BoxGeometry(x === 0 ? 7 : 0.12,0.12,z === 0 ? 0.12 : 7), accent);
      light.position.set(x === 0 ? 0 : x * .93,7.9,z === 0 ? 0 : z * .93);
      group.add(light);
    }
    for(let i=0;i<details;i++){
      const width = id === 'hangar' ? 3.4 : 2.3;
      const height = id === 'quarters' ? 2.2 : 1.4 + (i%2)*.8;
      const unit = new THREE.Mesh(new THREE.BoxGeometry(width,height,1.1), i%2 ? sharedTrim : sharedHull);
      unit.position.set(-8 + i*(16/Math.max(1,details-1)),height/2, id === 'engine' ? -7 : -9);
      group.add(unit);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(width*.72,.42),accent);
      screen.position.set(unit.position.x,height*.72,unit.position.z+.57);
      group.add(screen);
    }
    if(id === 'engine'){
      const core = new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.8,5,16),sharedTrim);
      core.position.set(0,2.5,1);
      group.add(core);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1,.18,10,48),accent);
      ring.rotation.x=Math.PI/2; ring.position.set(0,2.6,1); group.add(ring);
    } else if(id === 'hangar'){
      const vehicle = new THREE.Group();
      surveyRover = vehicle;
      const body = new THREE.Mesh(new THREE.BoxGeometry(5,1.1,3),sharedTrim);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2,1.1,1.8),accent);
      canopy.position.y=1;
      vehicle.add(body,canopy); vehicle.position.set(0,1.2,1); group.add(vehicle);
    } else if(id === 'quarters'){
      for(let i=0;i<3;i++){
        const bunk = new THREE.Mesh(new THREE.BoxGeometry(3.8,1.1,1.8),sharedTrim);
        bunk.position.set(-7+i*7,1.1,2.5); group.add(bunk);
      }
    }
    group.visible=false;
    scene.add(group);
    rooms.set(id,group);
  }

  makeRoom('engine',ROOM_INFO.engine.label,ROOM_INFO.engine.accent,5);
  makeRoom('quarters',ROOM_INFO.quarters.label,ROOM_INFO.quarters.accent,4);
  makeRoom('hangar',ROOM_INFO.hangar.label,ROOM_INFO.hangar.accent,6);

  return {
    hasRoom(id){ return id==='bridge' || rooms.has(id); },
    setRoom(id){ for(const [key,group] of rooms) group.visible=key===id; },
    getRoomInfo(id){ return ROOM_INFO[id] ?? ROOM_INFO.bridge; },
    setVehicleDeployed(deployed){ if (surveyRover) surveyRover.visible = !deployed; }
  };
}
