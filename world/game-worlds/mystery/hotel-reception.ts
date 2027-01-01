import * as T from "three";
import { Bench, both, pi, sequence, tau, type Bounds, type Station, type XYZ } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";
import { orchidSpray } from "./hotel-flowers";
import { bandCarpet } from "./hotel-runner";

const gilt = 0xe9b25c;
const silver = 0xe0eeee;
const merlot = 0x8f1b32;
const cream = 0xfff5dc;

function chair(b: Bench, f: Finishes) {
  const metal = f.metal(gilt);
  b.cylinder(f.metal(0x86482e), 0, 0.416, 0, 0.239, 0.074);
  b.lathe(f.cloth(merlot), 0, 0.432, 0, [[0.23, 0], [0.254, 0.031], [0.239, 0.059], [0.17, 0.074], [0, 0.088]]);
  for (const i of both) for (const j of both) {
    b.rod(metal, [i * 0.185, 0, j * 0.183], [i * 0.146, 0.428, j * 0.146], 0.013, 0.026);
    b.panel(f.shadow(0), i * .185, .005, j * .183, .18, .154, -pi / 2);
    b.oval(metal, i * 0.185, 0.032, j * 0.183, 0.022, 0.022, 0.022, 0, 7);
  }
  for (const i of both) {
    b.bend(metal, [[i * 0.146, 0.401, 0.141], [i * 0.185, 0.541, 0.222],
      [i * 0.113, 0.691, 0.247]], 0.018, 9);
  }
  b.oval(f.cloth(merlot), 0, 0.855, 0.237, 0.19, 0.214, 0.046, 0, 16);
  b.ring(metal, 0, 0.855, 0.237, 0.192, 0.215, 0.017, false, tau, 0, 24);
  b.ring(metal, 0, 0.855, 0.237, 0.218, 0.241, 0.009, false, tau, 0, 24);
  b.panel(f.shadow(0), 0, 0.004, 0, 0.815, 0.714, -pi / 2);
}

function service(b: Bench, f: Finishes) {
  const metal = f.metal(gilt);
  const nickel = f.metal(silver);
  b.lathe(f.paint(cream), 0, 0, 0, [[0.107, 0.003], [0.156, 0.018], [0.164, 0.026],
    [0.145, 0.023], [0.095, 0.011], [0.001, 0.011]], 24);
  b.ring(metal, 0, 0.025, 0, 0.152, 0.152, 0.003, true, tau, 0, 24);
  // A starched, fan-folded napkin gathered with a chased ring.
  b.surface(f.cloth(merlot), 22, 5, (u, v) => {
    const spread = 0.036 + v * 0.21;
    return [(u - 0.5) * spread, 0.029 + v * (0.115 + 0.013 * Math.cos(u * pi * 11)), 0.063 - 0.121 * v];
  });
  b.ring(metal, 0, 0.047, 0.047, 0.038, 0.027, 0.007, false, tau, 0, 17);
  for (const i of both) {
    b.rod(nickel, [i * 0.186, 0.012, 0.117], [i * 0.186, 0.008, -0.034], 0.011, 0.005);
    if (i < 0) {
      b.box(nickel, -0.186, 0.01, -0.04, 0.025, 0.005, 0.028);
      for (let j = 0; j < 4; j++) b.box(nickel, -0.196 + j * 0.006, 0.013, -0.083, 0.003, 0.004, 0.062);
    } else b.oval(nickel, 0.181, 0.009, -0.078, 0.012, 0.003, 0.059, 0, 8);
  }
  b.place(0.139, 0, -0.175, 0, () => {
    const glass = f.glass(0xeaf2ff);
    b.lathe(glass, 0, 0, 0, [[0.044, 0.006], [0.016, 0.01], [0.006, 0.022],
      [0.006, 0.106], [0.036, 0.132], [0.044, 0.161], [0.034, 0.21]], 14);
    b.ring(nickel, 0, 0.211, 0, 0.034, 0.034, 0.0018, true, tau, 0, 14);
    b.cylinder(f.paint(0xe49d41), 0, 0.144, 0, 0.016, 0.044, 0.04, 12);
  });
}

function cake(b: Bench, f: Finishes) {
  b.panel(f.shadow(0), 0, .004, 0, .851, .838, -pi / 2);
  b.panel(f.shadow(0), 0, .0045, 0, .548, .537, -pi / 2);
  b.lathe(f.metal(0xdba443), 0, -.001, 0, [[.236,0],[.237,.026],[.203,.036],
    [.148,.056],[.098,.075],[.082,.113],[.089,.161],[.188,.204],[.355,.225],[.361,.244],[0,.244]], 34);
  b.cylinder(f.metal(0xf7d995), 0, .129, 0, .102, .038, .099, 24);
  b.ring(f.metal(silver), 0, .031, 0, .216, .216, .008, true);
  b.ring(f.metal(gilt), 0, .232, 0, .356, .356, .012, true);
  const random = sequence(31);
  for (let layer = 0; layer < 3; layer++) {
    const radius = 0.293 - 0.073 * layer;
    const y = 0.244 + layer * 0.16;
    b.lathe(f.paint(cream), 0, y, 0,
      [[radius, -.002], [radius, .147], [radius - .004, .156], [radius - .011, .161], [0, .161]], 41);
    b.cylinder(f.cloth(merlot), 0, y + 0.026, 0, radius + 0.003, 0.037, radius + 0.003, 32);
    const swags = 12 - 3 * layer;
    b.surface(f.paint(0xffe4b5), swags * 9, 6, (u, v) => {
      const a = tau * u, r = radius + .002 + .006 * Math.sin(v * tau);
      const drop = .038 * Math.sin(pi * u * swags) ** 2;
      return [Math.sin(a) * r, y + .133 - drop + .007 * Math.cos(v * tau), Math.cos(a) * r];
    });
    for (let i = 0; i < swags; i++) {
      const a = i * tau / swags;
      b.oval(f.paint(0xffdda7), Math.sin(a) * radius, y + .132, Math.cos(a) * radius,
        .012, .017, .012, 0, 6);
      b.place(0, y + .165, 0, a, () => {
        b.oval(f.cloth(random() < .5 ? merlot : 0xf7796f),
          0, .008, radius - .023, .026, .02, .027, 0, 8);
        b.oval(f.cloth(0x516139), .021, .003, radius - .028, .022, .005, .01, .36, 6);
        b.oval(f.paint(0x3c2738), -.024, .003, radius - .035, .013, .013, .013, 0, 6);
      });
    }
  }
  for (const side of both) b.ring(f.metal(gilt), side * 0.043, 0.801, side * 0.021, 0.069, 0.087, 0.01);
}

/** Flame bases stay fixed to their wicks. The tips bend toward the opening
 * sea doors, including in the image reflected in the service silver. */
function candlelight(root: T.Group, wicks: XYZ[], animate: Station[]) {
  const profile = [[0,0],[.008,.004],[.011,.018],[.006,.032],[.003,.041],[0,.059]];
  const g = new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), 8);
  const mat = new T.MeshBasicMaterial({ color: 0xffe09e, toneMapped: false });
  const flames = new T.InstancedMesh(g, mat, wicks.length);
  flames.name = "The wedding supper";
  root.add(flames);
  const candle = new T.Object3D();
  animate.push((seconds, opening) => {
    for (let i = 0; i < wicks.length; i++) {
      const flicker = .168 * Math.sin(7.1 * seconds + 1.37 * i)
        + .078 * Math.sin(13.56 * seconds - 4.13 * i);
      candle.position.set(...wicks[i]);
      candle.scale.set(1 - .27 * flicker, 1 + flicker - .21 * opening, 1);
      candle.rotation.set(.15 * flicker - .414 * opening, 0, flicker * .8);
      candle.updateMatrix();
      flames.setMatrixAt(i,candle.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;
  });
  return () => {
    flames.dispose();
    mat.dispose();
  };
}

export function reception(root: T.Group, f: Finishes, blocks: Bounds[], animate: Station[]) {
  const b = new Bench();
  const wicks: XYZ[] = [];
  bandCarpet(b, f);
  const tables = [
    // Preserve a straight service run for the moving cart. Both chairs
    // face down the room, clear of the aisle and the wet glazing.
    { x: 6.016, z: -3.437, count: 2 },
    { x: 5.537, z: 2.834, count: 3 },
    { x: -5.674, z: 0.49, count: 3 },
    { x: -5.936, z: 4.821, count: 0 },
  ];
  for (const { x, z, count } of tables) {
    b.section();
    b.place(x, 0, z, 0, () => {
      const h = 0.789;
      const r = count ? 0.744 : 0.639;
      b.panel(f.shadow(0), 0, 0.003, 0, 2.46, 2.46, -pi / 2);
      b.panel(f.shadow(0), 0, .007, 0, 1.16, 1.16, -pi / 2);
      b.lathe(f.metal(gilt), 0, 0, 0,
        [[0.405, 0], [0.392, 0.037], [0.112, 0.104], [0.068, 0.198], [0.061, 0.606], [0.358, 0.766]]);
      b.cylinder(f.linen(cream), 0, h - 0.026, 0, r, 0.052, r, 56);
      const linen = (u: number, v: number): [number, number, number] => {
        const a = tau * u;
        const fold = Math.sin(18 * a + .42 * Math.sin(5 * a + z) + .24 * v);
        const rr = r + .004 + (.061 + fold * .035 + .012 * Math.cos(7 * a + x)) * v ** .71;
        const drop = .551 - .041 * Math.sin(6 * a + z) + .012 * Math.cos(9 * a + x);
        return [rr * Math.cos(a), h - 0.004 - v * drop, rr * Math.sin(a)];
      };
      b.surface(f.linen(cream), 96, 5, linen);
      for (const [start, width] of [[.866, .04], [.932, .009]]) {
        b.surface(f.linen(merlot), 96, 1, (u, v) => {
          const [px, py, pz] = linen(u, start + v * width);
          return [px * 1.009, py, pz * 1.009];
        });
      }
      if (!count) {
        b.place(0, h, 0, 0, () => cake(b, f));
        b.place(.431, h, .25, 0, () => {
          b.panel(f.shadow(0), 0, .004, 0, .269, .282, -pi / 2);
          b.lathe(f.paint(0x183c35), 0, 0, 0, [[.064,0],[.079,.019],[.062,.083],[.051,.097]], 16);
          b.ring(f.metal(gilt), 0, .096, 0, .051, .051, .003, true, tau, 0, 14);
          b.place(0, .056, 0, 0, () => orchidSpray(b, f, 80, .129));
        });
        return;
      }
      for (let j = 0; j < count; j++) b.place(0, 0, 0, j * tau / count, () => {
        b.place(0, h, 0.511, 0, () => service(b, f));
        b.place(0, 0, 0.852, 0, () => chair(b, f));
      });
      b.place(0, h, 0, 0, () => orchidSpray(b, f, Math.round(z * 186), .284));
      const stand = f.metal(gilt);
      b.panel(f.shadow(0), 0, h + .004, 0, .493, .493, -pi / 2);
      b.lathe(stand, 0, h, 0, [[0.118, 0], [0.103, 0.026], [0.034, 0.068],
        [0.017, 0.124], [0.017, 0.253], [0.051, 0.28]]);
      for (const i of [-1, 0, 1]) {
        const height = i ? 1.032 : 1.12;
        if (i) b.bend(stand, [[0, 0.901, 0], [i * 0.141, 0.966, 0], [i * 0.154, height, 0]], 0.012, 7);
        b.cylinder(stand, i * 0.154, height, 0, 0.023, 0.042, 0.04);
        b.cylinder(f.paint(0xffe8b9), i * 0.154, height + 0.131, 0, 0.018, 0.223, 0.015);
        b.cylinder(f.paint(0x312418), i * .154, height + .247, 0, .002, .019, .002, 5);
        wicks.push([x + i * .154, height + .249, z]);
        b.panel(f.glow(0xffa234), i * 0.154, height + 0.268, 0, 0.385, 0.51);
      }
    });
    const extent = count ? 1.141 : 0.719;
    const width = count === 2 ? .841 : extent;
    blocks.push([x - width, x + width, z - extent, z + extent]);
  }
  b.finish(root, "The last dance", true);
  return candlelight(root, wicks, animate);
}
