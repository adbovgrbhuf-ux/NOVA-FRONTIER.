/**
 * Surface collision for planetary exploration.
 * Circular rock footprints are resolved radially, allowing the rover to slide
 * around curved obstacle edges instead of snapping along world X/Z axes.
 */
function safeCollisionNumber(value, fallback = NaN) {
  try {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  } catch {
    return fallback;
  }
}

export function resolveCircleCollisions(previous, desired, colliders = [], bodyRadius = 0.85) {
  if (!previous || !desired || typeof desired.clone !== 'function') return desired ?? null;
  const result = desired.clone();
  if (!previous || !Number.isFinite(safeCollisionNumber(previous.x)) ||
      !Number.isFinite(safeCollisionNumber(previous.z)) ||
      !Number.isFinite(safeCollisionNumber(desired.x)) ||
      !Number.isFinite(safeCollisionNumber(desired.z))) return result;
  const safeBodyRadius = Math.max(0, safeCollisionNumber(bodyRadius, 0.85));
  const safeColliders = Array.isArray(colliders)
    ? colliders.filter(obstacle =>
        obstacle &&
        Number.isFinite(safeCollisionNumber(obstacle.x)) &&
        Number.isFinite(safeCollisionNumber(obstacle.z)) &&
        Number.isFinite(safeCollisionNumber(obstacle.radius)) &&
        safeCollisionNumber(obstacle.radius) >= 0)
    : [];
  if (!safeColliders.length) return result;
  colliders = safeColliders;
  bodyRadius = safeBodyRadius;

  // Recover a start point already embedded in a rock before sweeping. Without this,
  // a fast move could begin inside an obstacle and emerge from its opposite side.
  const moveX = desired.x - previous.x;
  const moveZ = desired.z - previous.z;
  const moveLengthSquared = moveX * moveX + moveZ * moveZ;
  let sweepOriginX = previous.x;
  let sweepOriginZ = previous.z;
  for (let pass = 0; pass < 6; pass += 1) {
    let corrected = false;
    for (const obstacle of colliders) {
      const radius = obstacle.radius + bodyRadius;
      const offsetX = sweepOriginX - obstacle.x;
      const offsetZ = sweepOriginZ - obstacle.z;
      const distance = Math.hypot(offsetX, offsetZ);
      if (!Number.isFinite(radius) || !Number.isFinite(distance) || distance >= radius) continue;
      let normalX;
      let normalZ;
      if (distance > 0.0001) {
        normalX = offsetX / distance;
        normalZ = offsetZ / distance;
      } else {
        const moveLength = Math.hypot(moveX, moveZ) || 1;
        normalX = -moveX / moveLength;
        normalZ = -moveZ / moveLength;
      }
      sweepOriginX = obstacle.x + normalX * radius;
      sweepOriginZ = obstacle.z + normalZ * radius;
      corrected = true;
    }
    if (!corrected) break;
  }

  // Continuous swept-circle test prevents fast vehicles crossing thin obstacle footprints
  // between frames. At first contact, remove only the inward part of the remaining motion.
  if (moveLengthSquared > 0.000001) {
    let sweepStartX = sweepOriginX;
    let sweepStartZ = sweepOriginZ;
    let sweepEndX = desired.x;
    let sweepEndZ = desired.z;
    for (let pass = 0; pass < 3; pass += 1) {
      let earliestHit = 1;
      let hitObstacle = null;
      const segmentX = sweepEndX - sweepStartX;
      const segmentZ = sweepEndZ - sweepStartZ;
      const a = segmentX * segmentX + segmentZ * segmentZ;
      if (!Number.isFinite(a) || a < 0.000001) break;
      for (const obstacle of colliders) {
        const radius = obstacle.radius + bodyRadius;
        const offsetX = sweepStartX - obstacle.x;
        const offsetZ = sweepStartZ - obstacle.z;
        if (!Number.isFinite(radius) || !Number.isFinite(offsetX) || !Number.isFinite(offsetZ)) continue;
        const radiusSquared = radius * radius;
        const startDistanceSquared = offsetX * offsetX + offsetZ * offsetZ;
        if (!Number.isFinite(radiusSquared) || !Number.isFinite(startDistanceSquared)) continue;
        // A point exactly on the boundary must still be swept when motion heads inward.
        // Only skip starts already inside the footprint; final separation handles those.
        if (startDistanceSquared < radiusSquared - 1e-9) continue;
        const b = 2 * (offsetX * segmentX + offsetZ * segmentZ);
        const discriminant = b * b - 4 * a * (startDistanceSquared - radiusSquared);
        if (!Number.isFinite(b) || !Number.isFinite(discriminant) || discriminant < 0) continue;
        const hitTime = (-b - Math.sqrt(discriminant)) / (2 * a);
        if (hitTime < 0 || hitTime > earliestHit || hitTime > 1) continue;
        earliestHit = hitTime;
        hitObstacle = obstacle;
      }
      if (!hitObstacle) break;

      const contactX = sweepStartX + segmentX * earliestHit;
      const contactZ = sweepStartZ + segmentZ * earliestHit;
      let normalX = contactX - hitObstacle.x;
      let normalZ = contactZ - hitObstacle.z;
      const normalLength = Math.hypot(normalX, normalZ) || 1;
      normalX /= normalLength;
      normalZ /= normalLength;
      const remainingX = segmentX * (1 - earliestHit);
      const remainingZ = segmentZ * (1 - earliestHit);
      const inwardMotion = remainingX * normalX + remainingZ * normalZ;
      sweepStartX = contactX;
      sweepStartZ = contactZ;
      sweepEndX = contactX + remainingX - Math.min(0, inwardMotion) * normalX;
      sweepEndZ = contactZ + remainingZ - Math.min(0, inwardMotion) * normalZ;
    }
    result.x = sweepEndX;
    result.z = sweepEndZ;
  }

  // Iterative radial separation handles clusters of nearby rocks.
  for (let pass = 0; pass < 6; pass += 1) {
    let changed = false;
    for (const obstacle of colliders) {
      const dx = result.x - obstacle.x;
      const dz = result.z - obstacle.z;
      const minimum = obstacle.radius + bodyRadius;
      const distanceSquared = dx * dx + dz * dz;
      const minimumSquared = minimum * minimum;
      if (!Number.isFinite(dx) || !Number.isFinite(dz) ||
          !Number.isFinite(minimumSquared) || !Number.isFinite(distanceSquared) ||
          distanceSquared >= minimumSquared) continue;

      let distance = Math.sqrt(distanceSquared);
      let normalX;
      let normalZ;
      if (distance > 0.0001) {
        normalX = dx / distance;
        normalZ = dz / distance;
      } else {
        // Stable fallback uses the incoming movement direction.
        const moveX = desired.x - previous.x;
        const moveZ = desired.z - previous.z;
        const moveLength = Math.hypot(moveX, moveZ) || 1;
        normalX = -moveX / moveLength;
        normalZ = -moveZ / moveLength;
        distance = 0;
      }

      const penetration = minimum - distance;
      result.x += normalX * penetration;
      result.z += normalZ * penetration;
      changed = true;
    }
    if (!changed) break;
  }
  return result;
}
