// Pelagos workshop. Small fittings share indexed buffers with their neighbours.
// A batch ends at a room, a change in surface, or a moving joint.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type XYZ = [number, number, number];
export type Bounds = [number, number, number, number];
export type Finish = [T.Material, number];
export type Station = (seconds: number, opening: number) => void;
export const pi = Math.PI;
export const tau = 2 * pi;
export const both = [-1, 1] as const;

export function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

class Bundle {
  positions: number[] = [];
  normals: number[] = [];
  colours: number[] = [];
  texels: number[] = [];
  indices: number[] = [];
  spans: { start: number; end: number; bounds: T.Box3 }[] = [];
  private vertex = 0;

  closeSection() {
    const start = this.spans.at(-1)?.end ?? 0;
    if (start === this.indices.length) return;
    const bounds = new T.Box3(), p = new T.Vector3();
    for (;this.vertex < this.positions.length;this.vertex+=3) {
      bounds.expandByPoint(p.fromArray(this.positions,this.vertex));
    }
    this.spans.push({start,end:this.indices.length,bounds});
  }

  geometry() {
    const g = new T.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colours, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.texels, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// A single indexed draw can cover many fittings using the same metal. Trim
// the sections outside each lens without splitting the draw or rearranging
// transparent layers. Restore the whole mesh for the static moon shadow.
function trimToLens(mesh: T.Mesh, spans: Bundle["spans"]) {
  const clip = new T.Matrix4(), view = new T.Frustum();
  mesh.onBeforeRender = (_renderer,_scene,camera,g) => {
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(clip);
    let first = 0, last = spans.length-1;
    while (first <= last && !view.intersectsBox(spans[first].bounds)) first++;
    while (last > first && !view.intersectsBox(spans[last].bounds)) last--;
    if (first > last) g.setDrawRange(0,0);
    else g.setDrawRange(spans[first].start,spans[last].end-spans[first].start);
  };
  mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0,Infinity);
}

export class Bench {
  private batches = new Map<T.Material, Bundle>();
  private pose = new T.Matrix4();
  private solid = new T.BoxGeometry();
  private sheet = new T.PlaneGeometry();
  private spheres = new Map<number, T.SphereGeometry>();
  private cylinders = new Map<number, T.CylinderGeometry>();
  private point = new T.Vector3();
  private normal = new T.Vector3();
  private colour = new T.Color();
  private transform = new T.Matrix4();
  private normalTransform = new T.Matrix3();

  /** Work in a local room or object's coordinates. Front is local +Z. */
  place(x: number, y: number, z: number, yaw: number, paint: () => void) {
    const previous = this.pose;
    const next = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.pose = previous.clone().multiply(next);
    paint();
    this.pose = previous;
  }

  tilt(pitch: number, roll: number, paint: () => void) {
    const previous = this.pose;
    this.pose = previous.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, 0, roll)));
    paint();
    this.pose = previous;
  }

  private add(
    [material, hex]: Finish, g: T.BufferGeometry, x: number, y: number, z: number,
    w: number, h: number, d: number, rotation?: T.Quaternion, uvScale?: [number, number],
  ) {
    const batch = this.batches.get(material) ?? new Bundle();
    this.batches.set(material, batch);
    const index0 = batch.positions.length / 3;
    const matrix = this.transform;
    if (rotation) matrix.makeRotationFromQuaternion(rotation);
    else matrix.identity();
    matrix.scale(this.point.set(w, h, d)).setPosition(x, y, z).premultiply(this.pose);
    const nm = this.normalTransform.getNormalMatrix(matrix);
    const c = this.colour.setHex(hex);
    const { position, normal, uv } = g.attributes;
    const tile = g === this.solid && material.userData.hotelGrain === true;
    for (let i = 0; i < position.count; i++) {
      const p = this.point.fromBufferAttribute(position, i).applyMatrix4(matrix);
      const n = this.normal.fromBufferAttribute(normal, i).applyNormalMatrix(nm);
      batch.positions.push(p.x, p.y, p.z);
      batch.normals.push(n.x, n.y, n.z);
      batch.colours.push(c.r, c.g, c.b);
      if (tile) {
        // Brushed panels share a physical grain scale at the threshold and
        // on the counter rails, regardless of the length of each extrusion.
        const s = normal.getX(i) ? d : w, t = normal.getY(i) ? d : h;
        batch.texels.push(uv.getX(i) * s * 1.83 + x, uv.getY(i) * t * 1.83 + y);
      } else {
        batch.texels.push(uv.getX(i) * (uvScale?.[0] ?? 1), uv.getY(i) * (uvScale?.[1] ?? 1));
      }
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) batch.indices.push(index0 + g.index.getX(i));
    } else {
      for (let i = 0; i < position.count; i++) batch.indices.push(index0 + i);
    }
  }

  box(f: Finish, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0) {
    this.add(f, this.solid, x, y, z, w, h, d, rz ? turn(0, 0, rz) : undefined);
  }

  moulding(f: Finish, x: number, y: number, z: number, w: number, h: number, d: number, bevel: number) {
    this.add(f, new RoundedBoxGeometry(w, h, d, 1, bevel), x, y, z, 1, 1, 1,
      undefined, [Math.max(1, w * 1.55), Math.max(1, h * 1.55)]);
  }

  /** Surface with independent texture repeats. Positive pitch points down. */
  panel(f: Finish, x: number, y: number, z: number, w: number, h: number, pitch = 0, u = 1, v = 1) {
    this.add(f, this.sheet, x, y, z, w, h, 1, turn(pitch, 0, 0), [u, v]);
  }

  oval(f: Finish, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, sides = 12) {
    let ball = this.spheres.get(sides);
    if (!ball) {
      ball = new T.SphereGeometry(1, sides, Math.max(5, Math.floor(sides * 0.55)));
      this.spheres.set(sides, ball);
    }
    this.add(f, ball, x, y, z, w, h, d, rz ? turn(0, 0, rz) : undefined);
  }

  cylinder(f: Finish, x: number, y: number, z: number, r: number, h: number, top = r, sides = 16) {
    if (top === r) this.add(f, this.tube(sides, false), x, y, z, r, h, r);
    else this.add(f, new T.CylinderGeometry(top, r, h, sides), x, y, z, 1, 1, 1);
  }

  private tube(sides: number, open: boolean) {
    const id = open ? -sides : sides;
    let tube = this.cylinders.get(id);
    if (!tube) {
      tube = new T.CylinderGeometry(1, 1, 1, sides, 1, open);
      this.cylinders.set(id, tube);
    }
    return tube;
  }

  /** Turned profile in (radius, height) order, from foot to lip. */
  lathe(f: Finish, x: number, y: number, z: number, profile: [number, number][], sides = 24) {
    this.add(f, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides), x, y, z, 1, 1, 1);
  }

  rod(f: Finish, from: XYZ, to: XYZ, r: number, tip = r, sides = 6) {
    const axis = new T.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = axis.length();
    if (length < 1e-5) return;
    const uniform = r === tip;
    this.add(f, uniform ? this.tube(sides, true) : new T.CylinderGeometry(tip, r, length, sides, 1, true),
      (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2,
      uniform ? r : 1, uniform ? length : 1, uniform ? r : 1,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
  }

  bend(f: Finish, knots: XYZ[], radius: number, steps = 12, sides = 5) {
    const spine = new T.CatmullRomCurve3(knots.map(p => new T.Vector3(...p)));
    this.add(f, new T.TubeGeometry(spine, steps, radius, sides), 0, 0, 0, 1, 1, 1);
  }

  ring(f: Finish, x: number, y: number, z: number, rx: number, ry: number, r: number,
    flat = false, arc = tau, start = 0, sides = 36) {
    const g = new T.TorusGeometry(rx, r, 5, sides, arc);
    g.rotateZ(start);
    this.add(f, g, x, y, z, 1, ry / rx, 1, flat ? turn(-pi / 2, 0, 0) : undefined);
  }

  surface(f: Finish, cols: number, rows: number, at: (u: number, v: number) => XYZ) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(i, ...at(uv.getX(i), uv.getY(i)));
    }
    g.computeVertexNormals();
    this.add(f, g, 0, 0, 0, 1, 1, 1);
  }

  section() {
    for (const batch of this.batches.values()) batch.closeSection();
  }

  finish(target: T.Object3D, name: string, staticCaster = false) {
    for (const [material, batch] of this.batches) {
      const mesh = new T.Mesh(batch.geometry(), material);
      if (batch.spans.length && batch.indices.length > 7200) {
        batch.closeSection();
        if (batch.spans.length > 1) trimToLens(mesh,batch.spans);
      }
      mesh.name = name + " / " + material.name;
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = !material.transparent;
      mesh.castShadow = staticCaster && !material.transparent && material instanceof T.MeshStandardMaterial;
      if (material.transparent) mesh.renderOrder = material.blending === T.AdditiveBlending ? 2 : 1;
      target.add(mesh);
    }
    this.batches.clear();
    this.spheres.clear();
    this.cylinders.clear();
  }
}

function turn(x: number, y: number, z: number) {
  return new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
}
