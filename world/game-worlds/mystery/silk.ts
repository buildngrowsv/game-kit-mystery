import * as T from "three";
import { both, pi, tau, type XYZ } from "./hotel-atelier";
import { serviceRoute } from "./service";

// The ribbon catches the passing air long after the wheel has stopped.
// Two underdamped modes, integrated at the fixed simulation rate. Keep the
// second cycle so the settled solution is independent of frame time or saves.
function draught(x: number, z: number) {
  const span = 20 * 60;
  const swing = new Float32Array(span), twist = new Float32Array(span);
  let a = 0, b = 0, da = 0, db = 0, previous = serviceRoute(0);
  for (let i = 1; i <= span * 2; i++) {
    const t = i / 60, cart = serviceRoute(t);
    const breeze = .17 * Math.sin(t * tau * .35) + .09 * Math.sin(t * tau * .85);
    const speed = (cart.x - previous.x) * 60;
    const reach = Math.exp(-1.15 * (cart.x - x) ** 2 - 1.9 * (cart.z - z + 1) ** 2);
    const movement = speed * reach;
    da += (1.95 * movement + breeze - 17 * a - 2.8 * da) / 60;
    db += (6.3 * movement + 2.5 * breeze - 39 * b - 3.53 * db) / 60;
    a += da / 60;
    b += db / 60;
    swing[i % span] = a;
    twist[i % span] = b;
    previous = cart;
  }
  return { swing, twist };
}

function sample(sequence: Float32Array, clock: number) {
  const step = Math.floor(clock);
  const a = (step % sequence.length + sequence.length) % sequence.length;
  return T.MathUtils.lerp(sequence[a], sequence[(a + 1) % sequence.length], clock - step);
}

// A folded edge and two lines of picked-out thread catch the light. The
// tails share a knot but have different length, grain, twist and phase.
export function silkTails(root: T.Group, material: T.Material, knot: XYZ) {
  const ripple = draught(root.position.x, root.position.z);
  const width = 18, rows = 41, stride = width + 1;
  const count = stride * (rows + 1) * 2;
  const geo = new T.BufferGeometry(), index: number[] = [];
  const cloth = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const tint = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const uv = new T.BufferAttribute(new Float32Array(count * 2), 2);
  const line = new Int32Array(2);
  const edge = new Float32Array(count), pleat = new Float32Array(count);
  const colour = new T.Color();
  for (let side = 0; side < 2; side++) {
    line[side] = side * stride * (rows + 1);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let i = 0; i <= width; i++) {
        const l = line[side] + stride * j + i;
        const seam = Math.min(i, width - i);
        const u = seam < 2 ? (i > width / 2 ? 1 : 0) + (i > width / 2 ? -1 : 1) * .037 * seam : i / width;
        const val = .088 * Math.sin(tau * u + 1.41 * v) + .071 * Math.cos(28 * u - 3.17 * v);
        colour.setHex(seam === 0 ? 0x500d18 : seam === 1 ? 0xc63d39 : side === 0 ? 0x871021 : 0xab1229)
          .multiplyScalar(.797 + val + .18 * v);
        tint.setXYZ(l, colour.r, colour.g, colour.b);
        uv.setXY(l, u, v * 4.3);
        edge[l] = (u - .5) * (.047 + .099 * (1 - Math.exp(-v * 8)));
        pleat[l] = (seam === 0 ? .0045 : 0) + .0105 * Math.sin(12.5 * u + v * 4.1)
          + .0053 * Math.sin(20.9 * u - v * 4.85);
        if (j < rows && i < width) index.push(l, l + stride, l + 1, l + stride, l + stride + 1, l + 1);
      }
    }
  }
  geo.setIndex(index);
  geo.setAttribute("position", cloth);
  geo.setAttribute("color", tint);
  geo.setAttribute("uv", uv);
  geo.boundingSphere = new T.Sphere(new T.Vector3(knot[0], knot[1] - .437, knot[2]), .634);
  const mesh = new T.Mesh(geo, material);
  mesh.name = "The red ribbon · bias cut";
  root.add(mesh);
  const along = new T.Vector3(), across = new T.Vector3(), fold = new T.Vector3(), point = new T.Vector3();
  function drape(t: number) {
    for (let side = 0; side < 2; side++) {
      const sign = both[side], clock = 60 * t;
      const length = .738 + .093 * sign;
      point.set(knot[0] + sign * .014, knot[1], knot[2] - .012);
      for (let j = 0; j <= rows; j++) {
        const v = j / rows, delay = (13 + 3 * sign) * v;
        const travel = sample(ripple.swing, clock - delay);
        const turn = sample(ripple.twist, clock - delay);
        const wave = v * (side === 1 ? 5.9 : 3.9) + .48 * sign;
        const angle = 1.09 * Math.sin(wave) + turn * v * 2.7;
        // Propagate each section along its unit tangent at fixed arclength.
        // The loose hem can swing under the knot, but cannot stretch.
        along.set(.14 * sign + .32 * Math.cos(7.81 * v + .17 * sign) + travel * v * 2.2,
          -1, .13 + .23 * Math.cos(pi * v) + .06 * sign + v * turn * .48).normalize();
        if (j) point.addScaledVector(along, length / rows);
        across.set(Math.cos(angle), 0, Math.sin(angle));
        across.addScaledVector(along, -across.dot(along)).normalize();
        fold.crossVectors(along, across);
        for (let i = 0; i <= width; i++) {
          const l = line[side] + stride * j + i;
          const x = edge[l], z = pleat[l];
          const bevel = j > rows - 4 ? (v - 1 + 4/rows) * (.53 * Math.abs(i / width - .5) + x * sign) : 0;
          cloth.setXYZ(l, point.x + x * across.x + z * fold.x + bevel * along.x,
            point.y + x * across.y + z * fold.y + bevel * along.y,
            point.z + x * across.z + z * fold.z + bevel * along.z);
        }
      }
    }
    cloth.needsUpdate = true;
    geo.computeVertexNormals();
  }
  drape(0);
  (geo.getAttribute("normal") as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
  return drape;
}
