import * as THREE from 'three';

export function createOrisonCave(scene) {
  const group = new THREE.Group();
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
  const exit=new THREE.Mesh(new THREE.TorusGeometry(3.3,.45,10,28),ice);exit.position.set(0,3.2,15);group.add(exit);
  const lights=[[-8,8,-5],[8,7,5],[0,9,-15]];
  for(const [x,y,z] of lights){const light=new THREE.PointLight(0x7bdcff,2.1,34);light.position.set(x,y,z);group.add(light);}
  group.visible=false;scene.add(group);
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return {
    setVisible(value){group.visible=value;},
    getPuzzlePosition(){return new THREE.Vector3(0,2,-9);},
    getExitPosition(){return new THREE.Vector3(0,2,15);}
  };
}
