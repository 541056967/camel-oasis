// Camels pace: the legs on one side swing together while the opposite pair supports the load.
export function stride(cycles: number, direction: number, strength: number) {
  if (strength <= 0) return [0, 0, 0, 0];
  const t = cycles - Math.floor(cycles);
  const swing = t < 0.5 ? t * 2 : 2 - t * 2;
  const reach = (2 * swing - 1) * strength * direction;
  const lift = Math.sin(Math.PI * swing) * strength;
  return [reach, t < 0.5 ? lift : 0, -reach, t >= 0.5 ? lift : 0];
}
// Integrate the ellipse once. Traversing an equally numbered cell on the bend
// covers less ground than a cell on the straight.
const lengths = [0];
for (let i = 1; i <= 512; i++) {
  const a = ((i - 0.5) * Math.PI) / 256;
  lengths.push(
    lengths[i - 1] +
      (Math.hypot(6.35 * Math.cos(a), 3.72 * Math.sin(a)) * Math.PI) / 256,
  );
}
export function distanceAt(t: number) {
  const p = (((t % 16) + 16) % 16) * 32,
    i = Math.floor(p);
  return (
    Math.floor(t / 16) * lengths[512] +
    lengths[i] +
    (lengths[i + 1] - lengths[i]) * (p - i)
  );
}
const strideLength = 0.92;
export function footContact(from: number, at: number) {
  return Math.floor(2 * Math.abs(distanceAt(at) - distanceAt(from)) / strideLength);
}
export function walk(from: number, at: number, to: number, landing = to) {
  const d = Math.abs(distanceAt(at) - distanceAt(from));
  const length = Math.abs(distanceAt(to) - distanceAt(from));
  const strength = Math.max(0, Math.min(1, d / 0.22, (length - d) / 0.22));
  return stride(d / strideLength, Math.sign((to - from) * (landing - from)), strength);
}
