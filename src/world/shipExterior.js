import * as THREE from 'three';

// High-detail procedural exterior model for the NOVA-01 exploration vessel.
export function createShipExterior(scene) {
  let disposed = false;
  const ship = new THREE.Group();
  ship.name = 'NOVA-01 Exploration Vessel Exterior';
  ship.position.set(-64, 0, 16);

  const hull = new THREE.MeshStandardMaterial({ color: 0x263945, metalness: 0.78, roughness: 0.3 });
  const lightHull = new THREE.MeshStandardMaterial({ color: 0x71818a, metalness: 0.72, roughness: 0.34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101d27, metalness: 0.68, roughness: 0.36 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x123c53, metalness: 0.62, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x06283b, emissiveIntensity: 0.35 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x55dcf2, emissive: 0x087f9b, emissiveIntensity: 1.8, metalness: 0.35, roughness: 0.22 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffb45e, emissive: 0x8b3c0b, emissiveIntensity: 0.8, metalness: 0.3, roughness: 0.3 });

  const addBox = (w,h,d,mat,x,y,z,rx=0,ry=0,rz=0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z); mesh.rotation.set(rx,ry,rz);
    mesh.castShadow = true; mesh.receiveShadow = true; ship.add(mesh); return mesh;
  };
  const addCylinder = (r1,r2,len,mat,x,y,z,rx=0,ry=0,rz=0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,16),mat);
    mesh.position.set(x,y,z); mesh.rotation.set(rx,ry,rz);
    mesh.castShadow = true; ship.add(mesh); return mesh;
  };

  // Central pressure hull and armored nose.
  const core = new THREE.Mesh(new THREE.CylinderGeometry(3.6,4.5,31,16,1,false),hull);
  core.rotation.x=Math.PI/2; core.position.set(0,7,-1); core.castShadow=true; ship.add(core);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(3.6,9,16));
  nose.material=lightHull; nose.rotation.x=-Math.PI/2; nose.position.set(0,7,-21); nose.castShadow=true; ship.add(nose);
  const aft = new THREE.Mesh(new THREE.CylinderGeometry(4.4,5.1,5,16));
  aft.rotation.x=Math.PI/2; aft.position.set(0,7,17); aft.material=dark; ship.add(aft);

  // Cockpit canopy with layered armored frame.
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(3.45,24,16,0,Math.PI*2,0,Math.PI/2),glass);
  cockpit.scale.set(1.18,0.72,1.45); cockpit.position.set(0,9.0,-14.5); ship.add(cockpit);
  for (const x of [-2.8,0,2.8]) addBox(0.16,1.8,4.6,lightHull,x,9.0,-14.8,0.12,0,0.08);
  addBox(7.5,0.28,0.35,lightHull,0,8.15,-14.5);

  // Swept wings, reinforced spars, and segmented surface panels.
  for (const side of [-1,1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(15,0.75,19),hull);
    wing.position.set(side*8.5,5.9,1.5); wing.rotation.y=side*0.16; wing.rotation.z=side*-0.035;
    wing.castShadow=true; wing.receiveShadow=true; ship.add(wing);
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.42,1.0,18),lightHull);
    spar.position.set(side*8.5,6.2,1.5); spar.rotation.y=side*0.16; ship.add(spar);
    for (let i=0;i<5;i++) {
      const panel=addBox(2.1,0.08,5.1,i%2?lightHull:dark,side*(4.2+i*2.15),6.34,-5.5+i*3.1,0,side*0.16,0);
      panel.receiveShadow=true;
    }
    addBox(0.18,0.16,14,cyan,side*14.8,6.45,1.2,0,side*0.16,0);
    // Twin engine nacelles with recessed exhausts.
    const nacelle=addCylinder(1.35,1.7,22,dark,side*4.6,5.4,13,Math.PI/2);
    nacelle.rotation.x=Math.PI/2;
    addCylinder(1.12,1.12,0.35,cyan,side*4.6,5.4,24.1,Math.PI/2);
    addCylinder(0.68,0.68,0.38,dark,side*4.6,5.4,24.35,Math.PI/2);
    addBox(2.4,0.22,5,lightHull,side*4.6,7.15,12);
    // Landing gear struts and wide feet.
    addCylinder(0.22,0.3,3.5,lightHull,side*7.2,2.0,10,0,0,side*0.14);
    addBox(2.1,0.32,1.5,dark,side*7.2,0.3,10);
    addBox(0.28,0.18,2.2,amber,side*14.7,5.9,8.8);
  }

  // Upper dorsal equipment spine, communications mast, and sensor dishes.
  addBox(3.4,1.4,16,lightHull,0,10.6,3.0);
  addBox(2.2,0.5,10, dark,0,11.45,1.5);
  for (let i=0;i<4;i++) {
    const module=addBox(1.4,0.65,2.2,i%2?lightHull:dark,-1.1+i*0.73,11.95,-1+i*3.5);
    module.rotation.z=(i%2?1:-1)*0.06;
  }
  addCylinder(0.12,0.2,5,lightHull,0,13.6,6);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.35,20,12,0,Math.PI*2,0,Math.PI/2),lightHull);
  dish.position.set(0,15.8,6); dish.rotation.x=Math.PI; dish.scale.set(1,0.22,1); ship.add(dish);
  addCylinder(0.08,0.08,3,cyan,0,16.6,6);

  // External airlock, access ladder, and service panels.
  addBox(4.2,3.3,3.2,lightHull,0,5.7,8.2);
  addBox(2.7,2.4,0.18,glass,0,5.8,6.52);
  for (const x of [-1.7,1.7]) addBox(0.16,2.9,0.22,cyan,x,5.7,6.45);
  for (let i=0;i<6;i++) addBox(1.6,0.12,0.24,lightHull,0,3.8-i*0.48,5.7);
  for (const side of [-1,1]) {
    addBox(1.1,1.8,0.35,dark,side*3.5,7.4,4.2);
    addBox(0.62,0.18,0.12,amber,side*3.5,8.0,3.98);
  }

  // Hull bands, access lights, and identification markings.
  for (const z of [-10,-4,2,8,14]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(4.1,0.11,8,32),lightHull);
    band.rotation.x=Math.PI/2; band.position.set(0,7,z); ship.add(band);
  }
  addBox(5.6,0.42,0.12,dark,0,7.6,5.0);
  addBox(4.6,0.12,0.1,cyan,0,7.85,4.95);
  const enginePlumes = [];
  const navLights = [];
  for (const side of [-1,1]) {
    const nav = new THREE.PointLight(0x48dafa,5,18);
    nav.position.set(side*14.8,7.1,1.2); ship.add(nav);
    navLights.push(nav);
    const rear = new THREE.PointLight(0xff7c43,4,12);
    rear.position.set(side*4.6,5.4,24.5); ship.add(rear);
    const plumeMaterial = new THREE.MeshBasicMaterial({ color: 0x42dfff, transparent: true, opacity: 0.32, depthWrite: false });
    const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.92,4.2,16,1,true),plumeMaterial);
    plume.rotation.x = Math.PI / 2;
    plume.position.set(side*4.6,5.4,27.0);
    ship.add(plume);
    enginePlumes.push({ mesh: plume, material: plumeMaterial, light: rear });
  }

  // Landing pad and perimeter beacons beneath the vessel.
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(18,18,0.55,48),dark);
  pad.position.set(0,0.08,1); pad.receiveShadow=true; ship.add(pad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(16.7,0.16,8,64),cyan);
  ring.rotation.x=Math.PI/2; ring.position.set(0,0.42,1); ship.add(ring);
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.55,0.28,0.55),i%3===0?amber:cyan);
    beacon.position.set(Math.cos(a)*17.1,0.48,1+Math.sin(a)*17.1); ship.add(beacon);
  }
  ship.userData.update = (delta, elapsed) => {
    if (disposed) return;
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    const pulse = 0.82 + Math.sin(safeElapsed * 4.2) * 0.12 + Math.sin(safeElapsed * 9.1) * 0.045;
    enginePlumes.forEach(({ mesh, material, light }) => {
      mesh.scale.set(0.82 + pulse * 0.18, pulse, 0.82 + pulse * 0.18);
      material.opacity = 0.24 + pulse * 0.12;
      light.intensity = 3.2 + pulse * 1.4;
    });
    const blink = 0.35 + Math.max(0, Math.sin(safeElapsed * 2.8)) * 0.65;
    navLights.forEach(light => { light.intensity = 2.2 + blink * 3.0; });
  };
  ship.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    ship.removeFromParent();
    const geometries = new Set();
    const materials = new Set();
    ship.traverse(object => {
      if (!object.isMesh) return;
      if (object.geometry) geometries.add(object.geometry);
      const assigned = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of assigned) if (material) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  };
  scene.add(ship);
  return ship;
}
