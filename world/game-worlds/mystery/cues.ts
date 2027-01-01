import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { playTake } from "../../src/lib/game-studio/worlds/audio/takes";
import { serviceRoute, type DoorEdge } from "./service";

// Editable cue sheet. The source slots in world.json are independent of this
// arrangement. Times in seconds, locations in hotel metres. One quartet cycle
// spans two appearances of the trolley, including a breath at the cadence.
export const score = {
  reception: { take: "waltz", cover: .6, radius: 9, position: [-4.93, 1.33, -3.15] },
  storm: { take: "storm", length: 20, level: .93 },
  trolley: { take: "wheels", passes: [2.88, 10.24, 16.82], level: .97, radius: 5.8 },
  galley: { take: "galley", position: [-2.21, 1.04, -9.21], length: 8.93, level: .77 },
  hinge: { take: "hinge", position: [4.12, 1.56, -6], level: .66 },
  walk: { marble: ["sole", "heel", "slide", "heel"], kitchen: ["tile", "slide", "tile", "sole"],
    stride: .82, level: .45 },
  photograph: { take: "shutter", level: .66 },
  proof: { take: "deskBell", level: .49 },
  damage: { take: "brokenGlass", level: .68 },
  door: { take: "deadbolt", position: [0, 1.2, -12.91], level: .93 },
} as const;

export function createCues(ctx: WorldContext) {
  // A restored roll can be live before Chrome has unlocked its audio
  // context. Keep the entrance cue until a gesture reaches this mount.
  let unlocked = false;
  function allow(event: Event) { if (event.isTrusted) unlocked = true; }
  for (const target of [ctx.canvas, ctx.hud]) {
    for (const type of ["keydown", "pointerdown", "click"]) {
      target.addEventListener(type, allow, { signal: ctx.signal, capture: true });
    }
  }
  let started = false, nextSong = 0, nextRain = 0, nextBell = -1, clock = 0;
  let songCover = -1, enclosure = -1, casterUntil = 0, nextCaster = 0;
  let nextGalley = 0, lastHinge = -6, heel = 0, pace = .56;
  let doorOpen: boolean | undefined;
  const wheelOffset = Number(ctx.config.wheelOffset);
  const musicLevel = Number(ctx.config.waltzLevel) / 100;
  function motion(x: number, z: number, distance: number, doors: DoorEdge[]) {
    if (!unlocked) return;
    const { hinge, walk, galley } = score;
    const kitchen = z < -6;
    // Distance and wall are distinct. Pass through the transom over the
    // width of one stride. Slew the same voice rather than restarting it.
    const portal = Math.min(1, Math.max(0, (-z - 5.42) / 1.83));
    const covered = Math.round(portal * 12) / 12;
    if (covered !== enclosure) {
      enclosure = covered;
      ctx.cue("room", { intensity: .65 - covered * .37 });
      if (songCover >= 0 && nextSong !== Infinity) nextSong = clock;
    }
    // The hinge emits on movement of the same panel that cuts off the
    // photographic ray. A new listener entering a half-open door hears no
    // delayed attack. Hysteresis keeps a trembling return from retriggering.
    const opening = Math.abs(doors[0]?.dz ?? 0) > (doorOpen ? .042 : .182);
    if (opening && doorOpen === false && clock - lastHinge > 1.95) {
      const proximity = Math.hypot(x - 4, z + 6);
      ctx.cue(hinge.take, { intensity: hinge.level * Math.min(1, 4 / Math.max(1, proximity)), position: hinge.position });
      lastHinge = clock;
    }
    doorOpen = opening;
    if (z < -4.7 && clock >= nextGalley) {
      ctx.cue(galley.take, { intensity: galley.level, position: galley.position });
      nextGalley = clock + galley.length;
    } else if (z > -3.1 && nextGalley > clock) {
      ctx.cue(galley.take, { stop: true });
      nextGalley = 0;
    }
    pace += distance;
    if (pace >= walk.stride) {
      pace %= walk.stride;
      const key = (kitchen ? walk.kitchen : walk.marble)[heel++ % 4];
      playTake(ctx.cue, key, { intensity: walk.level * (kitchen ? 1.2 : 1), position: [x, .06, z],
        rate: 1 + .037 * Math.sin(heel * 1.605), highpass: 74 });
    }
  }
  function step(dt: number, t: number, active: boolean) {
    if (!active || !unlocked) return;
    if (!started) {
      started = true;
      nextSong = nextRain = .15;
    }
    clock += dt;
    const phase = t % 20;
    const { reception, storm, trolley, proof } = score;
    if (nextSong >= 0 && clock >= nextSong) {
      songCover = Math.max(0, enclosure) * reception.cover;
      playTake(ctx.cue, reception.take, { bus: "music", loop: true, radius: reception.radius,
        intensity: musicLevel, position: reception.position, attack: .155, occlusion: songCover });
      nextSong = -1;
    }
    if (clock >= nextRain) {
      ctx.cue(storm.take, { intensity: storm.level });
      nextRain = clock + storm.length;
    }
    for (const onset of trolley.passes) {
      const pass = onset + wheelOffset;
      if (phase < pass || phase - dt >= pass) continue;
      const { x, z } = serviceRoute(t);
      playTake(ctx.cue, trolley.take, { intensity: trolley.level, position: [x, .16, z], radius: trolley.radius });
      casterUntil = clock + 3.68;
      nextCaster = clock + .08;
    }
    if (clock < casterUntil && clock >= nextCaster) {
      const { x, z } = serviceRoute(t);
      playTake(ctx.cue, trolley.take, { track: true, position: [x, .16, z] });
      nextCaster = clock + .08;
    }
    if (nextBell !== -1 && clock >= nextBell) {
      ctx.cue(proof.take, { intensity: proof.level });
      nextBell = -1;
    }
  }
  function photo(damaged: boolean, found: boolean) {
    const { damage, photograph } = score;
    ctx.cue(photograph.take, { intensity: photograph.level });
    if (damaged) ctx.cue(damage.take, { intensity: damage.level });
    if (found) nextBell = clock + .28;
  }
  function ending(rescued: boolean) {
    const { door, damage, reception } = score;
    if (rescued) {
      ctx.cue(door.take, { position: door.position, intensity: door.level });
      nextBell = clock + 2.2;
    } else {
      ctx.cue(damage.take, { intensity: damage.level });
      ctx.cue(reception.take, { stop: true });
      nextSong = Infinity;
    }
  }
  function cut() {
    // A camera cut resets short stage cues. Keep the quartet and rain in
    // the same room, even when the editor restarts the alternate take.
    if (clock < casterUntil) playTake(ctx.cue, score.trolley.take, { stop: true, release: .052 });
    casterUntil = nextCaster = 0;
    nextBell = -1;
    doorOpen = undefined;
    heel = 0;
    pace = .56;
  }
  return { step, motion, photo, ending, cut, resume() { if (nextSong === Infinity) nextSong = clock; } };
}
