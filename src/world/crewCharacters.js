import * as THREE from 'three';

// Individually modeled NOVA-01 crew placeholders. Face references can be
// matched more precisely when the original portraits are available as assets.
export function createCrewCharacters() {
  const group = new THREE.Group();
  group.name = 'NOVA-01 named crew - full 3D characters';
  let disposed = false;
  const crew = [
    { id:'abdullah', name:'ABDULLAH', role:'COMMANDER', x:-7.2, skin:0xb87955, hair:0x171313, suit:0x263847, accent:0x57d9f2, moustache:true, wavy:true },
    { id:'adrian', name:'ADRIAN', role:'PILOT', x:-4.8, skin:0xc58d6c, hair:0x34251e, suit:0x35434a, accent:0x8ab7ff },
    { id:'elena', name:'ELENA', role:'SCIENTIST', x:-2.4, skin:0xd5a17f, hair:0x4b3025, suit:0x3a4b50, accent:0x73e0c1, longHair:true },
    { id:'sarah', name:'SARAH', role:'SECURITY', x:0, skin:0xc58e72, hair:0x241b19, suit:0x3c3540, accent:0xf0a36a, longHair:true },
    { id:'marcus', name:'MARCUS', role:'CHIEF ENGINEER', x:2.4, skin:0xb77d60, hair:0x302b29, suit:0x38434b, accent:0xffb46b },
    { id:'kareem', name:'KAREEM', role:'RESEARCHER', x:4.8, skin:0xc18a69, hair:0x211c19, suit:0x344b4a, accent:0x9bd6a7 },
    { id:'hassan', name:'HASSAN', role:'OPERATIONS', x:7.2, skin:0xb97f61, hair:0x1d1a19, suit:0x394052, accent:0xb8a3ff }
  ];
  const activityByCrew = new Map();
  const sphere = new THREE.SphereGeometry(1, 20, 16);
  const capsule = (radius, length, material) => new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,5,12),material);
  const makeLabel = (name, role, accent) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(4,16,25,0.88)';
    ctx.beginPath(); ctx.roundRect(8,8,496,112,16); ctx.fill();
    ctx.strokeStyle = '#'+accent.toString(16).padStart(6,'0'); ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px Arial'; ctx.fillText(name,256,55);
    ctx.fillStyle = '#9ed8e8'; ctx.font = 'bold 19px Arial'; ctx.fillText(role,256,91);
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
    sprite.scale.set(2.8,0.7,1); sprite.position.set(0,3.35,0);
    return sprite;
  };
  for (const member of crew) {
    const root = new THREE.Group();
    root.name = 'Crew '+member.name;
    root.position.set(member.x,0,-8.5);
    root.rotation.y = Math.PI;
    const skin = new THREE.MeshStandardMaterial({color:member.skin,roughness:0.78});
    const hair = new THREE.MeshStandardMaterial({color:member.hair,roughness:0.9});
    const suit = new THREE.MeshStandardMaterial({color:member.suit,metalness:0.28,roughness:0.62});
    const armor = new THREE.MeshStandardMaterial({color:0x8497a1,metalness:0.62,roughness:0.38});
    const glow = new THREE.MeshStandardMaterial({color:member.accent,emissive:member.accent,emissiveIntensity:1.25,metalness:0.3,roughness:0.3});
    const boot = new THREE.MeshStandardMaterial({color:0x111b22,roughness:0.9});
    const add = (geo,mat,pos,scale) => { const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;root.add(m);return m; };
    // Torso, utility vest and life-support pack.
    const torsoMesh = add(new THREE.BoxGeometry(0.9,1.02,0.48),suit,[0,1.55,0]);
    add(new THREE.BoxGeometry(0.98,0.32,0.52),armor,[0,1.91,0]);
    add(new THREE.BoxGeometry(0.55,0.72,0.24),suit,[0,1.52,0.34]);
    add(new THREE.BoxGeometry(0.5,0.82,0.3),armor,[0,1.53,0.48]);
    add(new THREE.BoxGeometry(0.12,0.45,0.05),glow,[-0.36,1.55,-0.25]);
    add(new THREE.BoxGeometry(0.12,0.45,0.05),glow,[0.36,1.55,-0.25]);
    // Articulated arms and gloves.
    const armPivots=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*0.57,1.87,0);root.add(arm);
      const shoulderCap=new THREE.Mesh(new THREE.SphereGeometry(0.19,14,12),armor);shoulderCap.castShadow=true;arm.add(shoulderCap);
      const upper=new THREE.Mesh(capsule(0.135,0.38,suit));upper.position.set(0,-0.3,0);upper.castShadow=true;arm.add(upper);
      const elbow=new THREE.Group();elbow.position.set(0,-0.57,0);arm.add(elbow);
      const fore=new THREE.Mesh(capsule(0.12,0.35,armor));fore.position.y=-0.23;fore.castShadow=true;elbow.add(fore);
      const hand=new THREE.Mesh(sphere,boot);hand.scale.set(0.12,0.15,0.11);hand.position.set(0,-0.5,0);hand.castShadow=true;elbow.add(hand);
      armPivots.push({arm,elbow,side});
    }
    // Legs with knee joints.
    const legPivots=[];
    for(const side of [-1,1]){
      const hip=new THREE.Group();hip.position.set(side*0.24,1.08,0);root.add(hip);
      const thigh=new THREE.Mesh(capsule(0.17,0.42,suit));thigh.position.y=-0.28;thigh.castShadow=true;hip.add(thigh);
      const knee=new THREE.Group();knee.position.y=-0.55;hip.add(knee);
      const shin=new THREE.Mesh(capsule(0.14,0.4,armor));shin.position.y=-0.25;shin.castShadow=true;knee.add(shin);
      const foot=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.18,0.48),boot);foot.position.set(0,-0.52,-0.08);foot.castShadow=true;knee.add(foot);
      legPivots.push({hip,knee,side});
    }
    // A separate neck pivot lets every crew member look around naturally.
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 2.42, 0);
    root.add(headPivot);
    const addHead = (geo, mat, pos, scale) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...pos);
      if (scale) mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      headPivot.add(mesh);
      return mesh;
    };
    // Human head, ears, nose, eyes and individualized hair silhouette.
    addHead(new THREE.SphereGeometry(0.265,24,20),skin,[0,0,0]);
    addHead(new THREE.SphereGeometry(0.285,24,18),hair,[0,0.17,0.015],[1.02,0.64,1.0]);
    if(member.longHair){
      addHead(new THREE.CapsuleGeometry(0.09,0.48,4,10),hair,[-0.235,-0.06,0.09]);
      addHead(new THREE.CapsuleGeometry(0.09,0.48,4,10),hair,[0.235,-0.06,0.09]);
    } else {
      addHead(new THREE.SphereGeometry(0.2,16,12),hair,[0,0.25,-0.06],[1,0.42,0.8]);
    }
    const eyeMat=new THREE.MeshStandardMaterial({color:0x15191b,roughness:0.35});
    const eyeMeshes = [];
    for(const side of [-1,1]){
      eyeMeshes.push(addHead(new THREE.SphereGeometry(0.032,10,8),eyeMat,[side*0.105,0.02,-0.235]));
      addHead(new THREE.SphereGeometry(0.055,10,8),skin,[side*0.26,-0.03,0]);
    }
    addHead(new THREE.ConeGeometry(0.055,0.12,8),skin,[0,-0.05,-0.27],[0.72,1,0.8]);
    if(member.moustache){
      const moustacheMat=new THREE.MeshStandardMaterial({color:0x211817,roughness:1});
      addHead(new THREE.SphereGeometry(0.07,12,8),moustacheMat,[-0.055,-0.11,-0.255],[1.1,0.42,0.45]);
      addHead(new THREE.SphereGeometry(0.07,12,8),moustacheMat,[0.055,-0.11,-0.255],[1.1,0.42,0.45]);
      // Thick, wavy hair is the commander reference's key silhouette.
      for(let i=0;i<5;i++) addHead(new THREE.SphereGeometry(0.075,10,8),hair,[-0.16+i*0.08,0.35+Math.sin(i*1.4)*0.035,-0.015],[1,0.8,1]);
    }
    root.add(makeLabel(member.name,member.role,member.accent));
    // A world-space task bar makes each active crew assignment readable in the bridge.
    const taskTrackMaterial = new THREE.MeshStandardMaterial({ color: 0x08141c, metalness: 0.25, roughness: 0.75 });
    const taskFillMaterial = new THREE.MeshStandardMaterial({ color: member.accent, emissive: member.accent, emissiveIntensity: 1.15, metalness: 0.25, roughness: 0.35 });
    const taskTrack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.065, 0.045), taskTrackMaterial);
    taskTrack.position.set(0, 2.91, 0.015);
    taskTrack.visible = false;
    root.add(taskTrack);
    const taskFill = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.038, 0.055), taskFillMaterial);
    taskFill.position.set(-0.67, 2.91, -0.018);
    taskFill.scale.x = 0.001;
    taskFill.visible = false;
    root.add(taskFill);
    const taskBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 10),
      new THREE.MeshStandardMaterial({ color: member.accent, emissive: member.accent, emissiveIntensity: 1.1, metalness: 0.35, roughness: 0.28 })
    );
    taskBeacon.position.set(0.79, 2.91, -0.025);
    taskBeacon.visible = false;
    root.add(taskBeacon);
    const taskBeaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.012, 6, 18),
      new THREE.MeshBasicMaterial({ color: member.accent, transparent: true, opacity: 0.75 })
    );
    taskBeaconRing.position.copy(taskBeacon.position);
    taskBeaconRing.rotation.x = Math.PI / 2;
    taskBeaconRing.visible = false;
    root.add(taskBeaconRing);
    // A compact personal work console appears only while this crew member is assigned.
    const workConsole = new THREE.Group();
    workConsole.position.set(0.98, 1.88, 0.02);
    const consoleFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.42, 0.075),
      new THREE.MeshStandardMaterial({ color: 0x172630, metalness: 0.78, roughness: 0.3 })
    );
    workConsole.add(consoleFrame);
    const consoleScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.49, 0.32),
      new THREE.MeshBasicMaterial({ color: member.accent, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    consoleScreen.position.z = -0.041;
    workConsole.add(consoleScreen);
    const consoleBars = [];
    for (let i = 0; i < 3; i += 1) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.035, 0.012),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0x7cf4ff : member.accent, transparent: true, opacity: 0.9 })
      );
      bar.position.set(-0.16 + i * 0.15, -0.105, -0.052);
      workConsole.add(bar);
      consoleBars.push(bar);
    }
    workConsole.visible = false;
    root.add(workConsole);
    // Facial definition: brows, mouth and subtle cheek structure for readable 3D faces.
    const browMat = new THREE.MeshStandardMaterial({ color: member.hair, roughness: 0.92 });
    for (const side of [-1, 1]) {
      const brow = addHead(new THREE.BoxGeometry(0.085, 0.025, 0.035), browMat, [side * 0.105, 0.085, -0.245]);
      brow.rotation.z = side * -0.08;
    }
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x653f36, roughness: 0.95 });
    addHead(new THREE.BoxGeometry(0.095, 0.018, 0.018), mouthMat, [0, -0.135, -0.265]);
    // Layered collar and utility belt add depth to the spacesuit silhouette.
    add(new THREE.BoxGeometry(0.42, 0.16, 0.43), armor, [0, 2.08, 0.015]);
    add(new THREE.BoxGeometry(0.82, 0.14, 0.53), armor, [0, 1.12, 0.015]);
    for (const side of [-1, 1]) {
      const wrist = add(new THREE.BoxGeometry(0.2, 0.13, 0.22), glow, [side * 0.61, 1.27, -0.01]);
      wrist.rotation.z = side * 0.12;
    }
    // Role-specific physical equipment, modeled as ordinary 3D geometry.
    if (member.id === 'adrian') {
      const headset = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.035, 8, 24, Math.PI), armor);
      headset.position.set(0, 2.52, 0.015); headset.rotation.z = Math.PI; root.add(headset);
      add(new THREE.SphereGeometry(0.075, 12, 10), glow, [0.29, 2.38, 0.02]);
    } else if (member.id === 'elena' || member.id === 'kareem') {
      add(new THREE.BoxGeometry(0.28, 0.38, 0.055), glow, [0.34, 1.58, -0.29]);
      add(new THREE.BoxGeometry(0.2, 0.025, 0.02), armor, [0.34, 1.67, -0.325]);
    } else if (member.id === 'sarah') {
      add(new THREE.BoxGeometry(0.18, 0.32, 0.14), armor, [-0.53, 1.48, 0.04]);
      add(new THREE.BoxGeometry(0.1, 0.18, 0.08), glow, [-0.53, 1.48, -0.04]);
    } else if (member.id === 'marcus') {
      add(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10), glow, [0.55, 1.53, 0.12]);
    } else if (member.id === 'hassan') {
      add(new THREE.BoxGeometry(0.24, 0.3, 0.12), armor, [-0.36, 1.55, 0.3]);
    }
    // Shoulder insignia and chest identity marker.
    const badge=add(new THREE.BoxGeometry(0.24,0.18,0.045),glow,[0.24,1.78,-0.255]);
    badge.userData.memberId=member.id;
    root.userData={
      memberId:member.id,
      memberName:member.name,
      role:member.role,
      armPivots,
      legPivots,
      walkClock:Math.random()*6.28,
      gesturePhase: member.id.length * 0.73,
      blinkPhase: member.id.length * 1.91,
      eyeMeshes,
      torsoMesh,
      headPivot,
      taskTrack,
      taskFill,
      taskBeacon,
      taskBeaconRing,
      workConsole,
      consoleScreen,
      consoleBars
    };
    group.add(root);
  }
  return {
    group,
    setActivity(memberId, taskId = null, progress = 0) {
      if (disposed || !crew.some(member => member.id === memberId)) return false;
      if (taskId) {
        let safeTaskId;
        let numericProgress;
        try {
          safeTaskId = String(taskId);
          numericProgress = Number(progress);
        } catch {
          return false;
        }
        if (!safeTaskId.trim()) return false;
        const safeProgress = Number.isFinite(numericProgress)
          ? THREE.MathUtils.clamp(numericProgress, 0, 1)
          : 0;
        activityByCrew.set(memberId, { taskId: safeTaskId, progress: safeProgress });
      } else activityByCrew.delete(memberId);
      return true;
    },
    update(delta,elapsed){
      if (disposed) return;
      const safeDelta = Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.1) : 0;
      const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
      for(const root of group.children){
        const d=root.userData;
        const activityState = activityByCrew.get(d.memberId) ?? null;
        const activity = activityState?.taskId ?? null;
        const taskProgress = activityState?.progress ?? 0;
        d.taskTrack.visible = Boolean(activityState);
        d.taskFill.visible = Boolean(activityState);
        d.taskBeacon.visible = Boolean(activityState);
        d.taskBeaconRing.visible = Boolean(activityState);
        d.workConsole.visible = Boolean(activityState);
        if (activityState) {
          const taskProfiles = {
            survey: { hue: 0.53, rate: 1.15, spread: 0.9 },
            analyze: { hue: 0.76, rate: 1.85, spread: 1.35 },
            secure: { hue: 0.02, rate: 0.72, spread: 0.55 },
            inspect: { hue: 0.12, rate: 1.35, spread: 1.05 },
            catalog: { hue: 0.39, rate: 1.55, spread: 1.2 },
            logistics: { hue: 0.58, rate: 0.95, spread: 0.72 }
          };
          const profileKey = Object.keys(taskProfiles).find(key => activity.includes(key)) ?? 'survey';
          const profile = taskProfiles[profileKey];
          const taskPulse = 0.85 + Math.sin(safeElapsed * 3.4 + d.gesturePhase) * 0.18;
          const taskHue = profile.hue + Math.sin(safeElapsed * 0.7 + d.gesturePhase) * 0.012;
          d.consoleScreen.material.opacity = 0.48 + taskPulse * 0.2;
          d.consoleScreen.material.color.setHSL(taskHue, 0.82, 0.58);
          d.consoleBars.forEach((bar, index) => {
            const signal = 0.24 + (Math.sin(safeElapsed * (profile.rate + index * 0.31) + d.gesturePhase + index * profile.spread) + 1) * 0.34;
            bar.scale.y = signal;
            bar.scale.x = 0.72 + signal * 0.5;
            bar.material.color.setHSL(taskHue + index * 0.025, 0.88, 0.62);
            bar.material.opacity = 0.55 + signal * 0.35;
          });
          d.taskBeacon.material.emissiveIntensity = taskPulse;
          d.taskBeacon.scale.setScalar(0.88 + taskPulse * 0.12);
          d.taskBeaconRing.rotation.z += safeDelta * 0.9;
          d.taskBeaconRing.material.opacity = 0.48 + taskPulse * 0.22;
          d.taskFill.scale.x = Math.max(0.001, taskProgress);
          d.taskFill.position.x = -0.67 + 0.67 * taskProgress;
          d.taskFill.material.emissiveIntensity = 0.9 + Math.sin(safeElapsed * 3.2 + d.gesturePhase) * 0.22;
        }
        d.walkClock+=safeDelta;
        const phase=safeElapsed*0.72+d.walkClock;
        const breathe=Math.sin(safeElapsed*1.35+d.walkClock*0.08)*0.014;
        root.position.y=breathe;
        d.torsoMesh.scale.y = 1 + breathe * 0.42;
        root.rotation.z=Math.sin(phase*0.55)*0.008;
        d.headPivot.rotation.y = Math.sin(phase * 0.34 + d.gesturePhase) * 0.075 + (activity ? Math.sin(safeElapsed * 0.8 + d.gesturePhase) * 0.045 : 0);
        d.headPivot.rotation.x = Math.sin(phase * 0.27 + d.gesturePhase) * 0.028 + (activity ? -0.035 : 0);
        // Individually phased natural blinks: brief eyelid-like vertical compression.
        const blinkCycle = (safeElapsed * 0.72 + d.blinkPhase) % 4.6;
        const blink = Math.max(0, 1 - Math.abs(blinkCycle - 0.12) / 0.12);
        for (const eye of d.eyeMeshes) {
          eye.scale.y = 1 - blink * 0.88;
        }
        // Distinct subtle idle gestures keep the bridge crew from looking like static mannequins.
        const roleMotion = d.memberId === 'adrian' ? 0.075
          : d.memberId === 'elena' || d.memberId === 'kareem' ? 0.045
          : d.memberId === 'sarah' ? 0.025
          : d.memberId === 'marcus' ? 0.055
          : d.memberId === 'hassan' ? 0.035 : 0.02;
        const commandGesture = Math.pow(Math.max(0, Math.sin(safeElapsed * 0.62 + d.gesturePhase)), 10);
        const consoleGesture = Math.pow(Math.max(0, Math.sin(safeElapsed * 0.48 + d.gesturePhase)), 8);
        for(const limb of d.armPivots){
          const isRight = limb.side > 0;
          let gesture = 0;
          if(d.memberId === 'abdullah' && isRight) gesture = commandGesture * 0.48;
          else if((d.memberId === 'elena' || d.memberId === 'kareem') && isRight) gesture = consoleGesture * 0.3;
          else if(d.memberId === 'adrian' && !isRight) gesture = Math.sin(safeElapsed * 0.32 + d.gesturePhase) * 0.1;
          else if(d.memberId === 'marcus' && isRight) gesture = Math.sin(safeElapsed * 0.38 + d.gesturePhase) * 0.13;
          else if(d.memberId === 'hassan' && !isRight) gesture = Math.sin(safeElapsed * 0.42 + d.gesturePhase) * 0.12;
          else if(d.memberId === 'sarah') gesture = Math.sin(safeElapsed * 0.2 + d.gesturePhase) * 0.025;
          const taskPulse = activity ? Math.sin(safeElapsed * 2.4 + d.gesturePhase + limb.side * 0.7) : 0;
          const taskReach = activity
            ? (activity.includes('analyze') || activity.includes('catalog') || activity.includes('inspect') ? 0.22
              : activity.includes('survey') || activity.includes('secure') ? 0.14 : 0.18)
            : 0;
          const taskArm = isRight ? taskReach * (0.55 + taskPulse * 0.45) : taskReach * 0.22 * (0.5 - taskPulse * 0.5);
          limb.arm.rotation.x=Math.sin(phase+limb.side)*roleMotion*0.38-gesture-taskArm;
          limb.arm.rotation.z=limb.side*(0.025+Math.sin(phase*0.7)*0.012)+(isRight?gesture*0.42:-gesture*0.28)+(activity ? limb.side * 0.035 : 0);
          limb.elbow.rotation.x=-0.12+Math.sin(phase*0.8+limb.side)*roleMotion*0.22+gesture*0.72+(activity ? -0.12-taskPulse*0.08 : 0);
        }
        for(const limb of d.legPivots){
          limb.hip.rotation.x=Math.sin(phase*0.62+limb.side)*0.009;
          limb.knee.rotation.x=Math.max(0,Math.sin(phase*0.62+limb.side))*0.012;
        }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      activityByCrew.clear();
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
      group.clear();
    }
  };
}