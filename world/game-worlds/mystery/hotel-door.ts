import * as T from "three";
import { Bench, both, pi, tau, type Station } from "./hotel-atelier";
import { lifeline } from "./hotel-lifeline";
import { shell, sconce } from "./hotel-ballroom";
import type { Finishes } from "./hotel-finish";

const trim = 0xeab665;
const black = 0x101d25;
const deep = 0x0b3d45;

export function roomZero(root: T.Group, f: Finishes, animate: Station[]) {
  const b = new Bench();
  const frame = f.metal(trim);
  const edge = f.metal(0x9a5e35);
  b.place(0, 0, -13, 0, () => {
    for (const sign of both) {
      b.box(f.paint(black), sign * 1.319, 1.879, 0, 0.41, 3.75, 0.26);
      for (let i = 0; i < 6; i++) {
        const x = sign * (1.168 + 0.056 * i);
        b.cylinder(i % 2 === 0 ? frame : edge, x, 1.866, 0.161, 0.023, 3.49, 0.023, 8);
      }
      for (const h of [0.09, 0.258, 3.174, 3.402, 3.58]) b.box(edge, sign * 1.309, h, 0.144, 0.428, 0.087, 0.18);
      b.box(frame, sign * 1.111, 1.53, 0.066, 0.064, 3.06, 0.235);
      sconce(b, f, sign * 1.306, 2.11, 0.19);
      b.box(f.paint(black), sign * 1.63, 1.997, -2.6, 0.19, 4, 5.54);
      b.box(f.paint(deep), sign * 1.487, 0.53, -2.6, 0.113, 1.06, 5.54);
      b.box(frame, sign * 1.406, 1.072, -2.6, 0.067, 0.09, 5.54);
      for (let i = 1; i < 5; i++) {
        b.box(frame, sign * 1.496, 1.992, -i, 0.159, 4, 0.06);
        b.box(f.light(0xb5eef5), sign * 1.43, 2.36, -i, 0.105, 0.372, 0.099);
      }
    }
    b.box(f.paint(deep), 0, 3.521, 0, 2.25, 1.04, 0.238);
    b.box(frame, 0, 3.021, 0.077, 2.31, 0.11, 0.194);
    for (const y of [3.133, 3.713, 3.765]) b.box(frame, 0, y, 0.14, 2.86, 0.031, 0.092);
    for (let i = -7; i <= 7; i++) b.box(edge, 0.126 * i, 3.426, 0.128, 0.048, 0.524, 0.021, -i * 0.048);
    shell(b, f, 0, 3.172, 0.18, 0.485);
    b.box(frame, 0, 0.012, 0, 2.224, 0.024, 0.36);
    b.box(f.paint(black), 0, 3.844, -2.69, 3.156, 0.209, 5.465);
    b.box(f.paint(black), 0, -0.12, -2.69, 3.156, 0.23, 5.465);
    // An open companionway over the sea, with a waist-high safety rail.
    for (const h of [0.393, 0.665, 1.029]) b.rod(frame, [-1.611, h, -5.3], [1.611, h, -5.3], 0.032);
    for (let i = -4; i <= 4; i++) b.cylinder(frame, i * 0.385, 0.53, -5.3, 0.021, 1.06, 0.021, 8);
    for (let i = 0; i < 5; i++) b.box(frame, 0, 0.004, -i - 0.45, 2.86, 0.011, 0.023);
    b.panel(f.glow(0x68dfff), 0, 1.66, -5.21, 4.15, 4.62);
  });
  b.finish(root, "Sea door casing");

  for (const sign of both) {
    const leaf = new Bench();
    const hinge = new T.Group();
    hinge.name = sign > 0 ? "Starboard" : "Port";
    hinge.position.set(1.088 * sign, 0, -13);
    root.add(hinge);
    leaf.place(-sign * 0.542, 0, 0, 0, () => {
      leaf.box(f.paint(deep), 0, 1.496, 0, 1.083, 2.982, 0.122);
      for (const side of both) {
        leaf.box(edge, side * 0.473, 1.531, 0.075, 0.047, 2.834, 0.034);
        leaf.box(frame, side * 0.424, 1.531, 0.075, 0.013, 2.834, 0.029);
      }
      for (const y of [0.151, 0.223, 0.867, 0.926, 2.811, 2.865])
        leaf.box(frame, 0, y, 0.074, 0.918, 0.023, 0.033);
      for (let i = -4; i <= 4; i++) {
        leaf.box(edge, 0.084 * i, 0.536, 0.073, 0.016, 0.481, 0.02);
        leaf.rod(frame, [0, 1.479, 0.07], [i * 0.094, 1.011, 0.07], 0.009);
        leaf.rod(frame, [0, 2.16, 0.07], [i * 0.094, 2.74, 0.07], 0.009);
      }
      const badge = -0.115 * sign;
      leaf.oval(f.paint(black), badge, 1.908, 0.078, 0.256, 0.421, 0.041);
      leaf.ring(edge, badge, 1.908, 0.107, 0.245, 0.407, 0.012);
      // Gilded numeral cast as a continuous raised elliptical stroke.
      leaf.ring(frame, badge, 1.908, 0.148, 0.139, 0.267, 0.028, false, tau, 0, 56);
      leaf.ring(f.light(0xffd67c), badge, 1.908, 0.174, 0.139, 0.267, 0.005, false, tau, 0, 48);
      const x = -0.334 * sign;
      leaf.box(edge, x, 1.197, 0.091, 0.116, 0.495, 0.024);
      leaf.box(frame, x, 1.197, 0.109, 0.087, 0.453, 0.019);
      for (const y of [1.153, 1.366]) {
        leaf.rod(frame, [x, y, 0.121], [x, y, 0.214], 0.022, 0.031, 10);
        leaf.oval(edge, x, y, 0.199, 0.035, 0.035, 0.035);
      }
      leaf.cylinder(frame, x, 1.26, 0.204, 0.023, 0.228);
      const key = f.paint(0x090705);
      leaf.ring(edge, x, 1.049, 0.123, 0.036, 0.036, 0.006);
      leaf.oval(key, x, 1.057, 0.126, 0.015, 0.015, 0.003);
      leaf.cylinder(key, x, 1.036, 0.126, 0.01, 0.026, 0.005, 9);
      // Punched numerals next to the keyhole survive glare on the ovals.
      for (const side of both) {
        leaf.ring(key, x + side*.017, 1.443, .121, .011, .019, .0028, false, tau, 0, 16);
      }
      if (sign < 0) lifeline(leaf, f);
      for (const y of [0.336, 1.404, 2.628]) leaf.cylinder(edge, 0.52 * sign, y, 0, 0.031, 0.148);
    });
    leaf.finish(hinge, "Room 00");
    animate.push((_seconds, opening) => {
      const blend = Math.max(0, Math.min(1, opening));
      hinge.rotation.y = -sign * 1.439 * blend * blend * (3 - 2 * blend);
    });
  }
}
