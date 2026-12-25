/**
 * Surface collision for planetary exploration.
 * Circular rock footprints are resolved radially, allowing the rover to slide
 * around curved obstacle edges instead of snapping along world X/Z axes.
 */
export function resolveCircleCollisions(previous, desired, colliders = [], bodyRadius = 0.85) {
  const result = desired.clone();
  if (!colliders.length) return result;

  // Iterative radial separation handles clusters of nearby rocks.
  for (let pass = 0; pass < 6; pass += 1) {
    let changed = false;
    for (const obstacle of colliders) {
      const dx = result.x - obstacle.x;
      const dz = result.z - obstacle.z;
      const minimum = obstacle.radius + bodyRadius;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared >= minimum * minimum) continue;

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
