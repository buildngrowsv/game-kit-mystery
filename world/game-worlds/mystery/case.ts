import type { WorldState } from "../../src/lib/game-studio/worlds/contract";
import { clues, entrance, type Clue, type Exposure, type Pose } from "./optics";
import type { Bounds } from "./hotel-atelier";
import { serviceRoute } from "./service";
import { FLOWERS, MIRROR_Z } from "./silver";

export type Ending = "rescue" | "accuse" | "lost";
export interface Roll {
  pose: Pose;
  ticks: number;
  since: number;
  started: boolean;
  film: Exposure[];
  ending?: Ending;
  elapsed: number;
  reel: Exposure[];
}
export const capacity = 20;

const within = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && !!v && !Array.isArray(v);
const isPose = (v: unknown): v is Pose => record(v) && within(v.x, -6.84, 6.84)
  && within(v.z, -12.84, 6.84) && within(v.yaw, -20, 20) && within(v.pitch, -1.4, 1.4)
  && typeof v.zoom === "boolean" && (v.lens === undefined || within(v.lens, 1, 2.31));

function exposure(value: unknown): value is Exposure {
  if (!record(value) || !isPose(value.pose) || !within(value.time, 0, 1e8)) return false;
  const { subject, bouquet, result } = value;
  if (bouquet !== null && bouquet !== "direct" && bouquet !== "glass") return false;
  if (subject !== null) {
    if (!record(subject) || !clues.some(k => k === subject.clue)
      || (subject.mark !== "mira" && subject.mark !== "witness" && subject.mark !== "cuff" && subject.mark !== "key")
      || typeof subject.glass !== "boolean" || !Array.isArray(subject.point) || subject.point.length !== 3
      || !subject.point.every(n => within(n, -20, 20)) || !within(subject.horizontal, -1, 1)
      || !within(subject.vertical, -1, 1)) return false;
  }
  return result === "empty" || result === "timeout" || result === "repeat" || result === "burn"
    || (subject !== null && result === subject.clue);
}

export function restore(snapshot?: WorldState | null): Roll {
  const empty: Roll = { pose: entrance(), ticks: 0, since: 0, started: false,
    film: [], elapsed: 0, reel: [] };
  if (!snapshot || snapshot.version !== 1) return empty;
  const { pose, ticks, since, film, started, ending, elapsed, reel } = snapshot;
  if (!isPose(pose) || pose.lens !== undefined || !within(ticks, 0, 6e9) || !Number.isInteger(ticks)
    || !within(since, 0, ticks) || !within(elapsed, 0, ticks)
    || !Array.isArray(film) || film.length > capacity || !film.every(exposure)
    || !Array.isArray(reel) || reel.length > 2 || !reel.every(exposure)
    || typeof started !== "boolean") return empty;
  if (ending !== undefined && ending !== null && ending !== "lost" && ending !== "rescue" && ending !== "accuse") return empty;
  return { pose, ticks, since, started, film, ending: ending ?? undefined, elapsed, reel };
}

export function proof(film: Exposure[]) {
  return clues.filter(clue => film.some(frame => frame.result === clue));
}

export function verdict(roll: Roll) {
  const evidence = proof(roll.film);
  const atDoor = Math.abs(roll.pose.x) < 1.65 && roll.pose.z <= -10.06;
  const accuse = atDoor && evidence.includes("key") && evidence.includes("mirror");
  const rescue = atDoor && evidence.length === clues.length;
  return { atDoor, accuse, rescue, evidence };
}

export function rewind(roll: Roll) {
  if (roll.ending === "lost") {
    // A replacement strip keeps each developed proof. It cannot turn a
    // discarded negative into evidence or consume a player's next exposure.
    const keep = new Set<Clue>();
    roll.film = roll.film.filter(frame => {
      const clue = clues.find(c => c === frame.result);
      if (!clue || keep.has(clue)) return false;
      keep.add(clue);
      return true;
    });
  }
  roll.since = roll.elapsed = 0;
  roll.ending = undefined;
}

export function collisionLayout(blockers: Bounds[], mirrorX: number, attendant: { x: number; z: number },
  bride: { x: number; z: number }) {
  const rectangles: Bounds[] = [...blockers,
    [-6.92, -3.67, -4.68, -1.87], [4.22, 5.5, 5.32, 6.48],
    [-6.18, -5.68, -10.27, -9.73],
    [FLOWERS.x - .22, FLOWERS.x + .22, FLOWERS.z - .22, FLOWERS.z + .22]];
  const partitions = blockers.filter(([x0, x1, z0, z1]) =>
    z0 <= -6 && z1 >= -6 || (x1 - x0 < .35 && z1 - z0 > 2 && z0 > 0));
  function walkable(x: number, z: number) {
    const radius = .235;
    if (Math.abs(x) > 6.72 || z < -12.49 || z > 6.65) return false;
    if (z < -5.36 && z > -6.77 && x > 2.5 && x < 5.5 && Math.abs(x - 4) > .877) return false;
    const dx = x - mirrorX, dz = z - MIRROR_Z;
    const side = dx * Math.cos(.54) - dz * Math.sin(.54);
    const depth = dx * Math.sin(.54) + dz * Math.cos(.54);
    if (Math.abs(side) < 1.31 && Math.abs(depth) < .39) return false;
    if (Math.hypot(x + 4.48, z + 11.54) < .38 + radius) return false;
    return !rectangles.some(([x0, x1, z0, z1]) =>
      x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius);
  }
  function legal(x: number, z: number, cart: ReturnType<typeof serviceRoute>, witnessZ: number) {
    if (!walkable(x, z)) return false;
    const u = x - cart.x, v = z - cart.z, c = Math.cos(cart.yaw), s = Math.sin(cart.yaw);
    if (Math.abs(u * c - v * s) < 1.055 && Math.abs(u * s + v * c) < .663) return false;
    if (Math.hypot(x - 4.15, z - witnessZ) < .48) return false;
    if (Math.hypot(x - bride.x, z - bride.z) < .65) return false;
    if (Math.hypot(x - attendant.x, z - attendant.z) < .51) return false;
    return true;
  }
  function move(roll: Roll, dx: number, dz: number, witnessZ: number) {
    const cart = serviceRoute(roll.ticks / 60);
    const p = roll.pose;
    const free = (x: number, z: number) => legal(x, z, cart, witnessZ);
    // Yield to a passing wheel or guest by the shortest distance that clears
    // their path. Testing the whole circle also handles the curved run.
    if (!free(p.x, p.z)) {
      search: for (const r of [.026, .054, .093, .146, .242, .48, .69, 1.08, 1.36]) {
        for (let i = 0; i < 16; i++) {
          const x = p.x + r * Math.cos(i * Math.PI / 8), z = p.z + r * Math.sin(i * Math.PI / 8);
          if (free(x, z)) {
            p.x = x;
            p.z = z;
            break search;
          }
        }
      }
    }
    if (free(p.x + dx, p.z)) p.x += dx;
    if (free(p.x, p.z + dz)) p.z += dz;
  }
  return { partitions, move, walkable };
}
