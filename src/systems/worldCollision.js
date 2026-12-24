/**
 * Lightweight 2D surface collision for the planetary exploration prototype.
 * Resolves the commander/rover against circular rock footprints while allowing
 * movement to slide along obstacle edges. Interior scenes intentionally bypass it.
 */
export function resolveCircleCollisions(previous, desired, colliders = [], bodyRadius = 0.85) {
  const result = desired.clone();
  if (!colliders.length) return result;

  // Several short passes handle nearby overlapping rock footprints without
  // introducing a physics-engine dependency on mobile devices.
  for (let pass = 0; pass < 4; pass += 1) {
    let changed = false;
    for (const obstacle of colliders) {
      const dx = result.x - obstacle.x;
      const dz = result.z - obstacle.z;
      const minimum = obstacle.radius + bodyRadius;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared >= minimum * minimum) continue;

      const penetrationX = minimum - Math.abs(dx);
      const penetrationZ = minimum - Math.abs(dz);
      if (penetrationX < penetrationZ) {
        const sign = dx === 0 ? (previous.x <= obstacle.x ? -1 : 1) : Math.sign(dx);
        result.x = obstacle.x + sign * minimum;
      } else {
        const sign = dz === 0 ? (previous.z <= obstacle.z ? -1 : 1) : Math.sign(dz);
        result.z = obstacle.z + sign * minimum;
      }
      changed = true;
    }
    if (!changed) break;
  }
  return result;
}
