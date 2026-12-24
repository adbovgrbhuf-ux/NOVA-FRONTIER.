import * as THREE from 'three';

export function createSurveyRover(scene) {
  const rover = new THREE.Group();
  rover.name = 'NOVA Survey Rover';
  const hull = new THREE.MeshStandardMaterial({ color: 0x536775, metalness: 0.78, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101a22, metalness: 0.45, roughness: 0.62 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x55dff5, emissive: 0x168ba6, emissiveIntensity: 1.5 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, .85, 5.2), hull);
  chassis.position.y = 1.25;
  rover.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.1, 2.15), dark);
  cabin.position.set(0, 2.15, -.35);
  rover.add(cabin);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.8, .72, .08), glow);
  windshield.position.set(0, 2.2, .75);
  rover.add(windshield);
  const wheels = [];
  for (const x of [-1.95,1.95]) for (const z of [-1.65,1.65]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.42,16),dark);
    wheel.rotation.z = Math.PI/2;
    wheel.position.set(x,.78,z);
    rover.add(wheel); wheels.push(wheel);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,1.8,8),hull);
  mast.position.set(0,3.15,-1.7); rover.add(mast);
  const lamp = new THREE.PointLight(0x66e6ff,2.2,24);
  lamp.position.set(0,2.3,2.8); rover.add(lamp);
  rover.position.set(0,0,-8);
  rover.visible = false;
  scene.add(rover);
  return {
    group: rover,
    wheels,
    setDeployed(value){ rover.visible = Boolean(value); },
    setPose(position,yaw){ rover.position.copy(position); rover.rotation.y=yaw; },
    roll(amount){ for(const wheel of wheels) wheel.rotation.x += amount; }
  };
}
