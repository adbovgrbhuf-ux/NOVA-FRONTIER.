import * as THREE from 'three';

const ARCHIVES = [
  { id:'nacre-observatory-pressure-log', title:'PRESSURE / HULL LOG', position:[-9,1.5,-4], color:0x71dff5,
    text:'OBSERVATORY LOG — Pressure seals held through the last deep-current surge. The outer sensor array recorded a rhythmic pulse beneath the ocean floor.' },
  { id:'nacre-observatory-lifeform-scan', title:'ABYSSAL LIFEFORM SCAN', position:[0,1.5,-7], color:0x8fffc8,
    text:'ELENA — A moving bioluminescent pattern passed beneath the observatory. It is not matching any known current or mineral reflection. Preserve the scan for the xenobiology archive.' },
  { id:'nacre-observatory-signal-trace', title:'SIGNAL TRACE', position:[9,1.5,-4], color:0x9daaff,
    text:'KAREEM — The underwater pulse shares a repeating interval with the Vesper-9 thermal signal. The source may be part of a much larger structure.' }
];

export function createNacreObservatory(scene) {
  const group=new THREE.Group();
  group.name='NACRE SUBMERGED OCEAN OBSERVATORY INTERIOR';
  const frame=new THREE.MeshStandardMaterial({color:0x344d58,metalness:.78,roughness:.3});
  const floorMat=new THREE.MeshStandardMaterial({color:0x183c4a,metalness:.25,roughness:.48});
  const glass=new THREE.MeshPhysicalMaterial({color:0x55cce8,transparent:true,opacity:.16,roughness:.08,metalness:.08,clearcoat:1,side:THREE.DoubleSide});
  const glow=new THREE.MeshStandardMaterial({color:0x56dcf4,emissive:0x087b9c,emissiveIntensity:1.35,metalness:.3,roughness:.25});
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(18,18,1,48),floorMat);
  floor.position.y=-.5;group.add(floor);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(18,48,32,0,Math.PI*2,0,Math.PI/2),glass);
  dome.position.y=0;group.add(dome);
  const baseRing=new THREE.Mesh(new THREE.TorusGeometry(17.8,.55,12,64),frame);
  baseRing.rotation.x=Math.PI/2;baseRing.position.y=.1;group.add(baseRing);
  const upperRing=new THREE.Mesh(new THREE.TorusGeometry(17.8,.22,8,64),glow);
  upperRing.rotation.x=Math.PI/2;upperRing.position.y=9.8;group.add(upperRing);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.38,.58,9.5,8),frame);
    pillar.position.set(Math.cos(a)*16,4.7,Math.sin(a)*16);group.add(pillar);
    const lamp=new THREE.PointLight(0x42cbe9,.75,13);
    lamp.position.set(Math.cos(a)*14,7,Math.sin(a)*14);group.add(lamp);
  }
  const centralPlatform=new THREE.Mesh(new THREE.CylinderGeometry(4.5,5.2,1.2,16),frame);
  centralPlatform.position.set(0,.1,1);group.add(centralPlatform);
  const hologram=new THREE.Mesh(new THREE.OctahedronGeometry(2.1,1),glow);
  hologram.position.set(0,3,1);group.add(hologram);
  const holoLight=new THREE.PointLight(0x43dfff,2.8,22);holoLight.position.set(0,4,1);group.add(holoLight);
  for(const [x,z] of [[-12,-11],[12,-11],[-12,10],[12,10]]){
    const window=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,.35,32),glass);
    window.rotation.x=Math.PI/2;window.position.set(x,4,z);group.add(window);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(2.5,.22,8,32),frame);
    rim.position.copy(window.position);group.add(rim);
  }
  const hatch=new THREE.Mesh(new THREE.TorusGeometry(3.1,.38,10,32),glow);
  hatch.position.set(0,3,14.4);group.add(hatch);
  const hatchLight=new THREE.PointLight(0x49dfff,2.2,22);hatchLight.position.set(0,4,12);group.add(hatchLight);
  const archiveObjects=ARCHIVES.map(record=>{
    const pedestal=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.5,2),frame);
    pedestal.position.set(record.position[0],.75,record.position[2]);
    const display=new THREE.Mesh(new THREE.BoxGeometry(2,1.25,.16),new THREE.MeshStandardMaterial({
      color:record.color,emissive:record.color,emissiveIntensity:.95,metalness:.25,roughness:.24
    }));
    display.position.set(record.position[0],2.1,record.position[2]-.18);
    const lamp=new THREE.PointLight(record.color,1.15,10);
    lamp.position.set(record.position[0],2.8,record.position[2]);
    group.add(pedestal,display,lamp);
    return {...record};
  });
  const ambient=new THREE.PointLight(0x277e9d,1.1,48);ambient.position.set(0,8,0);group.add(ambient);
  group.visible=false;scene.add(group);
  let disposed = false;
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return {
    setVisible(value){if(!disposed)group.visible=Boolean(value);},
    getArchives(){return disposed?[]:archiveObjects.map(({id,title,position,text})=>({id,title,position:new THREE.Vector3(...position),text}));},
    dispose(){
      if(disposed)return;
      disposed=true;
      group.removeFromParent();
      const geometries=new Set(),materials=new Set();
      group.traverse(object=>{
        if(!object.isMesh)return;
        if(object.geometry)geometries.add(object.geometry);
        const assigned=Array.isArray(object.material)?object.material:[object.material];
        for(const material of assigned)if(material)materials.add(material);
      });
      for(const geometry of geometries)geometry.dispose();
      for(const material of materials)material.dispose();
    },
    getExitPosition(){return new THREE.Vector3(0,2.5,14);}
  };
}
