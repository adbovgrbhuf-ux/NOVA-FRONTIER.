import * as THREE from 'three';
import { loadRealModel, fitModelToSize } from './realAssetLoader.js';

const ROOM_INFO = {
  bridge: { label: 'COMMAND BRIDGE', accent: 0x45dafa },
  engine: { label: 'ENGINE ROOM', accent: 0xffa45c },
  quarters: { label: 'CREW QUARTERS', accent: 0x83d8b8 },
  hangar: { label: 'VEHICLE HANGAR', accent: 0x9d9cff }
};

export function createShipInterior(scene) {
  let disposed = false;
  const rooms = new Map();
  const sharedHull = new THREE.MeshStandardMaterial({ color: 0x172a37, metalness: 0.72, roughness: 0.42 });
  const sharedTrim = new THREE.MeshStandardMaterial({ color: 0x385767, metalness: 0.78, roughness: 0.34 });

  let surveyRover = null;
  const animatedEngineParts = [];
  const animatedHangarParts = [];
  const animatedQuarterParts = [];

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
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.65 + i * 0.48, 0.11 + i * 0.025, 10, 56),
          accent
        );
        ring.rotation.set(Math.PI / 2 + i * 0.34, i * 0.48, i * 0.22);
        ring.position.set(0, 2.6, 1);
        group.add(ring);
        animatedEngineParts.push({ mesh: ring, speed: 0.22 + i * 0.16, phase: i * 1.4 });
      }
      const coreLight = new THREE.PointLight(accentColor, 18, 16);
      coreLight.position.set(0, 3.2, 1);
      group.add(coreLight);
      animatedEngineParts.push({ light: coreLight, phase: 0.5 });

      // Twin coolant circulation turbines with independently spinning rotor blades.
      for (const side of [-1, 1]) {
        const turbine = new THREE.Group();
        turbine.position.set(side * 7.4, 3.15, 1.0);
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.48, 32), sharedTrim);
        housing.rotation.z = Math.PI / 2;
        turbine.add(housing);
        const rotor = new THREE.Group();
        rotor.position.x = side * 0.28;
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), accent);
        rotor.add(hub);
        for (let bladeIndex = 0; bladeIndex < 8; bladeIndex++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.78, 0.22), sharedTrim);
          const angle = bladeIndex * Math.PI / 4;
          blade.position.set(Math.cos(angle) * 0.43, Math.sin(angle) * 0.43, 0);
          blade.rotation.z = angle + 0.32;
          rotor.add(blade);
        }
        turbine.add(rotor);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(1.02, 0.075, 8, 48),
          accent
        );
        rim.position.x = side * 0.28;
        rim.rotation.y = Math.PI / 2;
        turbine.add(rim);
        group.add(turbine);
        animatedEngineParts.push({ rotor, speed: side * (1.15 + (side > 0 ? 0.18 : 0)), phase: side * 0.7 });
      }

      // Reactor containment frame, coolant conduits and illuminated floor ring.
      const containment = new THREE.Mesh(
        new THREE.TorusGeometry(4.35, 0.16, 10, 64),
        sharedTrim
      );
      containment.rotation.x = Math.PI / 2;
      containment.position.set(0, 0.18, 1);
      group.add(containment);
      const floorTrace = new THREE.Mesh(
        new THREE.TorusGeometry(4.75, 0.045, 6, 64),
        accent
      );
      floorTrace.rotation.x = Math.PI / 2;
      floorTrace.position.set(0, 0.22, 1);
      group.add(floorTrace);
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2 + Math.PI / 4;
        const x = Math.cos(angle) * 3.65;
        const z = 1 + Math.sin(angle) * 3.65;
        const pylon = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 5.8, 0.58),
          sharedTrim
        );
        pylon.position.set(x, 2.9, z);
        group.add(pylon);
        const pylonLight = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 3.9, 0.08),
          accent
        );
        pylonLight.position.set(x, 3.0, z - 0.31);
        group.add(pylonLight);
        const conduitCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 1.25, 0.65, 1 + (z - 1) * 1.25),
          new THREE.Vector3(x * 1.12, 1.0, 1 + (z - 1) * 1.12),
          new THREE.Vector3(x * 0.92, 1.8, 1 + (z - 1) * 0.92),
          new THREE.Vector3(x * 0.78, 2.4, 1 + (z - 1) * 0.78)
        ]);
        const conduit = new THREE.Mesh(
          new THREE.TubeGeometry(conduitCurve, 16, 0.11, 8, false),
          sharedTrim
        );
        group.add(conduit);
        const coolantBead = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 12, 10),
          new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 2.4, metalness: 0.1, roughness: 0.2 })
        );
        coolantBead.position.copy(conduitCurve.getPoint(0));
        group.add(coolantBead);
        animatedEngineParts.push({ bead: coolantBead, curve: conduitCurve, phase: i * 0.23 });
      }

      // Instrumentation console: three physical pressure/temperature/flow dials.
      const gaugePanel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.25, 0.28), sharedHull);
      gaugePanel.position.set(0, 4.45, -10.95);
      group.add(gaugePanel);
      const gaugeSpecs = [
        { x: -1.82, color: 0x49d9ff, labelPhase: 0.2 },
        { x: 0, color: 0xffa45c, labelPhase: 1.7 },
        { x: 1.82, color: 0x83d8b8, labelPhase: 2.8 }
      ];
      for (const spec of gaugeSpecs) {
        const gauge = new THREE.Group();
        gauge.position.set(spec.x, 4.55, -10.77);
        const face = new THREE.Mesh(
          new THREE.CircleGeometry(0.67, 32),
          new THREE.MeshStandardMaterial({ color: 0x07131c, metalness: 0.35, roughness: 0.48, emissive: 0x07131c, emissiveIntensity: 0.35 })
        );
        gauge.add(face);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.69, 0.085, 8, 40),
          sharedTrim
        );
        gauge.add(rim);
        const needle = new THREE.Group();
        const needleBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.49, 0.045),
          new THREE.MeshStandardMaterial({ color: spec.color, emissive: spec.color, emissiveIntensity: 1.3, metalness: 0.25, roughness: 0.3 })
        );
        needleBody.position.y = 0.22;
        needle.add(needleBody);
        const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), accent);
        needle.add(pivot);
        gauge.add(needle);
        const statusLamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 10, 8),
          new THREE.MeshStandardMaterial({ color: spec.color, emissive: spec.color, emissiveIntensity: 1.8 })
        );
        statusLamp.position.set(0, -0.91, 0.02);
        gauge.add(statusLamp);
        group.add(gauge);
        animatedEngineParts.push({ needle, statusLamp, phase: spec.labelPhase });
      }

      // Dual power-distribution racks with animated bus bars and circuit status.
      for (const side of [-1, 1]) {
        const rack = new THREE.Group();
        rack.position.set(side * 9.1, 3.25, -1.5);
        const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 5.4, 4.4), sharedHull);
        rack.add(backplate);
        for (let row = 0; row < 5; row++) {
          const module = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, 0.72, 0.66),
            row % 2 ? sharedTrim : sharedHull
          );
          module.position.set(side * 0.28, -1.85 + row * 0.9, -1.35 + (row % 2) * 0.18);
          rack.add(module);
          const moduleLight = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.28, 0.3),
            new THREE.MeshStandardMaterial({
              color: row % 2 ? 0x4ed9ff : 0x83d8b8,
              emissive: row % 2 ? 0x087da8 : 0x168a65,
              emissiveIntensity: 1.4,
              metalness: 0.2,
              roughness: 0.3
            })
          );
          moduleLight.position.set(side * 0.59, module.position.y, module.position.z);
          rack.add(moduleLight);
          animatedEngineParts.push({ moduleLight, phase: row * 0.62 + side });
        }
        const busBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 4.7, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xffb45c, emissive: 0xc45b18, emissiveIntensity: 1.3, metalness: 0.55, roughness: 0.28 })
        );
        busBar.position.set(side * 0.68, 0, 1.35);
        rack.add(busBar);
        const powerPulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xffd18a, emissive: 0xff8a24, emissiveIntensity: 2.6, metalness: 0.1, roughness: 0.2 })
        );
        rack.add(powerPulse);
        group.add(rack);
        animatedEngineParts.push({ powerPulse, side, phase: side * 0.4 });
      }

      // Four auxiliary energy cells provide a clearly visible reserve-power bank.
      for (const [index, position] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) {
        const [side, depth] = position;
        const cell = new THREE.Group();
        cell.position.set(side * 7.65, 0, depth * 5.65);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.18, 0.42, 24), sharedTrim);
        base.position.y = 0.28;
        cell.add(base);
        const shell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.82, 0.82, 3.45, 24, 1, true),
          new THREE.MeshStandardMaterial({ color: 0x203b4b, metalness: 0.78, roughness: 0.26, side: THREE.DoubleSide })
        );
        shell.position.y = 2.12;
        cell.add(shell);
        const energyColumn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 2.72, 20),
          new THREE.MeshStandardMaterial({
            color: 0x4ed9ff,
            emissive: 0x087da8,
            emissiveIntensity: 1.9,
            metalness: 0.12,
            roughness: 0.24,
            transparent: true,
            opacity: 0.86
          })
        );
        energyColumn.position.y = 2.12;
        cell.add(energyColumn);
        const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 24), sharedTrim);
        topCap.position.y = 3.93;
        cell.add(topCap);
        const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 8, 36), accent);
        upperRing.position.y = 3.72;
        cell.add(upperRing);
        const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.07, 8, 36), accent);
        lowerRing.position.y = 0.72;
        cell.add(lowerRing);
        for (let barIndex = 0; barIndex < 4; barIndex++) {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.13, 2.55, 0.12),
            new THREE.MeshStandardMaterial({ color: 0x59dcff, emissive: 0x087da8, emissiveIntensity: 1.25, metalness: 0.25, roughness: 0.28 })
          );
          const angle = barIndex * Math.PI / 2;
          bar.position.set(Math.cos(angle) * 0.91, 2.1, Math.sin(angle) * 0.91);
          cell.add(bar);
        }
        const chargeIndicator = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 1.35, 0.1),
          new THREE.MeshStandardMaterial({ color: 0x83d8b8, emissive: 0x168a65, emissiveIntensity: 1.8, metalness: 0.15, roughness: 0.25 })
        );
        chargeIndicator.position.set(1.02, 2.1, 0);
        cell.add(chargeIndicator);
        const chargeLight = new THREE.PointLight(0x42cfff, 2.1, 4.8);
        chargeLight.position.set(0, 2.1, 0);
        cell.add(chargeLight);
        group.add(cell);
        animatedEngineParts.push({ energyColumn, upperRing, lowerRing, chargeIndicator, chargeLight, phase: index * 1.15, cell });
      }

      // Engine-room emergency warning beacons and pressure-isolation bulkhead.
      const warningMaterial = new THREE.MeshStandardMaterial({
        color: 0xff382f,
        emissive: 0xc91510,
        emissiveIntensity: 1.8,
        metalness: 0.18,
        roughness: 0.24
      });
      for (const [x, z, phase] of [[-10.2, -9.4, 0], [10.2, -9.4, 1.4], [-10.2, 9.1, 2.8], [10.2, 9.1, 4.2]]) {
        const beaconAssembly = new THREE.Group();
        beaconAssembly.position.set(x, 6.75, z);
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.34, 16), sharedTrim);
        pedestal.position.y = -0.35;
        beaconAssembly.add(pedestal);
        const beaconLens = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.62, 20), warningMaterial);
        beaconAssembly.add(beaconLens);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 10), warningMaterial);
        cap.position.y = 0.31;
        beaconAssembly.add(cap);
        const beaconLight = new THREE.PointLight(0xff3028, 2.4, 7.5);
        beaconLight.position.y = 0.1;
        beaconAssembly.add(beaconLight);
        group.add(beaconAssembly);
        animatedEngineParts.push({ warningBeacon: beaconAssembly, beaconLens, beaconLight, phase });
      }

      const bulkhead = new THREE.Group();
      bulkhead.position.set(0, 0, 10.72);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 6.8, 0.48), sharedTrim);
      doorFrame.position.y = 3.4;
      bulkhead.add(doorFrame);
      const doorPanels = [];
      for (const side of [-1, 1]) {
        const panel = new THREE.Group();
        panel.position.set(side * 1.22, 3.2, -0.29);
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(2.42, 6.1, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x263e4c, metalness: 0.82, roughness: 0.3 })
        );
        panel.add(slab);
        const reinforcement = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.7, 0.12), sharedTrim);
        reinforcement.position.x = side * 0.94;
        panel.add(reinforcement);
        const warningStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.45, 0.08), warningMaterial);
        warningStrip.position.x = -side * 0.94;
        panel.add(warningStrip);
        bulkhead.add(panel);
        doorPanels.push({ panel, side });
      }
      for (const side of [-1, 1]) {
        const track = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.7, 0.32), sharedHull);
        track.position.set(side * 2.68, 3.4, -0.3);
        bulkhead.add(track);
      }
      group.add(bulkhead);
      animatedEngineParts.push({ bulkheadPanels: doorPanels, bulkheadWarning: warningMaterial });

      // Thermal monitoring network: insulated coolant pipes, sensor nodes and a live heat console.
      const thermalPipeMaterial = new THREE.MeshStandardMaterial({ color: 0x526d79, metalness: 0.84, roughness: 0.24 });
      const thermalGlowMaterial = new THREE.MeshStandardMaterial({
        color: 0x45dfff,
        emissive: 0x087da8,
        emissiveIntensity: 1.45,
        metalness: 0.18,
        roughness: 0.28
      });
      const thermalCurves = [];
      for (const side of [-1, 1]) {
        const pipeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 10.15, 1.0, -7.2),
          new THREE.Vector3(side * 10.15, 1.7, -5.4),
          new THREE.Vector3(side * 10.15, 3.0, -3.5),
          new THREE.Vector3(side * 10.15, 3.8, 0),
          new THREE.Vector3(side * 10.15, 3.0, 3.5),
          new THREE.Vector3(side * 10.15, 1.7, 5.4),
          new THREE.Vector3(side * 10.15, 1.0, 7.2)
        ]);
        const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 48, 0.2, 12, false), thermalPipeMaterial);
        group.add(pipe);
        thermalCurves.push(pipeCurve);
        for (const z of [-5.4, 0, 5.4]) {
          const sensor = new THREE.Group();
          sensor.position.set(side * 10.15, 3.25, z);
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.42, 16), sharedTrim);
          collar.rotation.z = Math.PI / 2;
          sensor.add(collar);
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), thermalGlowMaterial.clone());
          lens.position.x = side * 0.25;
          sensor.add(lens);
          const sensorLight = new THREE.PointLight(0x35cfff, 1.2, 3.8);
          sensorLight.position.copy(lens.position);
          sensor.add(sensorLight);
          group.add(sensor);
          animatedEngineParts.push({ thermalLens: lens, thermalLight: sensorLight, phase: z * 0.18 + side });
        }
      }
      const thermalConsole = new THREE.Group();
      thermalConsole.position.set(0, 6.35, -10.72);
      const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.05, 0.38), sharedHull);
      thermalConsole.add(consoleBody);
      const consoleScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(6.9, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x082331, emissive: 0x07516b, emissiveIntensity: 1.15, metalness: 0.12, roughness: 0.24 })
      );
      consoleScreen.position.z = 0.205;
      thermalConsole.add(consoleScreen);
      const thermalBars = [];
      for (let barIndex = 0; barIndex < 12; barIndex++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.12 + (barIndex % 4) * 0.09, 0.06),
          new THREE.MeshStandardMaterial({
            color: barIndex > 8 ? 0xff7658 : 0x42d9ff,
            emissive: barIndex > 8 ? 0xb52b18 : 0x087da8,
            emissiveIntensity: 1.2,
            metalness: 0.1,
            roughness: 0.3
          })
        );
        bar.position.set(-2.85 + barIndex * 0.52, -0.12 + (barIndex % 3) * 0.045, 0.25);
        thermalConsole.add(bar);
        thermalBars.push(bar);
      }
      const scanLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.58, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x9bf2ff, emissive: 0x38cfff, emissiveIntensity: 2.2 })
      );
      scanLine.position.set(-3.15, 0, 0.27);
      thermalConsole.add(scanLine);
      group.add(thermalConsole);
      animatedEngineParts.push({ thermalBars, scanLine, thermalConsole });

      // Dedicated engineering service bench with a live diagnostic display and precision inspection arm.
      const engineeringBench = new THREE.Group();
      engineeringBench.position.set(-10.85, 0, -0.2);
      const benchBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.12, 4.7), sharedHull);
      benchBase.position.set(0, 0.92, 0);
      engineeringBench.add(benchBase);
      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 4.95), sharedTrim);
      benchTop.position.set(0.02, 1.55, 0);
      engineeringBench.add(benchTop);
      for (const z of [-1.72, -0.58, 0.58, 1.72]) {
        const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.82), sharedTrim);
        drawer.position.set(0.67, 1.14, z);
        engineeringBench.add(drawer);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.3), accent);
        handle.position.set(0.72, 1.16, z);
        engineeringBench.add(handle);
      }
      // Wall-facing diagnostic screen: three live telemetry bands and a moving scan cursor.
      const diagnosticFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.82, 4.35), sharedTrim);
      diagnosticFrame.position.set(0.78, 3.05, 0);
      engineeringBench.add(diagnosticFrame);
      const diagnosticScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(4.05, 1.52),
        new THREE.MeshStandardMaterial({ color: 0x061c28, emissive: 0x07516b, emissiveIntensity: 1.25, metalness: 0.18, roughness: 0.22 })
      );
      diagnosticScreen.rotation.y = Math.PI / 2;
      diagnosticScreen.position.set(0.89, 3.05, 0);
      engineeringBench.add(diagnosticScreen);
      // Organized precision-tool wall, calibrated instruments and retractable service leads.
      const toolBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 4.05), sharedHull);
      toolBoard.position.set(-0.7, 2.65, 0);
      engineeringBench.add(toolBoard);
      const toolStatusLights = [];
      const toolShapes = [];
      for (let index = 0; index < 6; index++) {
        const z = -1.55 + index * 0.62;
        const toolHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.58, 12), sharedTrim);
        toolHandle.position.set(-0.79, 2.72, z);
        toolHandle.rotation.z = Math.PI / 2;
        engineeringBench.add(toolHandle);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.2, 12), accent);
        grip.position.set(-0.79, 2.72, z - 0.2);
        grip.rotation.z = Math.PI / 2;
        engineeringBench.add(grip);
        const toolTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 12), sharedTrim);
        toolTip.position.set(-0.79, 2.72, z + 0.38);
        toolTip.rotation.x = Math.PI / 2;
        engineeringBench.add(toolTip);
        toolShapes.push(toolHandle, grip, toolTip);
        const status = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0x7de8bd, emissive: 0x28b77b, emissiveIntensity: 1.2 })
        );
        status.position.set(-0.8, 3.22, z);
        engineeringBench.add(status);
        toolStatusLights.push(status);
      }
      const cableReels = [];
      for (const z of [-1.15, 1.15]) {
        const reel = new THREE.Group();
        reel.position.set(-0.42, 1.78, z);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 20), sharedTrim);
        drum.rotation.z = Math.PI / 2;
        reel.add(drum);
        for (const side of [-1, 1]) {
          const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.08, 20), accent);
          flange.rotation.z = Math.PI / 2;
          flange.position.x = side * 0.14;
          reel.add(flange);
        }
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 12), sharedHull);
        axle.rotation.z = Math.PI / 2;
        reel.add(axle);
        engineeringBench.add(reel);
        cableReels.push(reel);
      }
      const diagnosticBars = [];
      const diagnosticColors = [0x4bdcff, 0x83d8b8, 0xffb45c];
      for (let row = 0; row < 3; row++) {
        for (let index = 0; index < 13; index++) {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.055, 0.12 + (index % 5) * 0.065, 0.16),
            new THREE.MeshStandardMaterial({
              color: diagnosticColors[row],
              emissive: diagnosticColors[row],
              emissiveIntensity: 1.25,
              metalness: 0.12,
              roughness: 0.28
            })
          );
          bar.position.set(0.94, 2.62 + row * 0.42 + (index % 3) * 0.025, -1.72 + index * 0.285);
          engineeringBench.add(bar);
          diagnosticBars.push(bar);
        }
      }
      const diagnosticCursor = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 1.32, 0.075),
        new THREE.MeshStandardMaterial({ color: 0xb6f5ff, emissive: 0x48dfff, emissiveIntensity: 2.1 })
      );
      diagnosticCursor.position.set(0.99, 3.05, -1.88);
      engineeringBench.add(diagnosticCursor);
      const diagnosticLamp = new THREE.PointLight(0x45dfff, 2.8, 6);
      diagnosticLamp.position.set(0.95, 3.1, 0);
      engineeringBench.add(diagnosticLamp);
      // Precision articulated probe checks service components above the work surface.
      const probeRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 3.7), sharedTrim);
      probeRail.position.set(-0.12, 4.42, 0);
      engineeringBench.add(probeRail);
      const probeCarriage = new THREE.Group();
      probeCarriage.position.set(-0.08, 4.3, 0);
      const probeHousing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.58), sharedHull);
      probeCarriage.add(probeHousing);
      const probeShoulder = new THREE.Group();
      probeShoulder.position.y = -0.2;
      const probeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 0.22), sharedTrim);
      probeUpper.position.y = -0.54;
      probeShoulder.add(probeUpper);
      const probeElbow = new THREE.Group();
      probeElbow.position.y = -1.05;
      const probeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), accent);
      probeElbow.add(probeJoint);
      const probeForearm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.78, 0.17), sharedTrim);
      probeForearm.position.y = -0.4;
      probeElbow.add(probeForearm);
      const probeTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0x8cf0ff, emissive: 0x20bce8, emissiveIntensity: 2.3 })
      );
      probeTip.position.y = -0.83;
      probeElbow.add(probeTip);
      probeShoulder.add(probeElbow);
      probeCarriage.add(probeShoulder);
      const probeLight = new THREE.PointLight(0x4bdcff, 2.2, 4.5);
      probeLight.position.set(0, -1.65, 0.1);
      probeCarriage.add(probeLight);
      engineeringBench.add(probeCarriage);
      group.add(engineeringBench);
      animatedEngineParts.push({
        toolStatusLights,
        cableReels,
        diagnosticBars,
        diagnosticCursor,
        diagnosticLamp,
        probeCarriage,
        probeShoulder,
        probeElbow,
        probeTip,
        probeLight,
        phase: 0.9
      });

      // Three high-voltage service busways distribute reactor power across the engine deck.
      // Each insulated run has segmented clamps and a moving diagnostic energy carrier.
      const powerBusRuns = [];
      const busMaterials = [
        new THREE.MeshStandardMaterial({ color: 0x263e4c, metalness: 0.82, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x1b5264, emissive: 0x06384c, emissiveIntensity: 0.9, metalness: 0.58, roughness: 0.28 }),
        new THREE.MeshStandardMaterial({ color: 0x4c3a2b, metalness: 0.78, roughness: 0.34 })
      ];
      const busPulseMaterial = new THREE.MeshStandardMaterial({
        color: 0x9af5ff, emissive: 0x39dfff, emissiveIntensity: 2.4,
        metalness: 0.12, roughness: 0.22
      });
      for (let runIndex = 0; runIndex < 3; runIndex++) {
        const z = -4.15 + runIndex * 0.42;
        const points = [
          new THREE.Vector3(-9.4, 6.35 - runIndex * 0.12, z),
          new THREE.Vector3(-6.2, 6.55 - runIndex * 0.12, z + 0.08),
          new THREE.Vector3(-2.8, 6.48 - runIndex * 0.12, z - 0.06),
          new THREE.Vector3(1.8, 6.58 - runIndex * 0.12, z + 0.04),
          new THREE.Vector3(5.7, 6.42 - runIndex * 0.12, z - 0.05),
          new THREE.Vector3(9.4, 6.55 - runIndex * 0.12, z)
        ];
        const curve = new THREE.CatmullRomCurve3(points);
        const conduit = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.105, 10, false), busMaterials[runIndex]);
        group.add(conduit);
        const innerTrace = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 72, 0.027, 7, false),
          new THREE.MeshStandardMaterial({ color: 0x45dfff, emissive: 0x0c9fc5, emissiveIntensity: 1.35 })
        );
        group.add(innerTrace);
        for (let clampIndex = 0; clampIndex <= 6; clampIndex++) {
          const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.035, 7, 16), sharedTrim);
          const point = curve.getPoint(clampIndex / 6);
          clamp.position.copy(point);
          clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(clampIndex / 6).normalize());
          group.add(clamp);
        }
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), busPulseMaterial);
        pulse.position.copy(curve.getPoint(runIndex * 0.19));
        group.add(pulse);
        const pulseHalo = new THREE.PointLight(0x43dfff, 1.7, 2.8);
        pulse.add(pulseHalo);
        powerBusRuns.push({ curve, pulse, phase: runIndex * 0.29 });
      }
      const busJunction = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.85), sharedHull);
      busJunction.position.set(0, 6.05, -3.72);
      group.add(busJunction);
      for (let portIndex = 0; portIndex < 6; portIndex++) {
        const port = new THREE.Mesh(
          new THREE.CylinderGeometry(0.105, 0.105, 0.12, 12),
          portIndex % 2 ? busMaterials[1] : accent
        );
        port.rotation.x = Math.PI / 2;
        port.position.set(-0.42 + (portIndex % 3) * 0.42, 6.08 + Math.floor(portIndex / 3) * 0.2, -2.76);
        group.add(port);
      }
      animatedEngineParts.push({ powerBusRuns });

      // Dedicated reserve-cell feed to the thermal monitoring console.
      // This is a single isolated branch, kept separate from the three overhead busways.
      const thermalFeedCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.65, 3.82, -5.65),
        new THREE.Vector3(-7.55, 4.55, -7.15),
        new THREE.Vector3(-6.35, 5.55, -8.85),
        new THREE.Vector3(-3.75, 6.12, -10.18),
        new THREE.Vector3(-0.45, 6.28, -10.43)
      ]);
      const thermalFeedSleeve = new THREE.Mesh(
        new THREE.TubeGeometry(thermalFeedCurve, 56, 0.19, 12, false),
        new THREE.MeshStandardMaterial({ color: 0x263d4b, metalness: 0.86, roughness: 0.27 })
      );
      group.add(thermalFeedSleeve);
      const thermalFeedCoreMaterial = new THREE.MeshStandardMaterial({
        color: 0x8beeff,
        emissive: 0x16a9d2,
        emissiveIntensity: 1.8,
        metalness: 0.18,
        roughness: 0.22
      });
      const thermalFeedCore = new THREE.Mesh(
        new THREE.TubeGeometry(thermalFeedCurve, 56, 0.052, 9, false),
        thermalFeedCoreMaterial
      );
      group.add(thermalFeedCore);
      for (let clampIndex = 0; clampIndex <= 7; clampIndex++) {
        const t = clampIndex / 7;
        const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.045, 8, 20), sharedTrim);
        clamp.position.copy(thermalFeedCurve.getPoint(t));
        clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), thermalFeedCurve.getTangent(t).normalize());
        group.add(clamp);
      }
      const cellConnector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.32, 20),
        sharedTrim
      );
      cellConnector.position.set(-7.65, 3.82, -5.65);
      cellConnector.rotation.x = Math.PI / 2;
      group.add(cellConnector);
      const consoleConnector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.3, 20),
        sharedTrim
      );
      consoleConnector.position.set(-0.45, 6.28, -10.43);
      consoleConnector.rotation.x = Math.PI / 2;
      group.add(consoleConnector);
      const thermalFeedPulseMaterial = new THREE.MeshStandardMaterial({
        color: 0xc5f8ff,
        emissive: 0x42dfff,
        emissiveIntensity: 3.1,
        metalness: 0.08,
        roughness: 0.18
      });
      const thermalFeedPulses = [];
      for (let pulseIndex = 0; pulseIndex < 3; pulseIndex++) {
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), thermalFeedPulseMaterial);
        pulse.position.copy(thermalFeedCurve.getPoint(pulseIndex / 3));
        group.add(pulse);
        const pulseLight = new THREE.PointLight(0x42dfff, 1.35, 2.6);
        pulse.add(pulseLight);
        thermalFeedPulses.push({ mesh: pulse, phase: pulseIndex / 3 });
      }
      const feedStatusLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x6dffc2, emissive: 0x16b978, emissiveIntensity: 2.1 })
      );
      feedStatusLamp.position.set(-0.45, 6.66, -10.43);
      group.add(feedStatusLamp);
      animatedEngineParts.push({
        thermalPowerFeed: true,
        thermalFeedCurve,
        thermalFeedPulses,
        thermalFeedCoreMaterial,
        feedStatusLamp,
        phase: 0.35
      });

      // Overhead automated maintenance gantry with two articulated service arms.
      const maintenanceRail = new THREE.Group();
      maintenanceRail.position.set(0, 7.78, 7.25);
      for (const zOffset of [-0.48, 0.48]) {
        const railBeam = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.22, 0.2), sharedTrim);
        railBeam.position.z = zOffset;
        maintenanceRail.add(railBeam);
        const railGlow = new THREE.Mesh(
          new THREE.BoxGeometry(15.2, 0.045, 0.055),
          new THREE.MeshStandardMaterial({ color: 0x4bdcff, emissive: 0x087da8, emissiveIntensity: 1.15 })
        );
        railGlow.position.set(0, 0.14, zOffset);
        maintenanceRail.add(railGlow);
      }
      const serviceArms = [];
      for (const [armIndex, startX] of [-3.8, 3.8].entries()) {
        const carriage = new THREE.Group();
        carriage.position.set(startX, 0, 0);
        const carriageBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.45), sharedHull);
        carriage.add(carriageBody);
        for (const wheelX of [-0.58, 0.58]) {
          for (const wheelZ of [-0.55, 0.55]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16), accent);
            wheel.rotation.x = Math.PI / 2;
            wheel.position.set(wheelX, 0.06, wheelZ);
            carriage.add(wheel);
          }
        }
        const shoulder = new THREE.Group();
        shoulder.position.set(0, -0.32, 0);
        const shoulderHousing = new THREE.Mesh(new THREE.SphereGeometry(0.43, 20, 16), sharedTrim);
        shoulder.add(shoulderHousing);
        const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.72, 0.42), sharedTrim);
        upperArm.position.y = -0.94;
        shoulder.add(upperArm);
        const upperSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.18, 0.5), accent);
        upperSleeve.position.y = -1.62;
        shoulder.add(upperSleeve);
        const elbow = new THREE.Group();
        elbow.position.y = -1.82;
        const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), accent);
        elbow.add(elbowJoint);
        const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.28, 0.34), sharedTrim);
        forearm.position.y = -0.68;
        elbow.add(forearm);
        const wrist = new THREE.Group();
        wrist.position.y = -1.34;
        const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), sharedTrim);
        wrist.add(wristJoint);
        const toolHead = new THREE.Group();
        toolHead.position.y = -0.22;
        const toolHousing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.62), sharedHull);
        toolHead.add(toolHousing);
        const inspectionLens = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 14, 10),
          new THREE.MeshStandardMaterial({ color: 0x6ce7ff, emissive: 0x13a9d2, emissiveIntensity: 2.2 })
        );
        inspectionLens.position.set(0, -0.03, 0.34);
        toolHead.add(inspectionLens);
        const inspectionLight = new THREE.SpotLight(0x83dcff, 18, 7, Math.PI / 5, 0.6, 1.2);
        inspectionLight.position.set(0, -0.08, 0.3);
        inspectionLight.target.position.set(0, -1.8, 0.35);
        toolHead.add(inspectionLight);
        toolHead.add(inspectionLight.target);
        for (const clawSide of [-1, 1]) {
          const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.14), accent);
          claw.position.set(clawSide * 0.3, -0.4, 0.08);
          claw.rotation.z = clawSide * -0.18;
          toolHead.add(claw);
        }
        wrist.add(toolHead);
        elbow.add(wrist);
        shoulder.add(elbow);
        carriage.add(shoulder);
        maintenanceRail.add(carriage);
        serviceArms.push({ carriage, shoulder, elbow, wrist, inspectionLens, inspectionLight, phase: armIndex * 2.1 });
      }
      group.add(maintenanceRail);
      animatedEngineParts.push(...serviceArms.map(arm => ({ serviceArm: arm })));

      // Central HVAC trunks and three powered ceiling ventilation fans.
      for (const side of [-1, 1]) {
        const duct = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, 0.62, 17.5),
          sharedTrim
        );
        duct.position.set(side * 7.2, 7.72, -1.0);
        group.add(duct);
        const ductSeam = new THREE.Mesh(
          new THREE.BoxGeometry(1.48, 0.08, 17.1),
          accent
        );
        ductSeam.position.set(side * 7.2, 8.06, -1.0);
        group.add(ductSeam);
        for (let ventIndex = 0; ventIndex < 6; ventIndex++) {
          const louver = new THREE.Mesh(
            new THREE.BoxGeometry(1.08, 0.07, 0.12),
            sharedHull
          );
          louver.position.set(side * 7.2, 7.37, -8 + ventIndex * 2.8);
          group.add(louver);
        }
      }
      const ventilationFans = [];
      for (const x of [-6.0, 0, 6.0]) {
        const fan = new THREE.Group();
        fan.position.set(x, 7.35, -3.0);
        const housing = new THREE.Mesh(
          new THREE.CylinderGeometry(1.22, 1.22, 0.32, 32),
          sharedHull
        );
        fan.add(housing);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(1.12, 0.11, 10, 40),
          accent
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.19;
        fan.add(rim);
        const rotor = new THREE.Group();
        for (let bladeIndex = 0; bladeIndex < 7; bladeIndex++) {
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.1, 0.98),
            new THREE.MeshStandardMaterial({ color: 0x7894a2, metalness: 0.82, roughness: 0.28 })
          );
          const angle = bladeIndex * Math.PI * 2 / 7;
          blade.position.set(Math.sin(angle) * 0.53, 0.04, Math.cos(angle) * 0.53);
          blade.rotation.y = angle + 0.38;
          rotor.add(blade);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.26, 20), accent);
        hub.position.y = 0.12;
        rotor.add(hub);
        fan.add(rotor);
        const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.52, 20), sharedTrim);
        motor.position.y = 0.48;
        fan.add(motor);
        const airflow = new THREE.Mesh(
          new THREE.TorusGeometry(0.72, 0.035, 6, 40),
          new THREE.MeshStandardMaterial({ color: 0x49d9ff, emissive: 0x087da8, emissiveIntensity: 1.2 })
        );
        airflow.position.y = -0.2;
        fan.add(airflow);
        group.add(fan);
        ventilationFans.push({ rotor, airflow, phase: x * 0.16 });
      }
      animatedEngineParts.push(...ventilationFans.map(part => ({ fanRotor: part.rotor, airflow: part.airflow, phase: part.phase })));

      // Insulated trunk cables route power from the reactor to each distribution rack.
      for (const side of [-1, 1]) {
        const cableCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 2.1, 1.0, 1.0),
          new THREE.Vector3(side * 4.0, 1.45, -1.0),
          new THREE.Vector3(side * 6.2, 2.2, -1.5),
          new THREE.Vector3(side * 8.7, 2.8, -1.5)
        ]);
        const cable = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 32, 0.16, 10, false),
          sharedTrim
        );
        group.add(cable);
        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x54dfff, emissive: 0x159acb, emissiveIntensity: 2.5, metalness: 0.1, roughness: 0.2 })
        );
        group.add(pulse);
        animatedEngineParts.push({ powerCablePulse: pulse, curve: cableCurve, phase: side < 0 ? 0 : 0.5 });
      }
    } else if(id === 'hangar'){
      // Four compact docking pylons frame the rover service bay.
      const dockIndicators = [];
      for (const x of [-4.15, 4.15]) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 1.35), sharedTrim);
        base.position.set(x, 0.12, 1);
        group.add(base);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.25, 0.38), sharedTrim);
        post.position.set(x, 1.28, 1);
        group.add(post);
        const indicator = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 1.35, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xffbd58, emissive: 0xff8a24, emissiveIntensity: 1.25, metalness: 0.2, roughness: 0.3 })
        );
        indicator.position.set(x, 1.38, 0.78);
        group.add(indicator);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), accent);
        cap.position.set(x, 2.48, 1);
        group.add(cap);
        dockIndicators.push(indicator);
      }
      // Four hydraulic service stands add a detailed, animated maintenance perimeter.
      const hydraulicLifts = [];
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          const stand = new THREE.Group();
          stand.position.set(x * 5.55, 0, 1 + z * 5.35);
          const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.15), sharedTrim);
          foot.position.y = 0.18;
          stand.add(foot);
          const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.72, 18), sharedHull);
          housing.position.y = 1.12;
          stand.add(housing);
          const piston = new THREE.Mesh(
            new THREE.CylinderGeometry(0.17, 0.2, 1.08, 16),
            new THREE.MeshStandardMaterial({ color: 0x9bb7c5, metalness: 0.88, roughness: 0.2 })
          );
          piston.position.y = 2.12;
          stand.add(piston);
          const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.72), sharedTrim);
          saddle.position.y = 2.72;
          stand.add(saddle);
          const collar = new THREE.Mesh(
            new THREE.TorusGeometry(0.25, 0.055, 8, 24),
            new THREE.MeshStandardMaterial({ color: 0x58dfff, emissive: 0x159acb, emissiveIntensity: 1.5 })
          );
          collar.position.y = 1.88;
          stand.add(collar);
          const status = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.42, 0.08),
            new THREE.MeshStandardMaterial({ color: 0x83d8b8, emissive: 0x168a65, emissiveIntensity: 1.25 })
          );
          status.position.set(x * -0.27, 1.18, -0.425);
          stand.add(status);
          group.add(stand);
          hydraulicLifts.push({ piston, saddle, collar, status, phase: (x + 1) * 0.9 + (z + 1) * 0.55 });
        }
      }
      // Illuminated circular service-bay perimeter around the rover parking zone.
      const bayRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.55, 0.075, 8, 72),
        new THREE.MeshStandardMaterial({ color: 0x54cfff, emissive: 0x159acb, emissiveIntensity: 1.35, metalness: 0.35, roughness: 0.3 })
      );
      bayRing.rotation.x = Math.PI / 2;
      bayRing.position.set(0, 0.075, 1);
      group.add(bayRing);
      const bayMarkers = [];
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const marker = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.055, 0.16),
          new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xffb24a : 0x4ed9ff, emissive: i % 3 === 0 ? 0xb95a12 : 0x087da8, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.35 })
        );
        marker.position.set(Math.cos(angle) * 4.55, 0.09, 1 + Math.sin(angle) * 4.55);
        marker.rotation.y = -angle;
        group.add(marker);
        bayMarkers.push(marker);
      }
      const vehicle = new THREE.Group();
      surveyRover = vehicle;
      const body = new THREE.Mesh(new THREE.BoxGeometry(5,1.1,3),sharedTrim);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2,1.1,1.8),accent);
      canopy.position.y=1;
      vehicle.add(body,canopy); vehicle.position.set(0,1.2,1); group.add(vehicle);
      // Dual high-current umbilical stations connect the parked rover to ship power.
      const powerUmbilicals = [];
      for (const side of [-1, 1]) {
        const station = new THREE.Group();
        station.position.set(side * 9.65, 0, 1);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 1.25), sharedTrim);
        plinth.position.y = 0.24;
        station.add(plinth);
        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.65, 0.78), sharedHull);
        cabinet.position.y = 1.72;
        station.add(cabinet);
        const display = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.72),
          new THREE.MeshStandardMaterial({ color: 0x12313e, emissive: 0x087da8, emissiveIntensity: 1.35, metalness: 0.2, roughness: 0.25 })
        );
        display.position.set(0, 1.95, 0.405);
        station.add(display);
        const status = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0x67f0b0, emissive: 0x20c982, emissiveIntensity: 2.0 })
        );
        status.position.set(0, 2.85, 0.12);
        station.add(status);
        const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 20), sharedTrim);
        socket.rotation.x = Math.PI / 2;
        socket.position.set(0, 1.0, 0.48);
        station.add(socket);
        group.add(station);
        const cableCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 9.2, 1.0, 1.0),
          new THREE.Vector3(side * 8.1, 0.42, 1.1),
          new THREE.Vector3(side * 6.4, 0.3, 1.35),
          new THREE.Vector3(side * 4.2, 0.42, 1.2),
          new THREE.Vector3(side * 2.75, 1.65, 1.0)
        ]);
        const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 48, 0.105, 10, false), sharedHull);
        group.add(cable);
        const cableTrace = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 48, 0.026, 7, false),
          new THREE.MeshStandardMaterial({ color: 0x52dcff, emissive: 0x159acb, emissiveIntensity: 1.55, metalness: 0.3, roughness: 0.28 })
        );
        group.add(cableTrace);
        const connector = new THREE.Group();
        connector.position.copy(cableCurve.getPoint(1));
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.62, 16), sharedTrim);
        grip.rotation.z = Math.PI / 2;
        connector.add(grip);
        const tip = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16),
          new THREE.MeshStandardMaterial({ color: 0x74eaff, emissive: 0x1ba8d2, emissiveIntensity: 2.2 })
        );
        tip.rotation.z = Math.PI / 2;
        tip.position.x = side * 0.34;
        connector.add(tip);
        group.add(connector);
        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0x9af4ff, emissive: 0x27cfff, emissiveIntensity: 2.8 })
        );
        group.add(pulse);
        powerUmbilicals.push({ cableCurve, cableTrace, connector, pulse, status, phase: side < 0 ? 0 : 0.5 });
      }
      // Paired articulated inspection arms perform a slow diagnostic sweep over the rover.
      const inspectionArms = [];
      for (const side of [-1, 1]) {
        const mount = new THREE.Group();
        mount.position.set(side * 10.55, 4.25, -2.7);
        const shoulderHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.72, 24), sharedTrim);
        shoulderHousing.rotation.z = Math.PI / 2;
        mount.add(shoulderHousing);
        const shoulder = new THREE.Group();
        shoulder.position.x = -side * 0.38;
        const upperArm = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.42), sharedHull);
        upperArm.position.x = -side * 1.12;
        shoulder.add(upperArm);
        const upperCable = new THREE.Mesh(
          new THREE.BoxGeometry(1.72, 0.09, 0.1),
          new THREE.MeshStandardMaterial({ color: 0x53dfff, emissive: 0x159acb, emissiveIntensity: 1.1, metalness: 0.45, roughness: 0.28 })
        );
        upperCable.position.set(-side * 1.12, 0.22, 0);
        shoulder.add(upperCable);
        const elbow = new THREE.Group();
        elbow.position.x = -side * 2.28;
        const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), accent);
        elbow.add(elbowJoint);
        const forearm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.27, 0.34), sharedTrim);
        forearm.position.x = -side * 0.82;
        elbow.add(forearm);
        const wrist = new THREE.Group();
        wrist.position.x = -side * 1.68;
        const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), sharedHull);
        wrist.add(wristJoint);
        const scanHead = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.52, 0.68),
          new THREE.MeshStandardMaterial({ color: 0x263f50, metalness: 0.82, roughness: 0.24 })
        );
        scanHead.position.y = -0.22;
        wrist.add(scanHead);
        const lens = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0x71eaff, emissive: 0x1aaed6, emissiveIntensity: 2.5, metalness: 0.2, roughness: 0.18 })
        );
        lens.position.set(0, -0.2, 0.36);
        wrist.add(lens);
        const scanBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.11, 3.6, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x49dfff, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
        );
        scanBeam.rotation.x = Math.PI / 2;
        scanBeam.position.set(0, -2.0, 1.95);
        wrist.add(scanBeam);
        elbow.add(wrist);
        shoulder.add(elbow);
        mount.add(shoulder);
        group.add(mount);
        const workLight = new THREE.PointLight(0x58dfff, 2.2, 7);
        workLight.position.set(0, -0.55, 0.5);
        wrist.add(workLight);
        inspectionArms.push({ shoulder, elbow, wrist, lens, scanBeam, workLight, side, phase: side < 0 ? 0.4 : 2.1 });
      }
      // Four optical alignment gates calibrate the rover's wheel geometry inside the service bay.
      const alignmentGates = [];
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          const gate = new THREE.Group();
          gate.position.set(x * 7.35, 0, 1 + z * 4.55);
          const foot = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 1.05), sharedTrim);
          foot.position.y = 0.16;
          gate.add(foot);
          const mast = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.65, 0.3), sharedHull);
          mast.position.y = 1.48;
          gate.add(mast);
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 20), accent);
          collar.rotation.z = Math.PI / 2;
          collar.position.y = 2.72;
          gate.add(collar);
          const scannerPivot = new THREE.Group();
          scannerPivot.position.set(-x * 0.18, 2.72, 0);
          const scannerHousing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 0.72), sharedTrim);
          scannerPivot.add(scannerHousing);
          const lens = new THREE.Mesh(
            new THREE.SphereGeometry(0.17, 16, 12),
            new THREE.MeshStandardMaterial({ color: 0x72f4ff, emissive: 0x19cce8, emissiveIntensity: 2.4, metalness: 0.15, roughness: 0.18 })
          );
          lens.position.set(0, -0.02, -0.39);
          scannerPivot.add(lens);
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.045, 6.8, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x4beaff, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
          );
          beam.rotation.x = Math.PI / 2;
          beam.position.set(0, -0.05, -3.35);
          scannerPivot.add(beam);
          gate.add(scannerPivot);
          const statusBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.72, 0.1),
            new THREE.MeshStandardMaterial({ color: 0x55efb0, emissive: 0x16b879, emissiveIntensity: 1.8 })
          );
          statusBar.position.set(0, 1.55, 0.19);
          gate.add(statusBar);
          const scanLight = new THREE.PointLight(0x4beaff, 1.5, 5);
          scanLight.position.set(0, 2.7, -0.45);
          scannerPivot.add(scanLight);
          group.add(gate);
          alignmentGates.push({ gate, scannerPivot, lens, beam, statusBar, scanLight, phase: (x + z) * 0.7 });
        }
      }
      // Six synchronized wheel-test rollers provide a dedicated mechanical drivetrain inspection station.
      const wheelTestRollers = [];
      const testPlatform = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.28, 5.2), sharedHull);
      testPlatform.position.set(0, 0.2, 1);
      group.add(testPlatform);
      const platformRails = [];
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 5.05), accent);
        rail.position.set(side * 3.78, 0.43, 1);
        group.add(rail);
        platformRails.push(rail);
      }
      for (const wheelX of [-2.45, 0, 2.45]) {
        for (const side of [-1, 1]) {
          const roller = new THREE.Group();
          roller.position.set(wheelX, 0.66, 1 + side * 1.58);
          const drum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.48, 0.48, 1.12, 28, 1, false),
            new THREE.MeshStandardMaterial({ color: 0x344b5b, metalness: 0.88, roughness: 0.26 })
          );
          drum.rotation.z = Math.PI / 2;
          roller.add(drum);
          const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.055, 10, 28), accent);
          leftRim.rotation.y = Math.PI / 2;
          leftRim.position.x = -0.53;
          roller.add(leftRim);
          const rightRim = leftRim.clone();
          rightRim.position.x = 0.53;
          roller.add(rightRim);
          const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.42, 16), sharedTrim);
          axle.rotation.z = Math.PI / 2;
          roller.add(axle);
          const sensor = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.16, 0.18),
            new THREE.MeshStandardMaterial({ color: 0x65eaff, emissive: 0x169fc4, emissiveIntensity: 1.8 })
          );
          sensor.position.set(0, 0.52, 0);
          roller.add(sensor);
          const support = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.42, 0.42), sharedTrim);
          support.position.y = -0.34;
          roller.add(support);
          group.add(roller);
          wheelTestRollers.push({ roller, drum, sensor, phase: wheelX * 0.2 + side * 0.65 });
        }
      }
      const testConsole = new THREE.Group();
      testConsole.position.set(5.25, 0, -3.2);
      const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.9), sharedTrim);
      consoleBase.position.y = 0.24;
      testConsole.add(consoleBase);
      const consoleScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.05, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x102b3b, emissive: 0x087da8, emissiveIntensity: 1.45, metalness: 0.2, roughness: 0.24 })
      );
      consoleScreen.position.set(0, 1.08, 0.47);
      testConsole.add(consoleScreen);
      const consoleLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0x64efb0, emissive: 0x1acb83, emissiveIntensity: 2 })
      );
      consoleLamp.position.set(0.42, 0.78, 0.5);
      testConsole.add(consoleLamp);
      group.add(testConsole);
      // Electrostatic dust-removal portal cleans the rover before it returns to the ship.
      const deconPortal = new THREE.Group();
      deconPortal.position.set(0, 0, 8.85);
      const portalFeet = [];
      for (const side of [-1, 1]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.1), sharedTrim);
        foot.position.set(side * 4.35, 0.18, 0);
        deconPortal.add(foot);
        const column = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, 0.5), sharedHull);
        column.position.set(side * 4.35, 1.95, 0);
        deconPortal.add(column);
        const inset = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 2.85, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x55e7ff, emissive: 0x139ec7, emissiveIntensity: 1.65, metalness: 0.25, roughness: 0.3 })
        );
        inset.position.set(side * 4.11, 1.95, 0.27);
        deconPortal.add(inset);
        portalFeet.push(inset);
      }
      const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.62, 0.72), sharedTrim);
      portalHeader.position.set(0, 3.82, 0);
      deconPortal.add(portalHeader);
      const headerLight = new THREE.Mesh(
        new THREE.BoxGeometry(7.85, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x6cecff, emissive: 0x1bb9e0, emissiveIntensity: 2.2 })
      );
      headerLight.position.set(0, 3.78, 0.39);
      deconPortal.add(headerLight);
      const emitterPods = [];
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const pod = new THREE.Group();
          pod.position.set(side * 4.02, 0.78 + i * 0.78, 0.42);
          const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 16), sharedTrim);
          housing.rotation.x = Math.PI / 2;
          pod.add(housing);
          const emitter = new THREE.Mesh(
            new THREE.SphereGeometry(0.13, 14, 12),
            new THREE.MeshStandardMaterial({ color: 0x78f5ff, emissive: 0x20c9e8, emissiveIntensity: 2.3, metalness: 0.1, roughness: 0.2 })
          );
          emitter.position.z = 0.24;
          pod.add(emitter);
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.23, 0.025, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0x48dfff, emissive: 0x0b8fb8, emissiveIntensity: 1.3 })
          );
          halo.position.z = 0.2;
          pod.add(halo);
          deconPortal.add(pod);
          emitterPods.push({ pod, emitter, halo, phase: i * 0.7 + (side < 0 ? 0 : 1.2) });
        }
      }
      const portalLight = new THREE.PointLight(0x48dfff, 2.5, 12);
      portalLight.position.set(0, 2.6, 0.8);
      deconPortal.add(portalLight);
      group.add(deconPortal);
      // Overhead service gantry with a slowly traversing maintenance trolley.
      const gantryRail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 18), sharedTrim);
      gantryRail.position.set(0, 7.35, -1.5);
      group.add(gantryRail);
      for (const x of [-0.48, 0.48]) {
        const railEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 18), accent);
        railEdge.position.set(x, 7.55, -1.5);
        group.add(railEdge);
      }
      const trolley = new THREE.Group();
      trolley.position.set(0, 7.0, -1.5);
      const trolleyBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 1.7), sharedTrim);
      trolley.add(trolleyBody);
      for (const x of [-0.72, 0.72]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12), accent);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.28, 0);
        trolley.add(wheel);
      }
      const hoistCable = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 8), sharedTrim);
      hoistCable.position.y = -1.62;
      trolley.add(hoistCable);
      const hoistHook = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 18, Math.PI * 1.55), accent);
      hoistHook.rotation.z = Math.PI;
      hoistHook.position.set(0, -3.05, 0);
      trolley.add(hoistHook);
      group.add(trolley);
      // Rotating amber service beacon mounted above the maintenance trolley.
      const beacon = new THREE.Group();
      beacon.position.set(0, 0.42, 0);
      const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.18, 12), sharedTrim);
      beacon.add(beaconBase);
      const beaconLens = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0xffa52f, emissive: 0xff7900, emissiveIntensity: 2.8, roughness: 0.22 })
      );
      beaconLens.position.y = 0.2;
      beacon.add(beaconLens);
      const beaconLight = new THREE.PointLight(0xff8a24, 2.2, 7);
      beaconLight.position.y = 0.25;
      beacon.add(beaconLight);
      trolley.add(beacon);
      // Focused work lamp illuminates the rover while the trolley moves.
      const workLamp = new THREE.SpotLight(0x9edfff, 34, 15, Math.PI / 5, 0.62, 1.4);
      workLamp.position.set(0, -0.18, 0.12);
      workLamp.target.position.set(0, -3.2, 0.25);
      workLamp.castShadow = false;
      trolley.add(workLamp);
      trolley.add(workLamp.target);
      // Twin blue floor guidance strips beneath the moving service gantry.
      const guideStrips = [];
      for (const side of [-1, 1]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.035, 1.35),
          new THREE.MeshStandardMaterial({ color: 0x42cfff, emissive: 0x087da8, emissiveIntensity: 1.8, metalness: 0.25, roughness: 0.32 })
        );
        strip.position.set(side * 1.25, -3.05, 0);
        trolley.add(strip);
        guideStrips.push(strip);
      }
      animatedHangarParts.push({ trolley, beacon, beaconLight, workLamp, guideStrips, hoistCable, hoistHook, dockIndicators, hydraulicLifts, powerUmbilicals, inspectionArms, alignmentGates, wheelTestRollers, testConsole, consoleLamp, deconPortal, portalFeet, headerLight, emitterPods, portalLight, bayRing, bayMarkers, phase: 0.7 });
      // Load the bundled NASA Opportunity rover in the hangar; retain the
      // lightweight placeholder if the offline asset cannot be decoded.
      loadRealModel('/assets/models/mars-rover-opportunity.glb').then(model => {
        // The room may be disposed while the bundled model is still loading.
        // Release the late asset instead of attaching it to a removed hangar.
        if (disposed) {
          const geometries = new Set();
          const materials = new Set();
          model.traverse(object => {
            if (!object.isMesh) return;
            if (object.geometry) geometries.add(object.geometry);
            const assigned = Array.isArray(object.material) ? object.material : [object.material];
            for (const material of assigned) if (material) materials.add(material);
          });
          for (const geometry of geometries) geometry.dispose();
          for (const material of materials) material.dispose();
          return;
        }
        fitModelToSize(model, 5.4);
        model.name = 'NASA Mars Exploration Rover Opportunity - Hangar Display';
        model.traverse(object => {
          if (!object.isMesh) return;
          object.castShadow = true;
          object.receiveShadow = true;
        });
        vehicle.add(model);
        body.visible = false;
        canopy.visible = false;
        vehicle.userData.realRoverLoaded = true;
      }).catch(error => {
        console.warn('Hangar rover asset unavailable; using the procedural display.', error);
      });
    } else if(id === 'quarters'){
      for(let i=0;i<3;i++){
        const bunk = new THREE.Mesh(new THREE.BoxGeometry(3.8,1.1,1.8),sharedTrim);
        bunk.position.set(-7+i*7,1.1,2.5); group.add(bunk);

        // Individual crew berth: recessed headboard, reading light and live status panel.
        const headboard = new THREE.Mesh(new THREE.BoxGeometry(3.95, 2.15, 0.34), sharedHull);
        headboard.position.set(-7+i*7, 2.05, 3.45);
        group.add(headboard);
        const berthLight = new THREE.Mesh(
          new THREE.BoxGeometry(2.9, 0.075, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x83d8b8, emissive: 0x36a982, emissiveIntensity: 1.15 })
        );
        berthLight.position.set(-7+i*7, 3.0, 3.23);
        group.add(berthLight);
        const statusPanel = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.62, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x153b43, emissive: 0x1a8790, emissiveIntensity: 0.8, metalness: 0.35, roughness: 0.25 })
        );
        statusPanel.position.set(-7+i*7+1.18, 2.25, 3.2);
        group.add(statusPanel);
        const statusBars = [];
        for (let bar = 0; bar < 4; bar++) {
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(0.56 - bar * 0.07, 0.045, 0.035),
            new THREE.MeshStandardMaterial({ color: 0x8cebd4, emissive: 0x2bba9c, emissiveIntensity: 1.3 })
          );
          line.position.set(-7+i*7+1.0, 2.42 - bar * 0.13, 3.13);
          group.add(line);
          statusBars.push(line);
        }
        const readingLamp = new THREE.PointLight(0x83d8b8, 1.4, 4.5);
        readingLamp.position.set(-7+i*7-1.1, 2.65, 3.0);
        group.add(readingLamp);
        animatedQuarterParts.push({ berthLight, statusPanel, statusBars, readingLamp, phase: i * 1.7 });
      }

      // Shared crew briefing table with a rotating three-dimensional mission hologram.
      const briefingStation = new THREE.Group();
      briefingStation.position.set(0, 0, -2.35);
      const briefingFoot = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.28, 40), sharedTrim);
      briefingFoot.position.y = 0.18;
      briefingStation.add(briefingFoot);
      const briefingColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.18, 24), sharedHull);
      briefingColumn.position.y = 0.88;
      briefingStation.add(briefingColumn);
      const briefingTop = new THREE.Mesh(
        new THREE.CylinderGeometry(1.72, 1.58, 0.2, 48),
        new THREE.MeshStandardMaterial({ color: 0x243c4a, metalness: 0.82, roughness: 0.24 })
      );
      briefingTop.position.y = 1.52;
      briefingStation.add(briefingTop);
      const briefingRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.045, 10, 56),
        new THREE.MeshStandardMaterial({ color: 0x6feaff, emissive: 0x159cc5, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.25 })
      );
      briefingRim.rotation.x = Math.PI / 2;
      briefingRim.position.y = 1.66;
      briefingStation.add(briefingRim);
      const holoGroup = new THREE.Group();
      holoGroup.position.y = 2.58;
      const holoMaterial = new THREE.MeshStandardMaterial({
        color: 0x43cfff, emissive: 0x087cae, emissiveIntensity: 1.35,
        transparent: true, opacity: 0.72, metalness: 0.12, roughness: 0.22,
        wireframe: true
      });
      const holoGlobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.78, 2), holoMaterial);
      holoGroup.add(holoGlobe);
      const holoEquator = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.018, 8, 64),
        new THREE.MeshStandardMaterial({ color: 0x8af2ff, emissive: 0x2acfff, emissiveIntensity: 2.0 })
      );
      holoEquator.rotation.x = Math.PI / 2;
      holoGroup.add(holoEquator);
      const holoMeridian = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.016, 8, 64),
        new THREE.MeshStandardMaterial({ color: 0x7de7ff, emissive: 0x1a9fd1, emissiveIntensity: 1.65 })
      );
      holoMeridian.rotation.y = Math.PI / 2;
      holoGroup.add(holoMeridian);
      const holoOrbit = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.012, 7, 72),
        new THREE.MeshStandardMaterial({ color: 0xb2f7ff, emissive: 0x36cfff, emissiveIntensity: 1.8 })
      );
      holoOrbit.rotation.set(0.72, 0.28, 0.18);
      holoGroup.add(holoOrbit);
      const holoMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x65eaff, emissiveIntensity: 3.2 })
      );
      holoMarker.position.set(0.92, 0.28, 0.55);
      holoGroup.add(holoMarker);
      briefingStation.add(holoGroup);
      const holoScanRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.34, 0.025, 8, 64),
        new THREE.MeshStandardMaterial({ color: 0x7cecff, emissive: 0x1daedb, emissiveIntensity: 1.7, transparent: true, opacity: 0.72 })
      );
      holoScanRing.rotation.x = Math.PI / 2;
      holoScanRing.position.y = 2.12;
      briefingStation.add(holoScanRing);
      for (let seatIndex = 0; seatIndex < 4; seatIndex++) {
        const angle = (seatIndex / 4) * Math.PI * 2 + Math.PI / 4;
        const seat = new THREE.Group();
        seat.position.set(Math.cos(angle) * 2.45, 0, Math.sin(angle) * 2.45);
        seat.rotation.y = -angle;
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), sharedTrim);
        cushion.position.y = 0.68;
        seat.add(cushion);
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.58, 16), sharedHull);
        pedestal.position.y = 0.36;
        seat.add(pedestal);
        const seatGlow = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.045, 0.68),
          new THREE.MeshStandardMaterial({ color: 0x6feaff, emissive: 0x159cc5, emissiveIntensity: 0.9 })
        );
        seatGlow.position.y = 0.83;
        seat.add(seatGlow);
        briefingStation.add(seat);
      }
      group.add(briefingStation);
      const briefingLight = new THREE.PointLight(0x3acfff, 2.2, 7.5);
      briefingLight.position.set(0, 3.0, -2.35);
      group.add(briefingLight);
      animatedQuarterParts.push({
        briefingStation, holoGroup, holoOrbit, holoScanRing, holoMarker,
        holoMaterial, briefingRim, briefingLight, phase: 0.9
      });

      // Compact crew galley: stocked nutrition dispenser, preparation counter and animated service indicators.
      const galley = new THREE.Group();
      galley.position.set(8.1, 0, 5.25);
      galley.rotation.y = -Math.PI / 2;
      const galleyBase = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.05, 1.45), sharedHull);
      galleyBase.position.y = 0.78;
      galley.add(galleyBase);
      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.13, 1.58), sharedTrim);
      counterTop.position.y = 1.36;
      galley.add(counterTop);
      const backsplash = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.75, 0.16), sharedTrim);
      backsplash.position.set(0, 2.2, -0.63);
      galley.add(backsplash);
      const dispenser = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.25, 0.82), sharedHull);
      dispenser.position.set(-1.28, 2.48, -0.05);
      galley.add(dispenser);
      const dispenserScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x082331, emissive: 0x087da8, emissiveIntensity: 1.25, metalness: 0.12, roughness: 0.25 })
      );
      dispenserScreen.position.set(-1.28, 2.83, 0.37);
      galley.add(dispenserScreen);
      const dispenseSlot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.12), sharedTrim);
      dispenseSlot.position.set(-1.28, 2.18, 0.43);
      galley.add(dispenseSlot);
      const statusLights = [];
      for (let i = 0; i < 4; i++) {
        const light = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 10, 8),
          new THREE.MeshStandardMaterial({ color: i % 2 ? 0x83d8b8 : 0x45dafa, emissive: i % 2 ? 0x168a65 : 0x087da8, emissiveIntensity: 1.4 })
        );
        light.position.set(-1.53 + i * 0.17, 1.82, 0.42);
        galley.add(light);
        statusLights.push(light);
      }
      // Three sealed ration canisters sit in a recessed illuminated rack.
      const rationRack = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.12, 0.42), sharedHull);
      rationRack.position.set(0.78, 2.55, -0.47);
      galley.add(rationRack);
      for (let i = 0; i < 3; i++) {
        const canister = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.82, 18),
          new THREE.MeshStandardMaterial({ color: [0x5c9d9a, 0xb08b62, 0x7188a8][i], metalness: 0.48, roughness: 0.32 })
        );
        canister.position.set(0.22 + i * 0.55, 2.58, -0.18);
        galley.add(canister);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.08, 18), accent);
        cap.position.set(0.22 + i * 0.55, 3.03, -0.18);
        galley.add(cap);
      }
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.58, 12), sharedTrim);
      tap.rotation.z = Math.PI / 2;
      tap.position.set(0.35, 1.82, 0.24);
      galley.add(tap);
      const tapGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x6feaff, emissive: 0x159cc5, emissiveIntensity: 2.0 })
      );
      tapGlow.position.set(0.64, 1.82, 0.24);
      galley.add(tapGlow);
      const galleyLight = new THREE.PointLight(0x45dafa, 1.4, 5.5);
      galleyLight.position.set(0, 2.55, 0.7);
      galley.add(galleyLight);
      group.add(galley);
      animatedQuarterParts.push({ galley, statusLights, tapGlow, galleyLight, phase: 2.1 });

      // Panoramic observation viewport with a layered 3D starfield and distant ringed world.
      const viewport = new THREE.Group();
      viewport.position.set(0, 4.95, -11.48);
      const viewportFrame = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.25, 0.42), sharedTrim);
      viewport.add(viewportFrame);
      const viewportGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(9.72, 4.58),
        new THREE.MeshStandardMaterial({
          color: 0x071827, emissive: 0x061a2b, emissiveIntensity: 0.8,
          metalness: 0.38, roughness: 0.16, transparent: true, opacity: 0.96
        })
      );
      viewportGlass.position.z = 0.23;
      viewport.add(viewportGlass);
      const viewportInner = new THREE.Mesh(
        new THREE.BoxGeometry(9.9, 4.76, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x193b4b, metalness: 0.78, roughness: 0.24 })
      );
      viewportInner.position.z = 0.16;
      viewport.add(viewportInner);
      const panorama = new THREE.Group();
      panorama.position.z = 0.31;
      const starMaterial = new THREE.MeshBasicMaterial({ color: 0xc8efff });
      const starGeometry = new THREE.SphereGeometry(0.026, 6, 5);
      const stars = [];
      for (let i = 0; i < 76; i++) {
        const star = new THREE.Mesh(starGeometry, starMaterial);
        const x = -4.55 + ((i * 37) % 91) / 10;
        const y = -2.05 + ((i * 23) % 41) / 10;
        star.position.set(x, y, -0.04 - (i % 5) * 0.018);
        star.scale.setScalar(0.55 + (i % 4) * 0.32);
        panorama.add(star);
        stars.push({ mesh: star, phase: i * 0.71 });
      }
      const distantPlanet = new THREE.Group();
      distantPlanet.position.set(2.55, 0.08, -0.18);
      const planetBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 40, 28),
        new THREE.MeshStandardMaterial({
          color: 0x426c83, emissive: 0x102c43, emissiveIntensity: 0.42,
          metalness: 0.12, roughness: 0.82
        })
      );
      distantPlanet.add(planetBody);
      const planetAtmosphere = new THREE.Mesh(
        new THREE.TorusGeometry(0.98, 0.045, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0x68dfff, transparent: true, opacity: 0.72 })
      );
      planetAtmosphere.rotation.x = 0.42;
      distantPlanet.add(planetAtmosphere);
      const planetRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.075, 8, 72),
        new THREE.MeshStandardMaterial({ color: 0x9bb8c5, metalness: 0.58, roughness: 0.48, emissive: 0x263e50, emissiveIntensity: 0.35 })
      );
      planetRing.rotation.set(1.18, 0.16, -0.18);
      distantPlanet.add(planetRing);
      panorama.add(distantPlanet);
      const viewportGlow = new THREE.Mesh(
        new THREE.BoxGeometry(9.95, 0.055, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x6feaff, emissive: 0x159cc5, emissiveIntensity: 1.5 })
      );
      viewportGlow.position.set(0, -2.47, 0.22);
      viewport.add(viewportGlow);
      viewport.add(panorama);
      for (const x of [-5.12, 5.12]) {
        const sideBrace = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.15, 0.28), sharedHull);
        sideBrace.position.set(x, 0, 0.24);
        viewport.add(sideBrace);
      }
      const viewportLamp = new THREE.PointLight(0x3acfff, 1.0, 8.5);
      viewportLamp.position.set(0, 0, 0.95);
      viewport.add(viewportLamp);
      group.add(viewport);
      animatedQuarterParts.push({ viewport, stars, distantPlanet, planetAtmosphere, planetRing, viewportGlow, viewportLamp, phase: 1.35 });

      // Three-tier hydroponic grow rack gives the crew a living food-production corner.
      const hydroponics = new THREE.Group();
      hydroponics.position.set(-9.45, 0, 3.35);
      const hydroFrameMat = new THREE.MeshStandardMaterial({ color: 0x334b59, metalness: 0.76, roughness: 0.31 });
      const growTrayMat = new THREE.MeshStandardMaterial({ color: 0x182e38, metalness: 0.42, roughness: 0.48 });
      const growLightMat = new THREE.MeshStandardMaterial({ color: 0x78e6ff, emissive: 0x269dc5, emissiveIntensity: 1.65 });
      for (const x of [-0.72, 0.72]) {
        for (const z of [-1.72, 1.72]) {
          const upright = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.65, 0.12), hydroFrameMat);
          upright.position.set(x, 1.85, z);
          hydroponics.add(upright);
        }
      }
      const growLights = [];
      const leaves = [];
      const nutrientPipes = [];
      for (let tier = 0; tier < 3; tier++) {
        const y = 0.62 + tier * 1.18;
        const tray = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 3.72), growTrayMat);
        tray.position.set(0, y, 0);
        hydroponics.add(tray);
        const nutrientLine = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 3.48, 10),
          new THREE.MeshStandardMaterial({ color: 0x48b9c6, emissive: 0x0b5363, emissiveIntensity: 0.65, metalness: 0.62 })
        );
        nutrientLine.rotation.x = Math.PI / 2;
        nutrientLine.position.set(0.54, y - 0.17, 0);
        hydroponics.add(nutrientLine);
        nutrientPipes.push(nutrientLine);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.075, 3.5), growLightMat);
        lamp.position.set(0, y + 0.43, 0);
        hydroponics.add(lamp);
        growLights.push(lamp);
        for (let plantIndex = 0; plantIndex < 3; plantIndex++) {
          const plant = new THREE.Group();
          const z = -1.12 + plantIndex * 1.12;
          plant.position.set((plantIndex % 2 ? 0.18 : -0.18), y + 0.12, z);
          const rootPod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.24, 0.25, 12),
            new THREE.MeshStandardMaterial({ color: 0x526c62, metalness: 0.22, roughness: 0.78 })
          );
          rootPod.position.y = 0.1;
          plant.add(rootPod);
          const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.055, 0.62, 8),
            new THREE.MeshStandardMaterial({ color: 0x527d54, roughness: 0.84 })
          );
          stem.position.y = 0.48;
          plant.add(stem);
          for (let leafIndex = 0; leafIndex < 4; leafIndex++) {
            const leaf = new THREE.Mesh(
              new THREE.SphereGeometry(0.22, 12, 9),
              new THREE.MeshStandardMaterial({ color: [0x4d9a65, 0x6dbb72, 0x347d59][(plantIndex + leafIndex) % 3], roughness: 0.82 })
            );
            const angle = leafIndex * Math.PI * 0.5 + plantIndex * 0.4;
            leaf.position.set(Math.cos(angle) * 0.19, 0.58 + (leafIndex % 2) * 0.12, Math.sin(angle) * 0.19);
            leaf.scale.set(0.62, 0.42, 1.25);
            leaf.rotation.z = Math.cos(angle) * 0.42;
            leaf.rotation.y = angle;
            plant.add(leaf);
            leaves.push({ mesh: leaf, phase: tier * 1.7 + plantIndex * 0.8 + leafIndex * 0.5 });
          }
          hydroponics.add(plant);
        }
      }
      const nutrientReservoir = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.72, 20),
        new THREE.MeshStandardMaterial({ color: 0x385c68, metalness: 0.68, roughness: 0.28 })
      );
      nutrientReservoir.position.set(0.98, 0.56, 0);
      hydroponics.add(nutrientReservoir);
      const reservoirGauge = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x76f0d0, emissive: 0x24bd91, emissiveIntensity: 1.7 })
      );
      reservoirGauge.position.set(0.98, 0.63, 0.36);
      hydroponics.add(reservoirGauge);
      const growLamp = new THREE.PointLight(0x5be4bb, 1.1, 5.5);
      growLamp.position.set(0, 2.85, 0);
      hydroponics.add(growLamp);
      group.add(hydroponics);
      animatedQuarterParts.push({ hydroponics, growLights, leaves, nutrientPipes, reservoirGauge, growLamp, phase: 0.85 });

      // Environmental life-support console: atmosphere, humidity and water-loop telemetry.
      const lifeSupport = new THREE.Group();
      lifeSupport.position.set(11.18, 3.35, 1.25);
      lifeSupport.rotation.y = -Math.PI / 2;
      const lifePanel = new THREE.Mesh(new THREE.BoxGeometry(3.75, 2.65, 0.34), sharedTrim);
      lifeSupport.add(lifePanel);
      const lifeInset = new THREE.Mesh(
        new THREE.BoxGeometry(3.48, 2.38, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x102431, metalness: 0.58, roughness: 0.3 })
      );
      lifeInset.position.z = 0.2;
      lifeSupport.add(lifeInset);
      const lifeScreenMat = new THREE.MeshStandardMaterial({
        color: 0x082331, emissive: 0x087da8, emissiveIntensity: 0.95,
        metalness: 0.18, roughness: 0.22
      });
      const lifeScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.76), lifeScreenMat);
      lifeScreen.position.set(0, 0.68, 0.27);
      lifeSupport.add(lifeScreen);
      const screenGrid = [];
      for (let i = 0; i < 5; i++) {
        const trace = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.025, 0.018),
          new THREE.MeshBasicMaterial({ color: i % 2 ? 0x42c9df : 0x70efca })
        );
        trace.position.set(0, 0.91 - i * 0.13, 0.29);
        lifeSupport.add(trace);
        screenGrid.push(trace);
      }
      const gaugeNeedles = [];
      const gaugeRims = [];
      for (let i = 0; i < 3; i++) {
        const x = -1.22 + i * 1.22;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.055, 8, 36),
          new THREE.MeshStandardMaterial({ color: 0x83d8b8, emissive: 0x168a65, emissiveIntensity: 0.8, metalness: 0.65 })
        );
        rim.position.set(x, -0.62, 0.28);
        lifeSupport.add(rim);
        gaugeRims.push(rim);
        const dialFace = new THREE.Mesh(
          new THREE.CircleGeometry(0.29, 28),
          new THREE.MeshStandardMaterial({ color: 0x142e3a, emissive: 0x06151e, emissiveIntensity: 0.4 })
        );
        dialFace.position.set(x, -0.62, 0.275);
        lifeSupport.add(dialFace);
        for (let tick = 0; tick < 7; tick++) {
          const angle = -Math.PI * 0.78 + tick * Math.PI * 0.26;
          const mark = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.025), accent);
          mark.position.set(x + Math.cos(angle) * 0.235, -0.62 + Math.sin(angle) * 0.235, 0.31);
          mark.rotation.z = angle - Math.PI / 2;
          lifeSupport.add(mark);
        }
        const needle = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.25, 0.035),
          new THREE.MeshStandardMaterial({ color: 0xffc77b, emissive: 0x8d4b16, emissiveIntensity: 0.75 })
        );
        needle.position.set(x, -0.56, 0.34);
        needle.rotation.z = -0.55 + i * 0.38;
        lifeSupport.add(needle);
        gaugeNeedles.push(needle);
      }
      const ventHousing = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.38, 0.22), sharedHull);
      ventHousing.position.set(0, -1.48, 0.19);
      lifeSupport.add(ventHousing);
      const ventSlats = [];
      for (let i = 0; i < 9; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.29, 0.09), sharedTrim);
        slat.position.set(-1.16 + i * 0.29, -1.48, 0.34);
        slat.rotation.z = -0.22;
        lifeSupport.add(slat);
        ventSlats.push(slat);
      }
      const lifeStatusLights = [];
      for (let i = 0; i < 3; i++) {
        const status = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 10, 8),
          new THREE.MeshStandardMaterial({ color: [0x6ce5c0, 0x58d5ff, 0xffc36c][i], emissive: [0x168a65, 0x087da8, 0x8d5a18][i], emissiveIntensity: 1.3 })
        );
        status.position.set(1.42, 0.88 - i * 0.28, 0.3);
        lifeSupport.add(status);
        lifeStatusLights.push(status);
      }
      const lifePipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 2.4, 12),
        new THREE.MeshStandardMaterial({ color: 0x4b9da6, emissive: 0x12545e, emissiveIntensity: 0.6, metalness: 0.72 })
      );
      lifePipe.position.set(-1.95, 0.05, -0.02);
      lifePipe.rotation.z = Math.PI / 2;
      lifeSupport.add(lifePipe);
      const lifeConsoleLamp = new THREE.PointLight(0x53d8d0, 1.35, 5.8);
      lifeConsoleLamp.position.set(0, 0.3, 0.8);
      lifeSupport.add(lifeConsoleLamp);
      group.add(lifeSupport);
      animatedQuarterParts.push({ lifeSupport, lifeScreen, screenGrid, gaugeNeedles, gaugeRims, ventSlats, lifeStatusLights, lifeConsoleLamp, phase: 2.75 });

      // Compact crew medical bay with a diagnostic cradle and animated scan arch.
      const medBay = new THREE.Group();
      medBay.position.set(8.95, 0, -5.25);
      const medBase = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.42, 2.45), sharedHull);
      medBase.position.y = 0.22;
      medBay.add(medBase);
      const medCushion = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.34, 1.78),
        new THREE.MeshStandardMaterial({ color: 0x315463, metalness: 0.24, roughness: 0.68 })
      );
      medCushion.position.set(0, 0.61, 0.05);
      medBay.add(medCushion);
      const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.72), sharedTrim);
      headRest.position.set(0, 0.83, -0.72);
      medBay.add(headRest);
      const scanArch = new THREE.Group();
      scanArch.position.set(0, 1.45, 0.06);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.105, 12, 52, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x537b89, metalness: 0.82, roughness: 0.24 })
      );
      arch.rotation.z = Math.PI;
      scanArch.add(arch);
      const scanBand = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.035, 8, 52, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x69e5ff, emissive: 0x159cc5, emissiveIntensity: 1.65, metalness: 0.42 })
      );
      scanBand.rotation.z = Math.PI;
      scanBand.position.z = 0.035;
      scanArch.add(scanBand);
      const scanEmitters = [];
      for (let i = 0; i < 7; i++) {
        const angle = Math.PI + (i / 6) * Math.PI;
        const emitter = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0x9af5ff, emissive: 0x22bde5, emissiveIntensity: 1.8 })
        );
        emitter.position.set(Math.cos(angle) * 1.18, Math.sin(angle) * 1.18, 0.08);
        scanArch.add(emitter);
        scanEmitters.push(emitter);
      }
      medBay.add(scanArch);
      const medConsole = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.05, 0.22), sharedTrim);
      medConsole.position.set(1.65, 1.35, -0.28);
      medBay.add(medConsole);
      const medDisplayMat = new THREE.MeshStandardMaterial({
        color: 0x092331, emissive: 0x087da8, emissiveIntensity: 1.1,
        metalness: 0.18, roughness: 0.22
      });
      const medDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.66), medDisplayMat);
      medDisplay.position.set(1.65, 1.42, -0.155);
      medBay.add(medDisplay);
      const pulseTrace = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.035, 0.025),
        new THREE.MeshBasicMaterial({ color: 0x72f2cf })
      );
      pulseTrace.position.set(1.65, 1.42, -0.125);
      medBay.add(pulseTrace);
      const medDrawers = [];
      for (let i = 0; i < 3; i++) {
        const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.42), sharedTrim);
        drawer.position.set(-1.25 + i * 0.05, 0.72 + i * 0.38, -0.72);
        medBay.add(drawer);
        const drawerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.055), accent);
        drawerHandle.position.set(-1.25 + i * 0.05, 0.72 + i * 0.38, -0.48);
        medBay.add(drawerHandle);
        medDrawers.push(drawer);
      }
      const medLamp = new THREE.PointLight(0x52dfff, 1.6, 6.5);
      medLamp.position.set(0, 2.55, 0.15);
      medBay.add(medLamp);
      const medStatus = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x74f0ce, emissive: 0x20b98b, emissiveIntensity: 1.7 })
      );
      medStatus.position.set(1.65, 0.76, -0.1);
      medBay.add(medStatus);
      group.add(medBay);
      animatedQuarterParts.push({ scanArch, scanBand, scanEmitters, medDisplay, pulseTrace, medDrawers, medLamp, medStatus, phase: 3.4 });

      // Compact stationary conditioning cycle with a powered flywheel and live telemetry.
      const cycle = new THREE.Group();
      cycle.position.set(-9.35, 0, -5.55);
      const cycleMetal = new THREE.MeshStandardMaterial({ color: 0x526d7b, metalness: 0.82, roughness: 0.26 });
      const cycleDark = new THREE.MeshStandardMaterial({ color: 0x172a34, metalness: 0.48, roughness: 0.46 });
      const cycleGlow = new THREE.MeshStandardMaterial({ color: 0x74e8ff, emissive: 0x168db4, emissiveIntensity: 1.45 });
      const cycleBase = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 1.25), cycleDark);
      cycleBase.position.y = 0.16;
      cycle.add(cycleBase);
      const baseRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 2.25), cycleMetal);
      baseRail.position.set(0, 0.28, 0);
      cycle.add(baseRail);
      const framePost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.72, 12), cycleMetal);
      framePost.position.set(0.28, 1.03, 0.18);
      framePost.rotation.z = -0.24;
      cycle.add(framePost);
      const frameBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.65, 10), cycleMetal);
      frameBrace.position.set(-0.38, 0.85, -0.08);
      frameBrace.rotation.z = 0.64;
      cycle.add(frameBrace);
      const flywheel = new THREE.Group();
      flywheel.position.set(0.02, 0.82, 0.22);
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.085, 12, 48), cycleMetal);
      flywheel.add(wheelRim);
      const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20), cycleGlow);
      wheelHub.rotation.x = Math.PI / 2;
      flywheel.add(wheelHub);
      for (let spoke = 0; spoke < 8; spoke++) {
        const angle = spoke * Math.PI / 4;
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.02, 0.055), cycleMetal);
        strut.position.set(Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0);
        strut.rotation.z = angle;
        flywheel.add(strut);
      }
      cycle.add(flywheel);
      const crank = new THREE.Group();
      crank.position.set(0.02, 0.82, 0.36);
      const crankAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.32, 16), cycleGlow);
      crankAxle.rotation.x = Math.PI / 2;
      crank.add(crankAxle);
      const pedals = [];
      for (let side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.075), cycleMetal);
        arm.position.y = side * 0.31;
        crank.add(arm);
        const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.22), cycleDark);
        pedal.position.set(0, side * 0.62, side * 0.1);
        crank.add(pedal);
        pedals.push(pedal);
      }
      cycle.add(crank);
      const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.72, 12), cycleMetal);
      seatPost.position.set(-0.78, 1.05, -0.1);
      seatPost.rotation.z = -0.12;
      cycle.add(seatPost);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.48), cycleDark);
      saddle.position.set(-0.78, 1.43, -0.1);
      cycle.add(saddle);
      const handleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.62, 12), cycleMetal);
      handleStem.position.set(0.92, 1.48, -0.08);
      handleStem.rotation.z = -0.18;
      cycle.add(handleStem);
      const handleBar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 32, Math.PI), cycleMetal);
      handleBar.rotation.z = Math.PI;
      handleBar.position.set(1.02, 1.78, -0.08);
      cycle.add(handleBar);
      const cycleConsole = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.16), cycleDark);
      cycleConsole.position.set(1.05, 2.08, -0.02);
      cycle.add(cycleConsole);
      const cycleScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), cycleGlow);
      cycleScreen.position.set(1.05, 2.08, 0.068);
      cycle.add(cycleScreen);
      const cyclePulse = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.025), new THREE.MeshBasicMaterial({ color: 0x9af5ff }));
      cyclePulse.position.set(1.05, 2.08, 0.09);
      cycle.add(cyclePulse);
      const cycleLamp = new THREE.PointLight(0x4dd7ee, 0.9, 4.5);
      cycleLamp.position.set(0.7, 2.1, 0.3);
      cycle.add(cycleLamp);
      group.add(cycle);
      animatedQuarterParts.push({ flywheel, crank, pedals, cycleScreen, cyclePulse, cycleLamp, phase: 4.15 });

      // Emergency response cabinet with sealed kits, pressure gauges and animated readiness beacons.
      const emergencyCabinet = new THREE.Group();
      emergencyCabinet.position.set(0, 0, 8.65);
      const cabinetShell = new THREE.MeshStandardMaterial({ color: 0x3a4b55, metalness: 0.78, roughness: 0.3 });
      const cabinetDark = new THREE.MeshStandardMaterial({ color: 0x14232c, metalness: 0.42, roughness: 0.5 });
      const cabinetRed = new THREE.MeshStandardMaterial({ color: 0x9d3d3b, emissive: 0x4b1111, emissiveIntensity: 0.55, metalness: 0.35 });
      const cabinetFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.45, 0.48), cabinetShell);
      cabinetFrame.position.set(0, 2.15, 0);
      emergencyCabinet.add(cabinetFrame);
      const cabinetInset = new THREE.Mesh(new THREE.BoxGeometry(4.08, 3.12, 0.12), cabinetDark);
      cabinetInset.position.set(0, 2.15, 0.3);
      emergencyCabinet.add(cabinetInset);
      const cabinetDoors = [];
      for (let side of [-1, 1]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.82, 0.13), cabinetRed);
        door.position.set(side * 0.98, 2.15, 0.39);
        emergencyCabinet.add(door);
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 1.15, 0.045),
          new THREE.MeshStandardMaterial({ color: 0x193c48, emissive: 0x0c5c72, emissiveIntensity: 0.55, transparent: true, opacity: 0.82 })
        );
        window.position.set(side * 0.98, 2.35, 0.48);
        emergencyCabinet.add(window);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), cabinetShell);
        handle.position.set(side * 0.18, 2.12, 0.52);
        emergencyCabinet.add(handle);
        cabinetDoors.push({ door, window });
      }
      const kitColors = [0xe6e9df, 0x77c9d5, 0xe5b65c, 0x9eb4c4];
      const sealedKits = [];
      for (let i = 0; i < 4; i++) {
        const kit = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.68, 0.22),
          new THREE.MeshStandardMaterial({ color: kitColors[i], metalness: 0.22, roughness: 0.62 })
        );
        kit.position.set(-0.78 + i * 0.52, 2.25 + (i % 2) * 0.1, 0.55);
        emergencyCabinet.add(kit);
        const kitBand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.24), cabinetRed);
        kitBand.position.set(kit.position.x, kit.position.y, 0.57);
        emergencyCabinet.add(kitBand);
        sealedKits.push(kit);
      }
      const cabinetGaugeRims = [];
      const cabinetNeedles = [];
      for (let i = 0; i < 2; i++) {
        const x = -1.08 + i * 2.16;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.28, 0.045, 8, 32),
          new THREE.MeshStandardMaterial({ color: 0x8de8ef, emissive: 0x167f91, emissiveIntensity: 0.9 })
        );
        rim.position.set(x, 0.78, 0.38);
        emergencyCabinet.add(rim);
        cabinetGaugeRims.push(rim);
        const needle = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.2, 0.04),
          new THREE.MeshStandardMaterial({ color: 0xffd28c, emissive: 0x8b511a, emissiveIntensity: 0.75 })
        );
        needle.position.set(x, 0.81, 0.44);
        emergencyCabinet.add(needle);
        cabinetNeedles.push(needle);
      }
      const readinessLights = [];
      for (let i = 0; i < 3; i++) {
        const light = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 12, 10),
          new THREE.MeshStandardMaterial({ color: [0x6ce5c0, 0x68dfff, 0xffc36c][i], emissive: [0x168a65, 0x087da8, 0x8d5a18][i], emissiveIntensity: 1.4 })
        );
        light.position.set(-0.34 + i * 0.34, 0.32, 0.42);
        emergencyCabinet.add(light);
        readinessLights.push(light);
      }
      const cabinetLabel = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.24, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1a303b, emissive: 0x15556a, emissiveIntensity: 0.75 })
      );
      cabinetLabel.position.set(0, 3.65, 0.29);
      emergencyCabinet.add(cabinetLabel);
      const cabinetLamp = new THREE.PointLight(0x56dce8, 1.0, 5.2);
      cabinetLamp.position.set(0, 3.35, 0.85);
      emergencyCabinet.add(cabinetLamp);
      group.add(emergencyCabinet);
      animatedQuarterParts.push({ cabinetDoors, cabinetGaugeRims, cabinetNeedles, readinessLights, sealedKits, cabinetLabel, cabinetLamp, phase: 5.2 });

      // Private hygiene pod: enclosed wash compartment, recirculating shower and animated water telemetry.
      const hygienePod = new THREE.Group();
      hygienePod.position.set(9.25, 0, 5.45);
      const podFrameMat = new THREE.MeshStandardMaterial({ color: 0x607783, metalness: 0.84, roughness: 0.24 });
      const podGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x67b9c8, metalness: 0.12, roughness: 0.12, transmission: 0.72, transparent: true, opacity: 0.34, thickness: 0.08 });
      const podDarkMat = new THREE.MeshStandardMaterial({ color: 0x172a34, metalness: 0.56, roughness: 0.38 });
      const podLightMat = new THREE.MeshStandardMaterial({ color: 0x80e9f4, emissive: 0x147f9b, emissiveIntensity: 1.25 });
      const podFloor = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.18, 3.05), podDarkMat);
      podFloor.position.y = 0.12;
      hygienePod.add(podFloor);
      const podWallBack = new THREE.Mesh(new THREE.BoxGeometry(3.12, 2.85, 0.12), podGlassMat);
      podWallBack.position.set(0, 1.58, -1.42);
      hygienePod.add(podWallBack);
      const podWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.85, 2.82), podGlassMat);
      podWallLeft.position.set(-1.5, 1.58, 0);
      hygienePod.add(podWallLeft);
      const podWallRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.85, 2.82), podGlassMat);
      podWallRight.position.set(1.5, 1.58, 0);
      hygienePod.add(podWallRight);
      const podTopRail = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 3.12), podFrameMat);
      podTopRail.position.set(0, 3.03, 0);
      hygienePod.add(podTopRail);
      const podCornerPosts = [];
      for (const x of [-1.52, 1.52]) {
        for (const z of [-1.42, 1.42]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.98, 0.11), podFrameMat);
          post.position.set(x, 1.57, z);
          hygienePod.add(post);
          podCornerPosts.push(post);
        }
      }
      const showerHeadStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 12), podFrameMat);
      showerHeadStem.position.set(0, 2.78, -0.62);
      hygienePod.add(showerHeadStem);
      const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.14, 24), podFrameMat);
      showerHead.position.set(0, 2.46, -0.62);
      hygienePod.add(showerHead);
      const showerNozzles = [];
      for (let i = 0; i < 13; i++) {
        const nozzle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), podLightMat);
        const angle = i * 2.399;
        const radius = 0.08 + (i % 4) * 0.075;
        nozzle.position.set(Math.cos(angle) * radius, 2.37, -0.62 + Math.sin(angle) * radius);
        hygienePod.add(nozzle);
        showerNozzles.push(nozzle);
      }
      const showerDroplets = [];
      const dropletMat = new THREE.MeshStandardMaterial({ color: 0x7de9f4, emissive: 0x126d91, emissiveIntensity: 0.75, transparent: true, opacity: 0.76 });
      for (let i = 0; i < 18; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 3) * 0.009, 7, 6), dropletMat);
        drop.position.set(Math.sin(i * 7.13) * 0.27, 1.1 + (i % 6) * 0.19, -0.62 + Math.cos(i * 3.7) * 0.24);
        hygienePod.add(drop);
        showerDroplets.push({ mesh: drop, phase: i * 0.73 });
      }
      const podDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.035, 24), podFrameMat);
      podDrain.position.set(0, 0.23, 0.28);
      hygienePod.add(podDrain);
      const drainGlow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), podLightMat);
      drainGlow.rotation.x = Math.PI / 2;
      drainGlow.position.set(0, 0.26, 0.28);
      hygienePod.add(drainGlow);
      const podBench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.46), podDarkMat);
      podBench.position.set(0.72, 0.72, 0.78);
      hygienePod.add(podBench);
      const towelRack = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10), podFrameMat);
      towelRack.rotation.z = Math.PI / 2;
      towelRack.position.set(-0.78, 1.35, 0.92);
      hygienePod.add(towelRack);
      const foldedTowel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.32), new THREE.MeshStandardMaterial({ color: 0xd4e3e3, roughness: 0.86 }));
      foldedTowel.position.set(-0.78, 1.48, 0.92);
      hygienePod.add(foldedTowel);
      const hygieneConsole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.16), podDarkMat);
      hygieneConsole.position.set(1.72, 1.18, 0.18);
      hygienePod.add(hygieneConsole);
      const hygieneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.58), podLightMat);
      hygieneScreen.position.set(1.72, 1.22, 0.272);
      hygienePod.add(hygieneScreen);
      const hygieneBars = [];
      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.025), new THREE.MeshBasicMaterial({ color: 0xc5fbff }));
        bar.position.set(1.72, 1.38 - i * 0.13, 0.29);
        hygienePod.add(bar);
        hygieneBars.push(bar);
      }
      const waterLoopPipe = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 28), podFrameMat);
      waterLoopPipe.position.set(-1.82, 2.35, -0.5);
      waterLoopPipe.rotation.y = Math.PI / 2;
      hygienePod.add(waterLoopPipe);
      const podLamp = new THREE.PointLight(0x62dce9, 1.25, 5.5);
      podLamp.position.set(0, 2.6, 0.1);
      hygienePod.add(podLamp);
      group.add(hygienePod);
      animatedQuarterParts.push({ showerNozzles, showerDroplets, drainGlow, hygieneScreen, hygieneBars, waterLoopPipe, podLamp, phase: 6.1 });

      // Crew laundry and suit-care station with two animated sealed drum units.
      const laundryStation = new THREE.Group();
      laundryStation.position.set(4.65, 0, 8.25);
      const laundryShell = new THREE.MeshStandardMaterial({ color: 0x536975, metalness: 0.82, roughness: 0.28 });
      const laundryDark = new THREE.MeshStandardMaterial({ color: 0x172832, metalness: 0.52, roughness: 0.42 });
      const laundryGlass = new THREE.MeshPhysicalMaterial({ color: 0x65c6d6, metalness: 0.18, roughness: 0.16, transmission: 0.62, transparent: true, opacity: 0.58 });
      const laundryGlow = new THREE.MeshStandardMaterial({ color: 0x7be8ef, emissive: 0x16859b, emissiveIntensity: 1.3 });
      const laundryBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 1.3), laundryDark);
      laundryBase.position.set(0, 0.12, 0);
      laundryStation.add(laundryBase);
      const laundryDrums = [];
      const laundryStatus = [];
      for (let i = 0; i < 2; i++) {
        const x = -0.95 + i * 1.9;
        const housing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.85, 1.12), laundryShell);
        housing.position.set(x, 1.08, 0);
        laundryStation.add(housing);
        const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.22, 0.12), laundryDark);
        frontPanel.position.set(x, 1.0, 0.62);
        laundryStation.add(frontPanel);
        const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.095, 12, 40), laundryShell);
        outerRim.position.set(x, 0.92, 0.72);
        laundryStation.add(outerRim);
        const glassDoor = new THREE.Mesh(new THREE.CircleGeometry(0.405, 40), laundryGlass);
        glassDoor.position.set(x, 0.92, 0.735);
        laundryStation.add(glassDoor);
        const drum = new THREE.Group();
        drum.position.set(x, 0.92, 0.76);
        const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 32), laundryGlow);
        drum.add(innerRim);
        for (let vane = 0; vane < 5; vane++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.53, 0.035), laundryShell);
          fin.rotation.z = vane * Math.PI * 2 / 5;
          drum.add(fin);
        }
        laundryStation.add(drum);
        laundryDrums.push(drum);
        const topDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.055), laundryGlow);
        topDisplay.position.set(x, 1.72, 0.59);
        laundryStation.add(topDisplay);
        const status = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), laundryGlow);
        status.position.set(x + 0.52, 1.72, 0.65);
        laundryStation.add(status);
        laundryStatus.push({ status, topDisplay });
        const lowerVent = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.055), laundryDark);
        lowerVent.position.set(x, 0.28, 0.59);
        laundryStation.add(lowerVent);
      }
      const laundryHeader = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.3, 0.18), laundryDark);
      laundryHeader.position.set(0, 2.12, 0.2);
      laundryStation.add(laundryHeader);
      const laundryHeaderLight = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.045, 0.035), laundryGlow);
      laundryHeaderLight.position.set(0, 2.12, 0.31);
      laundryStation.add(laundryHeaderLight);
      const suitRack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.16), laundryShell);
      suitRack.position.set(2.12, 1.0, -0.05);
      laundryStation.add(suitRack);
      const suitRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 10), laundryShell);
      suitRail.rotation.z = Math.PI / 2;
      suitRail.position.set(2.12, 1.78, -0.05);
      laundryStation.add(suitRail);
      const suitHangers = [];
      for (let i = 0; i < 3; i++) {
        const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20, Math.PI), laundryGlow);
        hanger.position.set(1.72 + i * 0.4, 1.57, -0.05);
        hanger.rotation.x = Math.PI / 2;
        laundryStation.add(hanger);
        suitHangers.push(hanger);
      }
      const laundryLamp = new THREE.PointLight(0x58d9e9, 1.0, 5.0);
      laundryLamp.position.set(0, 2.0, 1.0);
      laundryStation.add(laundryLamp);
      group.add(laundryStation);
      animatedQuarterParts.push({ laundryDrums, laundryStatus, laundryHeaderLight, suitHangers, laundryLamp, phase: 7.35 });

      // Personal equipment lockers with tactile handles and illuminated identity strips.
      for (let i = 0; i < 6; i++) {
        const x = -9.2 + i * 3.68;
        const locker = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.1, 0.82), sharedTrim);
        locker.position.set(x, 1.9, -8.6);
        group.add(locker);
        const inset = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.55, 0.08), sharedHull);
        inset.position.set(x, 1.9, -8.14);
        group.add(inset);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.1), accent);
        handle.position.set(x + 0.48, 1.95, -8.06);
        group.add(handle);
        const identity = new THREE.Mesh(
          new THREE.BoxGeometry(0.78, 0.11, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x83d8b8, emissive: 0x36a982, emissiveIntensity: 1.4 })
        );
        identity.position.set(x - 0.12, 3.05, -8.05);
        group.add(identity);
        animatedQuarterParts.push({ identity, phase: i * 0.62 });
      }
    }
    // Reinforced bulkhead ribs and ceiling service trusses.
    const ribMat = sharedTrim;
    for (const x of [-10.8, -6.8, 6.8, 10.8]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.1, 0.32), ribMat);
      rib.position.set(x, 4.05, -0.2);
      group.add(rib);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.8), sharedTrim);
      foot.position.set(x, 0.08, -0.2);
      group.add(foot);
    }
    for (const z of [-8, -3, 2, 7]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 0.28), sharedTrim);
      beam.position.set(0, 8.15, z);
      group.add(beam);
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(id === 'hangar' ? 5.5 : 3.2, 0.09, 0.18), accent);
      lightBar.position.set(0, 8.0, z);
      group.add(lightBar);
    }

    // Floor guidance lanes and illuminated safety markers.
    const laneMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.45, metalness: 0.25, roughness: 0.5 });
    for (const x of [-8.5, 8.5]) {
      const lane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 18), laneMat);
      lane.position.set(x, 0.025, 0);
      group.add(lane);
      for (let i = 0; i < 7; i++) {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.045, 0.16), accent);
        marker.position.set(x, 0.05, -8 + i * 2.6);
        group.add(marker);
      }
    }

    // Sealed access hatch with layered frame and status lights.
    const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.4, 0.55), sharedTrim);
    hatchFrame.position.set(0, 3.2, 11.25);
    group.add(hatchFrame);
    const hatchPanel = new THREE.Mesh(new THREE.BoxGeometry(3.9, 5.5, 0.22), sharedHull);
    hatchPanel.position.set(0, 3.15, 10.92);
    group.add(hatchPanel);
    for (const x of [-2.15, 2.15]) {
      const hatchLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.8, 0.08), accent);
      hatchLight.position.set(x, 3.2, 10.78);
      group.add(hatchLight);
    }
    const hatchLabel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.12), accent);
    hatchLabel.position.set(0, 6.25, 10.78);
    group.add(hatchLabel);

    // Exposed utility conduits and compact wall-mounted equipment.
    for (const side of [-1, 1]) {
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 15, 8), sharedTrim);
      conduit.rotation.x = Math.PI / 2;
      conduit.position.set(side * 11.25, 1.15, 0);
      group.add(conduit);
      for (let i = 0; i < 3; i++) {
        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.72), i % 2 ? sharedHull : sharedTrim);
        cabinet.position.set(side * 10.9, 2.0 + i * 2.0, -6 + i * 6);
        group.add(cabinet);
        const status = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.08), accent);
        status.position.set(side * 10.9, 2.35 + i * 2.0, -5.58 + i * 6);
        group.add(status);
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
    setVehicleDeployed(deployed){ if (surveyRover) surveyRover.visible = !deployed; },
    update(delta, elapsed) {
      if (disposed) return;
      const safeDelta = Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.1) : 0;
      const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
      if (rooms.get('engine')?.visible) {
      for (const part of animatedEngineParts) {
        if (part.mesh) {
          part.mesh.rotation.y += safeDelta * part.speed;
          part.mesh.rotation.z += safeDelta * part.speed * 0.62;
        }
        if (part.light) part.light.intensity = 14 + (Math.sin(safeElapsed * 2.2 + part.phase) + 1) * 5;
        if (part.rotor) {
          part.rotor.rotation.x += safeDelta * part.speed;
          part.rotor.rotation.z += safeDelta * part.speed * 0.18;
        }
        if (part.needle) {
          part.needle.rotation.z = -0.72 + Math.sin(safeElapsed * 0.82 + part.phase) * 0.52;
        }
        if (part.statusLamp) {
          part.statusLamp.material.emissiveIntensity = 1.0 + (Math.sin(safeElapsed * 3.4 + part.phase) + 1) * 1.15;
        }
        if (part.moduleLight) {
          part.moduleLight.material.emissiveIntensity = 0.75 + (Math.sin(safeElapsed * 3.1 + part.phase) + 1) * 0.85;
        }
        if (part.energyColumn) {
          const chargeWave = 0.72 + (Math.sin(safeElapsed * 1.8 + part.phase) + 1) * 0.22;
          part.energyColumn.scale.y = chargeWave;
          part.energyColumn.position.y = 0.72 + chargeWave * 1.72;
          part.energyColumn.material.emissiveIntensity = 1.25 + chargeWave * 1.1;
        }
        if (part.upperRing) part.upperRing.rotation.y += safeDelta * (0.55 + part.phase * 0.04);
        if (part.lowerRing) part.lowerRing.rotation.y -= safeDelta * (0.38 + part.phase * 0.03);
        if (part.chargeIndicator) {
          part.chargeIndicator.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 3.2 + part.phase) + 1) * 0.9;
        }
        if (part.chargeLight) part.chargeLight.intensity = 1.2 + (Math.sin(safeElapsed * 2.1 + part.phase) + 1) * 1.0;
        if (part.powerPulse) {
          const travel = (safeElapsed * 0.28 + part.phase) % 1;
          part.powerPulse.position.set(part.side * (9.1 + 0.72), 1.05 + travel * 4.45, -1.5 + Math.sin(safeElapsed * 1.4 + part.phase) * 0.12);
        }
        if (part.powerCablePulse && part.curve) {
          const travel = (safeElapsed * 0.32 + part.phase) % 1;
          part.powerCablePulse.position.copy(part.curve.getPoint(travel));
          part.powerCablePulse.scale.setScalar(0.82 + Math.sin(safeElapsed * 5 + part.phase * 4) * 0.16);
        }
        if (part.thermalPowerFeed) {
          part.thermalFeedPulses.forEach(({ mesh, phase }) => {
            const travel = (safeElapsed * 0.22 + phase) % 1;
            mesh.position.copy(part.thermalFeedCurve.getPoint(travel));
            mesh.scale.setScalar(0.86 + Math.sin(safeElapsed * 5.2 + phase * 8) * 0.14);
          });
          const loadWave = 0.7 + (Math.sin(safeElapsed * 1.65 + part.phase) + 1) * 0.28;
          part.thermalFeedCoreMaterial.emissiveIntensity = 1.0 + loadWave * 1.5;
          part.feedStatusLamp.material.emissiveIntensity = 1.1 + loadWave * 1.8;
        }
        if (part.toolStatusLights) {
          part.toolStatusLights.forEach((light, index) => {
            light.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * 2.1 + index * 0.72 + part.phase) + 1) * 0.72;
          });
          if (part.cableReels) {
            part.cableReels.forEach((reel, index) => {
              reel.rotation.x = Math.sin(safeElapsed * 0.32 + index * Math.PI) * 0.08;
              reel.children[0].rotation.x += safeDelta * (0.18 + index * 0.04);
            });
          }
        }
        if (part.diagnosticBars) {
          part.diagnosticBars.forEach((bar, index) => {
            const row = Math.floor(index / 13);
            const column = index % 13;
            const level = 0.45 + (Math.sin(safeElapsed * (1.35 + row * 0.22) + column * 0.57 + part.phase) + 1) * 0.46;
            bar.scale.y = level;
            bar.material.emissiveIntensity = 0.75 + level * 0.95;
          });
          if (part.diagnosticCursor) {
            part.diagnosticCursor.position.z = -1.88 + ((safeElapsed * 0.58 + part.phase) % 1) * 3.76;
          }
          if (part.diagnosticLamp) {
            part.diagnosticLamp.intensity = 1.8 + (Math.sin(safeElapsed * 2.4 + part.phase) + 1) * 0.9;
          }
          if (part.probeCarriage) {
            part.probeCarriage.position.z = Math.sin(safeElapsed * 0.42 + part.phase) * 1.35;
            part.probeShoulder.rotation.z = -0.28 + Math.sin(safeElapsed * 0.68 + part.phase) * 0.24;
            part.probeElbow.rotation.z = 0.38 + Math.sin(safeElapsed * 0.82 + part.phase + 1.1) * 0.3;
            part.probeTip.material.emissiveIntensity = 1.2 + (Math.sin(safeElapsed * 3.1 + part.phase) + 1) * 0.8;
            part.probeLight.intensity = 1.1 + (Math.sin(safeElapsed * 2.2 + part.phase) + 1) * 0.9;
          }
        }
        if (part.serviceArm) {
          const arm = part.serviceArm;
          const sweep = Math.sin(safeElapsed * 0.48 + arm.phase);
          arm.carriage.position.x = (arm.phase < 1 ? -3.8 : 3.8) + sweep * 2.1;
          arm.carriage.position.z = Math.sin(safeElapsed * 0.31 + arm.phase) * 0.42;
          arm.shoulder.rotation.z = Math.sin(safeElapsed * 0.72 + arm.phase) * 0.22;
          arm.shoulder.rotation.x = Math.cos(safeElapsed * 0.54 + arm.phase) * 0.16;
          arm.elbow.rotation.z = -0.38 + Math.sin(safeElapsed * 0.88 + arm.phase + 0.8) * 0.28;
          arm.wrist.rotation.y = Math.sin(safeElapsed * 0.95 + arm.phase) * 0.42;
          arm.wrist.rotation.z = Math.sin(safeElapsed * 0.65 + arm.phase) * 0.16;
          arm.inspectionLens.material.emissiveIntensity = 1.2 + (Math.sin(safeElapsed * 3.2 + arm.phase) + 1) * 0.75;
          arm.inspectionLight.intensity = 11 + (Math.sin(safeElapsed * 1.8 + arm.phase) + 1) * 5;
        }
        if (part.thermalLens) {
          const heatPulse = 0.7 + (Math.sin(safeElapsed * 2.6 + part.phase) + 1) * 0.85;
          part.thermalLens.material.emissiveIntensity = heatPulse;
          if (part.thermalLight) part.thermalLight.intensity = 0.45 + heatPulse * 0.9;
        }
        if (part.thermalBars) {
          part.thermalBars.forEach((bar, index) => {
            const level = 0.55 + (Math.sin(safeElapsed * 1.4 + index * 0.46) + 1) * 0.42;
            bar.scale.y = level;
            bar.material.emissiveIntensity = 0.7 + level * 0.9;
          });
          if (part.scanLine) part.scanLine.position.x = -3.15 + ((safeElapsed * 0.72) % 1) * 6.3;
        }
        if (part.fanRotor) part.fanRotor.rotation.y += safeDelta * (1.45 + Math.sin(safeElapsed * 0.32 + part.phase) * 0.12);
        if (part.airflow) part.airflow.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * 2.5 + part.phase) + 1) * 0.6;
        if (part.warningBeacon) {
          part.warningBeacon.rotation.y = safeElapsed * 2.2 + part.phase;
          const warningPulse = 0.45 + (Math.sin(safeElapsed * 5.2 + part.phase) + 1) * 0.78;
          if (part.beaconLens) part.beaconLens.material.emissiveIntensity = warningPulse;
          if (part.beaconLight) part.beaconLight.intensity = 0.6 + warningPulse * 1.7;
        }
        if (part.bulkheadPanels) {
          const cycle = (Math.sin(safeElapsed * 0.22) + 1) * 0.5;
          for (const entry of part.bulkheadPanels) {
            entry.panel.position.x = entry.side * (1.22 + cycle * 0.28);
          }
          if (part.bulkheadWarning) part.bulkheadWarning.emissiveIntensity = 0.7 + (Math.sin(safeElapsed * 3.4) + 1) * 0.65;
        }
        if (part.powerBusRuns) {
          for (const run of part.powerBusRuns) {
            const travel = (safeElapsed * 0.19 + run.phase) % 1;
            run.pulse.position.copy(run.curve.getPoint(travel));
            const pulseScale = 0.82 + (Math.sin(safeElapsed * 6.2 + run.phase * 7) + 1) * 0.12;
            run.pulse.scale.setScalar(pulseScale);
            run.pulse.children[0].intensity = 1.1 + (Math.sin(safeElapsed * 3.4 + run.phase) + 1) * 0.8;
          }
        }
        if (part.bead && part.curve) {
          const flow = (safeElapsed * 0.22 + part.phase) % 1;
          part.bead.position.copy(part.curve.getPoint(flow));
          const pulse = 0.82 + Math.sin(safeElapsed * 5 + part.phase * 8) * 0.18;
          part.bead.scale.setScalar(pulse);
        }
      }
      }
      if (rooms.get('quarters')?.visible) {
      for (const part of animatedQuarterParts) {
        const pulse = 0.72 + (Math.sin(safeElapsed * 1.65 + part.phase) + 1) * 0.32;
        if (part.berthLight) part.berthLight.material.emissiveIntensity = pulse;
        if (part.statusPanel) part.statusPanel.material.emissiveIntensity = 0.55 + pulse * 0.42;
        if (part.statusBars) {
          part.statusBars.forEach((bar, index) => {
            bar.scale.x = 0.62 + (Math.sin(safeElapsed * 1.9 + part.phase + index * 0.8) + 1) * 0.19;
          });
        }
        if (part.readingLamp) part.readingLamp.intensity = 0.8 + pulse * 0.55;
        if (part.identity) part.identity.material.emissiveIntensity = 0.55 + pulse * 0.8;
        if (part.laundryDrums) {
          part.laundryDrums.forEach((drum, index) => {
            drum.rotation.z = safeElapsed * (index === 0 ? 1.15 : -0.82) + part.phase;
            drum.children[0].material.emissiveIntensity = 0.75 + (Math.sin(safeElapsed * 2.0 + index + part.phase) + 1) * 0.55;
          });
          part.laundryStatus.forEach(({ status, topDisplay }, index) => {
            status.material.emissiveIntensity = 0.75 + (Math.sin(safeElapsed * (2.4 + index * 0.5) + part.phase) + 1) * 0.8;
            topDisplay.material.emissiveIntensity = 0.8 + (Math.sin(safeElapsed * 1.5 + index + part.phase) + 1) * 0.45;
          });
          part.laundryHeaderLight.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 1.2 + part.phase) + 1) * 0.4;
          part.suitHangers.forEach((hanger, index) => {
            hanger.rotation.y = Math.sin(safeElapsed * 0.5 + index + part.phase) * 0.08;
          });
          part.laundryLamp.intensity = 0.7 + (Math.sin(safeElapsed * 0.9 + part.phase) + 1) * 0.4;
        }
        if (part.showerDroplets) {
          part.showerDroplets.forEach(({ mesh, phase }) => {
            const fall = (safeElapsed * 1.25 + phase) % 1.65;
            mesh.position.y = 2.22 - fall;
            mesh.position.x = Math.sin(safeElapsed * 2.3 + phase) * 0.22;
            mesh.material.opacity = 0.28 + Math.max(0, Math.sin(fall * Math.PI / 1.65)) * 0.55;
          });
          part.showerNozzles.forEach((nozzle, index) => {
            nozzle.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * 2.8 + index * 0.7 + part.phase) + 1) * 0.55;
          });
          part.drainGlow.rotation.z = safeElapsed * 0.7;
          part.hygieneScreen.material.emissiveIntensity = 0.8 + (Math.sin(safeElapsed * 1.4 + part.phase) + 1) * 0.4;
          part.hygieneBars.forEach((bar, index) => {
            bar.scale.x = 0.55 + (Math.sin(safeElapsed * 1.1 + index * 0.8 + part.phase) + 1) * 0.42;
          });
          part.waterLoopPipe.rotation.x = Math.sin(safeElapsed * 0.42 + part.phase) * 0.08;
          part.podLamp.intensity = 0.9 + (Math.sin(safeElapsed * 0.9 + part.phase) + 1) * 0.42;
        }
        if (part.cabinetDoors) {
          part.cabinetGaugeRims.forEach((rim, index) => {
            rim.material.emissiveIntensity = 0.55 + (Math.sin(safeElapsed * 1.7 + index + part.phase) + 1) * 0.45;
          });
          part.cabinetNeedles.forEach((needle, index) => {
            needle.rotation.z = Math.sin(safeElapsed * (0.38 + index * 0.08) + part.phase) * 0.58;
          });
          part.readinessLights.forEach((light, index) => {
            light.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * (2.1 + index * 0.3) + part.phase) + 1) * 0.9;
          });
          part.sealedKits.forEach((kit, index) => {
            kit.rotation.y = Math.sin(safeElapsed * 0.3 + index + part.phase) * 0.018;
          });
          part.cabinetLabel.material.emissiveIntensity = 0.6 + (Math.sin(safeElapsed * 1.1 + part.phase) + 1) * 0.3;
          part.cabinetLamp.intensity = 0.7 + (Math.sin(safeElapsed * 0.85 + part.phase) + 1) * 0.42;
        }
        if (part.flywheel) {
          part.flywheel.rotation.z = safeElapsed * 1.15 + part.phase;
          part.crank.rotation.z = safeElapsed * 2.2 + part.phase;
          part.pedals.forEach((pedal, index) => {
            pedal.material.emissiveIntensity = 0.25 + (Math.sin(safeElapsed * 2.2 + index * Math.PI + part.phase) + 1) * 0.28;
          });
          part.cycleScreen.material.emissiveIntensity = 0.85 + (Math.sin(safeElapsed * 1.8 + part.phase) + 1) * 0.45;
          part.cyclePulse.position.x = 1.05 + Math.sin(safeElapsed * 2.4 + part.phase) * 0.12;
          part.cyclePulse.scale.x = 0.7 + (Math.sin(safeElapsed * 2.0 + part.phase) + 1) * 0.22;
          part.cycleLamp.intensity = 0.65 + (Math.sin(safeElapsed * 1.1 + part.phase) + 1) * 0.32;
        }
        if (part.scanArch) {
          part.scanArch.position.y = 1.43 + Math.sin(safeElapsed * 0.48 + part.phase) * 0.035;
          part.scanBand.rotation.z = Math.PI + Math.sin(safeElapsed * 0.72 + part.phase) * 0.12;
          part.scanEmitters.forEach((emitter, index) => {
            emitter.material.emissiveIntensity = 0.7 + (Math.sin(safeElapsed * 2.6 + index * 0.52 + part.phase) + 1) * 0.9;
          });
          part.medDisplay.material.emissiveIntensity = 0.75 + (Math.sin(safeElapsed * 1.4 + part.phase) + 1) * 0.42;
          part.pulseTrace.position.x = 1.65 + Math.sin(safeElapsed * 1.9 + part.phase) * 0.12;
          part.pulseTrace.scale.x = 0.72 + (Math.sin(safeElapsed * 2.2 + part.phase) + 1) * 0.18;
          part.medDrawers.forEach((drawer, index) => {
            drawer.position.x = -1.25 + index * 0.05 + Math.sin(safeElapsed * 0.35 + index) * 0.008;
          });
          part.medLamp.intensity = 1.0 + (Math.sin(safeElapsed * 1.1 + part.phase) + 1) * 0.5;
          part.medStatus.material.emissiveIntensity = 0.8 + (Math.sin(safeElapsed * 3.0 + part.phase) + 1) * 1.0;
        }
        if (part.gaugeNeedles) {
          part.gaugeNeedles.forEach((needle, index) => {
            needle.rotation.z = Math.sin(safeElapsed * (0.42 + index * 0.09) + part.phase + index * 1.8) * 0.62;
          });
          part.gaugeRims.forEach((rim, index) => {
            rim.material.emissiveIntensity = 0.55 + (Math.sin(safeElapsed * 1.6 + part.phase + index) + 1) * 0.42;
          });
          part.screenGrid.forEach((trace, index) => {
            trace.position.x = Math.sin(safeElapsed * 0.7 + index * 0.8) * 0.1;
            trace.material.opacity = 0.55 + (Math.sin(safeElapsed * 2.1 + index + part.phase) + 1) * 0.2;
          });
          part.ventSlats.forEach((slat, index) => {
            slat.rotation.z = -0.22 + Math.sin(safeElapsed * 0.55 + index * 0.16) * 0.035;
          });
          part.lifeStatusLights.forEach((light, index) => {
            light.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * (2.0 + index * 0.32) + part.phase) + 1) * 0.85;
          });
          part.lifeScreen.material.emissiveIntensity = 0.72 + (Math.sin(safeElapsed * 1.25 + part.phase) + 1) * 0.28;
          part.lifeConsoleLamp.intensity = 0.95 + (Math.sin(safeElapsed * 0.95 + part.phase) + 1) * 0.42;
        }
        if (part.leaves) {
          part.leaves.forEach(({ mesh, phase }) => {
            mesh.rotation.z += Math.sin(safeElapsed * 0.72 + phase) * 0.0009;
            mesh.rotation.x = Math.sin(safeElapsed * 0.58 + phase) * 0.035;
          });
          const growPulse = 1.15 + (Math.sin(safeElapsed * 1.45 + part.phase) + 1) * 0.48;
          part.growLights.forEach((lamp, index) => {
            lamp.material.emissiveIntensity = growPulse + Math.sin(safeElapsed * 0.6 + index) * 0.12;
          });
          part.nutrientPipes.forEach((pipe, index) => {
            pipe.material.emissiveIntensity = 0.4 + (Math.sin(safeElapsed * 1.8 + index + part.phase) + 1) * 0.28;
          });
          part.reservoirGauge.material.emissiveIntensity = 1.0 + (Math.sin(safeElapsed * 2.6 + part.phase) + 1) * 0.75;
          part.growLamp.intensity = 0.85 + (Math.sin(safeElapsed * 0.9 + part.phase) + 1) * 0.35;
        }
        if (part.stars) {
          part.stars.forEach(({ mesh, phase }) => {
            const twinkle = 0.55 + (Math.sin(safeElapsed * 2.2 + phase) + 1) * 0.48;
            mesh.scale.setScalar(twinkle);
          });
          part.distantPlanet.rotation.y = safeElapsed * 0.035;
          part.planetAtmosphere.rotation.z = safeElapsed * 0.12;
          part.planetRing.rotation.z = -0.08 + Math.sin(safeElapsed * 0.18 + part.phase) * 0.035;
          part.viewportGlow.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 1.25 + part.phase) + 1) * 0.55;
          part.viewportLamp.intensity = 0.7 + (Math.sin(safeElapsed * 0.8 + part.phase) + 1) * 0.35;
        }
        if (part.statusLights) {
          part.statusLights.forEach((light, index) => {
            light.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * (2.4 + index * 0.18) + part.phase + index) + 1) * 0.85;
          });
          part.tapGlow.material.emissiveIntensity = 1.2 + (Math.sin(safeElapsed * 3.1 + part.phase) + 1) * 1.1;
          part.galleyLight.intensity = 1.0 + (Math.sin(safeElapsed * 1.7 + part.phase) + 1) * 0.7;
        }
        if (part.holoGroup) {
          part.holoGroup.rotation.y = safeElapsed * 0.24;
          part.holoGroup.rotation.x = Math.sin(safeElapsed * 0.42 + part.phase) * 0.12;
          part.holoOrbit.rotation.z += 0.006;
          part.holoScanRing.rotation.z = safeElapsed * 0.42;
          part.holoScanRing.scale.setScalar(0.94 + (Math.sin(safeElapsed * 1.8 + part.phase) + 1) * 0.055);
          part.holoMarker.material.emissiveIntensity = 1.8 + (Math.sin(safeElapsed * 4.2 + part.phase) + 1) * 1.25;
          part.holoMaterial.opacity = 0.56 + (Math.sin(safeElapsed * 1.35 + part.phase) + 1) * 0.1;
          part.briefingRim.material.emissiveIntensity = 0.9 + pulse * 0.85;
          part.briefingLight.intensity = 1.35 + pulse * 1.0;
        }
      }
      }
      if (rooms.get('hangar')?.visible) {
      for (const part of animatedHangarParts) {
        if (part.trolley) {
          part.trolley.position.x = Math.sin(safeElapsed * 0.24 + part.phase) * 2.4;
          part.trolley.rotation.z = Math.sin(safeElapsed * 0.24 + part.phase) * 0.025;
        }
        // A restrained pendulum motion gives the suspended service hook
        // a believable sense of weight without clipping into the rover.
        if (part.hoistCable) {
          part.hoistCable.rotation.z = Math.sin(safeElapsed * 1.15 + part.phase) * 0.035;
        }
        if (part.hoistHook) {
          part.hoistHook.rotation.x = Math.sin(safeElapsed * 1.15 + part.phase + 0.4) * 0.09;
          part.hoistHook.rotation.y = Math.sin(safeElapsed * 0.72 + part.phase) * 0.08;
        }
        if (part.emitterPods) {
          part.emitterPods.forEach((pod, index) => {
            const pulse = (Math.sin(safeElapsed * 3.1 + pod.phase) + 1) * 0.5;
            pod.emitter.material.emissiveIntensity = 1.2 + pulse * 2.1;
            pod.halo.rotation.z += safeDelta * (index % 2 ? 0.9 : -0.9);
            pod.halo.material.emissiveIntensity = 0.65 + pulse * 1.25;
          });
          part.headerLight.material.emissiveIntensity = 1.35 + (Math.sin(safeElapsed * 2.0) + 1) * 0.7;
          part.portalFeet.forEach((strip, index) => {
            strip.material.emissiveIntensity = 0.85 + (Math.sin(safeElapsed * 2.4 + index * 0.8) + 1) * 0.65;
          });
          part.portalLight.intensity = 1.6 + (Math.sin(safeElapsed * 2.6) + 1) * 1.0;
        }
        if (part.wheelTestRollers) {
          part.wheelTestRollers.forEach((roller, index) => {
            roller.drum.rotation.x += safeDelta * (1.1 + Math.sin(safeElapsed * 0.7 + roller.phase) * 0.18);
            roller.sensor.material.emissiveIntensity = 1.1 + (Math.sin(safeElapsed * 3.4 + roller.phase + index * 0.2) + 1) * 1.05;
          });
          part.consoleLamp.material.emissiveIntensity = 1.0 + (Math.sin(safeElapsed * 2.6) + 1) * 1.1;
          part.testConsole.rotation.y = Math.sin(safeElapsed * 0.22) * 0.025;
        }
        if (part.alignmentGates) {
          part.alignmentGates.forEach((gate, index) => {
            const scan = Math.sin(safeElapsed * 0.58 + gate.phase);
            gate.scannerPivot.rotation.y = scan * 0.42;
            gate.scannerPivot.rotation.x = Math.cos(safeElapsed * 0.43 + gate.phase) * 0.12;
            gate.lens.material.emissiveIntensity = 1.4 + (Math.sin(safeElapsed * 3.8 + gate.phase) + 1) * 1.25;
            gate.beam.material.opacity = 0.08 + (Math.sin(safeElapsed * 2.1 + index * 0.9) + 1) * 0.11;
            gate.statusBar.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 2.7 + gate.phase) + 1) * 0.85;
            gate.scanLight.intensity = 0.8 + (Math.sin(safeElapsed * 3.2 + gate.phase) + 1) * 0.85;
          });
        }
        if (part.inspectionArms) {
          part.inspectionArms.forEach((arm, index) => {
            const sweep = Math.sin(safeElapsed * 0.38 + arm.phase);
            arm.shoulder.rotation.y = arm.side * (0.12 + sweep * 0.16);
            arm.shoulder.rotation.z = Math.sin(safeElapsed * 0.31 + arm.phase) * 0.08;
            arm.elbow.rotation.y = arm.side * (0.18 + Math.sin(safeElapsed * 0.52 + arm.phase + 0.8) * 0.2);
            arm.wrist.rotation.z = Math.sin(safeElapsed * 0.7 + arm.phase) * 0.16;
            arm.lens.material.emissiveIntensity = 1.5 + (Math.sin(safeElapsed * 4.2 + arm.phase) + 1) * 1.15;
            arm.scanBeam.material.opacity = 0.1 + (Math.sin(safeElapsed * 2.4 + index) + 1) * 0.09;
            arm.workLight.intensity = 1.2 + (Math.sin(safeElapsed * 2.8 + arm.phase) + 1) * 0.9;
          });
        }
        if (part.powerUmbilicals) {
          part.powerUmbilicals.forEach(line => {
            const progress = (safeElapsed * 0.22 + line.phase) % 1;
            line.pulse.position.copy(line.cableCurve.getPoint(progress));
            line.pulse.material.emissiveIntensity = 1.7 + (Math.sin(safeElapsed * 5.2 + line.phase) + 1) * 0.9;
            line.cableTrace.material.emissiveIntensity = 1.0 + (Math.sin(safeElapsed * 2.1 + line.phase) + 1) * 0.55;
            line.status.material.emissiveIntensity = 1.2 + (Math.sin(safeElapsed * 3.0 + line.phase) + 1) * 0.7;
          });
        }
        if (part.hydraulicLifts) {
          part.hydraulicLifts.forEach((lift, index) => {
            const stroke = 0.5 + (Math.sin(safeElapsed * 0.42 + lift.phase) + 1) * 0.16;
            lift.piston.position.y = 2.02 + stroke;
            lift.saddle.position.y = 2.62 + stroke;
            lift.collar.position.y = 1.82 + stroke * 0.48;
            lift.collar.rotation.y = safeElapsed * (index % 2 === 0 ? 0.42 : -0.42);
            lift.collar.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 2.2 + lift.phase) + 1) * 0.75;
            lift.status.material.emissiveIntensity = 0.65 + (Math.sin(safeElapsed * 1.8 + lift.phase) + 1) * 0.8;
          });
        }
        if (part.beacon) {
          part.beacon.rotation.y = safeElapsed * 1.8;
          if (part.beaconLight) {
            part.beaconLight.intensity = 1.3 + (Math.sin(safeElapsed * 5.5 + part.phase) + 1) * 0.75;
          }
          if (part.workLamp) {
            part.workLamp.intensity = 27 + (Math.sin(safeElapsed * 1.6 + part.phase) + 1) * 4;
          }
          if (part.guideStrips) {
            const pulse = 1.1 + (Math.sin(safeElapsed * 3.2 + part.phase) + 1) * 0.65;
            for (const strip of part.guideStrips) strip.material.emissiveIntensity = pulse;
          }
          if (part.dockIndicators) {
            const dockPulse = 0.65 + (Math.sin(safeElapsed * 2.4 + part.phase) + 1) * 0.55;
            for (const indicator of part.dockIndicators) indicator.material.emissiveIntensity = dockPulse;
          }
          if (part.bayRing) {
            part.bayRing.material.emissiveIntensity = 0.9 + (Math.sin(safeElapsed * 1.7 + part.phase) + 1) * 0.45;
          }
          if (part.bayMarkers) {
            for (let i = 0; i < part.bayMarkers.length; i++) {
              part.bayMarkers[i].material.emissiveIntensity = 0.55 + (Math.sin(safeElapsed * 2.1 + i * 0.48) + 1) * 0.65;
            }
          }
        }
      }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const geometries = new Set();
      const materials = new Set();
      for (const group of rooms.values()) {
        scene.remove(group);
        group.traverse(object => {
          if (!object.isMesh) return;
          if (object.geometry) geometries.add(object.geometry);
          const assigned = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of assigned) if (material) materials.add(material);
        });
      }
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      rooms.clear();
      animatedEngineParts.length = 0;
      animatedHangarParts.length = 0;
      animatedQuarterParts.length = 0;
      surveyRover = null;
    }
  };
}
