// A photograph is computed from the very same model and view transforms that
// produce the pixels. No room trigger or timer can stand in for a reflection.
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { KitConfig } from "../../src/lib/game-studio/kits/contract";
import type { Bounds } from "./hotel-atelier";
import { blockedByDoor, type DoorEdge } from "./service";
import { FLOWERS, KEY, type Glass } from "./silver";

export interface Pose { x: number; z: number; yaw: number; pitch: number; zoom: boolean; lens?: number }
export const entrance = (): Pose => ({ x: 0, z: 4.9, yaw: 0, pitch: -.062, zoom: false });
export const clues = ["silk", "mirror", "glove", "key"] as const;
export type Clue = typeof clues[number];
export type Mark = "mira" | "witness" | "cuff" | "key";
export interface Sight {
  clue: Clue;
  mark: Mark;
  glass: boolean;
  horizontal: number;
  vertical: number;
  // Physical point the photographer addressed. Stored in the contact sheet.
  point: [number, number, number];
}
export interface Exposure {
  pose: Pose;
  time: number;
  subject: Sight | null;
  bouquet: "glass" | "direct" | null;
  result: Clue | "burn" | "repeat" | "empty" | "timeout";
}

// The editable replay and a player carrying the camera along the centre
// aisle share one photographic mark. Past the mark the operator lowers the
// camera and eases back to the wide lens to keep both supports in frame.
const closeMark = { z: 3.26, pitch: -Math.atan2(.228, 2.2), lens: 1.406 };
export function setLens(camera: PerspectiveCamera, pose: Pose, magnification: number, reduced = false) {
  const shape = MathUtils.smoothstep;
  const square = shape(Math.cos(pose.yaw), .671, .996);
  const aisle = pose.lens !== undefined ? 0 : square * (1 - shape(Math.abs(pose.x), .245, 1.414))
    * shape(pose.z, 1.12, 2.31) * (1 - shape(pose.z, closeMark.z, 4.76))
    * (1 - shape(Math.abs(pose.pitch + .062), .069, .39));
  const inside = 1 - shape(pose.z, 2.44, closeMark.z);
  const tighten = reduced ? 0 : aisle * shape(pose.z, 2.49, closeMark.z);
  const portrait = 1 - shape(camera.aspect, .51, .88);
  camera.position.set(pose.x, 1.56 - .072 * inside * aisle, pose.z);
  camera.rotation.set(pose.pitch + aisle * (closeMark.pitch + .062) - portrait * .02, -pose.yaw, 0, "YXZ");
  // The exposed negative is always square, including when the phone turns.
  const fov = 2 * MathUtils.radToDeg(Math.atan(.525 / (Math.min(camera.aspect, 1) * (1 + portrait * .138))));
  const zoom = pose.lens ?? (pose.zoom ? magnification : 1 + (closeMark.lens - 1) * tighten);
  if (camera.zoom !== zoom || camera.fov !== fov) {
    camera.zoom = zoom;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}

export function projection(camera: PerspectiveCamera, aim: Vector3) {
  const p = aim.clone().project(camera);
  if (p.z < -1 || p.z > 1) return null;
  return { horizontal: p.x * Math.max(1, camera.aspect) / .9,
    vertical: p.y / Math.min(1, camera.aspect) / .9 };
}

function pane(glass: Glass) {
  const centre = glass.mesh.getWorldPosition(new Vector3());
  const normal = glass.mesh.getWorldDirection(new Vector3());
  // The sprung carriage pitches a fraction of a degree as it brakes.
  // Resolve the aperture on its tilted axes, including both ray segments.
  const right = new Vector3().setFromMatrixColumn(glass.mesh.matrixWorld, 0).normalize();
  const up = new Vector3().setFromMatrixColumn(glass.mesh.matrixWorld, 1).normalize();
  const depth = (p: Vector3) => normal.dot(p.clone().sub(centre));
  function intersection(eye: Vector3, target: Vector3, rim: number) {
    const a = depth(eye), b = depth(target);
    if (a * b > 0 || Math.abs(a - b) < 1e-5) return null;
    const p = eye.clone().lerp(target, a / (a - b));
    const offset = p.clone().sub(centre);
    const u = right.dot(offset) / (glass.rx + rim);
    const v = up.dot(offset) / (glass.ry + rim);
    return u * u + v * v <= 1 ? p : null;
  }
  return {
    occludes: (eye: Vector3, p: Vector3) => !!intersection(eye, p, glass.rim),
    reflect(eye: Vector3, point: Vector3) {
      const d = depth(point);
      if (d <= 0 || depth(eye) <= 0) return null;
      const reflected = point.clone().addScaledVector(normal, -2 * d);
      return intersection(eye, reflected, -.012);
    },
  };
}

// Intersect both legs of a reflected ray with the room's partitions. The
// kitchen islands and other low furniture end below the evidence sightline.
function throughWall(a: Vector3, b: Vector3, partitions: Bounds[]) {
  const dx = b.x - a.x || .0000001, dz = b.z - a.z || .0000001;
  return partitions.some(([x0, x1, z0, z1]) => {
    const u = (x0 - a.x) / dx, v = (x1 - a.x) / dx;
    const w = (z0 - a.z) / dz, q = (z1 - a.z) / dz;
    return Math.max(0, Math.min(u, v), Math.min(w, q)) < Math.min(1, Math.max(u, v), Math.max(w, q));
  });
}

export interface EvidenceSet {
  camera: PerspectiveCamera;
  tray: Glass;
  cheval: Glass;
  bride: { position: Vector3 };
  witness: { position: Vector3 };
  partitions: Bounds[];
  doors: DoorEdge[];
}

export function view(set: EvidenceSet, hasKey: boolean) {
  const { camera, bride, witness, tray, cheval, partitions } = set;
  const eye = camera.position;
  const lid = pane(tray), mirror = pane(cheval);
  function clear(a: Vector3, b: Vector3, via?: ReturnType<typeof pane>) {
    return !throughWall(a, b, partitions) && !blockedByDoor(a.x, a.z, b.x, b.z, set.doors)
      && (via === lid || !lid.occludes(a, b))
      && (via === mirror || !mirror.occludes(a, b));
  }
  function bounce(target: Vector3, via: ReturnType<typeof pane>) {
    const p = via.reflect(eye, target);
    return p && clear(eye, p, via) && clear(p, target, via) ? p : null;
  }
  function onFilm(p: Vector3 | null) {
    if (!p) return null;
    const image = projection(camera, p);
    return image && Math.max(Math.abs(image.horizontal), Math.abs(image.vertical)) <= 1 ? image : null;
  }
  const subjects: Sight[] = [];
  function register(clue: Clue, mark: Mark, p: Vector3 | null, glass: boolean) {
    const image = onFilm(p);
    if (image && p && Math.hypot(image.horizontal, image.vertical) < .73) {
      subjects.push({ clue, mark, glass, point: [p.x, p.y, p.z], ...image });
    }
  }
  const face = bride.position.clone().add(new Vector3(0, 1.53, 0));
  const porter = witness.position.clone().add(new Vector3(0, 1.46, 0));
  const silkImage = bounce(face, lid), witnessImage = bounce(porter, mirror);
  register("silk", "mira", silkImage, true);
  register("mirror", "witness", witnessImage, true);
  if (eye.x > 2.56 && eye.distanceTo(porter) < 4.95 && clear(eye, porter)) {
    register("glove", camera.zoom > 1 ? "cuff" : "witness", porter, false);
  }
  if (!hasKey && eye.distanceTo(KEY) < 2.95 && clear(eye, KEY)) register("key", "key", KEY, false);
  const bouquet = onFilm(bounce(FLOWERS, mirror)) || onFilm(bounce(FLOWERS, lid))
    ? "glass" as const : clear(eye, FLOWERS) && onFilm(FLOWERS) ? "direct" as const : null;
  const radius = (s: Sight) => Math.hypot(s.horizontal, s.vertical);
  subjects.sort((a, b) => radius(a) - radius(b));
  return { subject: subjects[0] ?? null, bouquet, silkImage, witnessImage, directBride: !!onFilm(face) && clear(eye, face),
    directWitness: !!onFilm(porter) && clear(eye, porter) };
}

export function develop(visible: ReturnType<typeof view>, pose: Pose, time: number,
  film: Exposure[], rules: Readonly<KitConfig>, expired = false): Exposure {
  const { bouquet, subject } = visible;
  const repeats = subject && film.slice(-Number(rules.memory)).some(frame =>
    frame.subject?.mark === subject.mark && frame.result === frame.subject.clue
    && (!rules.reflectionsOnly || frame.subject.glass || subject.glass));
  const hazard = rules.dangerousBouquet && bouquet && (!rules.reflectionsOnly || bouquet === "glass");
  const result = expired ? "timeout" : hazard ? "burn" : repeats ? "repeat" : subject?.clue ?? "empty";
  return { time, pose: { ...pose }, subject, bouquet, result };
}

// A director can rerun precisely the same two exposures in an edited build.
// Both shutter poses are part of the walk. R never spends the player's film.
export const takes = [96, 388] as const;
export function openingMove(frame: number, close = false, zoom = 2): Pose {
  // Z on the replay runs the photographer's alternate dolly path. Meet
  // the original second mark at the same time and on the regular lens.
  if (close && frame < 376) {
    // Hold through the service reveal. The roses rush past the eye first.
    // Only step back once the standing mirror reveals the raised glove.
    const forward = MathUtils.smoothstep(frame, 0, 95);
    const back = MathUtils.smoothstep(frame, 305, 376);
    const k = forward * (1 - back);
    const wide = openingMove(frame);
    return { x: wide.x * (1 - k), z: MathUtils.lerp(wide.z, closeMark.z, k),
      yaw: wide.yaw * (1 - k), pitch: MathUtils.lerp(wide.pitch, closeMark.pitch, k),
      zoom: frame > 4, lens: MathUtils.lerp(MathUtils.lerp(1, closeMark.lens, forward), zoom, back) };
  }
  const t = Math.min(1, frame / 388);
  return { x: .095 * Math.sin(2 * Math.PI * t), z: 4.9 - .214 * t,
    pitch: -.062 + .042 * t, yaw: .021 * Math.sin(Math.PI * t), zoom: frame >= 254 };
}
