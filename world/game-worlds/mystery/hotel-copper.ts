import { Bench, both, pi, tau } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

const nickel = 0xd3c9b3, gold = 0xdca768, iron = 0x3b3939;

export function cabinet(b: Bench, f: Finishes, w: number, d: number, h: number, doors: number, top: number) {
  b.box(f.paint(0x172122), 0, .432, 0, w - .045, .749, d - .063);
  b.moulding(f.metal(nickel), 0, h - .081, 0, w, .067, d, .011);
  b.moulding(f.zinc(top), 0, h - .027, 0, w, .054, d, .009);
  b.panel(f.occlusion(0), 0, .008, 0, w * 1.55, d * 1.62, -pi / 2);
  const chrome = f.metal(nickel), brass = f.metal(gold);
  for (const side of both) {
    b.place(0, 0, 0, side === 1 ? 0 : pi, () => {
      for (const x of [-w / 2 + .065, w / 2 - .065]) {
        b.cylinder(chrome, x, .058, d / 2 - .054, .028, .115, .039, 9);
        b.cylinder(f.paint(iron), x, .014, d / 2 - .054, .042, .028, .04, 9);
      }
      if (doors >= 4 && side < 0) return;
      const z = d / 2;
      b.box(brass, 0,h - .108,z,.987 * w,.009,.012);
      for (let j = 0; j < doors; j++) {
        const x = w * ((j + .5) / doors - .5);
        const edge = w / doors;
        const colour = [0x283e3e,0x293e3d,0x263a3e,0x2a4144][j % 4];
        b.moulding(f.paint(colour), x,.457,z - .014,edge - .029,.695,.036,.013);
        b.panel(f.occlusion(0), x,.718,z + .005,.243,.062);
        b.bend(chrome, [[x - .086,.718,z],[x - .081,.718,z + .034],
          [x,.718,z + .042],[x + .081,.718,z + .034],[x + .086,.718,z]], .0095,7,6);
        for (const sign of both) {
          const p = sign * .086 + x;
          b.rod(brass,[p,.718,z],[p,.718,z + .021],.023,.015,9);
          for (const s of both) {
            const q = x + s * (edge / 2 - .048);
            const r = .457 + .32 * sign;
            b.rod(chrome, [q,r,z + .003], [q,r,z + .01], .008,.006,6);
          }
        }
        const hinge = x + (j % 2 ? 1 : -1) * (edge / 2 - .009);
        for (const y of [.217,.632]) b.cylinder(brass, hinge,y,z,.009,.073,.009,6);
        if ((j + doors) % 3 === 2) {
          for (let i = 0; i < 3; i++) {
            b.box(f.paint(0x0e191d), x, .2 + i * .025, z + .006, .186, .013, .01);
            b.box(f.metal(0x647978), x, .206 + i * .025, z + .012, .186, .005, .014);
          }
        }
      }
    });
  }
}

/** The cookware hangs from the rolled brass rail. The handles pivot around
 * individual hooks, so the rear plating bench can be seen through the gaps. */
export function utensil(b: Bench, f: Finishes, number: number) {
  const colour = [0xc67744,0xad6441,0xe3975a,0xbf825f,0xc47942,0xba7749,0xb85f38][number];
  const radius = [.152,.119,.164,.109,.145,.139,.153][number];
  const height = [.394,.363,.438,.346,.415,.353,.39][number];
  const burnish = f.metal(colour), brass = f.metal(gold);
  b.bend(brass, [[0,.025,-.031],[0,.05,0],[0,.035,.029],[0,-.024,.026],
    [0,-.064,.044],[0,-.043,.072]], .006, 12);
  b.tilt(.041,.045 * Math.sin(5.35 * number), () => {
    b.ring(f.metal(iron), 0,-.071,.05,.022,.027,.006,false,tau,0,12);
    const handle = height - radius;
    if (number === 3) {
      b.bend(f.metal(nickel), [[0,-.092,.05],[.008,-.307,.061],
        [.041,-.451,.066],[.088,-.49,.092]], .011, 9);
      b.oval(f.metal(nickel),.084,-.476,.148,.083,.083,.058,.21,12);
      return;
    }
    b.rod(f.metal(iron),[0,-.089,.05],[0,-handle,.024],.022,.016,8);
    b.rod(brass,[0,-handle + .049,.029],[0,-handle - .021,.014],.019,.029,9);
    b.place(0,-height,.028,.081 * Math.cos(number * 2.17), () => {
      b.tilt(-pi / 2,0, () => {
        const r = radius;
        b.lathe(burnish, 0,0,0, [[0,0],[r * .733,0],[r * .812,.005],[r * .88,.014],
          [r * .93,.031],[r,.075],[r,.083],[r - .008,.083],
          [r - .011,.052],[r * .77,.013],[0,.013]], 22);
        b.ring(brass, 0,.082,0,r,r,.004,true,tau,0,22);
        b.ring(f.metal(0x7c442a), 0,0,0,r * .655,r * .655,.002,true,tau,0,20);
      });
      for (const side of both) {
        b.oval(brass,side * .018, radius * .81, .002,.006,.006,.005,0,6);
      }
    });
  });
}

export function pendant(b: Bench, f: Finishes, x: number, z: number) {
  const brass = f.metal(gold), rim = f.metal(nickel);
  b.place(x,3.06,z,0, () => {
    b.cylinder(f.metal(iron),0,.559,0,.014,.79,.014,8);
    b.lathe(brass,0,.798,0,[[.022,0],[.025,.052],[.091,.111],[.139,.114],[.14,.147]], 14);
    b.lathe(f.metal(0x324748),0,0,0,[[.337,-.008],[.363,0],[.364,.024],[.315,.047],
      [.235,.061],[.172,.101],[.116,.179],[.071,.184],[.062,.257],[0,.271]],32);
    b.ring(brass,0,.002,0,.361,.361,.012,true,tau,0,32);
    b.ring(brass,0,.209,0,.062,.062,.01,true,tau,0,16);
    b.ring(f.light(0xffcb83),0,-.008,0,.291,.291,.009,true,tau,0,32);
    b.cylinder(f.paint(0xad7042),0,.015,0,.347,.031,.338,32);
    b.lathe(f.opal(),0,0,0,[[0,-.116],[.104,-.112],[.187,-.085],[.211,-.067],[.228,.003]],32);
    b.ring(rim,0,-.058,0,.214,.214,.009,true,tau,0,28);
    b.ring(brass,0,-.115,0,.093,.093,.006,true,tau,0,18);
    for (let i = 0; i < 4; i++) b.place(0, 0, 0, i * pi / 2, () => {
      b.bend(brass, [[0,.003,.298],[0,-.068,.216],[0,-.109,.132],[0,-.116,.091]],.005,7,4);
    });
    b.panel(f.glow(0xdfaf75),0,-.133,0,1.38,1.034);
    b.panel(f.glow(0xffcf90),0,-.129,0,.726,.348);
  });
}
