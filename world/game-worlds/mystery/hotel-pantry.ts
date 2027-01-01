import * as T from "three";
import { Bench, both, pi, sequence, tau, type Bounds, type Station } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";
import { cabinet, pendant, utensil } from "./hotel-copper";
import { roomZero } from "./hotel-door";

const iron = 0x293239;
const steel = 0xd1d9d3;
const copper = 0xd77745;
const brass = 0xe7ba65;
const jade = 0x255757;
const ivory = 0xffeeda;
const night = 0x0b1a23;

/** A folded linen towel hangs over the end rail of the prep island. Place
 * the folds in the mesh so they read in profile from the service corridor. */
function sideRail(b: Bench, f: Finishes, sign: number) {
  b.place(sign * 0.606, 0, 0, sign * pi / 2, () => {
    b.box(f.metal(steel), 0, 0.437, 0.01, 1.849, 0.681, 0.022);
    b.box(f.paint(jade), 0, 0.437, 0.025, 1.811, 0.638, 0.013);
    for (const i of both) {
      b.rod(f.metal(steel), [i * 0.815, 0.72, 0.029], [i * 0.815, 0.72, 0.112], 0.023);
      for (const y of [0.144, 0.67]) b.oval(f.metal(steel), i * 0.857, y, 0.034, 0.009, 0.009, 0.005, 0, 6);
    }
    b.rod(f.metal(brass), [-0.85, 0.72, 0.106], [0.85, 0.72, 0.106], 0.016, 0.016, 9);
    const weave = (u: number, v: number): [number, number, number] => {
      const pleat = Math.cos(u * pi * 5);
      const angle = Math.min(1, v * 4.3) * pi;
      return [0.283 * sign + (u - 0.5) * (0.331 + v * 0.064),
        0.721 + Math.sin(angle) * 0.032 - Math.max(0, v - 0.231) * (0.472 + 0.016 * pleat + 0.034 * u),
        0.106 - Math.cos(angle) * 0.036 + 0.014 * pleat + 0.044 * v * v];
    };
    b.surface(f.cloth(ivory), 12, 15, weave);
    for (const a of [0.809, 0.866]) b.surface(f.cloth(0x9c353a), 12, 1, (u, v) => {
      const [x, y, z] = weave(u, a + v * 0.028);
      return [x, y, z + 0.003];
    });
  });
}

function provisions(b: Bench, f: Finishes) {
  const rand = sequence(3188);
  b.panel(f.shadow(0), 0, .005, 0, .474, .447, -pi / 2);
  b.lathe(f.paint(0x153e4d), 0, 0, 0, [[0.098, 0], [0.113, 0.017], [0.176, 0.081],
    [0.197, 0.127], [0.192, 0.133], [0.17, 0.083], [0.004, 0.043]], 18);
  b.ring(f.metal(brass), 0, 0.132, 0, 0.194, 0.194, 0.005, true, tau, 0, 20);
  for (let i = 0; i < 10; i++) {
    const angle = 2.39 * i;
    const r = i < 6 ? 0.124 : 0.066;
    const x = r * Math.cos(angle), z = r * Math.sin(angle), y = i < 6 ? 0.144 : 0.219;
    b.oval(f.paint(i % 3 ? 0xe4af42 : 0xd97224), x, y, z, .052, .053, .048, rand(), 13);
    b.oval(f.paint(0x4a7431), x + 0.017, y + 0.042, z, 0.027, 0.008, 0.019, rand(), 6);
  }
  for (const x of [0.34, 0.493]) {
    b.panel(f.shadow(0), x, .004, -.077, .23, .181, -pi / 2);
    b.lathe(f.paint(x < 0.4 ? 0x32472f : 0x692f24), x, 0, -0.077, [[0.059, 0],
      [0.062, 0.018], [0.062, 0.196], [0.026, 0.236], [0.018, 0.254], [0.018, 0.338]], 12);
    b.cylinder(f.paint(0xd0ae83), x, 0.114, -0.077, 0.063, 0.092, 0.063, 16);
    for (const h of [.075,.154]) b.cylinder(f.paint(0x713425),x,h,-.077,.064,.003,.064,16);
    b.cylinder(f.metal(brass), x, 0.327, -0.077, 0.022, 0.057, 0.022, 12);
  }
}

function cloche(b: Bench, f: Finishes) {
  const metal = f.metal(0xc8c1af);
  const trim = f.metal(0xe8c891);
  b.panel(f.shadow(0),0,.003,0,.813,.774,-pi/2);
  b.lathe(metal,0,0,0, [[.023,0],[.19,0],[.235,.012],[.251,.019],[.252,.026],
    [.238,.032],[.21,.028],[.182,.021],[0,.021]],40);
  b.ring(trim,0,.026,0,.247,.247,.0035,true,tau,0,44);
  b.lathe(metal,0,0,0, [[.223,.028],[.226,.034],[.222,.05],[.217,.084],[.205,.112],
    [.188,.14],[.169,.157],[.145,.175],[.106,.194],[.079,.201],[.038,.207],[0,.207]],48);
  for (const [r,h] of [[.214,.096],[.212,.101],[.089,.201]]) {
    b.ring(trim,0,h,0,r,r,.0022,true,tau,0,40);
  }
  b.lathe(trim,0,.19,0,[[.057,.008],[.058,.018],[.051,.025],[.024,.027],
    [.016,.04],[.029,.051],[.031,.068],[.02,.079],[0,.085]],22);
}

// A half-served supper contrasts with the pressed cloth and covered course
// on the outgoing side. A trail of jus leads to the abandoned tasting spoon.
function returnStation(b: Bench, f: Finishes) {
  b.panel(f.occlusion(0), .082, .943, -.435, 1.074, .81, -pi / 2);
  b.box(f.metal(steel), .082, .951, -.435, .788, .023, .594);
  for (const i of both) {
    b.box(f.metal(steel), .082 + i * .391, .973, -.435, .013, .041, .587);
    b.box(f.metal(steel), .082, .973, -.435 + i * .284, .772, .041, .017);
  }
  b.lathe(f.paint(ivory), .061, .964, -.42,
    [[.001,0],[.126,0],[.198,.031],[.205,.044],[.188,.042],[.124,.018],[.001,.018]], 30);
  b.ring(f.metal(brass), .061, 1.007, -.42, .193, .193, .003, true);
  const spill = f.paint(0x6b2515);
  b.oval(spill, .046, .984, -.458, .086, .003, .063, 0, 17);
  for (let j = 0; j < 4; j++) {
    b.oval(f.paint(j % 2 ? 0xcd852c : 0x8b9739),
      .019 + .039 * j, .994, -.471 + Math.sin(j * 3.78) * .039, .021, .014, .018, .3, 8);
  }
  b.place(-.116, .95, .07, .93, () => {
    b.oval(f.metal(steel), 0, .003, -.104, .039, .009, .054);
    b.rod(f.metal(steel), [0,.001,-.065], [0,.008,.154], .006, .012);
    b.panel(f.shadow(0), 0, -.007, 0, .136, .405, -pi / 2);
  });
  for (let j = 0; j < 6; j++) {
    const r = j % 2 ? .012 : .007;
    b.oval(spill, -.077 + .05 * j, .942, .127 + .056 * j, r, .0019, r * 1.2, 0, 6);
  }
  b.place(-.134, .941, .606, 0, () => provisions(b, f));
}

function plates(b: Bench, f: Finishes, x: number, y: number, z: number) {
  b.panel(f.shadow(0), x, y + 0.003, z, 0.465, 0.412, -pi / 2);
  const glaze = f.paint(0x85918b);
  b.cylinder(f.paint(0x3e4948), x, y + .032, z, .105, .064, .119, 20);
  for (let i = 0; i < 4; i++) {
    b.lathe(glaze, x, y + .015 * i, z, [[.098,0],[.115,.004],[.14,.017],
      [.144,.022],[.143,.026],[.131,.024]], 22);
  }
  b.lathe(f.paint(0xb0b2a0), x, y + .06, z, [[.106,0],[.144,.019],[.146,.026],
    [.141,.029],[.108,.013],[.096,.012],[0,.012]], 32);
  b.lathe(f.paint(jade), x, y + .06, z, [[.097,.0127],[.093,.0127]], 32);
  b.ring(f.metal(brass), x, y + .087, z, .138, .138, .0026, true);
}

// Two genoise rounds wait for icing beside a jar of cherries. A palette
// knife carries a little cream over the edge of the floured pastry board.
function pastry(b: Bench, f: Finishes) {
  const flour = f.paint(0xf2d9ae);
  const rand = sequence(1038);
  b.panel(f.occlusion(0), .071,.002,0,.918,.647,-pi/2);
  b.moulding(f.paint(0x8f562d), .071,.017,0,.672,.034,.452,.009);
  for (const [x,z] of [[-.116,.051],[.066,-.089]]) {
    b.panel(f.shadow(0), x,.037,z,.307,.25,-pi/2);
    b.lathe(f.paint(0xb8692e),x,.034,z,[[.082,0],[.088,.009],[.089,.038],[.077,.043],[0,.043]],20);
    b.lathe(flour,x,.034,z,[[.081,.041],[.08,.045],[.064,.051],[.038,.056],[0,.058]],20);
    for (let j = 0; j < 5; j++) {
      const a = tau*j/5;
      b.oval(f.paint(0x991525),x+.05*Math.sin(a),.089,z+.05*Math.cos(a),.012,.012,.012,0,7);
    }
  }
  for (let i = 0; i < 43; i++) b.panel(flour,
    rand()*.528-.223,.0355,rand()*.383-.199,.002+rand()*.009,.002+rand()*.008,-pi/2);
  b.panel(f.shadow(0), .282,.036,-.076,.224,.254,-pi/2);
  b.lathe(f.paint(0x711723), .282,.034,-.076,[[.065,.002],[.067,.013],[.066,.106],
    [.054,.114],[.053,.142],[.045,.145],[.043,.115],[0,.106]],16);
  b.ring(f.metal(brass),.282,.171,-.076,.053,.053,.004,true,tau,0,16);
  b.place(.159,.035,.125,.15, () => {
    b.panel(f.shadow(0),0,.002,0,.481,.098,-pi/2);
    b.moulding(f.metal(steel),-.078,.005,0,.211,.009,.034,.004);
    b.moulding(f.paint(0x4c2a1f),.108,.011,0,.168,.023,.031,.008);
    b.oval(flour,-.134,.01,0,.034,.007,.017,0,8);
  });
}

function pot(b: Bench, f: Finishes, x: number, y: number, z: number, lit: boolean) {
  b.place(x, y, z, 0, () => {
    if (lit) {
      b.cylinder(f.light(0x6fdafa), 0, 0.023, 0, 0.137, 0.042, 0.144, 20);
      b.ring(f.light(0xff8b3f), 0, 0.02, 0, 0.144, 0.144, 0.015, true);
    }
    b.lathe(f.metal(copper), 0, 0, 0,
      [[0.004, 0.034], [0.119, 0.034], [0.153, 0.051], [0.16, 0.087], [0.16, 0.251], [0.173, 0.267]]);
    b.ring(f.metal(steel), 0, 0.269, 0, 0.17, 0.17, 0.008, true);
    b.cylinder(f.paint(0xa3381d), 0, 0.216, 0, 0.155, 0.011, 0.155, 28);
    for (const sign of both) {
      b.bend(f.metal(brass), [[sign * 0.15, 0.189, -0.05], [sign * 0.226, 0.2, -0.045],
        [sign * 0.226, 0.2, 0.045], [sign * 0.15, 0.189, 0.05]], 0.011, 9);
    }
    for (let i = 0; i < 5; i++) {
      b.oval(f.paint(i % 2 ? 0x77a244 : 0xfacc78), 0.1 * Math.cos(i * 2), 0.22, 0.1 * Math.sin(i * 2),
        0.012, 0.009, 0.021, 0, 7);
    }
  });
}

function stove(b: Bench, f: Finishes) {
  b.box(f.metal(iron), 0, 0.946, 0, 1.608, 0.025, 0.622);
  for (let i = -1; i <= 1; i++) {
    b.cylinder(f.metal(night), 0.531 * i, 0.975, 0, 0.204, 0.041, 0.204, 20);
    for (let j = 0; j < 4; j++) b.place(0.531 * i, 0, 0, j * pi / 2, () => {
      b.box(f.metal(iron), 0, 1.004, 0.144, 0.032, 0.043, 0.119);
    });
    if (i !== -1) pot(b, f, 0.531 * i, 0.997, 0, true);
    b.rod(f.metal(steel), [0.531 * i, 0.838, 0.328], [0.531 * i, 0.838, 0.43], 0.039, 0.047, 12);
    b.box(f.paint(0xe84722), 0.531 * i + 0.009, 0.866, 0.432, 0.007, 0.026, 0.006, -0.218);
  }
  b.box(f.metal(steel), 0, 2.712, 0.087, 2.16, 0.106, 0.912);
  b.box(f.metal(steel), 0, 2.908, 0, 1.78, 0.355, 0.645);
  b.box(f.metal(steel), 0, 3.55, 0, 0.652, 1.04, 0.393);
  for (let i = -13; i <= 13; i++) b.box(f.paint(iron), 0.07 * i, 2.645, 0.055, 0.018, 0.038, 0.675);
  b.box(f.light(0xfff2cc), 0, 2.664, 0.484, 1.773, 0.035, 0.055);
}

// A single finishing burner under the orders. This is the part of the galley
// visible at eye level from the service doors. Leave the drains and the
// departing trail clear, including the cross-aisle behind the two islands.
const pass = { x: 4.326, z: -12.624, width: 3.27, depth: .69, burner: -.756 };

function supper(b: Bench, f: Finishes) {
  const burner = pass.burner;
  cabinet(b, f, pass.width, pass.depth, .94, 4, 0x959f99);
  b.box(f.metal(iron), burner, .979, .037, .532, .078, .492);
  b.cylinder(f.metal(night), burner, 1.027, .037, .203, .029, .21, 24);
  for (let i = 0; i < 4; i++) b.place(burner, 0, .037, i * pi / 2, () => {
    b.box(f.metal(iron), 0, 1.058, .142, .029, .041, .119);
  });
  pot(b, f, burner, 1.043, .037, true);
  b.panel(f.glow(0xf17829), burner, 1.065, .242, .672, .138);
  b.rod(f.paint(0xac7145), [burner - .097,1.253,.012], [burner - .332,1.478,-.057], .01, .014, 7);
  b.oval(f.paint(0x895536), burner - .096, 1.27, .012, .028, .046, .013, .76, 8);
  // Clipped order slips under the copper rail. Stagger the clipped ends,
  // bend the paper away from the damp tiles and leave one clip empty.
  b.box(f.metal(brass), -.897, 1.938, -.289, 1.074, .049, .044);
  for (let j = 0; j < 5; j++) {
    const x = -1.305 + .204 * j;
    const length = [.277, .218, .263, .297, .254][j];
    b.box(f.metal(iron), x, 1.931, -.253, .052, .06, .028);
    if (j === 2) continue;
    b.surface(f.cloth(j === 3 ? 0xdca36d : 0xe6dec2), 3, 5, (u, v) =>
      [x + .143 * (u - .5) + .021 * Math.sin(j * 8) * v, 1.936 - length * v,
        -.25 + .034 * v ** 3 + .012 * u * v + .008 * Math.sin(v * 7)]);
  }
  // A warming plate, an off-centre spoon and a wedge of citrus on a carved
  // board distinguish this station from the cold return on the nearby island.
  b.panel(f.occlusion(0), .094, .944, .011, .91, .754, -pi / 2);
  b.box(f.paint(0xb38356), .094, .963, .011, .712, .046, .482);
  b.panel(f.shadow(0), .04, .99, .054, .486, .411, -pi / 2);
  b.lathe(f.paint(0xcac9ae), .04, .986, .054, [[.109,0],[.179,.036],[.182,.049],
    [.17,.051],[.112,.022],[0,.022]], 24);
  b.ring(f.metal(brass), .04, 1.036, .054, .173, .173, .003, true, tau, 0, 24);
  b.oval(f.paint(0xaa501e), .02, 1.01, .052, .086, .005, .058, 0, 14);
  for (const i of both) b.oval(f.paint(0x733924), .041 + i * .024, 1.028,
    .044 + i * .029, .062, .02, .023, .11, 10);
  b.oval(f.paint(0x678442), .017, 1.051, .038, .038, .012, .014, .26, 8);
  b.oval(f.paint(0xc69218), .327, 1.013, .148, .054, .034, .049, 0, 9);
  b.oval(f.metal(steel), .292, .995, -.039, .046, .01, .031, 0, 9);
  b.rod(f.metal(steel), [.316,.995,-.039], [.397,.998,-.201], .009, .013);
  b.place(.822, .94, .027, -.132, () => provisions(b, f));
  // A narrow linen cloth hangs from the left hand side of the pass.
  b.box(f.metal(brass), -1.23, .791, .377, .604, .024, .025);
  for (const i of both)
    b.box(f.metal(brass), -1.23 + .296 * i, .791, .357, .02, .032, .067);
  b.surface(f.cloth(0xf0dfc2), 14, 12, (u, v) => {
    const fold = Math.cos(u * pi * 6);
    return [-1.229 + (u - .5) * (.348 + v * .031), .813 - v * (.396 + .024 * fold + .045 * u),
      .375 + .033 * Math.sin(1.62 * v) + .034 * Math.min(1,v * 12) + .011 * fold];
  });
}

function pantryShelf(b: Bench, f: Finishes, side: number) {
  const rand = sequence(384 + side);
  for (const y of [1.648, 2.236]) {
    b.box(f.metal(iron), 0, y, .178, 2.044, .042, .301);
    b.box(f.metal(brass), 0, y, .33, 2.043, .017, .007);
    b.panel(f.occlusion(0), 0, y - .089, .005, 2.688, .38);
    for (let i = -3; i <= 3; i++) {
      const x = i * .267 * side + .035 * (rand() - .5);
      const h = .16 + .105 * rand();
      if (side === -1 && y < 2 && i > 0) {
        if (i === 1) continue;
        const red = f.cloth(0x734439);
        for (let k = 0; k <= 4 - i; k++) {
          // Starched tea cloths. Offset each folded edge and its selvedge.
          b.place(x, y + .04 + .036 * k, .179, .152 * (rand() - .5), () => {
            b.moulding(f.linen(k % 2 ? ivory : 0xe0c7a9), 0,0,0,.238,.036,.232,.012);
            for (const stripe of [.048,.059]) b.box(red,stripe,0,.115,.006,.022,.003);
          });
        }
        continue;
      }
      if (side === -1 && y > 2 && i < 1) {
        for (let k = 0; k < 3 + i % 2; k++) {
          b.lathe(f.paint(k === 1 ? jade : 0xefddbd), x, y+.022+.034*k,.164,
            [[.052,0],[.077,.017],[.091,.043],[.107,.084],[.108,.088],
              [.102,.091],[.074,.031],[0,.014]],14);
        }
        continue;
      }
      if (i === -2 && y < 2) continue;
      if (i === -3 && y < 2) {
        for (const dx of [0,.146]) {
          b.lathe(f.paint(dx ? 0x604227 : 0x253e31), x + dx, y + .022, .174,
            [[.055,0],[.061,.019],[.06,.226],[.022,.287],[.02,.374]], 12);
          b.cylinder(f.metal(brass), x + dx, y + .397, .174, .023, .045, .023, 9);
        }
        continue;
      }
      if (i < 0 && y > 2) {
        b.lathe(f.paint(ivory),x,y+.022,.182,[[.051,0],[.059,.005],[.081,.111],
          [.08,.122],[.074,.122],[.055,.037],[0,.029]],14);
        b.ring(f.metal(brass), x - .085, y + .096, .182, .036, .047, .007, false, tau, 0, 10);
      } else {
        b.cylinder(f.paint([0x5a3622,0x47251b,0x805038,0x3a432a][(i + 3) % 4]),
          x, y + h / 2 + .023, .182, .084, h, .082, 12);
        b.cylinder(f.metal(i % 2 ? steel : copper), x, y + h + .037, .182, .087, .036, .087, 12);
        b.cylinder(f.paint(ivory), x, y + h / 2 + .042, .182, .085, .071, .085, 12);
      }
    }
    for (const x of [-.889, .889]) {
      b.rod(f.metal(iron), [x, y - .19, .025], [x, y, .27], .013);
    }
  }
}

function serviceRack(b: Bench, f: Finishes) {
  b.box(f.metal(steel), 0, 2.51, 0, 2.932, 0.051, 0.522);
  b.rod(f.metal(brass), [-1.473, 2.37, 0.194], [1.473, 2.37, 0.194], 0.022);
  b.panel(f.wash(0x191410), 0, 2.303, -.293, 4.167, .976);
  for (const side of both) {
    const x = side * 1.364;
    b.cylinder(f.metal(steel), x, 2.253, -.161, .022, .864);
    b.rod(f.metal(steel), [x,2.487,.16], [x,2.012,-.161], .013);
    b.rod(f.metal(iron), [x,2.37,.194], [x,2.51,.194], .014);
    for (const y of [1.842,2.656]) {
      b.panel(f.shadow(0),x,y-.014,-.292,.238,.236);
      b.rod(f.metal(iron), [x,y,-.298], [x,y,-.272],.064,.052,12);
      b.rod(f.metal(steel),[x,y,-.273], [x,y,-.164], .022);
      b.oval(f.metal(brass), x,y,-.161,.03,.03,.03,0,7);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.372;
    b.place(x,2.37,.194,0, () => utensil(b,f,i + 3));
    b.panel(f.wash(0x17110d), x + .048,1.877, -.291, .523,.716);
    if (i % 2) plates(b, f, x, 2.536, 0);
    else {
      b.cylinder(f.paint(ivory), x, 2.658, 0, 0.089, 0.245, 0.094);
      b.cylinder(f.metal(copper), x, 2.796, 0, 0.096, 0.032);
    }
  }
}

// Brass checks stay pinned to a thin strip on the kitchen side of the wall.
// Curl the paper under each clip to catch the lamp from the passage.
function checks(b: Bench, f: Finishes) {
  b.panel(f.wash(0x1b120c), 0, 1.72, .003, 2.82, .489);
  b.moulding(f.paint(0x583922), 0, 1.806,.028, 1.912,.127,.042,.011);
  b.box(f.metal(0xab8148), 0, 1.812, .051, 1.914, .044, .012);
  const rng = sequence(220);
  for (let i = -4; i <= 4; i++) {
    const x = i * .212;
    b.rod(f.metal(iron), [x,1.851,.051], [x,1.783,.077], .012,.021);
    if (i === 0 || i === 3 || i === -1) continue;
    const dy = .154 + .152 * rng(), dx = .062 * (rng() - .5);
    b.panel(f.shadow(0x1f1207),x+.012,1.762-dy*.5,.004,.273,dy+.17);
    b.surface(f.linen(i === 2 ? 0xb7896e : 0xcac2ac), 3, 5, (u,v) =>
      [x + .161*(u-.5) + dx*v,1.808 - v*dy + u*dx*.65,
        .063 + .014 * (u-.5)**2 + .03 * v**3 + .004 * Math.cos(8*v)]);
    b.oval(f.metal(brass),x,1.784,.08,.018,.014,.009,0,7);
  }
}

function steam(root: T.Group, f: Finishes, animate: Station[]) {
  const puffs = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map: f.halo, opacity: 0.132, transparent: true, depthWrite: false, side: T.DoubleSide,
    color: 0xe7fcff, blending: T.AdditiveBlending,
  }), 33);
  puffs.name = "Stock simmering";
  puffs.material.forceSinglePass = true;
  puffs.frustumCulled = false;
  root.add(puffs);
  const carrier = new T.Object3D();
  animate.push(seconds => {
    for (let i = 0; i < puffs.count; i++) {
      const s = (i * 0.618 + 0.52 * seconds) % 1;
      const atPass = i >= 22;
      const w = .043 + (atPass ? .315 : .405) * Math.sin(pi * s);
      const drift = .092 * Math.sin(i + s * 5);
      if (atPass) carrier.position.set(pass.x + pass.burner + drift + s * .134,
        1.288 + s * 1.014, pass.z + .037 + .068 * Math.cos(s * 5 + i));
      else carrier.position.set(6.611 + drift, 1.222 + s * 1.368,
        -9.033 + (i % 2 ? 0.531 : 0) + 0.107 * Math.cos(s * 5 + i));
      carrier.scale.set(w, w * 1.83, 1);
      carrier.rotation.set(0, i % 3 + 0.42, 0.32 * Math.cos(i + s * 5));
      carrier.updateMatrix();
      puffs.setMatrixAt(i, carrier.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true;
  });
  return () => {
    puffs.dispose();
    puffs.material.dispose();
  };
}

export function kitchen(root: T.Group, f: Finishes, blocks: Bounds[], animate: Station[]) {
  const b = new Bench();
  b.panel(f.tiles(0x66797c), 0, 0, -9.5, 14, 7, -pi / 2, 5, 3);
  // Water from the storm caught between the ridges of a departing sole.
  // Stay inside the east service lane until clear of the kitchen island.
  const trail = [[4.17, -6.47, 0.15], [3.98, -7.096, -0.05], [4.085, -7.789, 0.22],
    [3.793, -8.445, 0.11], [3.851, -9.159, 0.36], [3.405, -9.788, 0.24],
    [3.247, -10.432, 0.83], [2.537, -10.673, 0.99], [2.119, -11.231, 1.28],
    [1.403, -11.303, 1.037], [0.992, -11.814, 1.32], [0.344, -11.968, 0.639]];
  for (const [x, z, yaw] of trail) b.place(x, 0.004, z, yaw, () => {
    b.panel(f.water(0x356078), 0, 0, 0, 0.155, 0.309, -pi / 2);
  });
  b.box(f.paint(0x465b5b), 0, 4.123, -9.5, 14.16, 0.261, 7.02);
  for (const x of [-4, 4]) {
    for (const edge of both) {
      b.box(f.metal(brass), x + edge * 1.138, 0.005, -9.5, 0.028, 0.008, 6.97);
      b.box(f.paint(jade), x + edge * 1.236, 0.005, -9.5, 0.124, 0.008, 6.97);
    }
    for (const z of [-7.5, -11.365]) {
      b.box(f.paint(iron), x, 0.007, z, 0.516, 0.009, 0.131);
      for (let i = -6; i <= 6; i++) b.box(f.metal(steel), x + 0.037 * i, 0.014, z, 0.017, 0.009, 0.112);
    }
  }
  for (const sign of both) {
    b.section();
    b.place(sign * 4.24, 0, -13, 0, () => {
      b.panel(f.tiles(0x9ea8a4), 0, 2.024, 0, 5.62, 4.05, 0, 4, 3);
      b.panel(f.wash(0x0f0905),sign*2.762,1.93,.004,1.864,6.927);
      b.panel(f.wash(0x110c07),0,3.846,.005,7.77,2.394);
      b.panel(f.occlusion(0), 0, 0.004, 0.019, 6.305, 0.726, -pi / 2);
      for (const y of [0.145, 1.312, 3.261]) b.box(f.paint(jade), 0, y, 0.033, 5.621, 0.124, 0.068);
      b.place(sign * .742, 0, 0, 0, () => pantryShelf(b, f, sign));
      for (const y of [2.879, 2.993]) {
        const radius = y < 2.93 ? .034 : .019;
        const tube = f.metal(y < 2.93 ? 0x965536 : 0x958278);
        b.panel(f.shadow(0x0b0401),0,y-.104,.004,6.674,.307);
        b.rod(tube, [-2.686, y, .123], [2.796, y, .123], radius, radius, 10);
        for (const x of [-1.815,.152,2.1])
          b.rod(f.metal(brass), [x,y,.123], [x+.087,y,.123], radius+.009, radius+.009, 9);
      }
      for (let i = -2; i <= 2; i++) b.box(f.metal(iron), i, 2.943, .109, .027, .253, .132);
    });
    b.section();
    b.place(sign * 7, 0, -9.5, -sign * pi / 2, () => {
      b.panel(f.tiles(0xadb7b3), 0, 2.024, 0, 7, 4.05, 0, 5, 3);
      for (const edge of both) b.panel(f.wash(0x0f0905),edge*3.456,1.896,.006,1.421,5.625);
      b.panel(f.wash(0x100c08),0,.904,.004,10.285,.654);
      b.panel(f.wash(0x100c08),0,3.989,.004,10.285,2.77);
      b.box(f.paint(jade), 0, 1.276, 0.025, 7, 0.156, 0.053);
      b.place(0, 0, 0.324, 0, () => cabinet(b, f, 6.36, 0.648, 0.94, 10, steel));
      b.place(sign === 1 ? -1.978 : 0.348, 0, 0.299, 0, () => serviceRack(b, f));
      if (sign === 1) b.place(0.467, 0, 0.364, 0, () => stove(b, f));
      for (const x of [-2.781, -2.24, 2.271, 2.661]) plates(b, f, x, 0.941, 0.328);
      b.place(sign === 1 ? 1.48 : -1.43, 0.942, 0.347, 0, () => provisions(b, f));
    });
    blocks.push(sign === 1 ? [6.331, 7, -12.68, -6.32] : [-7, -6.331, -12.68, -6.32]);
    const lane = sign * 2.1;
    b.section();
    b.place(lane, 0, -9, 0, () => {
      cabinet(b, f, 1.249, 1.974, 0.94, 2, 0xd3c4a6);
      sideRail(b, f, sign);
      if (sign > 0) {
        returnStation(b, f);
        return;
      }
      sideRail(b, f, -sign);
      plates(b, f, -0.331, 0.94, -0.545);
      b.place(.264,.94,-.512,0, () => cloche(b,f));
    });
    blocks.push([lane - 0.764, lane + 0.764, -9.987, -8.013]);
    // The two gaps in the tiled reveal are real openings onto the ballroom.
    for (const [x, width] of [[6.15, 1.7], [1.35, 2.7]]) {
      b.place(sign * x, 0, -6.115, pi, () => {
        b.panel(f.tiles(), 0, 2, 0, width, 4, 0, width / 1.6, 2.5);
        b.box(f.paint(jade), 0, 1.24, 0.012, width, 0.165, 0.033);
        if (sign < 0 && width === 2.7) checks(b,f);
        b.panel(f.wash(0),0,.199,.007,width*1.75,.836);
      });
    }
    b.place(sign * 4, 0, -6.115, pi, () => b.panel(f.tiles(), 0, 3.515, 0, 2.6, 1.029, 0, 1.7, 0.755));
  }
  b.section();
  b.place(pass.x, 0, pass.z, 0, () => supper(b, f));
  blocks.push([pass.x - pass.width / 2, pass.x + pass.width / 2, -13, pass.z + pass.depth / 2 + .087]);
  // The second cook works from the near lip of this bench. The hands in the
  // company rig follow the plate at (-4.58, .94, -12.22).
  b.section();
  b.place(-4.7, 0, -12.4, 0, () => {
    cabinet(b, f, 2.47, .882, .94, 4, 0xb4a895);
    plates(b, f, -.751, .94, -.082);
    b.place(.662, .94, -.028, .317, () => pastry(b, f));
    b.panel(f.shadow(0), .12, .944, .18, .51, .491, -pi / 2);
    b.lathe(f.paint(ivory), .12, .94, .18, [[.093,0],[.123,.004],[.167,.026],
      [.168,.031],[.156,.031],[.111,.014],[0,.014]], 26);
    b.ring(f.metal(brass), .12,.97,.18,.161,.161,.0025,true,tau,0,30);
    b.lathe(f.metal(copper), -.366, .94, .057, [[.069,0],[.092,.015],[.128,.119],
      [.122,.12],[.102,.052],[0,.009]], 18);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.397;
      b.oval(f.paint([0xc9471d,0xd5ba52,0x759349][j % 3]), -.366 + .086 * Math.sin(a),
        1.055 + Math.sin(j * 4) * .018, .057 + .081 * Math.cos(a), .032, .028, .029, a, 7);
    }
  });
  blocks.push([-5.935, -3.465, -13, -11.938]);
  b.section();
  b.place(-5.28, 0, -10, pi / 2, () => {
    cabinet(b, f, 1.38, 0.68, 0.92, 2, 0xb07b49);
    const rand = sequence(870);
    for (let i = 0; i < 12; i++) {
      b.oval(f.paint([0xcb4a28, 0x7a9f52, 0xe2882f][i % 3]), -0.458 + rand() * 0.206,
        0.941, rand() * 0.271 - 0.144, 0.031, 0.023, 0.033, 0.3, 9);
    }
    plates(b, f, 0.475, 0.92, 0.031);
    b.panel(f.shadow(0), -.033, .923, -.156, .512, .426, -pi / 2);
    b.panel(f.shadow(0), -.351, .923, .005, .469, .375, -pi / 2);
    b.cylinder(f.metal(steel), .399, 1.07, -.212, .055, .298, .048, 12);
    b.cylinder(f.metal(copper), .399, 1.23, -.212, .048, .031, .028, 12);
  });
  blocks.push([-5.62, -4.94, -10.69, -9.31]);
  for (const x of [-4, 0, 4]) {
    b.section();
    for (const z of [-7.617, -11.096]) pendant(b, f, x, z);
  }
  b.finish(root, "Galley", true);
  roomZero(root, f, animate);
  return steam(root, f, animate);
}
