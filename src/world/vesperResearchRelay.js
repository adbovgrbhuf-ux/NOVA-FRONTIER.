import * as THREE from 'three';

const RECORDS = [
  { id: 'vesper-relay-log-01', title: 'EVACUATION LOG', position: [-8, 1.5, -3], color: 0xffa35c,
    text: 'RELAY LOG 01 — The Vesper-9 team recorded a rapid rise in subsurface heat. The crew evacuated after the thermal vents became unstable.' },
  { id: 'vesper-relay-log-02', title: 'THERMAL ANALYSIS', position: [0, 1.5, -5], color: 0x62dfff,
    text: 'RELAY LOG 02 — The heat pulses are periodic, not random. Their intervals match the signal recovered by NOVA-01.' },
  { id: 'vesper-relay-log-03', title: 'ELENA FIELD NOTE', position: [8, 1.5, -3], color: 0x9cffbd,
    text: 'ELENA — The readings suggest a connected structure beneath the volcanic crust. Preserve the data; do not attempt a deep drilling operation without a full crew survey.' }
];

export function createVesperResearchRelay(scene) {
  const group = new THREE.Group();
  group.name = 'VESPER-9 ABANDONED RESEARCH RELAY INTERIOR';
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x343b40, metalness: .62, roughness: .48 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x292d30, metalness: .25, roughness: .82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9a5637, metalness: .72, roughness: .32, emissive: 0x351509 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x153744, emissive: 0x08718b, emissiveIntensity: 1.1, metalness: .25, roughness: .3 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(34, .6, 30), floorMat);
  floor.position.set(0, -.35, 0); group.add(floor);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(34, .7, 30), wallMat);
  ceiling.position.set(0, 9.5, 0); group.add(ceiling);
  for (const [x,z,w,d] of [[0,-15,34,1],[0,15,34,1],[-17,0,1,30],[17,0,1,30]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 10, d), wallMat);
    wall.position.set(x, 4.5, z); group.add(wall);
  }
  for (let i=0;i<7;i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(.28, 8.5, 1.1), trimMat);
    rib.position.set(-14+i*4.65, 4.3, -14.1); group.add(rib);
  }
  const centralConsole = new THREE.Mesh(new THREE.BoxGeometry(8, 1.3, 2.2), wallMat);
  centralConsole.position.set(0, 1.05, -6.8); group.add(centralConsole);
  const mainScreen = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, .22), screenMat);
  mainScreen.position.set(0, 4.1, -7.7); group.add(mainScreen);
  for (let i=0;i<3;i++) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, .2), screenMat);
    side.position.set(-11+i*11, 3.2, -14.25); group.add(side);
  }
  for (let i=0;i<4;i++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 2), wallMat);
    crate.position.set(-13+(i%2)*4, .65, 7+Math.floor(i/2)*3); group.add(crate);
  }
  const doorFrame = new THREE.Mesh(new THREE.TorusGeometry(3.2,.32,10,28), trimMat);
  doorFrame.position.set(0, 3.2, 14.35); group.add(doorFrame);
  const doorLight = new THREE.PointLight(0xff8b4d, 2.4, 24);
  doorLight.position.set(0, 4, 12); group.add(doorLight);
  const recordObjects = RECORDS.map((record,index) => {
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 1.8), wallMat);
    pedestal.position.set(record.position[0], .8, record.position[2]);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, .12), new THREE.MeshStandardMaterial({
      color: record.color, emissive: record.color, emissiveIntensity: .8, metalness: .3, roughness: .25
    }));
    screen.position.set(record.position[0], 2.15, record.position[2]-.15);
    const lamp = new THREE.PointLight(record.color, 1.1, 9);
    lamp.position.set(record.position[0], 2.7, record.position[2]);
    group.add(pedestal,screen,lamp);
    return { ...record, object: screen, index };
  });
  for (const [x,z] of [[-12,-8],[12,-8],[-12,8],[12,8]]) {
    const light = new THREE.PointLight(0xff7544, .8, 16);
    light.position.set(x, 7.5, z); group.add(light);
  }
  group.visible = false;
  scene.add(group);
  let disposed = false;
  group.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
  return {
    setVisible(value) { if (!disposed) group.visible = Boolean(value); },
    getRecords() { return disposed ? [] : recordObjects.map(({id,title,position,text}) => ({id,title,position:new THREE.Vector3(...position),text})); },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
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
    },
    getExitPosition() { return new THREE.Vector3(0, 2.5, 14); }
  };
}
