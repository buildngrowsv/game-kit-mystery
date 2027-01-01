import { MathUtils, SRGBColorSpace, TextureLoader } from "three";
import type { CreateWorld, WorldState } from "../../src/lib/game-studio/worlds/contract";
import { watchWorldQuality } from "../../src/lib/game-studio/worlds/engine/presentation";
import { createHotel } from "./hotel";
import { createCompany } from "./company";
import { serviceRoute } from "./service";
import { createSilver } from "./silver";
import { collisionLayout, capacity, proof, restore, rewind, verdict, type Ending } from "./case";
import { clues, develop, openingMove, setLens, takes, view, type Exposure, type Pose } from "./optics";
import { createFinder } from "./finder";
import { createCues } from "./cues";
import { createGuide } from "./aisles";
import { settleNormals } from "./normals";

const create: CreateWorld = async ctx => {
  const { scene, camera, config } = ctx;
  const roll = restore(ctx.resume);
  const mirror = Number(config.mirrorX), zoom = Number(config.zoom), timer = Number(config.timer);
  const loader = new TextureLoader();
  const [panel, atlas] = await Promise.all(["egret", "finishes"].map(key => loader.loadAsync(ctx.asset(key))));
  if (ctx.signal.aborted) { panel.dispose(); atlas.dispose(); ctx.signal.throwIfAborted(); }
  panel.colorSpace = atlas.colorSpace = SRGBColorSpace;
  panel.anisotropy = Math.min(4, ctx.renderer.capabilities.getMaxAnisotropy());
  camera.near = .046;
  camera.far = 165;
  camera.updateProjectionMatrix();
  const hotel = createHotel(scene), actors = createCompany(scene);
  const glass = createSilver(scene, camera, mirror, panel, atlas);
  settleNormals(scene);
  actors.bride.userData.worldContact = actors.witness.userData.worldContact = true;
  const layout = collisionLayout(hotel.blockers, mirror, actors.attendant.position, actors.bride.position);
  const direction = createGuide(layout.walkable, mirror);
  const evidenceSet = { camera, tray: glass.tray, cheval: glass.cheval,
    bride: actors.bride, witness: actors.witness, doors: glass.doors, partitions: layout.partitions };
  const finder = createFinder(ctx);
  const cues = createCues(ctx);
  let width = 0, height = 0, low = false;
  const stopQuality = watchWorldQuality(ctx, tier => {
    low = tier === "low";
    if (width && height) glass.resize(width, height, low);
  });
  let preview = -1, close = false, last: Exposure | undefined, age = 10;
  let contact: { exposure: Exposure; hadKey: boolean } | undefined;
  let dirty = false, saveAt = 0, previous = { ...roll.pose };
  const snapshot = (): WorldState => ({
    ...roll, version: 1, ending: roll.ending ?? null, evidence: proof(roll.film),
    lens: { magnification: camera.zoom, effectiveVerticalFov: camera.getEffectiveFOV(), pitch: camera.rotation.x },
    remaining: capacity - roll.film.length, replayTick: preview, closeReplay: preview >= 0 && close,
  });
  function save() {
    ctx.checkpoint(snapshot());
    dirty = false;
    saveAt = roll.ticks + 180;
  }
  function drawPose(t: number, pose: Pose, hasKey: boolean) {
    const ending = preview >= 0 ? undefined : roll.ending;
    const seconds = roll.elapsed / 60;
    hotel.update(t, ending === "rescue" ? Math.min(1, seconds / 1.7) : 0);
    actors.update(t, ending, seconds);
    glass.update(t, hasKey, actors.witness.position.z, pose.x, pose.z);
    if (!ending || ending === "lost") {
      setLens(camera, pose, zoom, finder.reduced);
    } else {
      const k = finder.reduced ? 1 : MathUtils.smoothstep(seconds, 0, 1.3);
      const yaw = MathUtils.euclideanModulo(pose.yaw + Math.PI, Math.PI * 2) - Math.PI;
      setLens(camera, { x: MathUtils.lerp(pose.x, .3, k), z: MathUtils.lerp(pose.z, -9.19, k),
        yaw: MathUtils.lerp(yaw, -.099, k), pitch: MathUtils.lerp(pose.pitch, -.13, k), zoom: false }, zoom);
    }
  }
  function decision(ending: Ending) {
    roll.ending = ending;
    roll.elapsed = 0;
    cues.ending(ending === "rescue");
    ctx.emit(ending === "rescue" ? "win" : "loss", {
      ending, evidence: proof(roll.film), exposures: roll.film.length,
    });
    save();
  }
  function photograph(pose: Pose, t: number, expired: boolean) {
    const replay = preview >= 0;
    const film = replay ? roll.reel : roll.film, found = proof(film);
    const key = found.includes("key");
    drawPose(t, pose, key);
    const visible = view(evidenceSet, key);
    last = develop(visible, pose, t, film, config, expired);
    film.push(last);
    contact = { exposure: last, hadKey: key };
    age = 0;
    const damage = last.result === "repeat" || last.result === "burn" || expired;
    cues.photo(damage, !!last.subject && last.result === last.subject.clue);
    ctx.emit("choice", { action: replay ? "replay" : "photo", frame: film.length, result: last.result,
      time: t, glass: !!last.subject?.glass, bouquet: last.bouquet, mirrorX: mirror,
      directBride: visible.directBride, directWitness: visible.directWitness });
    if (replay) return;
    roll.since = 0;
    if (film.length === capacity && proof(film).length < clues.length) decision("lost");
    else save();
  }
  function stopPreview() {
    cues.cut();
    contact = undefined;
    preview = -1;
    last = undefined;
    age = 10;
    previous = { ...roll.pose };
    save();
  }
  function step(dt: number) {
    const action = finder.inputTick();
    age += dt;
    if (action.replay && preview >= 0) { stopPreview(); return; }
    if (action.replay || (preview >= 0 && action.zoom)) {
      cues.cut();
      contact = undefined;
      close = action.replay ? false : !close;
      roll.reel = [];
      last = undefined;
      age = 10;
      preview = 0;
    }
    if (preview >= 0) {
      preview++;
      cues.step(dt, preview / 60, true);
      const pose = openingMove(preview, close, zoom);
      const prior = openingMove(preview - 1, close, zoom);
      cues.motion(pose.x, pose.z, Math.hypot(pose.x - prior.x, pose.z - prior.z), glass.doors);
      if (takes.some(frame => frame === preview)) photograph(pose, preview / 60, false);
      if (preview >= 509) stopPreview();
      return;
    }
    if (!roll.started && action.active) {
      roll.started = true;
      ctx.emit("start", { seed: ctx.seed });
    }
    roll.ticks++;
    cues.step(dt, roll.ticks / 60, roll.started);
    const p = roll.pose;
    previous = { ...p };
    if (roll.ending) {
      roll.elapsed++;
      if (action.shoot) {
        rewind(roll);
        cues.resume();
        last = undefined;
        ctx.emit("restart", { retained: proof(roll.film).length });
        save();
      } else if (roll.elapsed === 240) save();
      return;
    }
    if (action.active) dirty = true;
    if (action.zoom) p.zoom = !p.zoom;
    const scale = p.zoom ? .65 : 1;
    p.yaw += action.yaw * scale;
    if (Math.abs(p.yaw) > Math.PI * 2) {
      p.yaw %= Math.PI * 2;
      previous.yaw = p.yaw;
    }
    p.pitch = MathUtils.clamp(p.pitch + action.pitch * scale, -1.31, 1.31);
    // Shorten the final step near the tray. This leaves room to aim over
    // the lower cradle without pinning the player to the opening route.
    const cart = serviceRoute(roll.ticks / 60);
    const approaching = Math.max(0, action.z * Math.cos(p.yaw)) * MathUtils.smoothstep(p.z - cart.z, .18, 1)
      * (1 - MathUtils.smoothstep(p.z - cart.z, 2.12, 3.6))
      * (1 - MathUtils.smoothstep(Math.abs(p.x - cart.x), .62, 1.66));
    const speed = (p.zoom ? 1.55 : 2.58 - 1.68 * approaching) * dt / Math.max(1, Math.hypot(action.x, action.z));
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    layout.move(roll, (action.x * c + action.z * s) * speed,
      (action.x * s - action.z * c) * speed, actors.witness.position.z);
    cues.motion(p.x, p.z, Math.min(speed, Math.hypot(p.x - previous.x, p.z - previous.z)), glass.doors);
    const state = verdict(roll);
    if (action.rescue && state.rescue) return decision("rescue");
    if (action.accuse && state.accuse) return decision("accuse");
    if (roll.started && timer && state.evidence.length < clues.length) roll.since++;
    const expired = timer > 0 && roll.since >= timer * 60;
    if ((action.shoot || expired) && roll.film.length < capacity && !state.rescue) {
      photograph(p, roll.ticks / 60, expired && !action.shoot);
    } else if (dirty && roll.ticks >= saveAt) save();
  }
  function frame(alpha: number) {
    const replay = preview >= 0;
    const clock = replay ? preview : roll.ticks;
    // Several input ticks can precede a submitted frame. Pin exactly one
    // render to the shutter so the print keeps the subject, including the
    // key just collected. Film and the next prompt advance immediately.
    const held = !roll.ending && contact?.exposure === last ? contact : undefined;
    contact = undefined;
    const t = held?.exposure.time ?? Math.max(0, clock - 1 + alpha) / 60;
    const pose = held?.exposure.pose ?? (replay ? openingMove(t * 60, close, zoom) : { ...roll.pose });
    if (!replay && !held) {
      for (const k of ["x", "z", "pitch", "yaw"] as const) pose[k] = MathUtils.lerp(previous[k], pose[k], alpha);
    }
    const film = replay ? roll.reel : roll.film;
    const found = proof(film), key = found.includes("key");
    drawPose(t, pose, held?.hadKey ?? key);
    const visible = view(evidenceSet, key);
    const live = develop(visible, pose, t, film, config);
    const guide = direction(pose, found, visible, actors.witness.position, camera);
    finder.update(roll, pose, replay, live, last, age, guide);
  }
  return {
    snapshot, step, frame,
    resize(w, h, ratio) {
      width = w * ratio;
      height = h * ratio;
      glass.resize(width, height, low);
      finder.resize(w, h);
    },
    pause(paused) {
      if (paused) {
        finder.reset();
        if (dirty) save();
      }
    },
    dispose() {
      stopQuality();
      finder.dispose();
      glass.dispose();
      actors.dispose();
      hotel.dispose();
    },
  };
};

export default create;
