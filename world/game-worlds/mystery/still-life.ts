import * as T from "three";
import { Bench, both, pi, sequence, tau, type Finish, type XYZ } from "./hotel-atelier";
import { silkTails } from "./silk";
import type { Surfaces } from "./chased-metal";

// Each rose faces out from a domed crown of interleaved blooms. Outer petals
// droop as their lips fold back. The newest petals stay closed at the centre.
function roses(b: Bench, silk: T.Material, s: Surfaces) {
  const rng = sequence(349);
  for (let n = 0; n < 24; n++) {
    const bud = n >= 15;
    const outer = n > 5 && !bud;
    const a = n === 0 ? 0 : bud ? (n - 15) * tau / 9 + .514 : outer ? (n - 6) * tau / 9 + .17 : (n - 1) * tau / 5;
    const slope = (n === 0 ? .07 : bud ? 1.294 : outer ? 1.097 : .708) + .396 * (rng() - .5);
    const radius = n === 0 ? 0 : bud ? .246 : outer ? .243 : .145;
    const x = radius * Math.cos(a), z = radius * Math.sin(a);
    const y = n === 0 ? .111 : bud ? -.04 + .056 * Math.sin(a * 4.2) : outer ? .007 + .019 * rng() : .082;
    const r = bud ? .034 + .02 * rng() : .07 + rng() * .029;
    const pose = new T.Matrix4().makeRotationFromEuler(new T.Euler(.66 * (rng() - .5), -a + .33 * (rng() - .5), -slope, "YXZ"));
    const warp = new T.Vector3();
    const white = n === 4 || n === 10 || n === 16;
    const axis = (u: number, v: number, w: number): XYZ => {
      warp.set(u, v, w).applyMatrix4(pose);
      return [x + warp.x, y + warp.y, z + warp.z];
    };
    b.oval([silk, white ? 0xb0805e : 0x490815], ...axis(0, .57 * r, 0),
      r * .27, r * .29, r * .27, 0, 11);
    // A cup and the five pointed sepals beneath the petals catch the
    // light where stems part. Vary the length around each flower head.
    b.oval([silk, 0x304221], ...axis(0, .01, 0), .44 * r, .36 * r, .44 * r);
    for (let j = 0; j < 5; j++) {
      const angle = j * tau / 5, extent = r * (.82 + .35 * Math.sin(a + j));
      b.surface([s.leaves, j % 2 ? 0x475a28 : 0x576736], 4, 5, (u, v) => {
        const theta = angle + (u - .5) * Math.sin(v * pi) * .94;
        const l = extent * (.17 + .8 * v);
        return axis(Math.cos(theta) * l, r * (-.25 + .38 * v - .126 * Math.sin(pi * u)), Math.sin(theta) * l);
      });
    }
    const opening = .68 + .46 * rng(), twist = rng() * tau;
    const count = bud ? 9 : 20 + Math.floor(rng() * 5);
    for (let petal = 0; petal < count; petal++) {
      const turn = Math.sin(twist + petal * 4.57);
      const phase = petal * (2.4 + .016 * Math.cos(a)) + twist + .173 * turn, outer = petal / count;
      // At the eye a tight scroll splits into folds. Petals unroll at
      // unequal heights and the trailing edge tucks under the next spiral.
      const pigment = new T.Color(white ? 0xd7a978 : 0xe96c84)
        .lerp(new T.Color(white ? 0xffedce : 0xfff6ed), Math.sqrt(outer));
      b.surface([white ? silk : s.buds, pigment.getHex()], bud ? 9 : 14, bud ? 5 : 7, (u, v) => {
        const e = (u - .5) * 2, rim = Math.pow(v, 4);
        const dir = phase + e * (1.18 - .32 * outer + .16 * v + .1 * turn)
          + (.59 + .23 * turn + .39 * (1 - outer)) * v;
        const fold = rim * (.038 * Math.cos(5 * e + phase) + .016 * Math.sin(11 * e - phase));
        const cup = Math.sin(v * 2.05) * (.29 + .63 * outer) + rim * (.48 * outer - .11 + .049 * turn)
          + v * (.036 * e + .035 * Math.sin(e * 4.7 + phase));
        const spread = r * (.008 + (.29 + outer) * (cup * .797 * opening - e * e * .093 * v + fold));
        const height = r * (v * (.946 - .19 * outer + .066 * Math.sin(phase) + .052 * turn) + Math.sin(pi * v) * .161
          - .244 * e * e * v - .23 * rim * outer * outer + (.097 + .084 * turn) * e * v + fold);
        return axis(Math.cos(dir) * spread, height, Math.sin(dir) * spread);
      });
    }
    b.rod([silk, 0x254232], [0, -.24, 0], axis(0, .005, 0), .006, .004);
  }
  // Droplets and baby's breath on real twig forks. On the outer leaves the
  // stem and central vein follow the same curve as the bent surface.
  const leaf: Finish = [silk, 0x2c4425];
  for (let j = 0; j < 31; j++) {
    const a = j * 2.4, length = .265 + rng() * .147, depth = .338 + rng() * .162;
    const at = (u: number, v: number): XYZ => {
      const side = (u - .5) * Math.pow(Math.max(0, Math.sin(pi * Math.pow(v, 1.54))), .77);
      const torsion = .86 * Math.sin(2.8 * v + 2 * a) + .74 * Math.sin(a * 9) * v;
      const margin = side * Math.cos(torsion);
      const theta = a + margin * (.412 + .137 * Math.cos(a)) + .135 * Math.sin(5*v+a) * v + .085 * Math.cos(6*a) * v + .006 * Math.sin(62*v) * side;
      return [Math.cos(theta) * v * length, -.216 + .372 * v - (depth * .79 + .031 * Math.sin(5*a)) * v * v
        + Math.abs(side) * .039 + .097 * Math.sin(torsion) * side + .017 * Math.sin(v * 26) * side, Math.sin(theta) * v * length];
    };
    b.surface([s.leaves, j % 2 ? 0x395229 : 0x68773d], 6, 16, at);
    b.bend([silk, 0x798154], [at(.5, 0), at(.5, .36), at(.5, .65), at(.5, 1)], .0019, 10, 4);
    if (j % 2) for (const side of both) {
      for (let k = 0; k < 4; k++) {
        const start = .43 + .091 * k;
        b.bend([silk, 0x596c32], [at(.5, start), at(.5 + .19 * side, start + .062),
          at(.5 + .415 * side, start + .124)], .00083, 5, 3);
      }
    }
    if (j % 2) b.oval(s.nickel, ...at(.8, .707), .004, .004, .004, 0, 6);
    if (j % 3 !== 1) continue;
    const stem: XYZ = [.24 * Math.cos(a), -.086, .24 * Math.sin(a)];
    b.rod(leaf, [0, -.21, 0], stem, .0035, .002, 5);
    for (let i = 0; i < 4; i++) {
      const r = .298 + rng() * .064;
      const dir = a + .33 * (rng() - .5);
      const p: XYZ = [Math.cos(dir) * r, -.16 + rng() * .111, Math.sin(dir) * r];
      const fork: XYZ = [Math.cos(a) * .28, -.111, Math.sin(a) * .28];
      if (!i) b.rod(leaf, stem, fork, .003, .0022, 5);
      b.rod(leaf, fork, p, .0022, .0013, 4);
      b.oval([silk, 0xe6b26b], ...p, .004, .005, .004, 0, 6);
      for (let n = 0; n < 5; n++) {
        const theta = n * tau / 5;
        b.oval([silk, 0xfff3de], p[0] + .005 * Math.cos(theta), p[1] + .003 * Math.sin(theta),
          p[2] + .005 * Math.sin(theta), .0049, .004, .0045, 0, 5);
      }
    }
  }
  // Trailing myrtle follows the rim and turns over as it falls.
  for (let i = 0; i < 5; i++) {
    const angle = .2 + i * 1.25;
    const span = .159 + rng() * .19;
    const arc = (v: number, r: number, da: number): XYZ => {
      const a = angle + da + .186 * Math.sin(3.9 * v);
      const d = .14 + .236 * Math.sin(2.1 * v) + r;
      return [Math.cos(a) * d, -.196 + .076 * Math.sin(3.68 * v) - span * v * v, Math.sin(a) * d];
    };
    b.bend(leaf, [arc(0, 0, 0), arc(.25, 0, 0), arc(.5, 0, 0), arc(.75, 0, 0), arc(1, 0, 0)], .0026, 14, 5);
    for (let j = 0; j < 9; j++) {
      const node = .369 + .076 * j;
      b.surface([s.leaves, j % 2 ? 0x415829 : 0x637831], 6, 8, (u, v) => {
        const e = (u - .5) * Math.pow(Math.sin(pi * v), .65);
        const p = arc(node, .052 * v + .019 * e, (j % 2 ? -1 : 1) * v * .14 + .044 * e);
        p[1] += .026 * Math.sin(3.99 * v) - .038 * v * v + .039 * e - .011 * Math.abs(e);
        return p;
      });
    }
  }
}

function ribbon(b: Bench, satin: Finish) {
  const knot: XYZ = [.028, -.175, .284];
  b.oval(satin, ...knot, .055, .047, .041, -.26, 18);
  b.ring(satin, 0, -.207, 0, .159, .163, .02, true);
  for (const i of both) {
    b.surface(satin, 9, 22, (u, v) => {
      const edge = u - .5, wave = v * tau;
      return [knot[0] + i * .079 * (1 - Math.cos(wave)) + edge * .033,
        knot[1] + .039 * Math.sin(wave) + edge * .068,
        knot[2] + .043 * Math.sin(wave) + .013 * Math.sin(u * 7 + wave)];
    });
  }
  return knot;
}

export function makeKeepsakes(root: T.Group, flowers: T.Vector3, key: T.Vector3,
  s: Surfaces, shadow: T.Material) {
  const silk = new T.MeshStandardMaterial({ name: "Stem and ivory", vertexColors: true,
    roughness: .59, side: T.DoubleSide });
  const velvet = new T.MeshPhysicalMaterial({ name: "Crimson grosgrain", vertexColors: true,
    side: T.DoubleSide, roughness: .44, sheen: .76, sheenColor: 0xb33744, sheenRoughness: .39,
    anisotropy: .37, anisotropyRotation: pi / 2, roughnessMap: s.grain,
    bumpMap: s.grain, bumpScale: .001 });
  const gold = s.edge, jade = s.enamel, red: Finish = [velvet, 0x961524];
  const bowl = new T.Group(), b = new Bench();
  bowl.position.copy(flowers);
  root.add(bowl);
  b.lathe(jade, 0, -flowers.y, 0, [[0, .003], [.25, .003], [.246, .044], [.19, .07],
    [.17, .11], [.084, .15], [.059, .67], [.1, .744], [.08, .78], [.114, .874],
    [.19, .93], [.174, 1.02], [.125, 1.081], [.115, 1.14], [.163, 1.197], [.152, 1.21]], 52);
  for (const [y, r] of [[.034, .245], [.052, .218], [.131, .124], [.74, .105], [.78, .086],
    [.921, .184], [.978, .182], [1.18, .162], [1.201, .161]]) b.ring(gold, 0, y - flowers.y, 0, r, r, .009, true);
  for (let j = 0; j < 14; j++) {
    b.place(0, -flowers.y, 0, j * tau / 14, () => {
      b.rod(s.brass, [0, .145, .087], [0, .687, .064], .007, .003);
      b.bend(s.brass, [[0, .847, .11], [.026, .936, .187], [0, 1.03, .17], [-.016, 1.16, .132]], .003);
      for (const i of both) b.bend(gold, [[0, .064, .21], [i * .023, .103, .172],
        [i * .012, .127, .144], [0, .102, .176]], .005, 9);
    });
  }
  roses(b, silk, s);
  const drape = silkTails(bowl, velvet, ribbon(b, red));
  b.finish(bowl, "Mira's bouquet");

  const token = new T.Group(), k = new Bench();
  token.position.copy(key);
  root.add(token);
  const under = shadow.clone();
  under.opacity = .61;
  const foot = (x: number, y: number, z: number, width: number, depth: number) => {
    const contact = new T.Mesh(new T.PlaneGeometry(width, depth), under);
    contact.rotation.x = -pi / 2;
    contact.position.set(x, y, z);
    token.add(contact);
  };
  foot(.017, -.098, .008, .596, .456);
  foot(-.105, -.007, .004, .176, .174);
  foot(.081, -.007, .012, .285, .042);
  k.box(s.wood, 0, -.064, 0, .435, .072, .331);
  k.box([velvet, 0x370819], 0, -.022, 0, .44, .028, .335);
  for (const j of both) {
    // Stitches at the edge of the velvet and worn hinge pins on the back.
    for (let i = -15; i <= 15; i++) {
      const x = i * .0128;
      k.rod([velvet, 0xa56240], [x - .004, -.0075, j * .148], [x + .004, -.0075, j * .148], .00074, .00074, 4);
    }
    for (let i = -10; i <= 10; i++) {
      const z = i * .0133;
      k.rod([velvet, 0xa56240], [j * .201, -.0075, z - .004], [j * .201, -.0075, z + .004], .00074, .00074, 4);
    }
    k.rod(s.brass, [j * .13, -.038, -.169], [j * .17, -.038, -.169], .008, .008, 12);
  }
  for (const side of both) {
    for (const [y, r] of [[-.012, .006], [-.042, .003], [-.085, .004]]) {
      k.rod(gold, [side * .22, y, -.168], [side * .22, y, .168], r, r, 9);
      k.rod(gold, [-.22, y, side * .168], [.22, y, side * .168], r, r, 9);
    }
    for (const j of both) {
      k.cylinder(s.brass, .219 * j, -.051, .166 * side, .009, .088);
      k.ring(s.brass, .186 * j, -.007, .137 * side, .02, .016, .0023, true);
    }
  }
  k.box(s.pewter, 0, -.043, .168, .054, .045, .009);
  k.oval(gold, 0, -.057, .174, .006, .006, .004);
  k.ring(gold, -.102, .007, 0, .076, .099, .011, true);
  for (const i of both) k.ring(gold, -.102, .007, i * .039, .048, .038, .006, true);
  k.rod(gold, [-.035, .01, 0], [.185, .01, 0], .015, .012, 14);
  for (const x of [.01, .034, .149, .171]) k.rod(gold, [x, .01, 0], [x + .01, .01, 0], .021, .021, 12);
  for (const x of [.114, .142, .174]) k.box(gold, x, .014, .032, .019, .021, x === .142 ? .048 : .078);
  k.ring(s.brass, -.117, .009, .094, .026, .024, .0034);
  k.surface(red, 7, 26, (u, v) => {
    const z = .096 + v * .279;
    const drop = T.MathUtils.smoothstep(z, .163, .227) * .099;
    return [-.117 + (u - .5) * .036 + .052 * Math.sin(5.6 * v), .008 + .017 * Math.cos(6 * v) * Math.pow(1 - v, 4)
      + .003 * (1 - v) * Math.sin(u * 10) - drop, z + u * v * .01];
  });
  k.finish(token, "The east wing master key");
  // Keep the light in the room after the key is taken. Removing a light
  // from the scene recompiles every lit material, including both mirrors.
  const glimmer = new T.PointLight(0xffca73, .31, 1.2, 2);
  glimmer.position.set(.13, .31, .16).add(token.position);
  root.add(glimmer);
  return (t: number, taken: boolean) => {
    drape(t);
    token.visible = !taken;
    glimmer.intensity = taken ? 0 : .16 + .17 * (1 + Math.sin(3.1 * t));
  };
}
