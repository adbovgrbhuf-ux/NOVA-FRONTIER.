import * as THREE from 'three';
import { loadRealModel, fitModelToSize } from './realAssetLoader.js';

const TERRAIN_ROUGHNESS = {
  'kepler-outpost': 0.07,
  'vesper-9': 0.2,
  nacre: 0.045,
  orison: 0.15
};


function finiteNumber(value, fallback = 0) {
  try {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  } catch {
    return fallback;
  }
}

function sampleTerrain(x, z, roughness) {
  const broad = Math.sin(x * 0.075 + z * 0.035) * Math.cos(z * 0.06);
  const fine = Math.sin(x * 0.21 - z * 0.16) * 0.32;
  return (broad + fine) * roughness;
}


export function createRoverExtractionEffect(scene, position, kind = 'alloy') {
  const palette = {
    alloy: { color: 0x9bd5e8, emissive: 0x347f9b },
    crystal: { color: 0x8bfff0, emissive: 0x25b9a7 },
    artifact: { color: 0xffd98a, emissive: 0xb87522 }
  };
  const tone = palette[kind] ?? palette.alloy;
  const group = new THREE.Group();
  group.position.set(position.x, 0.12, position.z);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: tone.color, transparent: true, opacity: 0.85 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 48), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: tone.color, emissive: tone.emissive, emissiveIntensity: 2.2,
    metalness: 0.25, roughness: 0.25, transparent: true, opacity: 0.95
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMaterial);
  core.position.y = 0.65;
  group.add(core);
  const fragments = [];
  for (let index = 0; index < 9; index += 1) {
    const fragment = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + (index % 3) * 0.035, 0), coreMaterial);
    const angle = (index / 9) * Math.PI * 2;
    fragment.position.set(Math.cos(angle) * 0.55, 0.25 + (index % 3) * 0.16, Math.sin(angle) * 0.55);
    fragment.userData.velocity = new THREE.Vector3(Math.cos(angle) * (0.45 + (index % 2) * 0.2), 0.7 + (index % 3) * 0.15, Math.sin(angle) * (0.45 + (index % 2) * 0.2));
    group.add(fragment);
    fragments.push(fragment);
  }
  scene.add(group);
  let elapsed = 0;
  let disposed = false;
  return {
    update(delta) {
      if (disposed) return false;
      const dt = THREE.MathUtils.clamp(finiteNumber(delta), 0, 0.1);
      elapsed += dt;
      const progress = Math.min(elapsed / 1.65, 1);
      const pulse = 1 + progress * 3.2;
      ring.scale.setScalar(pulse);
      ringMaterial.opacity = 0.85 * (1 - progress);
      core.rotation.y += dt * 2.8;
      core.position.y = 0.65 + Math.sin(elapsed * 8) * 0.12;
      coreMaterial.opacity = 0.95 * (1 - progress);
      fragments.forEach(fragment => {
        fragment.position.addScaledVector(fragment.userData.velocity, dt);
        fragment.userData.velocity.y -= dt * 1.1;
        fragment.scale.setScalar(Math.max(0.02, 1 - progress));
      });
      return elapsed < 1.7;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      ring.geometry.dispose();
      ringMaterial.dispose();
      core.geometry.dispose();
      coreMaterial.dispose();
      fragments.forEach(fragment => fragment.geometry.dispose());
    }
  };
}

export function createSurveyRover(scene) {
  const rover = new THREE.Group();
  rover.name = 'NOVA Survey Rover';

  const body = new THREE.Group();
  rover.add(body);

  const hull = new THREE.MeshStandardMaterial({ color: 0x536775, metalness: 0.78, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101a22, metalness: 0.45, roughness: 0.62 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x55dff5, emissive: 0x168ba6, emissiveIntensity: 1.5 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, .85, 5.2), hull);
  chassis.position.y = 1.25;
  body.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.1, 2.15), dark);
  cabin.position.set(0, 2.15, -.35);
  body.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.8, .72, .08), glow);
  windshield.position.set(0, 2.2, .75);
  body.add(windshield);

  // External protective frame and wheel guards, kept on the rover root so
  // these details remain visible when the bundled NASA model is loaded.
  const armorMaterial = new THREE.MeshStandardMaterial({
    color: 0x344b58, metalness: 0.82, roughness: 0.34
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0xa9c0ca, metalness: 0.9, roughness: 0.24
  });
  const bumperFront = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.34, 0.32), armorMaterial);
  bumperFront.position.set(0, 0.94, 2.72);
  bumperFront.castShadow = true;
  rover.add(bumperFront);
  const bumperRear = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.34, 0.32), armorMaterial);
  bumperRear.position.set(0, 0.94, -2.72);
  bumperRear.castShadow = true;
  rover.add(bumperRear);
  for (const side of [-1, 1]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 4.75), edgeMaterial);
    sideRail.position.set(side * 2.05, 1.45, 0);
    sideRail.castShadow = true;
    rover.add(sideRail);
    for (const z of [-1.85, 0, 1.85]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 1.25), armorMaterial);
      guard.position.set(side * 1.95, 1.67, z);
      guard.rotation.x = z * 0.025;
      guard.castShadow = true;
      rover.add(guard);
      const guardRidge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.08), edgeMaterial);
      guardRidge.position.set(side * 2.08, 1.77, z);
      rover.add(guardRidge);
    }
    const serviceHandle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 16, Math.PI), edgeMaterial);
    serviceHandle.position.set(side * 1.92, 1.92, -0.75);
    serviceHandle.rotation.z = Math.PI / 2;
    rover.add(serviceHandle);
  }
  // Four compact corner marker lights improve the rover's silhouette.
  const cornerMarkers = [];
  for (const x of [-1.82, 1.82]) {
    for (const z of [-2.72, 2.72]) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.13, 0.1),
        new THREE.MeshStandardMaterial({
          color: 0x75dff3, emissive: 0x1b8197,
          emissiveIntensity: 1.15, metalness: 0.35, roughness: 0.25
        })
      );
      marker.position.set(x, 1.16, z);
      rover.add(marker);
      cornerMarkers.push(marker);
    }
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 1.8, 8), hull);
  mast.position.set(0, 3.15, -1.7);
  body.add(mast);

  // Deployable-style solar wings and a high-gain communications dish.
  // They are fixed in the current prototype; later mission logic can animate hinges.
  const solarFrameMaterial = new THREE.MeshStandardMaterial({
    color: 0x718895, metalness: 0.82, roughness: 0.3
  });
  const solarCellMaterial = new THREE.MeshStandardMaterial({
    color: 0x123b61, metalness: 0.48, roughness: 0.26,
    emissive: 0x071a30, emissiveIntensity: 0.35
  });
  const solarWings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 1.72, 2.42, -0.1);
    wing.rotation.z = side * -0.035;
    rover.add(wing);
    solarWings.push(wing);
    const panelBase = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.075, 2.25), solarFrameMaterial);
    panelBase.position.x = side * 0.88;
    panelBase.castShadow = true;
    wing.add(panelBase);
    const panelSurface = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.035, 2.14), solarCellMaterial);
    panelSurface.position.set(side * 0.88, 0.055, 0);
    wing.add(panelSurface);
    for (let row = 0; row < 6; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.31, 0.012, 0.31),
          solarCellMaterial
        );
        cell.position.set(
          side * 0.88 + (column - 1.5) * 0.345,
          0.08,
          (row - 2.5) * 0.345
        );
        wing.add(cell);
      }
    }
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.48, 12), edgeMaterial);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(side * 0.18, 0, 0);
    wing.add(hinge);
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), solarFrameMaterial);
    support.position.set(side * 0.48, -0.25, 0);
    wing.add(support);
  }

  const dishMount = new THREE.Group();
  dishMount.position.set(0.72, 3.28, -1.78);
  rover.add(dishMount);
  const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.58, 10), edgeMaterial);
  dishStem.position.y = 0.29;
  dishMount.add(dishStem);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({
      color: 0xb8c8ce, metalness: 0.88, roughness: 0.22,
      side: THREE.DoubleSide
    })
  );
  dish.rotation.x = Math.PI;
  dish.position.y = 0.62;
  dishMount.add(dish);
  const dishFeed = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 10, 8),
    glow
  );
  dishFeed.position.set(0, 1.02, 0.12);
  dishMount.add(dishFeed);
  const dishBeacon = new THREE.PointLight(0x69e6ff, 0.45, 5);
  dishBeacon.position.copy(dishFeed.position);
  dishMount.add(dishBeacon);

  // Compact field-science package: spectrometer housing and sealed sample canisters.
  const sciencePackage = new THREE.Group();
  sciencePackage.name = 'NOVA field science instrument package';
  sciencePackage.position.set(-1.32, 2.48, -1.35);
  rover.add(sciencePackage);
  const instrumentCase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 0.82), armorMaterial);
  instrumentCase.castShadow = true;
  sciencePackage.add(instrumentCase);
  const instrumentTop = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.68), edgeMaterial);
  instrumentTop.position.y = 0.32;
  sciencePackage.add(instrumentTop);
  const spectrometer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), dark);
  spectrometer.position.set(0, 0.02, 0.47);
  sciencePackage.add(spectrometer);
  const spectrometerLens = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), glow);
  spectrometerLens.position.set(0, 0.02, 0.54);
  sciencePackage.add(spectrometerLens);
  const canisterMaterials = [0x6bc6d8, 0x9fe4bd, 0xd8b7ff].map(color => new THREE.MeshStandardMaterial({
    color, metalness: 0.55, roughness: 0.24, transparent: true, opacity: 0.78,
    emissive: color, emissiveIntensity: 0.18
  }));
  const canisterLights = [];
  const canisterMaterialsLive = [];
  const canisterRecovered = [false, false, false];
  for (let index = 0; index < 3; index += 1) {
    const canister = new THREE.Group();
    canister.position.set((index - 1) * 0.28, 0.48, -0.04);
    sciencePackage.add(canister);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.48, 12), canisterMaterials[index]);
    tube.castShadow = true;
    canister.add(tube);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.075, 12), edgeMaterial);
    cap.position.y = 0.27;
    canister.add(cap);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 16), glow);
    baseRing.position.y = -0.23;
    canister.add(baseRing);
    const status = new THREE.PointLight([0x62eaff, 0x7dffbd, 0xcaa1ff][index], 0.28, 1.8);
    status.position.set(0, 0.02, 0.12);
    canister.add(status);
    canisterLights.push(status);
    canisterMaterialsLive.push(canisterMaterials[index]);
  }

  const lamp = new THREE.PointLight(0x66e6ff, 2.2, 24);
  lamp.position.set(0, 2.3, 2.8);
  body.add(lamp);

  const headlamps = [];
  const headlampHousings = [];
  const headlampLensMaterial = new THREE.MeshStandardMaterial({ color: 0x8bdfff, emissive: 0x246b85, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.22 });
  for (const x of [-1.15, 1.15]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.18, 12), dark);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(x, 1.8, 2.5);
    rover.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), headlampLensMaterial);
    lens.position.set(x, 1.8, 2.6);
    rover.add(lens);
    headlampHousings.push(lens);
    const headlamp = new THREE.SpotLight(0x9beeff, 0, 34, Math.PI / 5, 0.45, 1.4);
    headlamp.position.set(x, 1.8, 2.45);
    headlamp.target.position.set(x, 0.8, 15);
    // Keep lighting outside the procedural body so it remains active with the bundled NASA rover model.
    rover.add(headlamp, headlamp.target);
    headlamps.push(headlamp);
  }
  const turnSignals = [];
  const turnSignalMaterial = new THREE.MeshStandardMaterial({ color: 0xffa33b, emissive: 0x9a3d08, emissiveIntensity: 0.35, metalness: 0.35, roughness: 0.28 });
  for (const x of [-1.52, 1.52]) {
    for (const z of [2.67, -2.67]) {
      const signal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), turnSignalMaterial.clone());
      signal.position.set(x, 1.55, z);
      rover.add(signal);
      const signalLight = new THREE.PointLight(0xffa33b, 0, 4.5, 2);
      signalLight.position.set(x, 1.55, z + Math.sign(z) * 0.12);
      rover.add(signalLight);
      turnSignals.push({ mesh: signal, light: signalLight, side: Math.sign(x) });
    }
  }
  let steeringInput = 0;
  let signalElapsed = 0;

  const brakeLamps = [];
  for (const x of [-1.05, 1.05]) {
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.2, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x641515, emissive: 0x210000, emissiveIntensity: 0.5 })
    );
    lens.position.set(x, 1.35, -2.63);
    body.add(lens);
    const brakeLamp = new THREE.PointLight(0xff3428, 0, 5);
    brakeLamp.position.set(x, 1.35, -2.85);
    body.add(brakeLamp);
    brakeLamps.push({ lens, light: brakeLamp });
  }

  // Reverse lamps are mounted on the rover root so they remain visible with the NASA model.
  const reverseLamps = [];
  for (const x of [-0.62, 0.62]) {
    const lensMaterial = new THREE.MeshStandardMaterial({
      color: 0xdcefff, emissive: 0x203b55, emissiveIntensity: 0.25,
      metalness: 0.35, roughness: 0.24
    });
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.07), lensMaterial);
    lens.position.set(x, 1.52, -2.72);
    rover.add(lens);
    const light = new THREE.PointLight(0xd7efff, 0, 4);
    light.position.set(x, 1.48, -2.86);
    rover.add(light);
    reverseLamps.push({ lens, light });
  }

  // Compact articulated extraction arm mounted on the rover's starboard rear quarter.
  const armRoot = new THREE.Group();
  armRoot.position.set(1.55, 1.95, -1.55);
  body.add(armRoot);

  const armJointMaterial = new THREE.MeshStandardMaterial({ color: 0x263c49, metalness: 0.86, roughness: 0.24 });
  const armAccentMaterial = new THREE.MeshStandardMaterial({ color: 0x9ad9e5, emissive: 0x164b5b, emissiveIntensity: 0.75, metalness: 0.7, roughness: 0.28 });
  const shoulderHousing = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), armJointMaterial);
  armRoot.add(shoulderHousing);

  const shoulder = new THREE.Group();
  armRoot.add(shoulder);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.55, 0.34), hull);
  boom.position.y = -0.77;
  shoulder.add(boom);
  const boomHydraulic = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.05, 8), armAccentMaterial);
  boomHydraulic.position.set(0.23, -0.78, 0.12);
  shoulder.add(boomHydraulic);

  const elbow = new THREE.Group();
  elbow.position.y = -1.55;
  shoulder.add(elbow);
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), armJointMaterial);
  elbow.add(elbowJoint);
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.12, 0.28), hull);
  forearm.position.y = -0.56;
  elbow.add(forearm);
  const drillHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.46, 10), armJointMaterial);
  drillHousing.position.y = -1.15;
  elbow.add(drillHousing);
  const drillBit = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.58, 8), armAccentMaterial);
  drillBit.rotation.x = Math.PI;
  drillBit.position.y = -1.64;
  elbow.add(drillBit);
  const drillTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow);
  drillTip.position.y = -1.91;
  elbow.add(drillTip);

  const armIndicator = new THREE.PointLight(0x72e9ff, 0, 5);
  armIndicator.position.set(0, -1.6, 0.18);
  elbow.add(armIndicator);
  const armState = { active: false, elapsed: 0, duration: 3.2 };
  const stowedShoulder = -0.9;
  const stowedElbow = 1.7;
  const deployedShoulder = 0.9;
  const deployedElbow = -0.55;
  shoulder.rotation.z = stowedShoulder;
  elbow.rotation.z = stowedElbow;

  // Independent rotating survey mast remains visible with either rover model.
  const sensorMast = new THREE.Group();
  sensorMast.position.set(0, 3.05, -1.75);
  rover.add(sensorMast);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.85, 10), hull);
  mastPole.position.y = 0.42;
  sensorMast.add(mastPole);
  const sensorHead = new THREE.Group();
  sensorHead.position.y = 0.86;
  sensorMast.add(sensorHead);
  const sensorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.5), dark);
  sensorHead.add(sensorHousing);
  const sensorLensMaterial = new THREE.MeshStandardMaterial({ color: 0x72eaff, emissive: 0x1d9fbd, emissiveIntensity: 1.3, metalness: 0.45, roughness: 0.2 });
  for (const x of [-0.22, 0.22]) {
    const optic = new THREE.Mesh(new THREE.CircleGeometry(0.115, 16), sensorLensMaterial);
    optic.position.set(x, 0.02, 0.256);
    sensorHead.add(optic);
  }
  const sensorBeacon = new THREE.PointLight(0x56dcff, 0.7, 6);
  sensorBeacon.position.set(0, 0.3, 0);
  sensorHead.add(sensorBeacon);

  // Twin animated radar scan hoops make the rover's survey system readable in-world.
  const scanHoops = [];
  for (let index = 0; index < 2; index += 1) {
    const material = new THREE.MeshBasicMaterial({
      color: index === 0 ? 0x65eaff : 0x9beeff,
      transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42 + index * 0.16, 0.012, 6, 48), material);
    hoop.position.y = 0.24 + index * 0.04;
    hoop.rotation.x = Math.PI / 2;
    sensorHead.add(hoop);
    scanHoops.push({ mesh: hoop, material, phase: index * Math.PI });
  }
  const scanSweepMaterial = new THREE.MeshBasicMaterial({
    color: 0x48dff8, transparent: true, opacity: 0,
    depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const scanSweep = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 1.65, 24, 1, true),
    scanSweepMaterial
  );
  scanSweep.position.set(0, -0.72, 0);
  scanSweep.rotation.x = Math.PI;
  sensorHead.add(scanSweep);

  const wheels = [];
  const wheelAnchors = [];
  const tireMaterial = new THREE.MeshStandardMaterial({
    color: 0x11191f, roughness: 0.98, metalness: 0.04
  });
  const treadMaterial = new THREE.MeshStandardMaterial({
    color: 0x26343d, roughness: 0.94, metalness: 0.08
  });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b9da7, roughness: 0.34, metalness: 0.82
  });
  const hubMaterial = new THREE.MeshStandardMaterial({
    color: 0x354b58, roughness: 0.38, metalness: 0.76
  });
  for (const x of [-1.95, 1.95]) {
    for (const z of [-1.85, 0, 1.85]) {
      const steeringPivot = new THREE.Group();
      steeringPivot.position.set(x, 0, z);
      rover.add(steeringPivot);

      // Six detailed wheel assemblies: rubber tire, raised traction blocks,
      // metallic side rings and a recessed central hub.
      const wheel = new THREE.Group();
      wheel.name = 'Six-wheel rover traction assembly';
      wheel.position.set(0, 0.78, 0);
      steeringPivot.add(wheel);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.46, 28, 1), tireMaterial);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      tire.receiveShadow = true;
      wheel.add(tire);

      for (let treadIndex = 0; treadIndex < 22; treadIndex += 1) {
        const angle = (treadIndex / 22) * Math.PI * 2;
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(0.49, 0.13, 0.2),
          treadMaterial
        );
        tread.position.set(0, Math.cos(angle) * 0.715, Math.sin(angle) * 0.715);
        tread.rotation.x = angle;
        tread.castShadow = true;
        tread.receiveShadow = true;
        wheel.add(tread);
      }

      for (const side of [-1, 1]) {
        const sideRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.49, 0.045, 8, 28),
          rimMaterial
        );
        sideRing.rotation.y = Math.PI / 2;
        sideRing.position.x = side * 0.235;
        sideRing.castShadow = true;
        wheel.add(sideRing);

        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.29, 0.29, 0.075, 16),
          hubMaterial
        );
        hub.rotation.z = Math.PI / 2;
        hub.position.x = side * 0.245;
        hub.castShadow = true;
        wheel.add(hub);

        const hubCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.085, 12),
          glow
        );
        hubCap.rotation.z = Math.PI / 2;
        hubCap.position.x = side * 0.29;
        wheel.add(hubCap);
      }

      wheels.push(wheel);
      wheelAnchors.push({ x, z, wheel, steeringPivot });
    }
  }

  // Rocker-bogie inspired suspension: visible links and dampers for all six wheels.
  const suspensionLinks = [];
  const suspensionMetal = new THREE.MeshStandardMaterial({
    color: 0x607987, metalness: 0.86, roughness: 0.28
  });
  const damperMetal = new THREE.MeshStandardMaterial({
    color: 0xb8c9cf, metalness: 0.92, roughness: 0.2
  });
  const jointMetal = new THREE.MeshStandardMaterial({
    color: 0x263b46, metalness: 0.78, roughness: 0.32
  });
  function makeSuspensionLink(start, end, radius, material) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rover.add(mesh);
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.65, 10, 8), jointMetal);
    joint.position.copy(a);
    rover.add(joint);
    const endJoint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.65, 10, 8), jointMetal);
    endJoint.position.copy(b);
    rover.add(endJoint);
    suspensionLinks.push({ mesh, start: a, end: b, startJoint: joint, endJoint });
    return mesh;
  }
  wheelAnchors.forEach(({ x, z }) => {
    const wheelPoint = [x, 0.78, z];
    const chassisPoint = [x * 0.72, 1.22, z * 0.72];
    const rockerPoint = [x * 0.9, 0.98, z * 0.86];
    makeSuspensionLink(chassisPoint, rockerPoint, 0.105, suspensionMetal);
    makeSuspensionLink(rockerPoint, wheelPoint, 0.085, suspensionMetal);
    makeSuspensionLink([x * 0.58, 1.52, z * 0.66], wheelPoint, 0.052, damperMetal);
  });

  // Reuse scratch vectors for all six wheel assemblies on every physics update.
  const suspensionAdjustedEnd = new THREE.Vector3();
  const suspensionDirection = new THREE.Vector3();
  const suspensionUp = new THREE.Vector3(0, 1, 0);
  function updateSuspensionLink(link, wheelOffset = 0) {
    const start = link.start;
    const end = link.end;
    const adjustedEnd = suspensionAdjustedEnd.set(end.x, end.y + wheelOffset, end.z);
    const direction = suspensionDirection.subVectors(adjustedEnd, start);
    link.mesh.position.copy(start).add(adjustedEnd).multiplyScalar(0.5);
    link.mesh.scale.y = direction.length();
    link.mesh.quaternion.setFromUnitVectors(suspensionUp, direction.normalize());
    link.startJoint.position.copy(start);
    link.endJoint.position.copy(adjustedEnd);
  }

  // Lightweight terrain dust trail: pooled particles, no per-frame allocations.
  const dustCount = 36;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustLives = new Float32Array(dustCount);
  const dustVelocities = Array.from({ length: dustCount }, () => new THREE.Vector3());
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMaterial = new THREE.PointsMaterial({ color: 0xb8a58a, size: 0.42, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true });
  const dustTrail = new THREE.Points(dustGeometry, dustMaterial);
  dustTrail.name = 'NOVA rover terrain dust trail';
  dustTrail.frustumCulled = false;
  rover.add(dustTrail);
  let dustSpawnAccumulator = 0;
  let dustCursor = 0;
  // Allocate more dust births to tires that are actually slipping, while
  // retaining a small baseline trail from every wheel.
  const dustWheelEmissionWeights = new Float32Array(6);
  let suspensionHeight = 0;
  let suspensionInitialized = false;
  const wheelSuspensionOffsets = new Float32Array(6);
  const wheelSuspensionVelocities = new Float32Array(6);
  const terrainHeightSamples = new Float32Array(6);
  const wheelTargetOffsets = new Float32Array(6);
  const previousWheelTargets = new Float32Array(6);
  const antiRollForces = new Float32Array(6);
  let wheelTargetsInitialized = false;
  // Dynamic longitudinal load transfer: acceleration loads the rear axle,
  // while service braking shifts load toward the front axle.
  const wheelDynamicLoadTransfer = new Float32Array(6);
  // Retain each tire's instantaneous slip so dust and traction effects can
  // respond to the wheel that is actually spinning, not a rover-wide average.
  const wheelSlipByWheel = new Float32Array(6);
  let chassisPitch = 0;
  let chassisRoll = 0;
  const dustProfiles = {
    'kepler-outpost': { color: 0xb8a58a, size: 0.42, opacity: 0.42, rate: 1.9, lift: 0.8, drift: 1.5, settle: 1.15, lifetime: 1.05, threshold: 1.1 },
    'vesper-9': { color: 0x9b7665, size: 0.5, opacity: 0.48, rate: 2.15, lift: 0.95, drift: 1.8, settle: 0.72, lifetime: 1.2, threshold: 0.9 },
    nacre: { color: 0x9fc5cf, size: 0.28, opacity: 0.24, rate: 1.15, lift: 0.34, drift: 0.65, settle: 0.22, lifetime: 0.72, threshold: 1.7 },
    orison: { color: 0xdcebf1, size: 0.36, opacity: 0.38, rate: 1.65, lift: 1.15, drift: 1.1, settle: 0.42, lifetime: 1.35, threshold: 0.8 }
  };

  rover.position.set(0, 0, -8);
  rover.visible = false;
  scene.add(rover);

  let realRoverModel = null;
  loadRealModel('/assets/models/mars-rover-opportunity.glb').then(model => {
    fitModelToSize(model, 5.4);
    model.name = 'Mars Exploration Rover Opportunity - detailed 3D asset';
    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    const armPosition = armRoot.position.clone();
    body.remove(armRoot);
    rover.add(armRoot);
    armRoot.position.copy(armPosition);
    body.visible = false;
    wheelAnchors.forEach(({ steeringPivot }) => { steeringPivot.visible = false; });
    rover.add(model);
    realRoverModel = model;
    rover.userData.realRoverLoaded = true;
  }).catch(error => {
    console.warn('Bundled NASA rover unavailable; keeping the procedural rover.', error);
  });

  return {
    group: rover,
    wheels,
    setDeployed(value) {
      rover.visible = Boolean(value);
    },
    setPose(position, yaw) {
      rover.position.copy(position);
      rover.rotation.y = yaw;
    },
    roll(travelDistance, throttle = 0, surfaceTraction = 1, delta = 1 / 60, steeringAngle = 0, braking = false, forwardGrade = 0) {
      // Wheel radius is 0.72m; convert signed ground travel into wheel rotation.
      const curvature = Math.tan(THREE.MathUtils.clamp(steeringAngle, -0.6, 0.6)) / 3.7;
      // Outer wheels travel farther than inner wheels during a turn.
      // This approximates a six-wheel differential without changing vehicle translation.
      const driveTorque = THREE.MathUtils.clamp(throttle, -1, 1) * Math.max(0, delta) * 3.2;
      const driveLoadTransfer = braking ? 0.075 : -THREE.MathUtils.clamp(throttle, -1, 1) * 0.045;
      // Uphill gravity shifts static support toward the rear axle; downhill
      // grades shift it forward. Feed that load into each wheel's suspension
      // so contact support and per-wheel grip respond to the actual slope.
      const gradeLoadTransfer = -THREE.MathUtils.clamp(forwardGrade, -0.65, 0.65) * 0.09;
      const roverSpeed = Math.abs(travelDistance) / Math.max(delta, 0.001);
      // Positive steering rotates the rover toward local -X; the outside
      // tires therefore sit on local +X and must receive the additional load.
      const corneringLoadTransfer = Math.sign(steeringInput)
        * THREE.MathUtils.clamp(roverSpeed / 8, 0, 1)
        * THREE.MathUtils.clamp(Math.abs(steeringInput) * 0.12, 0, 0.075);
      // The smoothing coefficient is shared by all six tires; calculate it
      // once per physics step so every wheel receives an identical response.
      const loadResponse = 1 - Math.exp(-Math.max(0, delta) * 7.5);
      wheelAnchors.forEach(({ x, z, wheel }, index) => {
        // Braking/drive shifts load between axles; cornering shifts it
        // toward the outside wheels in proportion to speed and steering.
        const combinedAxleTransfer = driveLoadTransfer + gradeLoadTransfer;
        const axleLoadTransfer = z < 0 ? combinedAxleTransfer : -combinedAxleTransfer;
        const lateralLoadTransfer = Math.sign(x) * corneringLoadTransfer;
        const targetLoadTransfer = axleLoadTransfer + lateralLoadTransfer;
        // Smooth load migration through the suspension instead of applying
        // an instantaneous grip change when throttle, brakes or steering move.
        wheelDynamicLoadTransfer[index] = THREE.MathUtils.lerp(
          wheelDynamicLoadTransfer[index],
          targetLoadTransfer,
          loadResponse
        );
        // A wheel near full droop cannot transmit the same drive or brake load
        // as a wheel planted on the terrain, even if its spring still carries force.
        const wheelSupport = THREE.MathUtils.clamp(
          (wheelSuspensionOffsets[index] + 0.24) / 0.48,
          0.05, 1
        );
        const suspensionLoad = THREE.MathUtils.clamp(
          0.5 + wheelSuspensionOffsets[index] / 0.72 + wheelDynamicLoadTransfer[index],
          0.08, 1
        ) * wheelSupport;
        // Fast suspension rebound means the wheel is extending away from
        // the chassis and can briefly lose vertical load after a sharp crest.
        // Compression is not treated as a hop because it usually comes from
        // the tire meeting the obstacle and should not automatically cut grip.
        const suspensionHop = THREE.MathUtils.clamp(
          Math.max(0, -wheelSuspensionVelocities[index]) / 3.8, 0, 0.24
        );
        // Each wheel receives its own usable grip from support, dynamic load
        // and transient tire unloading while crossing a sharp obstacle.
        const wheelGrip = THREE.MathUtils.clamp(
          surfaceTraction * (0.62 + wheelSupport * 0.38)
            * (0.72 + suspensionLoad * 0.28) * (1 - suspensionHop),
          0.08, 1
        );
        // A lightly loaded wheel with weak contact spins up more readily than
        // a planted wheel, even when both share the same planetary surface.
        const driveSlip = driveTorque * (1 - wheelGrip)
          * (1.35 - suspensionLoad * 0.55)
          * (1.18 - wheelSupport * 0.42) * 1.35;
        // Reduced contact support makes the individual wheel more prone to
        // locking under braking, while grounded, loaded wheels keep rolling.
        const brakeLock = braking
          ? THREE.MathUtils.clamp(((1 - wheelGrip) * 0.58 + 0.08)
            * (1.2 - suspensionLoad * 0.35) * (1.15 - wheelSupport * 0.3), 0.06, 0.78)
          : 0;
        // Track braking skid per tire as well as powered wheelspin so dust
        // responds to the wheel that is actually losing traction.
        const brakingSlip = brakeLock * THREE.MathUtils.clamp(roverSpeed / 8, 0, 1) * 0.22;
        // Tight turns create lateral tire scrub, especially at speed and when
        // a wheel has limited support. Feed this into the same tire-slip
        // signal so dust follows actual cornering load as well as wheelspin.
        const corneringSlip = THREE.MathUtils.clamp(
          Math.abs(curvature) * roverSpeed * 0.035
            * (1.15 - wheelSupport * 0.35),
          0, 0.28
        );
        const hopSlip = suspensionHop * THREE.MathUtils.clamp(roverSpeed / 5, 0, 1) * 0.3;
        const targetWheelSlip = THREE.MathUtils.clamp(
          Math.abs(driveSlip) + brakingSlip + corneringSlip + hopSlip, 0, 1
        );
        // Let visible tire slip settle over a short interval instead of
        // snapping the dust response off the instant throttle/braking changes.
        const slipResponse = 1 - Math.exp(-Math.max(0, delta) * 9);
        wheelSlipByWheel[index] = THREE.MathUtils.lerp(
          wheelSlipByWheel[index], targetWheelSlip, slipResponse
        );
        // The outer tire follows the longer arc: with positive steering,
        // the rover turns toward local -X and the +X tires travel farther.
        // Multiplying x by signed curvature keeps this correct in both directions.
        const sidePathFactor = THREE.MathUtils.clamp(1 + x * curvature, 0.62, 1.38);
        const axleScrub = Math.abs(z) > 1 ? Math.abs(curvature) * 0.035 : 0;
        // Lateral scrub slightly reduces the tire's effective rolling distance.
        // Keep the effect per wheel so unsupported tires scrub more visibly
        // than tires carrying stable contact through the same turn.
        const wheelScrub = THREE.MathUtils.clamp(
          Math.abs(curvature) * roverSpeed * 0.018
            * (1.12 - wheelSupport * 0.32),
          0, 0.22
        );
        const angularTravel = -travelDistance
          * (sidePathFactor - axleScrub)
          * (1 - brakeLock) * (1 - wheelScrub) / 0.72;
        wheel.rotation.x += angularTravel + driveSlip;
      });
    },
    setSteering(angle) {
      steeringInput = THREE.MathUtils.clamp(angle, -0.6, 0.6);
      // Six-wheel all-wheel steering with Ackermann correction across each axle.
      // Front axle leads, rear axle counter-steers gently, and the center axle stays straight.
      const wheelbase = 3.7;
      const halfTrack = 1.95;
      for (const anchor of wheelAnchors) {
        const axleAngle = anchor.z < 0
          ? steeringInput
          : anchor.z > 0 ? -steeringInput * 0.32 : 0;
        if (Math.abs(axleAngle) < 0.0001) {
          anchor.steeringPivot.rotation.y = 0;
          continue;
        }
        const tangent = Math.tan(axleAngle);
        // Inner and outer wheels follow different radii to reduce tire scrub in turns.
        const correctedAngle = Math.atan2(
          wheelbase * tangent,
          wheelbase - anchor.x / halfTrack * halfTrack * tangent
        );
        anchor.steeringPivot.rotation.y = correctedAngle;
      }
    },
    triggerExtraction() {
      if (armState.active) return false;
      armState.active = true;
      armState.elapsed = 0;
      armIndicator.intensity = 2.1;
      return true;
    },
    updateExtractionArm(delta) {
      const dt = THREE.MathUtils.clamp(finiteNumber(delta), 0, 0.1);
      if (!armState.active) {
        drillBit.rotation.y += dt * 0.15;
        return false;
      }
      armState.elapsed += dt;
      const progress = Math.min(armState.elapsed / armState.duration, 1);
      const deploy = progress < 0.28 ? progress / 0.28
        : progress < 0.72 ? 1
        : 1 - (progress - 0.72) / 0.28;
      const eased = deploy * deploy * (3 - 2 * deploy);
      shoulder.rotation.z = THREE.MathUtils.lerp(stowedShoulder, deployedShoulder, eased);
      elbow.rotation.z = THREE.MathUtils.lerp(stowedElbow, deployedElbow, eased);
      const drilling = progress >= 0.28 && progress <= 0.72;
      drillBit.rotation.y += dt * (drilling ? 24 : 3);
      armIndicator.intensity = drilling ? 2.8 : 0.8 + eased;
      if (progress >= 1) {
        armState.active = false;
        shoulder.rotation.z = stowedShoulder;
        elbow.rotation.z = stowedElbow;
        armIndicator.intensity = 0;
        return false;
      }
      return true;
    },
    applyCollisionImpact(normalX, normalZ, impactSpeed) {
      // Transfer a real obstacle impact into the six-wheel suspension.
      // The contact-side wheels absorb more of the shock than the far side.
      const strength = THREE.MathUtils.clamp(Math.max(0, impactSpeed) * 0.075, 0, 1.35);
      if (strength < 0.04) return;
      const cosYaw = Math.cos(rover.rotation.y);
      const sinYaw = Math.sin(rover.rotation.y);
      const localX = normalX * cosYaw - normalZ * sinYaw;
      const localZ = normalX * sinYaw + normalZ * cosYaw;
      // Find the wheel pair nearest the obstacle-facing edge. The contact
      // band makes a localized strike load nearby tires first, then lets the
      // chassis distribute the remaining shock through the opposite axle.
      let leadingProjection = -Infinity;
      for (let index = 0; index < wheelAnchors.length; index += 1) {
        const anchor = wheelAnchors[index];
        leadingProjection = Math.max(
          leadingProjection, anchor.x * localX + anchor.z * localZ
        );
      }
      wheelAnchors.forEach(({ x, z }, index) => {
        const projection = x * localX + z * localZ;
        const sideWeight = THREE.MathUtils.clamp(
          0.5 + projection / 5.2, 0.12, 1
        );
        const contactFalloff = THREE.MathUtils.clamp(
          1 - (leadingProjection - projection) / 3.7, 0, 1
        );
        // Smoothstep avoids a hard change in shock share between adjacent
        // wheel positions while keeping the leading contact pair dominant.
        const contactBand = 0.1
          + contactFalloff * contactFalloff * (3 - 2 * contactFalloff) * 0.9;
        // Grounded, loaded tires absorb more of a localized obstacle strike.
        // A drooped or lightly loaded tire receives a smaller share.
        const contactSupport = THREE.MathUtils.clamp(
          (wheelSuspensionOffsets[index] + 0.24) / 0.48, 0.05, 1
        );
        const dynamicLoadFactor = THREE.MathUtils.clamp(
          0.85 + wheelDynamicLoadTransfer[index] * 1.8, 0.7, 1.15
        );
        const impactTransfer = (0.35 + contactSupport * 0.65)
          * dynamicLoadFactor * (0.3 + contactBand * 0.7);
        wheelSuspensionVelocities[index] +=
          strength * sideWeight * impactTransfer * 1.8;
      });
      chassisPitch = THREE.MathUtils.clamp(chassisPitch + localZ * strength * 0.035, -0.2, 0.2);
      chassisRoll = THREE.MathUtils.clamp(chassisRoll - localX * strength * 0.03, -0.18, 0.18);
    },
    setDriveEffects(active, braking, reversing = false) {
      if (!active) steeringInput = 0;
      headlamps.forEach(light => { light.intensity = active ? 3.4 : 0; });
      headlampHousings.forEach(lens => { lens.material.emissiveIntensity = active ? 2.1 : 0.45; });
      brakeLamps.forEach(({ lens, light }) => {
        light.intensity = active && braking ? 2.4 : 0;
        lens.material.emissiveIntensity = active && braking ? 3.2 : 0.5;
      });
      reverseLamps.forEach(({ lens, light }) => {
        light.intensity = active && reversing ? 1.6 : 0;
        lens.material.emissiveIntensity = active && reversing ? 2.6 : 0.25;
      });
    },
    setRecoveredSampleKinds(kinds = []) {
      const recovered = new Set(kinds);
      const sampleKinds = ['alloy', 'crystal', 'artifact'];
      sampleKinds.forEach((kind, index) => {
        const stored = recovered.has(kind);
        canisterRecovered[index] = stored;
        canisterLights[index].intensity = stored ? 1.15 : 0.18;
        canisterMaterialsLive[index].emissiveIntensity = stored ? 0.85 : 0.18;
        canisterMaterialsLive[index].opacity = stored ? 1 : 0.58;
      });
    },
    getDriveProfile(terrainId) {
      // Planet surfaces influence rover handling without changing the player's control scheme.
      const profiles = {
        'kepler-outpost': { speed: 1, steering: 1, rollingResistance: 1, traction: 0.9 },
        'vesper-9': { speed: 0.94, steering: 0.88, rollingResistance: 1.12, traction: 0.78 },
        nacre: { speed: 0.78, steering: 0.76, rollingResistance: 1.28, traction: 0.56 },
        orison: { speed: 0.86, steering: 0.84, rollingResistance: 1.18, traction: 0.64 }
      };
      return profiles[terrainId] ?? profiles['kepler-outpost'];
    },
    getSolarChargeRate(terrainId, elapsed, upgradeLevel = 0) {
      const sunlight = terrainId === 'vesper-9' ? 0.42 : terrainId === 'nacre' ? 0.72 : terrainId === 'orison' ? 0.58 : 1;
      const panelExposure = 0.88 + Math.max(0, Math.sin(elapsed * 0.025)) * 0.12;
      const upgradeMultiplier = 1 + Math.max(0, Math.min(3, upgradeLevel)) * 0.18;
      return 0.012 * sunlight * panelExposure * upgradeMultiplier;
    },
    updateSensor(delta, elapsed, active) {
      solarWings.forEach((wing, index) => {
        wing.rotation.z = (index === 0 ? -1 : 1) * (0.035 + Math.sin(elapsed * 0.18) * 0.008);
      });
      solarCellMaterial.emissiveIntensity = active ? 0.62 : 0.35;
      canisterLights.forEach((light, index) => {
        const recovered = canisterRecovered[index];
        const pulse = active ? 0.12 * (Math.sin(elapsed * 3.4 + index * 1.7) + 1) : 0;
        light.intensity = recovered ? 1.05 + pulse : active ? 0.28 + pulse * 0.35 : 0.12;
        canisterMaterialsLive[index].emissiveIntensity = recovered ? 0.82 + pulse * 0.25 : 0.18;
      });
      spectrometerLens.material.emissiveIntensity = active ? 2.6 : 1.1;
      sensorHead.rotation.y = Math.sin(elapsed * 0.42) * 0.72;
      sensorHead.rotation.x = Math.sin(elapsed * 0.7) * 0.08;
      const pulse = 0.65 + (Math.sin(elapsed * 3.2) + 1) * 0.45;
      sensorBeacon.intensity = active ? pulse * 1.5 : pulse * 0.45;
      sensorLensMaterial.emissiveIntensity = active ? 2.4 : 1.1;
      scanHoops.forEach(({ mesh, material, phase }) => {
        if (active) {
          const wave = (elapsed * 0.72 + phase / (Math.PI * 2)) % 1;
          const scale = 0.72 + wave * 1.45;
          mesh.scale.setScalar(scale);
          material.opacity = (1 - wave) * 0.62;
          mesh.rotation.z += delta * (phase ? -0.45 : 0.45);
        } else {
          material.opacity = 0;
        }
      });
      scanSweepMaterial.opacity = active ? 0.075 + (Math.sin(elapsed * 3.8) + 1) * 0.035 : 0;
      scanSweep.rotation.y = elapsed * 0.9;
      scanSweep.scale.setScalar(active ? 1 : 0.82);
      signalElapsed += delta;
      const blinking = Math.sin(signalElapsed * 8.5) > 0.05;
      turnSignals.forEach(({ mesh, light, side }) => {
        const selected = Math.abs(steeringInput) > 0.12 && Math.sign(steeringInput) === side;
        const illuminated = selected && blinking;
        mesh.material.emissiveIntensity = illuminated ? 3.2 : 0.25;
        light.intensity = illuminated ? 1.35 : 0;
      });
    },
    updateDust(delta, speed, terrainId, traction = 1, throttle = 0, braking = false) {
      const dt = THREE.MathUtils.clamp(finiteNumber(delta), 0, 0.1);
      const safeSpeed = Math.max(0, finiteNumber(speed));
      const safeTraction = THREE.MathUtils.clamp(finiteNumber(traction, 1), 0, 1);
      const profile = dustProfiles[terrainId] ?? dustProfiles['kepler-outpost'];
      const wheelSlip = THREE.MathUtils.clamp(
        wheelSlipByWheel.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0)
          + (braking ? (1 - safeTraction) * 0.35 : 0),
        0, 1
      );
      dustMaterial.color.setHex(profile.color);
      dustMaterial.size = profile.size * (1 + wheelSlip * 0.38);
      const moving = safeSpeed > profile.threshold || wheelSlip > 0.18;
      dustTrail.visible = moving || dustLives.some(life => life > 0);
      let wheelEmissionTotal = 0;
      for (let wheelIndex = 0; wheelIndex < wheelAnchors.length; wheelIndex += 1) {
        const tireSlip = THREE.MathUtils.clamp(Math.abs(wheelSlipByWheel[wheelIndex]), 0, 1);
        const weight = 0.45 + tireSlip * 2.4;
        dustWheelEmissionWeights[wheelIndex] = weight;
        wheelEmissionTotal += weight;
      }
      if (moving) dustSpawnAccumulator += dt * Math.min(safeSpeed * profile.rate + wheelSlip * 7.5, 24);
      while (dustSpawnAccumulator >= 1) {
        dustSpawnAccumulator -= 1;
        const index = dustCursor++ % dustCount;
        const offset = index * 3;
        // Stable per-particle variation avoids random-number churn in the mobile render loop.
        const phase = (index * 0.61803398875) % 1;
        const cross = ((index * 0.41421356237) % 1) - 0.5;
        // Weighted deterministic selection makes a slipping tire emit more
        // particles without starving the other five contact points.
        let wheelPick = phase * wheelEmissionTotal;
        let wheelIndex = 0;
        for (; wheelIndex < wheelAnchors.length - 1; wheelIndex += 1) {
          wheelPick -= dustWheelEmissionWeights[wheelIndex];
          if (wheelPick <= 0) break;
        }
        const emitter = wheelAnchors[wheelIndex];
        const tireSlip = THREE.MathUtils.clamp(Math.abs(wheelSlipByWheel[wheelIndex]), 0, 1);
        dustPositions[offset] = emitter.x + cross * 0.34;
        dustPositions[offset + 1] = 0.08 + phase * 0.22;
        dustPositions[offset + 2] = emitter.z + 0.34 + (1 - phase) * 0.42;
        dustLives[index] = profile.lifetime * (0.72 + phase * 0.56) * (1 + tireSlip * 0.38);
        const sprayBoost = 1 + tireSlip * 1.9;
        dustVelocities[index].set(
          cross * profile.drift * sprayBoost,
          profile.lift * (0.55 + phase * 0.7) * sprayBoost,
          profile.drift * (0.72 + phase * 0.62) * sprayBoost
        );
      }
      let liveParticles = 0;
      for (let index = 0; index < dustCount; index += 1) {
        if (dustLives[index] <= 0) continue;
        dustLives[index] = Math.max(0, dustLives[index] - dt);
        const offset = index * 3;
        if (dustLives[index] <= 0) {
          dustPositions[offset + 1] = -100;
          continue;
        }
        liveParticles += 1;
        const particleVelocity = dustVelocities[index];
        // Planet-specific settling and exponential drag keep dust, ash,
        // suspended sea particles and ice powder from sharing one motion.
        particleVelocity.y -= profile.settle * dt;
        const drag = Math.exp(-dt * (0.85 + profile.drift * 0.28));
        particleVelocity.x *= drag;
        particleVelocity.z *= drag;
        particleVelocity.y *= Math.exp(-dt * 0.24);
        dustPositions[offset] += particleVelocity.x * dt;
        dustPositions[offset + 1] += particleVelocity.y * dt;
        dustPositions[offset + 2] += particleVelocity.z * dt;
      }
      dustGeometry.attributes.position.needsUpdate = true;
      dustMaterial.opacity = liveParticles > 0 ? profile.opacity : 0;
      dustTrail.visible = liveParticles > 0;
    },
    updateSuspension(elapsed, speed, terrainId, delta = 1 / 60, getSurfaceHeight = null) {
      speed = Math.max(0, finiteNumber(speed));
      delta = THREE.MathUtils.clamp(finiteNumber(delta), 0, 0.05);
      elapsed = Math.max(0, finiteNumber(elapsed));
      const roughness = TERRAIN_ROUGHNESS[terrainId] ?? 0.08;
      const yaw = rover.rotation.y;
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      // Reuse fixed-size buffers to avoid temporary arrays during every physics frame.
      let heightTotal = 0;
      let leftTotal = 0;
      let rightTotal = 0;
      let frontTotal = 0;
      let rearTotal = 0;
      let leftCount = 0;
      let rightCount = 0;
      let frontCount = 0;
      let rearCount = 0;
      for (let index = 0; index < wheelAnchors.length; index += 1) {
        const anchor = wheelAnchors[index];
        const worldX = rover.position.x + anchor.x * cosYaw + anchor.z * sinYaw;
        const worldZ = rover.position.z - anchor.x * sinYaw + anchor.z * cosYaw;
        // Sample the active planet heightfield, retaining the standalone preview fallback.
        const sampledHeight = typeof getSurfaceHeight === 'function'
          ? getSurfaceHeight(worldX, worldZ)
          : sampleTerrain(worldX, worldZ, roughness) + (terrainId === 'kepler-outpost' ? 0 : -0.12);
        const height = Number.isFinite(sampledHeight) ? sampledHeight : 0;
        terrainHeightSamples[index] = height;
        heightTotal += height;
        if (anchor.x < 0) { leftTotal += height; leftCount += 1; }
        else { rightTotal += height; rightCount += 1; }
        if (anchor.z < 0) { frontTotal += height; frontCount += 1; }
        else { rearTotal += height; rearCount += 1; }
      }

      const average = heightTotal / wheelAnchors.length;
      // Local -Z is forward; negative X is the rover's left side.
      const left = leftCount ? leftTotal / leftCount : average;
      const right = rightCount ? rightTotal / rightCount : average;
      const front = frontCount ? frontTotal / frontCount : average;
      const rear = rearCount ? rearTotal / rearCount : average;
      const bounce = Math.sin(elapsed * 8.5) * Math.min(speed / 20, 1) * roughness * 0.12;

      // Height samples already include each planet's terrain offset.
      const targetHeight = average + bounce;
      const response = 1 - Math.exp(-Math.max(0, delta) * (speed > 1 ? 9 : 13));
      if (!suspensionInitialized) {
        suspensionHeight = targetHeight;
        suspensionInitialized = true;
      } else {
        suspensionHeight = THREE.MathUtils.lerp(suspensionHeight, targetHeight, response);
      }
      rover.position.y = suspensionHeight;
      body.position.y = 0;

      // Estimate chassis attitude from the actual wheelbase and track width.
      // atan2 keeps the slope response proportional on both gentle and steep terrain.
      const wheelbase = 3.7;
      const trackWidth = 3.9;
      const targetPitch = THREE.MathUtils.clamp(
        Math.atan2(front - rear, wheelbase),
        -0.18,
        0.18
      );
      const targetRoll = THREE.MathUtils.clamp(
        Math.atan2(right - left, trackWidth),
        -0.16,
        0.16
      );
      // A slightly slower response at speed reduces abrupt body movement while turning.
      const attitudeResponse = 1 - Math.exp(-Math.max(0, delta) * (speed > 8 ? 6.5 : 9.5));
      chassisPitch = THREE.MathUtils.lerp(chassisPitch, targetPitch, attitudeResponse);
      chassisRoll = THREE.MathUtils.lerp(chassisRoll, targetRoll, attitudeResponse);
      body.rotation.x = chassisPitch;
      body.rotation.z = chassisRoll;
      if (realRoverModel) {
        realRoverModel.rotation.x = chassisPitch;
        realRoverModel.rotation.z = chassisRoll;
      }

      // Six independently sprung wheels with paired anti-roll response and progressive bump stops.
      const physicsDelta = THREE.MathUtils.clamp(delta, 0, 0.05);
      // Speed-sensitive suspension: fast impacts receive firmer damping, while
      // rough planetary surfaces retain enough travel to follow individual rocks.
      const normalizedSpeed = THREE.MathUtils.clamp(speed / 18, 0, 1);
      const springStrength = 48 + roughness * 18 + normalizedSpeed * 5;
      const compressionDamping = 13.5 + normalizedSpeed * 8 + roughness * 3;
      const reboundDamping = 11.5 + normalizedSpeed * 4;
      for (let index = 0; index < wheelAnchors.length; index += 1) {
        wheelTargetOffsets[index] = THREE.MathUtils.clamp(
          (terrainHeightSamples[index] - average) * (0.8 + roughness * 0.35),
          -0.34, 0.34
        );
      }
      // Reuse the six-wheel force buffer to avoid allocating every physics frame.
      antiRollForces.fill(0);
      // Wheel order is left front/middle/rear followed by right front/middle/rear.
      // Let the axles articulate freely while crawling, then add roll resistance
      // progressively at speed without tying the six wheels into one rigid beam.
      const antiRollStrength = 8.8 + normalizedSpeed * 5.2 + roughness * 2.2;
      for (let axle = 0; axle < 3; axle += 1) {
        const leftIndex = axle;
        const rightIndex = axle + 3;
        const axleDifference = wheelSuspensionOffsets[leftIndex] - wheelSuspensionOffsets[rightIndex];
        const targetDifference = wheelTargetOffsets[leftIndex] - wheelTargetOffsets[rightIndex];
        // An anti-roll bar can only transfer meaningful force while both tires
        // have terrain support. Let a drooped wheel articulate independently
        // instead of pulling its grounded partner away from the surface.
        const leftSupport = THREE.MathUtils.clamp(
          (wheelSuspensionOffsets[leftIndex] + 0.24) / 0.48, 0.05, 1
        ) * (1 - THREE.MathUtils.clamp(
          Math.max(0, -wheelSuspensionVelocities[leftIndex]) / 4.5, 0, 0.3
        ));
        const rightSupport = THREE.MathUtils.clamp(
          (wheelSuspensionOffsets[rightIndex] + 0.24) / 0.48, 0.05, 1
        ) * (1 - THREE.MathUtils.clamp(
          Math.max(0, -wheelSuspensionVelocities[rightIndex]) / 4.5, 0, 0.3
        ));
        const axleContactCoupling = Math.min(leftSupport, rightSupport);
        const antiRollForce = (targetDifference - axleDifference)
          * antiRollStrength * axleContactCoupling;
        antiRollForces[leftIndex] -= antiRollForce;
        antiRollForces[rightIndex] += antiRollForce;
      }
      for (let index = 0; index < wheelAnchors.length; index += 1) {
        const wheel = wheelAnchors[index].wheel;
        // Estimate how quickly the terrain target is moving beneath this tire.
        // Damping against relative wheel/terrain motion helps the suspension
        // follow sharp rocks without treating every rise as a stationary spring target.
        const terrainTargetVelocity = wheelTargetsInitialized && physicsDelta > 0
          ? THREE.MathUtils.clamp(
            (wheelTargetOffsets[index] - previousWheelTargets[index]) / physicsDelta,
            -5, 5
          )
          : 0;
        previousWheelTargets[index] = wheelTargetOffsets[index];
        // Integrate each wheel independently; the anti-roll term couples only its opposite wheel.
        const displacement = wheelTargetOffsets[index] - wheelSuspensionOffsets[index];
        const travelRatio = Math.abs(wheelSuspensionOffsets[index]) / 0.36;
        const bumpStop = Math.sign(wheelSuspensionOffsets[index]) *
          Math.pow(Math.max(0, travelRatio - 0.72), 2) * 34;
        const wheelVelocity = wheelSuspensionVelocities[index];
        // Positive wheel velocity compresses the suspension; negative velocity
        // extends it. Use the firmer compression damper on incoming impacts.
        const relativeWheelVelocity = wheelVelocity - terrainTargetVelocity;
        const baseDamping = relativeWheelVelocity > 0 ? compressionDamping : reboundDamping;
        // Hydraulic damping firms up during a fast terrain strike, then returns
        // smoothly to its normal rate as the tire settles onto the surface.
        const terrainImpact = THREE.MathUtils.clamp(Math.abs(terrainTargetVelocity) / 4, 0, 1);
        // Add progressive end-stroke damping before the mechanical travel stop.
        // Damping increases only as the wheel approaches either travel limit,
        // with an extra response when it is still moving toward that limit.
        const endStrokeRatio = THREE.MathUtils.clamp((travelRatio - 0.58) / 0.42, 0, 1);
        const movingIntoStop = wheelSuspensionOffsets[index] * wheelVelocity > 0 ? 1 : 0;
        const endStrokeDamping = endStrokeRatio * (0.35 + movingIntoStop * 0.55);
        const damperStrength = baseDamping
          * (1 + terrainImpact * 0.42 + endStrokeDamping);
        const acceleration = displacement * springStrength
          - relativeWheelVelocity * damperStrength
          + antiRollForces[index] - bumpStop;
        wheelSuspensionVelocities[index] += acceleration * physicsDelta;
        wheelSuspensionOffsets[index] += wheelSuspensionVelocities[index] * physicsDelta;
        wheelSuspensionOffsets[index] = THREE.MathUtils.clamp(wheelSuspensionOffsets[index], -0.36, 0.36);
        // Dampen impacts at the hard travel limit to prevent spring-energy accumulation.
        if (Math.abs(wheelSuspensionOffsets[index]) >= 0.36) {
          // Stronger impacts lose more rebound energy at the travel limit,
          // preventing repeated hard-stop oscillation on rocky ground.
          const impactDamping = THREE.MathUtils.clamp(
            0.22 - Math.abs(wheelSuspensionVelocities[index]) * 0.025,
            0.08, 0.22
          );
          wheelSuspensionVelocities[index] *= impactDamping;
        }
        const wheelOffset = wheelSuspensionOffsets[index];
        wheel.position.y = .78 + wheelOffset;
        const linkStart = index * 3;
        for (let linkIndex = linkStart; linkIndex < linkStart + 3; linkIndex += 1) {
          updateSuspensionLink(suspensionLinks[linkIndex], wheelOffset);
        }
      }
      wheelTargetsInitialized = true;
    },
    getSuspensionTelemetry() {
      // Build the public telemetry arrays once per read, while keeping all
      // aggregate calculations allocation-free and aligned with wheel anchors.
      const wheelContactSupport = new Array(6);
      const wheelLoads = new Array(6);
      let compressionTotal = 0;
      let peakCompression = 0;
      let supportTotal = 0;
      let groundedWheelCount = 0;
      let loadTotal = 0;
      let minLoad = Infinity;
      let maxLoad = -Infinity;
      let leftLoadTotal = 0;
      let rightLoadTotal = 0;
      let frontLoadTotal = 0;
      let rearLoadTotal = 0;
      let leftSupportTotal = 0;
      let rightSupportTotal = 0;
      let frontSupportTotal = 0;
      let rearSupportTotal = 0;
      let leftCount = 0;
      let rightCount = 0;
      let frontCount = 0;
      let rearCount = 0;

      for (let index = 0; index < wheelSuspensionOffsets.length; index += 1) {
        const offset = wheelSuspensionOffsets[index];
        const absoluteCompression = Math.abs(offset);
        compressionTotal += offset;
        if (absoluteCompression > peakCompression) peakCompression = absoluteCompression;

        const support = THREE.MathUtils.clamp((offset + 0.24) / 0.48, 0.05, 1);
        const load = Math.round(THREE.MathUtils.clamp(
          0.5 + offset / 0.72 + wheelDynamicLoadTransfer[index],
          0.08, 1
        ) * support * 100);
        const anchor = wheelAnchors[index];
        wheelContactSupport[index] = support;
        wheelLoads[index] = load;
        supportTotal += support;
        loadTotal += load;
        if (support >= 0.55) groundedWheelCount += 1;
        if (load < minLoad) minLoad = load;
        if (load > maxLoad) maxLoad = load;

        if (anchor.x < 0) {
          leftLoadTotal += load;
          leftSupportTotal += support;
          leftCount += 1;
        } else {
          rightLoadTotal += load;
          rightSupportTotal += support;
          rightCount += 1;
        }
        if (anchor.z < 0) {
          frontLoadTotal += load;
          frontSupportTotal += support;
          frontCount += 1;
        } else {
          rearLoadTotal += load;
          rearSupportTotal += support;
          rearCount += 1;
        }
      }

      const leftLoad = leftCount ? leftLoadTotal / leftCount : 0;
      const rightLoad = rightCount ? rightLoadTotal / rightCount : 0;
      const frontLoad = frontCount ? frontLoadTotal / frontCount : 0;
      const rearLoad = rearCount ? rearLoadTotal / rearCount : 0;
      const contactCoverage = supportTotal / wheelContactSupport.length;
      const leftContactCoverage = leftCount ? leftSupportTotal / leftCount : 0;
      const rightContactCoverage = rightCount ? rightSupportTotal / rightCount : 0;
      const frontContactCoverage = frontCount ? frontSupportTotal / frontCount : 0;
      const rearContactCoverage = rearCount ? rearSupportTotal / rearCount : 0;
      // Overall coverage can hide a poorly supported side or axle. Track the
      // weakest support zone so traction confidence reflects uneven terrain.
      const weakestSupportZone = Math.min(
        leftContactCoverage, rightContactCoverage,
        frontContactCoverage, rearContactCoverage
      );
      const contactLoad = loadTotal / (wheelLoads.length * 100);
      const loadSpread = (maxLoad - minLoad) / 100;
      const lateralLoadImbalance = Math.abs(leftLoad - rightLoad) / 100;
      const longitudinalLoadImbalance = Math.abs(frontLoad - rearLoad) / 100;
      // Stability reflects load balance and how many tires can support
      // the chassis. A rover with several drooped wheels must not report the
      // same traction confidence as one with all six tires planted.
      const contactDeficit = 1 - contactCoverage;
      const unsupportedWheelRatio = (wheelContactSupport.length - groundedWheelCount)
        / wheelContactSupport.length;
      const contactStability = THREE.MathUtils.clamp(
        1 - loadSpread * 0.12
          - Math.max(lateralLoadImbalance, longitudinalLoadImbalance) * 0.16
          - contactDeficit * 0.22
          - unsupportedWheelRatio * 0.08
          - (1 - weakestSupportZone) * 0.10,
        0.55, 1
      );
      return {
        averageCompression: compressionTotal / wheelSuspensionOffsets.length,
        peakCompression,
        pitch: chassisPitch,
        roll: chassisRoll,
        contactLoad,
        contactCoverage,
        leftContactCoverage,
        rightContactCoverage,
        frontContactCoverage,
        rearContactCoverage,
        weakestSupportZone,
        groundedWheelCount,
        wheelContactSupport,
        loadSpread,
        leftLoad,
        rightLoad,
        frontLoad,
        rearLoad,
        lateralLoadImbalance,
        longitudinalLoadImbalance,
        contactStability,
        wheelLoads
      };
    }
  };
}
