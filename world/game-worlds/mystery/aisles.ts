import type { PerspectiveCamera } from "three";
import { clues, type Clue, type Pose, type view } from "./optics";
import { KEY, MIRROR_Z } from "./silver";

type Stop = { x: number; z: number };
type Destination = Clue | "door";
type Passage = (x: number, z: number) => boolean;

const distance = (a: Stop, b: Stop) => Math.hypot(a.x - b.x, a.z - b.z);

// The brass needle can lead a player through either service entrance.
// Route between actual clear points on the floor. The camera stays free.
// Keep a clear lane beside the trolley's stop even while it's in the galley.
function passages(walkable: Passage, marks: Record<Destination, Stop>) {
  const stations = [
    ...Object.values(marks),
    ...[
      [-1.2, 5.66], [-1.17, 2.98], [-1.23, 1.8], [-1.25, .1], [0, -.16], [1.73, -.03],
      [1.76, 3.05], [1.82, 5.71], [3.24, 5.71], [3.14, 1], [3.57, -.83],
      [-2.19, 2.96], [-2.36, 1.81], [-2.66, -.06], [-3.18, -.99],
      [-3.19, -3.1], [-3.28, -5.17], [-3.254, -6.86], [-3.11, -7.34],
      [3.67, -3.1], [4.02, -5.12], [4.03, -6.96], [3.93, -7.46],
      [0, -7.35], [-.77, -7.36], [.65, -7.41], [0, -11.22],
      [-3.25, -10.53], [3.32, -10.56], [-.61, -10.58], [.8, -10.67],
    ].map(([x,z]) => ({x,z})),
  ].filter(p => walkable(p.x, p.z));
  function clear(a: Stop, b: Stop) {
    const steps = Math.ceil(distance(a, b) / .104);
    const swept = (x: number, z: number) => x > -1.092 && x < 2.45 && z > .26 && z < 1.82;
    let crossing = swept(a.x, a.z);
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      if (!walkable(x, z)) return false;
      if (!swept(x, z)) crossing = false;
      else if (!crossing) return false;
    }
    return true;
  }
  // This small graph only changes when a creator rebuilds the room.
  const costs = stations.map((source, i) => stations.map((target, j) =>
    j === i ? 0 : clear(source, target) ? distance(source, target) : Infinity));
  for (let k = 0; k < stations.length; k++) {
    for (const row of costs) {
      if (!Number.isFinite(row[k])) continue;
      for (let i = 0; i < row.length; i++) row[i] = Math.min(row[i], row[k] + costs[k][i]);
    }
  }
  let from = { x: Infinity, z: Infinity }, last: Stop | undefined, via = from;
  return (p: Stop, destination: Stop) => {
    if (last === destination && distance(p, from) < .115 && distance(p, via) > .23) return via;
    from = { x: p.x, z: p.z };
    last = via = destination;
    const end = stations.indexOf(destination);
    if (end < 0 || clear(p, destination)) return via;
    let best = Infinity;
    for (let i = 0; i < stations.length; i++) {
      const next = stations[i], d = distance(p, next);
      const total = d + costs[i][end];
      if (d < .12 || total >= best || !clear(p, next)) continue;
      best = total;
      via = next;
    }
    return via;
  };
}

export type Guidance = {
  objective: Destination;
  bearing: number;
  distance: number;
  turn: number;
  cue: "walk" | "look" | "wait" | "back" | "clear" | "glove";
};

export function createGuide(walkable: Passage, mirror: number) {
  // An offset cheval can be hidden by the cart throughout the glove cue.
  // Take the west aisle to photograph that edit from beyond the parked tray.
  const offset = Math.abs(mirror) >= .75;
  const marks = {
    silk: { x: 0, z: 4.85 },
    mirror: offset ? { x: mirror, z: -.21 } : { x: Math.min(0, mirror), z: 4.85 },
    glove: { x: 3.87, z: 3.05 },
    key: { x: KEY.x, z: -7.44 },
    door: { x: 0, z: -10.49 },
  };
  const route = passages(walkable, marks);
  return (p: Pose, found: Clue[], visible: ReturnType<typeof view>, witness: Stop, camera: PerspectiveCamera): Guidance => {
    const objective = clues.find(c => !found.includes(c)) ?? "door";
    const mark = marks[objective];
    const dx = Math.abs(mark.x - p.x);
    const here = distance(mark, p);
    const lens = .48 * Math.min(camera.aspect, 1) * Math.tan(camera.getEffectiveFOV() * Math.PI / 360);
    const ready = objective === "silk" ? dx < .54 && p.z > 2.35 && p.z < 5.8
      : objective === "mirror" ? offset ? here < .348 : dx < .39 && p.z >= 3.94 && p.z < 5.77
      : objective === "glove" ? here < .65 || p.x > 2.86 && visible.directWitness && distance(p, witness) < 4.84
      : objective === "key" && here < .77;
    const angle = (target: Stop) => Math.atan2(target.x - p.x, p.z - target.z) - p.yaw;
    if (!ready) {
      const via = route(p, mark);
      const back = objective === "mirror" && !offset && dx < .38 && p.z > 1.88 && p.z < 3.94 && Math.cos(angle(via)) < -.82;
      return { objective, bearing: angle(via), distance: distance(via, p), turn: 0, cue: back ? "back" : "walk" };
    }
    let aim: Stop, height: number, cue: Guidance["cue"];
    if (objective === "silk") {
      aim = visible.silkImage ?? { x: 0, z: 1.06 };
      height = visible.silkImage?.y ?? 1.48;
      cue = "wait";
    } else if (objective === "mirror") {
      aim = visible.witnessImage ?? { x: mirror, z: MIRROR_Z };
      height = visible.witnessImage?.y ?? 1.53;
      cue = visible.subject?.clue === "silk" ? "clear" : "glove";
    } else if (objective === "glove") {
      aim = distance(p, witness) < 4.84 ? witness : { x: 4.15, z: .25 };
      height = 1.46;
      cue = "glove";
    } else {
      aim = KEY;
      height = KEY.y;
      cue = "look";
    }
    const horizontal = Math.atan2(Math.sin(angle(aim)), Math.cos(angle(aim)));
    const vertical = Math.atan2(height - camera.position.y, distance(aim, p)) - camera.rotation.x;
    const turn = Math.hypot(horizontal, vertical);
    if (turn > lens) cue = "look";
    return { objective, distance: 0, turn, bearing: Math.atan2(horizontal, vertical), cue };
  };
}
