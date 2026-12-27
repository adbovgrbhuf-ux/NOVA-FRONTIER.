import * as THREE from 'three';

export function createOrisonCave(scene) {
  const group = new THREE.Group();
  let disposed = false;
  group.name = 'ORISON SUBSURFACE ICE CAVE';
  const rock = new THREE.MeshStandardMaterial({color:0x526d7a,roughness:.92});
  const ice = new THREE.MeshStandardMaterial({color:0x9bd9ec,roughness:.24,metalness:.08,emissive:0x16465c,emissiveIntensity:.35});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(48,42),new THREE.MeshStandardMaterial({color:0x263e4a,roughness:.82}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.2;group.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(48,42),rock);ceiling.rotation.x=Math.PI/2;ceiling.position.y=13;group.add(ceiling);
  for(let i=0;i<12;i++){
    const angle=(i/12)*Math.PI*2;
    const wall=new THREE.Mesh(new THREE.CylinderGeometry(2.5,4,14,6),rock);
    wall.position.set(Math.cos(angle)*19,6.8,Math.sin(angle)*16);wall.scale.set(1.2,1,1);group.add(wall);
  }
  for(let i=0;i<18;i++){
    const crystal=new THREE.Mesh(new THREE.ConeGeometry(.55+((i*7)%5)*.18,3+(i%4)*1.3,5),ice);
    crystal.position.set(-17+(i*13%35),1.2,-15+(i*17%29));crystal.rotation.z=(i%2?.18:-.18);group.add(crystal);
  }
  const altar=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.8,1.2,8),rock);altar.position.set(0,.4,-9);group.add(altar);
  const glyphs=new THREE.Group();glyphs.position.set(0,2,-9);
  for(let i=0;i<3;i++){
    const symbol=new THREE.Mesh(new THREE.OctahedronGeometry(.8,1),ice);
    symbol.position.set((i-1)*2.3,0,0);glyphs.add(symbol);
  }
  group.add(glyphs);
  const glyphBaseMaterials = glyphs.children.map(symbol => symbol.material.clone());
  const glyphFeedback = glyphs.children.map((symbol, index) => {
    symbol.material = glyphBaseMaterials[index].clone();
    return symbol.material;
  });
  const networkCore = new THREE.Group();
  networkCore.name = 'ANCIENT NETWORK CORE HOLOGRAM';
  networkCore.position.set(0, 5.1, -9);
  const coreCrystal = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.35, 2),
    new THREE.MeshStandardMaterial({color:0x8cecff,emissive:0x159cc5,emissiveIntensity:2.1,metalness:.38,roughness:.2,transparent:true,opacity:.92})
  );
  networkCore.add(coreCrystal);
  const coreWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.72, 1),
    new THREE.MeshBasicMaterial({color:0x9deeff,wireframe:true,transparent:true,opacity:.55})
  );
  networkCore.add(coreWire);
  const orbitalRings = [];
  for (let i=0;i<3;i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.25+i*.48,.045,8,72),
      new THREE.MeshStandardMaterial({color:i===1?0x8fffe0:0x57bce8,emissive:i===1?0x2d997c:0x176b9a,emissiveIntensity:1.35,metalness:.55,roughness:.24})
    );
    ring.rotation.set(.45+i*.62,.25+i*.5,.2+i*.35);
    networkCore.add(ring);
    orbitalRings.push(ring);
  }
  const orbitNodes = [];
  for(let i=0;i<6;i++){
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(.22,1),ice);
    networkCore.add(node);
    orbitNodes.push(node);
  }
  const coreLight = new THREE.PointLight(0x55dfff,3.2,26);
  coreLight.position.set(0,0,0);
  networkCore.add(coreLight);
  const coreBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(.12,.65,5.2,16,1,true),
    new THREE.MeshBasicMaterial({color:0x4ac9f1,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false})
  );
  coreBeam.position.y=-3.05;
  networkCore.add(coreBeam);
  group.add(networkCore);
  const exit=new THREE.Mesh(new THREE.TorusGeometry(3.3,.45,10,28),ice);exit.position.set(0,3.2,15);group.add(exit);
  const lights=[[-8,8,-5],[8,7,5],[0,9,-15]];
  for(const [x,y,z] of lights){const light=new THREE.PointLight(0x7bdcff,2.1,34);light.position.set(x,y,z);group.add(light);}
  group.visible=false;scene.add(group);
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return {
    setVisible(value){if (!disposed) group.visible=Boolean(value);},
    setPuzzleProgress(count, solved = false){
      if (disposed) return;
      const progress = Number.isFinite(count) ? Math.max(0, Math.min(glyphFeedback.length, Math.floor(count))) : 0;
      const isSolved = solved === true;
      glyphFeedback.forEach((material,index) => {
        const active = index < progress;
        material.emissive.set(isSolved ? 0x55ffbd : active ? 0x39c9ff : 0x16465c);
        material.emissiveIntensity = isSolved ? 2.8 : active ? 1.9 : .35;
        material.color.set(isSolved ? 0xc4ffe8 : active ? 0x8cecff : 0x9bd9ec);
      });
    },
    update(delta,time){
      if (disposed || !Number.isFinite(delta) || !Number.isFinite(time)) return;
      const safeDelta = THREE.MathUtils.clamp(delta, 0, 0.1);
      const safeTime = Math.max(0, time);
      coreCrystal.rotation.y += safeDelta*.42;
      coreCrystal.rotation.x += safeDelta*.19;
      coreWire.rotation.y -= safeDelta*.28;
      coreWire.rotation.z += safeDelta*.16;
      orbitalRings.forEach((ring,index)=>{ring.rotation.x += safeDelta*(.12+index*.045);ring.rotation.y += safeDelta*(index%2?-.18:.2);});
      orbitNodes.forEach((node,index)=>{
        const angle=safeTime*(.34+index*.018)+index*Math.PI/3;
        const radius=2.2+(index%2)*.48;
        node.position.set(Math.cos(angle)*radius,Math.sin(angle*1.4)*.62,Math.sin(angle)*radius);
      });
      const pulse=.82+Math.sin(safeTime*2.4)*.18;
      coreLight.intensity=2.6+pulse*1.15;
      coreBeam.material.opacity=.09+pulse*.07;
    },
    getPuzzlePosition(){return new THREE.Vector3(0,2,-9);},
    dispose(){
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
    getExitPosition(){return new THREE.Vector3(0,2,15);}
  };
}
