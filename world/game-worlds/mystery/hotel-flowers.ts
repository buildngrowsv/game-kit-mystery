import { Bench, pi, sequence, tau } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

/** Low white orchids distinguish the table arrangements from the handheld
 * scarlet bouquet. Long, asymmetric sprays grow from the candle bases. */
export function orchidSpray(b: Bench, f: Finishes, seed: number, size: number) {
  const rand = sequence(seed);
  const stem = f.paint(0x253d23);
  for (let i = 0; i < 19; i++) {
    const r = size * (.62 + .38 * rand());
    const a = 2.39996 * i + .39;
    const curl = rand() * .074;
    b.place(0, 0, 0, a, () => {
      b.surface(f.cloth(i % 2 ? 0x466547 : 0x2c4f35), 4, 5, (u, v) => {
        const edge = (u - .5) * Math.sin(v * pi);
        return [edge * .061, .057 + (.081 + curl) * Math.sin(v * 2.41) - .052 * v * v
          + .025 * Math.abs(edge), r * v];
      });
    });
  }
  for (let j = 0; j < 9; j++) {
    const a = tau * j / 9 + rand() * .32;
    const distance = size * (.42 + .51 * rand());
    const y = .105 + .086 * rand();
    const radius = .033 + .022 * rand();
    const petals = f.cloth(j % 5 === 0 ? 0xe0a37d : 0xfff7df);
    b.place(0, 0, 0, a, () => {
      b.rod(stem, [0, .041, 0], [0, y, distance], .004, .003, 4);
      for (let n = 0; n < 5; n++) {
        const phase = tau * n / 5;
        b.surface(petals, 4, 3, (u, v) => {
          const t = phase + (u - .5) * (1.4 - .12 * n) * Math.sin(v * 2.91);
          const r = radius * v * (n % 2 ? .88 : 1);
          const z = radius * (.1 + .39 * v - .33 * (u - .5) ** 2 + .24 * Math.sin(pi * v));
          return [r * Math.cos(t), y + .72 * Math.sin(t) * r + .61 * z,
            distance + .72 * z - .61 * Math.sin(t) * r];
        });
      }
      b.oval(f.paint(0xc66c4a), 0, y + .009, distance + .016, .009, .011, .013, .07, 7);
      if (j % 2 === 0) {
        b.bend(stem, [[0,.024,0],[.034,.08,distance * .71],[.043,.217,distance + .042]], .0024, 6, 4);
        b.oval(f.cloth(0xffebbf), .043, .222, distance + .043, .009, .016, .01, -.15, 6);
      }
    });
  }
}
