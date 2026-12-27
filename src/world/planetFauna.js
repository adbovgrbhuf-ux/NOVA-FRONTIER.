import * as THREE from 'three';

const FAUNA = [
  {id:'silica-crawler',planet:'kepler-outpost',name:'Silica Crawler',center:[10,0,-35],color:0xb7d7c9,glow:0x56e6bd,kind:'crawler',speed:.34,phase:.2},
  {id:'silica-crawler',planet:'kepler-outpost',name:'Silica Crawler',center:[-24,0,-54],color:0xb7d7c9,glow:0x56e6bd,kind:'crawler',speed:.29,phase:2.4},
  {id:'vesper-spore',planet:'vesper-9',name:'Vesper Spore Colony',center:[-34,0,-34],color:0xb86b45,glow:0xff8a4c,kind:'spore',speed:.22,phase:1.7},
  {id:'vesper-spore',planet:'vesper-9',name:'Vesper Spore Colony',center:[22,0,-48],color:0xb86b45,glow:0xff8a4c,kind:'spore',speed:.18,phase:3.8},
  {id:'nacre-drifter',planet:'nacre',name:'Nacre Drifter',center:[30,0,-37],color:0x73c8d8,glow:0x65f2ff,kind:'drifter',speed:.27,phase:3.1},
  {id:'nacre-drifter',planet:'nacre',name:'Nacre Drifter',center:[-28,0,-55],color:0x73c8d8,glow:0x65f2ff,kind:'drifter',speed:.23,phase:5.2},
  {id:'orison-lumen',planet:'orison',name:'Orison Lumen',center:[-30,0,-34],color:0xc9e7f3,glow:0x8cecff,kind:'lumen',speed:.19,phase:4.5},
  {id:'orison-lumen',planet:'orison',name:'Orison Lumen',center:[24,0,-52],color:0xc9e7f3,glow:0x8cecff,kind:'lumen',speed:.16,phase:6.1}
];

function makeCreature(definition){
  const root=new THREE.Group();
  root.name=definition.name;
  const animatedParts=[];
  const shell=new THREE.MeshStandardMaterial({color:definition.color,roughness:.42,metalness:.18});
  const glow=new THREE.MeshStandardMaterial({color:definition.glow,emissive:definition.glow,emissiveIntensity:1.4,roughness:.25});
  const dark=new THREE.MeshStandardMaterial({color:0x18252c,roughness:.72});
  const add=(geometry,material,position,scale,rotation)=>{
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(...position);mesh.scale.set(...scale);
    if(rotation)mesh.rotation.set(...rotation);
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
  };
  if(definition.kind==='crawler'){
    add(new THREE.SphereGeometry(1,18,14),shell,[0,.9,0],[1.35,.62,.82]);
    add(new THREE.SphereGeometry(.52,16,12),shell,[1.05,1.05,-.08],[.75,.7,.7]);
    for(let i=0;i<6;i++){
      const side=i%2===0?-1:1, row=Math.floor(i/2);
      const leg=add(new THREE.CapsuleGeometry(.12,.75,3,6),dark,[(row-1)*.72,.45,side*.72],[.7,1,.7],[side*.25,0,side*.5]);
      leg.userData.legIndex=i;
      animatedParts.push(leg);
    }
    for(let i=0;i<3;i++)add(new THREE.SphereGeometry(.12,10,8),glow,[-.55+i*.5,1.42,-.58],[1,1,1]);
  }else if(definition.kind==='spore'){
    add(new THREE.SphereGeometry(1,18,14),shell,[0,1,0],[1.15,1.3,1.05]);
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      add(new THREE.ConeGeometry(.34,1.7,7),shell,[Math.cos(angle)*.8,2+((i%2)*.35),Math.sin(angle)*.8],[1,1,1],[0,0,Math.cos(angle)*-.35]);
      add(new THREE.SphereGeometry(.16,10,8),glow,[Math.cos(angle)*.8,2.85+((i%2)*.35),Math.sin(angle)*.8],[1,1,1]);
    }
    add(new THREE.TorusGeometry(.9,.08,8,24),glow,[0,.45,0],[1,1,1],[Math.PI/2,0,0]);
  }else if(definition.kind==='drifter'){
    add(new THREE.SphereGeometry(1,20,16),shell,[0,1.4,0],[1.2,.55,.72]);
    add(new THREE.SphereGeometry(.42,16,12),glow,[1.05,1.5,0],[.8,.75,.75]);
    for(const side of [-1,1]){
      add(new THREE.ConeGeometry(.5,2.3,12),shell,[-.2,1.35,side*.9],[.6,.18,1],[side*.2,0,side*.25]);
      const fin=add(new THREE.PlaneGeometry(2.1,1.25),glow,[-.65,1.35,side*1.05],[1,1,1],[side*.3,0,side*.12]);
      fin.material=glow;fin.userData.fin=true;
      animatedParts.push(fin);
    }
    for(let i=0;i<4;i++)add(new THREE.SphereGeometry(.1,8,8),glow,[-.6+i*.4,1.78,-.25],[1,1,1]);
  }else{
    add(new THREE.OctahedronGeometry(1.05,1),shell,[0,1.2,0],[1.1,1.5,.9],[.15,.2,.1]);
    for(let i=0;i<4;i++){
      const angle=i*Math.PI/2;
      add(new THREE.ConeGeometry(.28,1.7,5),shell,[Math.cos(angle)*.7,2,Math.sin(angle)*.7],[1,1,1],[0,0,Math.cos(angle)*-.22]);
    }
    add(new THREE.TorusGeometry(.9,.08,8,24),glow,[0,.55,0],[1,1,1],[Math.PI/2,0,0]);
    for(let i=0;i<4;i++)add(new THREE.SphereGeometry(.13,10,8),glow,[Math.cos(i*Math.PI/2)*.72,1.2,Math.sin(i*Math.PI/2)*.72],[1,1,1]);
  }
  const aura=new THREE.PointLight(definition.glow,1.1,10);
  aura.position.set(0,2.2,0);root.add(aura);
  root.userData.aura=aura;
  root.userData.animatedParts=animatedParts;
  const scanRingMaterial = new THREE.MeshBasicMaterial({color:definition.glow,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1.15,.055,8,40),scanRingMaterial);
  scanRing.rotation.x=Math.PI/2;
  scanRing.position.y=.16;
  scanRing.visible=false;
  root.add(scanRing);
  root.userData.scanPulse={ring:scanRing,material:scanRingMaterial,remaining:0};
  root.position.set(...definition.center);
  return root;
}

export function createPlanetFauna(scene){
  const creatures=FAUNA.map(definition=>{
    const object=makeCreature(definition);
    scene.add(object);
    return {definition,object};
  });
  const creaturesByPlanet = new Map();
  for (const item of creatures) {
    const planetCreatures = creaturesByPlanet.get(item.definition.planet) ?? [];
    planetCreatures.push(item);
    creaturesByPlanet.set(item.definition.planet, planetCreatures);
  }
  let disposed = false;
  let activePlanet='kepler-outpost';
  let activeCreatures=creaturesByPlanet.get(activePlanet) ?? [];
  return {
    setActive(planetId){
      if (disposed) return;
      activePlanet=planetId;
      activeCreatures=creaturesByPlanet.get(planetId) ?? [];
      for(const item of creatures)item.object.visible=item.definition.planet===planetId;
    },
    update(delta,time,observerPosition){
      if(disposed || !Number.isFinite(delta) || !Number.isFinite(time) ||
         !observerPosition ||
         !Number.isFinite(observerPosition.x) ||
         !Number.isFinite(observerPosition.y) ||
         !Number.isFinite(observerPosition.z)) return;
      delta=THREE.MathUtils.clamp(delta,0,0.1);
      for(const {definition,object} of activeCreatures){
        const t=time*definition.speed+definition.phase;
        const radius=definition.kind==='drifter'?4.5:3.2;
        const homeX=definition.center[0]+Math.cos(t)*radius;
        const homeZ=definition.center[2]+Math.sin(t*.8)*radius*.7;
        const dx=object.position.x-observerPosition.x;
        const dz=object.position.z-observerPosition.z;
        const distance=Math.hypot(dx,dz);
        let targetX=homeX,targetZ=homeZ;
        let alert=0;
        if(distance<15){
          alert=THREE.MathUtils.clamp((15-distance)/15,0,1);
          const length=Math.max(distance,.001);
          const retreat=alert*(definition.kind==='drifter'?7:5.5);
          targetX+=dx/length*retreat;
          targetZ+=dz/length*retreat;
        }
        object.position.x=THREE.MathUtils.damp(object.position.x,targetX,1.1+alert*2,delta);
        object.position.z=THREE.MathUtils.damp(object.position.z,targetZ,1.1+alert*2,delta);
        const baseHeight=definition.kind==='drifter'?1.1:.25;
        const targetHeight=baseHeight+Math.sin(t*2.1)*.18+(definition.kind==='drifter'?Math.sin(t*2)*.55:0)+alert*(definition.kind==='drifter'?1.4:.18);
        object.position.y=THREE.MathUtils.damp(object.position.y,targetHeight,2.2,delta);
        const heading=distance<15
          ? Math.atan2(targetX-object.position.x,targetZ-object.position.z)
          : distance<24
            ? Math.atan2(observerPosition.x-object.position.x,observerPosition.z-object.position.z)
            : Math.atan2(targetX-object.position.x,targetZ-object.position.z);
        object.rotation.y=THREE.MathUtils.damp(object.rotation.y,heading,2.4,delta);
        object.rotation.z=definition.kind==='drifter'?Math.sin(t*1.7)*.16:Math.sin(t)*.07;
        for(const part of object.userData.animatedParts){
          if(part.userData.legIndex!==undefined)part.rotation.x=Math.sin(t*5+part.userData.legIndex)*(.28+alert*.18);
          if(part.userData.fin)part.rotation.y=Math.sin(t*2.8)*(.22+alert*.3);
        }
        const reaction=object.userData.scanReaction;
        let scanResponse=0;
        if(reaction && reaction.remaining>0){
          reaction.remaining=Math.max(0,reaction.remaining-delta);
          scanResponse=Math.sin((1-reaction.remaining/2.1)*Math.PI)*Math.min(1,reaction.remaining*2);
          const lookX=reaction.origin.x-object.position.x;
          const lookZ=reaction.origin.z-object.position.z;
          const lookAtScanner=Math.atan2(lookX,lookZ);
          object.rotation.y=THREE.MathUtils.damp(object.rotation.y,lookAtScanner,4.2,delta);
          const responseScale=1+scanResponse*.055;
          object.scale.setScalar(responseScale);
          if(reaction.remaining===0)object.scale.setScalar(1);
        }
        const aura=object.userData.aura;
        if(aura)aura.intensity=1.1+Math.sin(t*3)*.18+alert*.65+scanResponse*2.4;
        const pulse=object.userData.scanPulse;
        if(pulse && pulse.remaining>0){
          pulse.remaining=Math.max(0,pulse.remaining-delta);
          const progress=1-pulse.remaining/1.15;
          const eased=1-Math.pow(1-progress,2);
          pulse.ring.visible=true;
          pulse.ring.scale.setScalar(.35+eased*2.5);
          pulse.material.opacity=(1-progress)*.82;
          if(pulse.remaining===0){pulse.ring.visible=false;pulse.material.opacity=0;}
        }
      }
    },
    triggerScan(lifeformId,origin){
      if(disposed || typeof lifeformId!=='string' || !origin ||
         !Number.isFinite(origin.x) ||
         !Number.isFinite(origin.y) ||
         !Number.isFinite(origin.z)) return false;
      const scanOrigin=new THREE.Vector3(origin.x,origin.y,origin.z);
      // Resolve the closest matching active creature in one pass; scanner
      // activation is occasional but should not build and sort a temp array.
      let target=null;
      let nearestDistanceSquared=Infinity;
      for(const item of activeCreatures){
        if(item.definition.id!==lifeformId||!item.object.visible)continue;
        const distanceSquared=item.object.position.distanceToSquared(scanOrigin);
        if(distanceSquared<nearestDistanceSquared){
          target=item;
          nearestDistanceSquared=distanceSquared;
        }
      }
      if(!target)return false;
      const pulse=target.object.userData.scanPulse;
      if(!pulse)return false;
      pulse.remaining=1.15;
      target.object.userData.scanReaction={remaining:2.1,origin:scanOrigin};
      pulse.ring.visible=true;
      pulse.ring.scale.setScalar(.35);
      pulse.material.opacity=.82;
      return true;
    },
    getNearby(position,maxDistance=9){
      if(disposed || !position || !Number.isFinite(position.x) ||
         !Number.isFinite(position.y) || !Number.isFinite(position.z) ||
         !Number.isFinite(maxDistance) || maxDistance<0) return null;
      // Find the nearest visible lifeform without allocating and sorting
      // temporary arrays each time the scanner requests nearby fauna.
      const queryPosition = new THREE.Vector3(position.x, position.y, position.z);
      const maxDistanceSquared=maxDistance*maxDistance;
      let nearest=null;
      let nearestDistanceSquared=maxDistanceSquared;
      for(const item of activeCreatures){
        if(!item.object.visible)continue;
        const distanceSquared=queryPosition.distanceToSquared(item.object.position);
        if(distanceSquared<nearestDistanceSquared){
          nearest=item;
          nearestDistanceSquared=distanceSquared;
        }
      }
      return nearest
        ? {...nearest.definition,distance:Math.sqrt(nearestDistanceSquared)}
        : null;
    },
    getAll(){return disposed ? [] : [...new Map(FAUNA.map(({id,planet,name})=>[id,{id,planet,name}])).values()];},
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const { object } of creatures) {
        scene.remove(object);
        const geometries = new Set();
        const materials = new Set();
        object.traverse(child => {
          if (!child.isMesh) return;
          if (child.geometry) geometries.add(child.geometry);
          const assigned = Array.isArray(child.material) ? child.material : [child.material];
          for (const material of assigned) if (material) materials.add(material);
        });
        for (const geometry of geometries) geometry.dispose();
        for (const material of materials) material.dispose();
      }
      creatures.length = 0;
      creaturesByPlanet.clear();
      activeCreatures = [];
      activePlanet = null;
    }
  };
}
