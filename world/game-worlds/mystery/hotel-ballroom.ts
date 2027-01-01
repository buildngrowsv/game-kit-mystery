import * as T from "three";
import { Bench, both, pi, tau, type Bounds, type Station, type XYZ } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

const brass = 0xd3ac72;
const shadowGold = 0x865b42;
const gilt = 0xf0d29f;
const dark = 0x172632;
const petrol = 0x17505a;
const velvet = 0x76162b;
const cream = 0xffedc5;

/** The shell in the hotel's carpet, door escutcheons and sconces is a relief
 * here. The ribs turn to catch the light as the player passes the casing. */
export function shell(b: Bench, f: Finishes, x: number, y: number, z: number, size: number) {
  const gold = f.metal(brass);
  b.place(x, y, z, 0, () => {
    b.surface(f.paint(petrol), 36, 4, (u, v) => {
      const a = (u - 0.5) * 2.22;
      const r = size * (0.05 + v * (0.93 + 0.023 * Math.cos(u * 18 * pi)));
      return [r * Math.sin(a), r * Math.cos(a), size * (0.08 + 0.038 * Math.cos(u * 18 * pi)) * (1 - v / 3)];
    });
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9 - 0.5) * 2.22;
      b.rod(gold, [0, 0, size * 0.134], [Math.sin(a) * size, Math.cos(a) * size, size * 0.082],
        size * 0.012, size * 0.023);
    }
    b.ring(gold, 0, 0, size * 0.09, size, size, size * 0.021, false, 2.22, pi / 2 - 1.11, 26);
    b.oval(f.metal(gilt), 0, 0.05 * size, 0.12 * size, 0.13 * size, 0.115 * size, 0.084 * size);
  });
}

export function sconce(b: Bench, f: Finishes, x: number, y: number, z: number) {
  b.place(x, y, z, 0, () => {
    b.panel(f.glow(0xaa7146), 0, .353, .006, 1.33, 2.23);
    b.panel(f.glow(0x976f4b), 0, .494, .008, 2.27, 1.78);
    b.panel(f.glow(0xfa994a), 0, .176, .069, .897, 1.087);
    b.panel(f.shadow(0x110807), 0, -.315, .008, .464, .752);
    b.box(f.metal(shadowGold), 0, 0, 0.03, 0.24, 0.58, 0.05);
    b.box(f.paint(dark), 0, 0, 0.062, 0.188, 0.525, 0.018);
    b.cylinder(f.metal(brass), 0, -0.216, 0.145, 0.023, 0.255, 0.135, 12);
    for (let i = -2; i <= 2; i++) {
      const height = 0.56 - Math.abs(i) * 0.091;
      const depth = 0.192 - Math.abs(i) * 0.018;
      b.cylinder(f.opal(i ? 0xffda8a : 0xfff5d6), i * 0.044, height / 2 - 0.11, depth,
        0.023, height, 0.023, 8);
      b.cylinder(f.metal(gilt), i * 0.044, height - 0.095, depth, 0.023, 0.034, 0.016, 8);
    }
    for (const side of both) {
      b.rod(f.metal(brass), [side * .119, -.116, .164], [side * .128, .326, .191], .008);
      b.bend(f.metal(brass), [[side * .115, -.114, .203], [side * .152, .109, .214],
        [side * .112, .326, .193], [side * .046, .381, .193]], .0058, 9, 4);
    }
    for (const h of [-0.096, -0.065]) b.cylinder(f.metal(gilt), 0, h, 0.148, 0.141, 0.019);
    b.panel(f.glow(0xffb159), 0, 0.12, 0.236, 0.96, 1.118);
    b.ring(f.metal(brass), 0, .083, .156, .157, .105, .0065, true, tau, 0, 16);
  });
}

function pilaster(b: Bench, f: Finishes, x: number, lit: boolean) {
  b.place(x, 0, 0, 0, () => {
    b.box(f.paint(dark), 0, 2.4, 0.073, 0.34, 4.8, 0.16);
    for (let i = -3; i <= 3; i++) {
      b.cylinder(f.metal(i % 2 ? 0x47392f : 0xa3855b), 0.045 * i, 2.34, 0.16,
        0.022, 3.76, 0.022, 7);
    }
    for (const [y, w, h] of [[0.16, 0.415, 0.32], [0.38, 0.365, 0.12], [4.15, 0.38, 0.08],
      [4.29, 0.462, 0.195], [4.45, 0.56, 0.1]]) {
      b.box(f.metal(h <= 0.12 ? brass : shadowGold), 0, y, 0.114, w, h, 0.24);
    }
    shell(b, f, 0, 3.87, 0.244, 0.385);
    if (lit) sconce(b, f, 0, 2.04, 0.196);
  });
}

function curtains(b: Bench, f: Finishes, span: number, edge: number) {
  for (const side of both) {
    const hem = (u: number, v: number): XYZ => {
      const a = (v - 0.365) * 2;
      const pull = Math.min(1, Math.abs(a) ** 1.52);
      const fold = Math.sin(u * 8 * pi + v * 1.6);
      return [side * (span / 2 - 0.054 - (edge + pull * 0.355) * u),
        0.042 + v * 4.146 + fold * (1 - v) * 0.032,
        0.218 + (0.033 + 0.031 * pull) * fold + 0.155 * pull + 0.042 * u];
    };
    b.surface(f.cloth(velvet), 25, 13, hem);
    const line = Array.from({ length: 12 }, (_, i) => hem(1, i / 11));
    b.bend(f.metal(brass), line, 0.012, 18);
    const x = side * (span / 2 - 0.055 - edge * 0.52);
    for (const y of [1.51, 1.55]) b.ring(f.metal(brass), x, y, 0.24, edge * 0.605, 0.106, 0.018, true, tau, 0, 18);
    const k = x - side * 0.065;
    b.bend(f.metal(gilt), [[x, 1.56, 0.33], [k, 1.472, 0.38], [k, 1.34, 0.347]], 0.011);
    b.cylinder(f.metal(brass), k, 1.252, 0.347, 0.046, 0.165, 0.018);
  }
}

function gallery(b: Bench, f: Finishes, span: number, count: number, rear: boolean) {
  const width = span / count;
  const gold = f.metal(brass);
  for (let i = 0; i < count; i++) {
    b.section();
    const x = (i - (count - 1) / 2) * width;
    b.place(x, 0, 0, 0, () => {
      b.box(f.paint(dark), 0, 0.33, -0.05, width, 0.66, 0.18);
      b.box(f.paint(petrol), 0, 0.34, 0.051, width - 0.2, 0.41, 0.024);
      b.box(f.paint(dark), 0, 4.57, -0.06, width, 0.54, 0.2);
      for (const y of [0.066, 0.165, 0.53, 0.65, 3.07, 3.16, 4.27]) {
        b.box(y === 3.07 ? f.paint(dark) : gold, 0, y, 0.028, width, y === 0.65 ? 0.078 : 0.034, 0.175);
      }
      for (let j = -1; j <= 1; j++) {
        b.box(f.paint(dark), (j * width) / 4, 1.87, 0, 0.054, 2.4, 0.063);
        b.box(gold, (j * width) / 4, 1.87, 0.04, 0.019, 2.4, 0.017);
      }
      for (let j = -4; j <= 4; j++) {
        b.rod(gold, [0, 3.134, 0.05], [j * width / 8, 4.31, 0.05], 0.014);
      }
      for (const radius of [0.31, 0.84, 1]) {
        b.ring(gold, 0, 3.145, 0.057, radius * width / 2, radius * 1.105, 0.025, false, pi, 0, 24);
      }
      b.panel(f.glow(0x2e4352), 0, 2.375, -0.042, width * 1.24, 4.54);
      b.panel(f.shadow(0x000000), 0, 0.005, 0.11, width * 1.4, 0.89, -pi / 2);
      if (rear || i === 0 || i === count - 1) curtains(b, f, width, rear ? 0.18 : 0.127);
    });
    if (i) pilaster(b, f, x - width / 2, true);
  }
}

function screen(b: Bench, f: Finishes, x: number, near: number, far: number, sections: number) {
  const length = far - near;
  const width = (length - 0.14) / sections;
  b.place(x, 0, near + length / 2, pi / 2, () => {
    b.box(f.paint(dark), 0, 1.15, 0, length, 2.30, 0.135);
    for (let panel = 0; panel < sections; panel++) {
      const mid = (panel - (sections - 1) / 2) * width;
      for (const face of both) {
        b.place(mid, 0, 0, face > 0 ? 0 : pi, () => {
          b.panel(f.damask(0xffdbad), 0, 1.28, 0.072, width - 0.066, 1.92, 0, 0.55, 1.18);
          for (const side of both) {
            b.box(f.metal(brass), side * (width / 2 - 0.085), 1.05, 0.084, 0.018, 1.38, 0.019);
          }
          const r = width / 2 - 0.085;
          b.ring(f.metal(gilt), 0, 1.74, 0.085, r, r * 1.22, 0.014, false, pi, 0, 18);
          b.box(f.paint(velvet), 0, 1.24, 0.09, 0.285, 0.285, 0.032, pi / 4);
          b.box(f.metal(brass), 0, 1.24, 0.11, 0.226, 0.226, 0.018, pi / 4);
          b.box(f.paint(dark), 0, 1.24, 0.124, 0.202, 0.202, 0.016, pi / 4);
          shell(b, f, 0, 1.15, 0.134, 0.162);
        });
      }
    }
    for (const y of [0.045, 0.249, 0.32, 2.185, 2.263]) b.box(f.metal(brass), 0, y, 0, length, 0.028, 0.185);
    for (let i = 0; i <= sections; i++) {
      const p = width * (i - sections / 2);
      b.cylinder(f.metal(shadowGold), p, 1.176, 0, 0.078, 2.35, 0.061, 12);
      for (const y of [0.18, 2.29, 2.332]) b.cylinder(f.metal(gilt), p, y, 0, 0.084, 0.035);
      b.oval(f.metal(gilt), p, 2.394, 0, 0.072, 0.088, 0.072);
    }
    b.panel(f.shadow(0x000000), 0, 0.005, 0, length + 1.22, 1.1, -pi / 2);
  });
}

function serviceWall(b: Bench, f: Finishes, blocks: Bounds[]) {
  for (const [lo, hi] of [[-7, -5.3], [-2.7, 2.7], [5.3, 7]]) {
    const width = hi - lo;
    const x = (hi + lo) / 2;
    blocks.push([lo, hi, -6.15, -5.83]);
    b.place(x, 0, -5.89, 0, () => {
      b.box(f.paint(dark), 0, 2.4, -0.11, width, 4.8, 0.22);
      b.panel(f.jasper(), 0, 2.64, 0.006, width, 3.39, 0, width / 2.1, 1.65);
      const panels = x ? 2 : 6;
      for (let i = 0; i < panels; i++) {
        const px = (i - (panels - 1) / 2) * width / panels;
        b.box(f.metal(shadowGold), px, 0.52, 0.017, width / panels - 0.07, 0.71, 0.028);
        b.box(f.paint(petrol), px, 0.52, 0.044, width / panels - 0.131, 0.64, 0.028);
      }
      b.moulding(f.paint(0x432114), 0, .96, .053, width, .128, .108, .015);
      for (const y of [0.066, 0.917, 1.013, 4.29])
        b.moulding(f.metal(y === 1.013 ? brass : shadowGold), 0, y, .072, width, .034, .096,.008);
      b.panel(f.shadow(0x000000), 0, 0.004, 0.08, width * 1.33, 1.11, -pi / 2);
      if (x) sconce(b, f, 0, 2.24, 0.029);
      else {
        for (const side of both) {
          sconce(b, f, side * 1.9, 2.36, 0.029);
          for (let i = 0; i < 5; i++) {
            b.box(f.metal(brass), side * 1.43, 2.806 + 0.099 * i, 0.035, 0.4 + i * 0.076, 0.025, 0.029);
          }
        }
        b.ring(f.metal(brass), 0, 2.991, 0.054, 0.98, 0.98, 0.027);
        b.ring(f.metal(gilt), 0, 2.991, 0.054, 1.05, 1.05, 0.009);
        shell(b, f, 0, 2.407, 0.05, 1.201);
      }
    });
  }
  for (const x of [-4, 4]) {
    b.place(x, 0, -5.89, 0, () => {
      b.box(f.paint(dark), 0, 3.902, -0.11, 2.605, 1.796, 0.22);
      for (const side of both) {
        // Set the posts outside the nominal 2.6 m clear opening.
        pilaster(b, f, side * 1.484, false);
        b.box(f.metal(brass), side * 1.304, 1.49, -0.135, 0.041, 3.01, 0.31);
      }
      b.moulding(f.metal(0xad713d), 0, 3.045, -0.014, 2.65, 0.116, 0.289, .021);
      b.box(f.metal(brass), 0, 3.016, .128, 2.65, .014, .011);
      b.box(f.metal(brass), 0, 0.011, -0.111, 2.61, 0.019, 0.31);
      b.box(f.metal(0xfce7ab), 0, 3.198, 0.028, 2.46, 0.041, 0.062);
      for (let i = -6; i <= 6; i++) {
        b.box(f.metal(i % 2 ? shadowGold : brass), 0.166 * i, 3.519 + Math.abs(i) * 0.033,
          0.026, 0.046, 0.462 + Math.abs(i) * 0.066, 0.055);
      }
      shell(b, f, 0, 3.38, 0.105, 0.79);
    });
  }
}

// A small piano light with a fluted silk shade. The lid height is also the
// one used by the player rig. The bulb illuminates the pianist and cellist.
function pianoLamp(b: Bench, f: Finishes) {
  b.place(-6.48, 1.338, -3.87, 0, () => {
    const casting = f.metal(gilt);
    b.lathe(casting, 0, 0, 0, [[.086,0],[.084,.019],[.06,.024],[.033,.04],[.022,.054],
      [.011,.142],[.018,.177],[.027,.191],[.024,.21]], 18);
    b.oval(f.light(cream), 0, .248, 0, .035, .064, .035);
    const rings = [[.187,.137],[.318,.086]];
    for (const [h,r] of rings) b.ring(casting, 0,h,0,r,r,.004,true,tau,0,32);
    for (let i = 0; i < 48; i++) {
      const a = tau * i / 48;
      const side = i % 2;
      b.surface(f.light(side ? 0xffda91 : 0xd5914e), 1, 2, (u, v) => {
        const t = a + u * tau / 48;
        const r = .132 - .051 * v + .008 * (side ? u : 1 - u);
        return [r * Math.cos(t), .187 + v * .131, r * Math.sin(t)];
      });
    }
    for (const yaw of [pi / 2,0]) b.place(0,.251,0,yaw,
      () => b.panel(f.glow(0xffb35b), 0,0,0,.793,.681));
  });
}

function chandelier(b: Bench, f: Finishes) {
  const filigree = f.metal(0xf5c888);
  b.cylinder(f.metal(brass), 0, 4.036, 0, 0.039, 1.52);
  b.lathe(f.metal(shadowGold), 0, 4.535, 0, [[0.04, 0], [0.227, 0.109], [0.28, 0.18], [0.435, 0.239]]);
  for (const [h, radius, count] of [[3.67, 0.937, 40], [3.358, 0.623, 28], [3.08, 0.31, 16]]) {
    b.ring(filigree, 0, h + .114, 0, radius + .035, radius + .035, .028, true, tau, 0, count);
    b.ring(f.metal(brass), 0, h - .192, 0, radius, radius, .016, true, tau, 0, count);
    for (let i = 0; i < count; i++) {
      b.place(0, h, 0, i * tau / count, () => {
        const d = .33 + .073 * Math.cos(i * pi / 2);
        // A real wick behind a faceted drop gives a different view on every
        // bearing. Half the fittings are unlit to keep the hanging band clear.
        if (i % 2 === 0) {
          b.cylinder(f.light(i % 4 ? 0xfcdcab : 0xf7b976), 0, -.026, radius - .077, .02, .178, .022, 6);
          b.cylinder(filigree, 0, -.146, radius - .077, .038, .069, .021, 7);
        }
        b.cylinder(f.prism(i % 3 ? 0xffe6c3 : 0xe6efff), 0, .086 - d / 2,
          radius, .038, d, .049, 6);
        b.cylinder(filigree, .042, -.034, radius, .005, .27, .005, 4);
        const y = .066 - d;
        b.cylinder(filigree, 0, y, radius, .018, .019, .012, 6);
        b.cylinder(f.prism(0xfffbf1), 0, y - .053, radius, .019, .091, .045, 5);
        b.cylinder(f.prism(0xc2d7fa), 0, y - .127, radius, .001, .061, .019, 5);
        if (i % 3 !== 0) b.rod(f.light(cream), [-.011, y - .116, radius + .017],
          [-.022, y - .016, radius + .024], .002, .006, 4);
        if (i % 4 === 0 && radius > 0.9) {
          b.bend(f.metal(brass), [[0, .126, radius], [0, .39, .63], [0, .84, .118]], .012, 8);
          b.rod(filigree, [0, .93, 1.16], [0, .704, 1.16], .004);
          b.oval(f.prism(0xf6efe8), 0, .644, 1.16, .041, .102, .041, 0, 7);
        }
      });
    }
  }
  b.oval(f.light(cream), 0, 2.916, 0, .135, .15, .135);
  for (const yaw of [0, pi / 2]) b.place(0, 3.527, 0, yaw, () => {
    b.panel(f.glow(0xe2aa6b), 0, 0, 0, 2.97, 2.197);
    b.panel(f.glow(0xe2c08c), 0, -.097, 0, 1.739, 1.57);
  });
}

export function ballroom(root: T.Group, f: Finishes, blocks: Bounds[], animate: Station[]) {
  const b = new Bench();
  b.panel(f.floor(), 0, 0, 0.5, 14, 13, -pi / 2);
  b.box(f.paint(dark), 0, 4.889, 0.5, 14.24, 0.18, 13.23);
  b.panel(f.ceiling(), 0, 4.794, .5, 14, 13, pi/2);
  for (let i = 0; i <= 4; i++) {
    const y = 4.415 + i * 0.083;
    const width = 0.46 + i * 0.231;
    const trim = i === 1 ? f.metal(0xfed5a7) : i % 2 ? f.metal(brass) : f.paint(petrol);
    for (const s of both) {
      b.box(trim, s * 6.96, y, 0.5, width, 0.081, 13);
      b.box(trim, 0, y, 0.5 + s * 6.46, 14, 0.081, width);
    }
  }
  for (let i = -2; i <= 2; i++) {
    b.moulding(f.paint(0x472719), i * 2.54, 4.728, .5, .109, .148, 12,.016);
    b.moulding(f.paint(0x48291b), 0, 4.715, .5 + i * 2.47, 13, .175, .112,.017);
    b.box(f.metal(shadowGold), i * 2.54, 4.651, .5, .037, .009, 12);
    b.box(f.metal(shadowGold), 0, 4.625, .5 + i * 2.47, 13, .009, .042);
  }
  for (const s of both) {
    // Longer west bays clear the bride's silhouette of the upright and lamp
    // when the photographer sees her through the moving silver.
    b.place(6.982 * s, 0, 0.5, -s * pi / 2, () => gallery(b, f, 13, s < 0 ? 3 : 4, false));
  }
  b.place(0, 0, 6.982, pi, () => gallery(b, f, 14, 5, true));
  b.section();
  serviceWall(b, f, blocks);
  b.section();
  pianoLamp(b, f);
  // Keep the western edge clear of the fingerprints in the close silver.
  // The ray test and the walk use the same two end posts as the joiner.
  for (const [x, near, far, n] of [[2.4, 1.25, 5.2, 4], [-1.65, 3.54, 6.38, 3]]) {
    b.section();
    screen(b, f, x, near, far, n);
    blocks.push([x - .11, x + .11, near, far]);
  }
  for (const z of [-2.62, 3.4]) {
    b.section();
    // A ceiling rose fixed to the coffer with twelve radial ribs holds all
    // three stationary hoops. The pendant swings from its central fulcrum.
    b.cylinder(f.metal(shadowGold), 0, 4.711, z, .326, .164, .493, 36);
    b.cylinder(f.paint(0x201a16), 0, 4.732, z, 1.55, .136, 1.593, 68);
    for (let i = 0; i < 12; i++) b.place(0, 0, z, i * tau / 12, () => {
      b.box(f.metal(shadowGold), 0, 4.647, .9, .073, .092, 1.314);
      b.box(f.metal(brass), 0, 4.596, .906, .029, .022, 1.304);
      b.cylinder(f.metal(brass), 0, 4.702, 1.55, .038, .205, .065, 8);
      b.cylinder(f.metal(gilt), 0, 4.574, 1.55, .053, .071, .027, 8);
    });
    for (const r of [.428, 1.06, 1.2, 1.55]) b.ring(f.metal(brass), 0, 4.607, z, r, r, 0.043, true, tau, 0, 64);
    const pendulum = new T.Group();
    pendulum.position.set(0, 4.69, z);
    root.add(pendulum);
    const lamp = new Bench();
    lamp.place(0, -4.69, 0, 0, () => chandelier(lamp, f));
    lamp.finish(pendulum, "Pearl chandelier");
    animate.push(seconds => {
      pendulum.rotation.z = 0.021 * Math.sin(seconds * 1.13 + z);
      pendulum.rotation.x = 0.012 * Math.cos(seconds * 1.36 + z);
    });
  }
  b.finish(root, "Grand salon", true);
}
