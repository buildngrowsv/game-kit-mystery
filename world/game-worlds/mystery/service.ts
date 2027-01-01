import { Group, MathUtils, type Scene } from "three";
import { Bench, both, pi, tau, type XYZ } from "./hotel-atelier";
import type { Surfaces } from "./chased-metal";

// The trolley crosses a carpet seam slowly, then turns onto a service run.
// Its silver plate, wheel rotation, sound emitter and buffer move together.
const track = [
  [0, .005, 1.06, 0], [2.64, .005, 1.06, 0], [3.058, .049, 1.06, 0],
  [3.76, .855, 1.046, 0], [4.62, 1.36, 1.026, 0], [6.3, 1.368, 1.025, 0],
  [8.35, 1.35, 1.022, .024], [9.82, 1.59, .033, .18],
  [10.96, 2.78, -.154, .45], [11.74, 3.23, -.955, 1.35],
  [13.96, 3.294, -4.071, pi / 2], [14.34, 3.294, -4.071, pi / 2],
  [16.54, 3.23, -.955, 1.35], [17.32, 2.78, -.154, .45],
  [18.54, 1.52, .077, .18], [19.4, .697, .928, .025], [20, .005, 1.06, 0],
] as const;

export function serviceRoute(seconds: number) {
  const t = seconds % 20;
  let i = 1;
  while (i < track.length - 1 && track[i][0] < t) i++;
  const a = track[i - 1], b = track[i];
  const before = track[Math.max(0, i - 2)], after = track[Math.min(i + 1, track.length - 1)];
  const length = b[0] - a[0], u = (t - a[0]) / length, u2 = u * u;
  function axis(k: 1 | 2 | 3) {
    const velocity = (lo: number, value: number, hi: number, span: number) =>
      (hi - value) * (value - lo) <= 0 ? 0 : (hi - lo) * length / span;
    const s = velocity(before[k], a[k], b[k], b[0] - before[0]);
    const e = velocity(a[k], b[k], after[k], after[0] - a[0]);
    return MathUtils.lerp(a[k], b[k], u2 * (3 - 2 * u)) + (s * (1 - u) - e * u) * u * (1 - u);
  }
  const x = axis(1), z = axis(2), yaw = axis(3);
  return { x, z, yaw };
}

export interface DoorEdge { x: number; z: number; dx: number; dz: number }
export function serviceEntrance(root: Group | Scene, s: Surfaces) {
  const edges: DoorEdge[] = [], leaves: Group[] = [];
  for (const side of both) {
    const pivot = new Group();
    pivot.name = "Staff corridor · spring hinge";
    root.add(pivot);
    pivot.position.set(4 + 1.284 * side, 0, -6);
    const b = new Bench(), x = -.635 * side;
    // The lower swinging panels leave a transom open to the galley light.
    b.box(s.wood, x, 1.096, 0, 1.266, 2.09, .092);
    b.box(s.enamel, x, 1.12, 0, 1.111, 1.842, .106);
    for (const h of [.165, 1.05, 2.07]) b.box(s.brass, x, h, 0, 1.267, .062, .134);
    for (const sign of both) {
      const z = sign * .067;
      b.ring(s.pewter, x, 1.416, z, .347, .347, .027, false, tau, 0, 45);
      b.ring(s.edge, x, 1.416, z, .293, .293, .009);
      for (let n = 0; n < 18; n++) {
        const a = n * tau / 18;
        const plate = (r: number): XYZ => [x + Math.sin(a) * r, 1.416 + Math.cos(a) * r, z];
        b.rod(s.brass, plate(.051), plate(n % 2 ? .168 : .26), .016, .008);
        b.oval(s.pewter, ...plate(.346), .018, .018, .043, 0, 6);
      }
      b.oval(s.pewter, x, 1.416, z, .04, .04, .018);
      b.box(s.brass, x * 1.798, 1.235, z, .107, .494, .032);
      b.box(s.pewter, x, .292, z, 1.095, .204, .022);
      for (let i = -4; i <= 4; i++) {
        b.rod(s.brass, [x + i * .115, .427, z], [x + i * .115, .987, z], .007, .009);
      }
    }
    b.finish(pivot, "Starboard galley doors");
    leaves.push(pivot);
    edges.push({ x: pivot.position.x, z: -6, dx: 0, dz: 0 });
  }
  function update(t: number, witnessZ: number, playerX: number, playerZ: number) {
    // The person approaching from either side supplies the spring pressure.
    // Match the right-hand reach at .64 m and hold long enough for the
    // hem to clear. Coming back the guest pushes the other way.
    const returning = t % 20 > 15 && t % 20 < 18.5;
    const distance = (witnessZ + 6) * (returning ? -1 : 1);
    const fromGuest = distance > 0 ? 1 - MathUtils.smoothstep(distance, .11, .64)
      : 1 - MathUtils.smoothstep(-distance, .66, 1.35);
    const fromPlayer = (1 - MathUtils.smoothstep(Math.abs(playerZ + 6), .64, 1.85))
      * (1 - MathUtils.smoothstep(Math.abs(playerX - 4), 1.15, 2.22));
    const swing = fromPlayer > 0 && Math.abs(leaves[0].rotation.y) > .02
      ? Math.sign(leaves[0].rotation.y)
      : (fromPlayer > 0 ? playerZ < -6 : returning) ? -1 : 1;
    // The long throw of the service hinges lets the attendant clear the
    // threshold with both hands on the tray. Their dampers return slowly.
    const phase = t % 20, serving = phase > 16.6 ? phase - 20 : phase;
    const exit = MathUtils.smoothstep(serving, -1.41, -.85) * (1 - MathUtils.smoothstep(serving, 1.77, 3.95));
    const entry = MathUtils.smoothstep(phase, 7.28, 7.89) * (1 - MathUtils.smoothstep(phase, 8.64, 10.48));
    const pressure = Math.max(exit, entry);
    const requested = fromPlayer > 0 ? swing : pressure > 0 ? (exit > 0 ? -1 : 1) : swing;
    const previous = leaves[0].rotation.y;
    // Consecutive guests can hold the leaves for one another. A released
    // player cannot reverse a loaded hinge through the next person's body.
    const handoff = Math.abs(previous) > .1 && Math.max(fromGuest, pressure) > .09 &&
      Math.abs(playerZ + 6) < 2.78 && Math.abs(playerX - 4) < 2.58;
    const sign = handoff ? Math.sign(previous) : requested;
    const angle = sign * Math.max(fromGuest, fromPlayer, pressure) * (1.483 + .026 * Math.sin(t * 9.3));
    leaves.forEach((leaf, i) => {
      const sign = i === 0 ? -1 : 1;
      leaf.rotation.y = -sign * angle;
      edges[i].dx = -sign * 1.267 * Math.cos(angle);
      edges[i].dz = -1.267 * Math.sin(angle);
    });
  }
  return { update, edges };
}

export function blockedByDoor(ax: number, az: number, bx: number, bz: number, doors: DoorEdge[]) {
  if ((az > -4.66 && bz > -4.66) || (az < -7.35 && bz < -7.35)) return false;
  const dx = bx - ax, dz = bz - az;
  return doors.some(d => {
    const det = dx * d.dz - dz * d.dx;
    if (Math.abs(det) < .000001) return false;
    const rx = d.x - ax, rz = d.z - az;
    const a = (rx * d.dz - rz * d.dx) / det;
    const b = (rx * dz - rz * dx) / det;
    return a > 0 && a < 1 && b >= 0 && b <= 1;
  });
}
