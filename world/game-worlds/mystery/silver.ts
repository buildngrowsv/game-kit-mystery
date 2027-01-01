// The silvered lid and glass cheval are also the two photographic apertures.
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { Bench, both, pi, sequence, tau } from "./hotel-atelier";
import { materials, chase, type Surfaces } from "./chased-metal";
import { serviceEntrance, serviceRoute } from "./service";
import { castor, suspension } from "./castors";
import { varnish } from "./varnish";
import { fitAperture } from "./aperture";
import { makeKeepsakes } from "./still-life";

export interface Glass {
  mesh: Reflector;
  rx: number;
  ry: number;
  rim: number;
}


export const FLOWERS = new T.Vector3(1.08, 1.35, 2.08);
export const KEY = new T.Vector3(-2.1, 1.04, -8.55);
export const MIRROR_Z = -2;

// A silver backing dulls at the rim. Fine lathe marks catch light on the
// raised serving tray. The source of the image is the live clipped scene.
function polish(tarnish: number) {
  return {
    uniforms: { color: { value: null }, textureMatrix: { value: null },
      tDiffuse: { value: null }, age: { value: tarnish }, surface: { value: null } },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 projected;
      varying vec2 local;
      void main() {
        projected = textureMatrix * vec4(position, 1.);
        local = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float age;
      uniform sampler2D surface;
      varying vec4 projected;
      varying vec2 local;
      float hash(vec2 p) {
        vec3 h = fract(p.xyx * vec3(.1031,.1030,.0973));
        h += dot(h,h.yzx + 33.33);
        return fract((h.x+h.y)*h.z);
      }
      float finger(vec2 point, float slope) {
        point.x += point.y * slope;
        point.y *= .75;
        point.x += .0036 * sin(35. * point.y);
        float radius = length(point);
        point.y += slope*.022;
        radius += .005 * sin(80.*point.x + slope*12.) + .006 * cos(42.*point.y + point.x*20.);
        float width = max(fwidth(radius), .00015);
        float ridges = cos((radius + .00125*sin(point.y*180.)) * 626.);
        float contact = (.43+.57*smoothstep(-.8,.9,sin(point.x*92.+point.y*55.+slope*30.)));
        return contact*(1.-smoothstep(.036,.063,radius)) * (.28 + ridges * .50 * (1.-smoothstep(.002,.009,width)));
      }
      void main() {
        vec3 sceneLight = texture2DProj(tDiffuse, projected).rgb;
        float r = length(local);
        vec2 uv = local * .47 + .5;
        vec3 patina = texture2D(surface,uv).rgb;
        vec3 detail = texture2D(surface,uv * vec2(2.3,1.57)).rgb;
        float abrasion = smoothstep(.72, .98, r + .27*(patina.g - .61) + .07*(detail.g - .6));
        float wear = abrasion * (.1 + .9*smoothstep(.40,.92,detail.g));
        float print = finger(local-vec2(.679,.286),-.55) + finger(local-vec2(.643,.076),.21);
        float rings = sin(r*1552.+patina.r*2.) * .5 + .5;
        rings *= smoothstep(.79,1.,r) * (1.-smoothstep(.001,.004,fwidth(r)));
        vec3 tint = mix(vec3(.99,.973,.974),vec3(.69,.66,.55),wear);
        vec3 silver = sceneLight * tint * 1.065 + vec3(.006,.009,.012) * age;
        float dust = smoothstep(.67,.91,r) * (1.-smoothstep(.96,1.0,r)) * smoothstep(.67,.93,detail.r);
        float wiped = smoothstep(.54,.97,r) * smoothstep(.58,.69,patina.r);
        silver += vec3(.52,.47,.393) * (wear*.26 + rings*.08 + dust*.52 + print*(.236+.066*sin(projected.x*2.4)) + wiped*.066) * age;
        gl_FragColor = vec4(silver,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
}

function silver(parent: T.Group, y: number, yaw: number, rx: number, ry: number, age: number) {
  const contour = new T.CircleGeometry(1, 96);
  contour.scale(rx, ry, 1);
  const mesh = new Reflector(contour, { textureWidth: 896, textureHeight: 608,
    multisample: 0, clipBias: 0.001, shader: polish(age) });
  mesh.position.y = y;
  mesh.rotation.y = yaw;
  // Reflection cameras see the frames and opaque backs, never another render
  // target. This breaks infinite reflections without hiding a physical object.
  mesh.layers.set(1);
  fitAperture(mesh, rx, ry);
  parent.add(mesh);
  return { mesh, rx, ry, rim: .044 };
}

function backing(b: Bench, g: Glass, s: Surfaces, height: number) {
  const { rx, ry } = g;
  const k = ry / rx;
  b.oval(s.pewter, 0, height, -.046, rx + .04, ry + .04, .038, 0, 48);
  b.oval(s.enamel, 0, height, -.064, rx, ry, .039, 0, 48);
  for (const side of both) {
    const depth = side === 1 ? 0 : -.065;
    b.ring(s.brass, 0, height, depth, rx + .041, ry + .041 * k, .037, false, tau, 0, 96);
    b.ring(s.nickel, 0, height, depth + .009 * side, rx + .007, ry + .007 * k, .013, false, tau, 0, 96);
    b.ring(s.edge, 0, height, depth + .015 * side, rx + .072, ry + .072 * k, .009, false, tau, 0, 96);
  }
  chase(b, s, rx, ry, height);
  for (let j = 0; j < 24; j++) {
    const a = j * tau / 24;
    b.rod(s.brass, [0, height, -.112],
      [Math.sin(a) * rx * .9, height + Math.cos(a) * ry * .9, -.088], j % 2 ? .005 : .009);
  }
  b.oval(s.brass, 0, height, -.117, rx * .17, rx * .17, .04, 0, 24);
  b.ring(s.edge, 0, height, -.13, rx * .21, rx * .21, .009);
}

function makeCheval(root: T.Group, x: number, s: Surfaces) {
  const group = new T.Group();
  group.name = "The sea glass · ballroom cheval";
  group.position.set(x, 0, MIRROR_Z);
  group.rotation.y = .54;
  root.add(group);
  const g = silver(group, 1.62, 0, .795, 1.096, .55);
  const b = new Bench();
  backing(b, g, s, 1.62);
  for (const i of both) {
    const u = i * .943;
    b.lathe(s.wood, u, 0, 0, [[.1, .07], [.105, .13], [.075, .19], [.063, .55],
      [.073, .59], [.066, .64], [.04, .71], [.042, 1.52], [.068, 1.57], [.045, 1.7], [.019, 2.01]]);
    for (const y of [.16, .54, .65, 1.54, 1.67]) b.cylinder(s.edge, u, y, 0, .076, .028, .078);
    b.rod(s.brass, [u + i * .1, 1.62, 0], [u - i * .14, 1.62, 0], .046, .031);
    b.oval(s.edge, u + i * .11, 1.62, 0, .046, .06, .06);
    // The fluted opaline lamps sit in vented fittings on the cheek posts.
    b.lathe(s.pewter, u, 0, 0, [[.034, 1.825], [.042, 1.842], [.026, 1.883], [.065, 1.921], [.06, 1.93]]);
    b.lathe(s.light, u, 0, 0, [[.052, 1.921], [.057, 1.957], [.053, 2.055], [.036, 2.098], [.014, 2.106]]);
    b.lathe(s.brass, u, 0, 0, [[.043, 2.091], [.044, 2.098], [.016, 2.116], [.008, 2.143]]);
    for (const y of [1.917, 1.936, 2.068]) b.cylinder(s.edge, u, y, 0, y > 2 ? .053 : .063, .006);
    for (let n = 0; n < 8; n++) {
      const dx = Math.cos(n * tau / 8), dz = Math.sin(n * tau / 8);
      b.bend(s.brass, [[u + dx * .06, 1.924, dz * .06], [u + dx * .059, 2.012, dz * .059],
        [u + dx * .05, 2.071, dz * .05], [u + dx * .031, 2.105, dz * .031]], .0032, 8, 5);
    }
    for (const j of both) {
      b.bend(s.brass, [[u, .33, 0], [u, .18, .17 * j], [u + i * .05, .13, .37 * j],
        [u + i * .08, .055, .42 * j]], .043);
      b.oval(s.wood, u + i * .08, .043, .42 * j, .066, .043, .078);
      b.bend(s.edge, [[u, 1.41, .036 * j], [.85 * i, 1.04, .038 * j],
        [.61 * i, .61, .038 * j], [0, .3, .044 * j]], .012, 24);
    }
  }
  b.rod(s.wood, [-.96, .337, 0], [.96, .337, 0], .048);
  for (const y of [.292, .381]) b.rod(s.brass, [-.96, y, 0], [.96, y, 0], .011);
  for (let j = -7; j <= 7; j++) {
    const a = j * .136;
    const r = .41 - (Math.abs(j) % 2) * .09;
    b.rod(j % 2 ? s.brass : s.edge, [0, 2.73, 0],
      [Math.sin(a) * r, 2.73 + Math.cos(a) * r, -.013], .016, .033);
  }
  b.ring(s.brass, 0, 2.743, .023, .091, .121, .021);
  b.oval(s.enamel, 0, 2.743, .038, .081, .112, .043);
  b.finish(group, "Cheval · oyster crown");
  return g;
}

function makeCart(root: T.Group, s: Surfaces, panel: T.Texture) {
  const group = new T.Group();
  group.name = "Hôtel Pelagos · folding silver tray";
  group.position.z = 1.06;
  root.add(group);
  const deck = new T.Group();
  group.add(deck);
  deck.name = "Spring tray · loaded chassis";
  const settle = suspension();
  const g = silver(deck, 1.405, -.568, .659, .512, 1.05);
  const b = new Bench();
  b.place(0, 0, 0, g.mesh.rotation.y, () => {
    backing(b, g, s, 1.405);
    for (const i of both) {
      b.rod(s.brass, [i * .34, .84, -.034], [i * .4, 1.02, -.047], .031, .023);
      b.ring(s.nickel, i * .363, .922, 0, .051, .077, .013);
    }
    b.bend(s.nickel, [[-.16, 1.966, 0], [-.105, 2.028, 0], [0, 2.041, 0],
      [.105, 2.028, 0], [.16, 1.966, 0]], .014, 29, 12);
  });
  const print = new T.MeshStandardMaterial({ name: "Hand inlaid nacre", map: panel,
    vertexColors: true, roughness: .45, metalness: .7, bumpMap: panel, bumpScale: .006,
    roughnessMap: s.grain, displacementMap: panel, displacementScale: .016 });
  const lacquer = varnish(s.wood);
  for (const h of [.236, .798]) {
    b.box(h > .5 ? lacquer : s.wood, 0, h, 0, 1.48, .071, .773);
    for (const j of both) {
      b.rod(s.edge, [-.77, h + j * .036, .388], [.77, h + j * .036, .388], .011);
      b.rod(s.brass, [-.77, h + j * .036, -.388], [.77, h + j * .036, -.388], .012);
      b.rod(s.brass, [.742 * j, h, -.38], [.742 * j, h, .38], .044);
    }
  }
  // Fine stringing set into the lacquer, interrupted by the corner studs.
  for (const side of both) {
    for (const step of [0, .011]) {
      const r = .048 + step;
      b.rod(s.pewter, [-.68, .834, side * (.386 - r)], [.68, .834, side * (.386 - r)], .002);
      b.rod(s.edge, [-.68, .834, side * (.383 - r)], [.68, .834, side * (.383 - r)], .0012);
      b.rod(s.brass, [side * (.74 - r), .834, -.33], [side * (.74 - r), .834, .33], .002);
    }
    for (const end of both) {
      b.ring(s.edge, side * .702, .834, end * .323, .056, .056, .003, true);
      b.ring(s.pewter, side * .702, .834, end * .323, .061, .061, .002, true);
    }
  }
  b.box(s.enamel, 0, .52, 0, 1.387, .494, .697);
  const wheels: ReturnType<typeof castor>[] = [];
  for (const i of both) {
    b.place(0, 0, i * .354, i === 1 ? 0 : pi, () => {
      b.surface([print, 0xffffff], 131, 45, (u, v) => [(u - .5) * 1.338, .52 + (v - .5) * .446, 0]);
      for (const j of both) {
        b.rod(s.brass, [.67 * j, .29, 0], [.67 * j, .75, 0], .012);
        b.rod(s.brass, [-.68, .52 + j * .23, 0], [.68, .52 + j * .23, 0], .012);
      }
    });
    b.bend(s.nickel, [[.719 * i, .713, -.29], [.84 * i, .858, -.33],
      [.867 * i, .898, 0], [.84 * i, .858, .33], [.719 * i, .713, .29]], .024, 46, 15);
    for (const j of both) {
      const u = i * .702, v = j * .323;
      b.lathe(s.brass, u, 0, v, [[.024, .19], [.032, .198], [.037, .24], [.026, .39],
        [.023, .65], [.036, .774], [.025, .84], [.019, .9]]);
      b.oval(s.nickel, u, .904, v, .046, .047, .046);
      wheels.push(castor(group, s, u, v));
    }
  }
  // The rubbed line along the tray carries hundreds of short independent cuts.
  const dice = sequence(524);
  for (let j = 0; j < 117; j++) {
    const x = dice() * 1.39 - .698, y = .773 + dice() * .048;
    b.rod(s.pewter, [x, y, .387], [x + .017 * dice(), y + .012, .388], .0013, .0003, 3);
  }
  // Stepped wood rails, gilt threading and fluted fasteners stand proud of
  // the lacquered panels. Their legs meet both planes of the wooden deck.
  for (const sign of both) {
    const z = .363 * sign;
    for (const side of both) {
      const y = .52 + side * .236;
      b.rod(s.edge, [-.68, y, z], [.68, y, z], .009);
      b.rod(s.pewter, [-.68, y + .012 * side, z], [.68, y + .012 * side, z], .006);
      b.cylinder(s.brass, .702 * side, .847, .323 * sign, .038, .04, .034);
      for (let i = 0; i < 8; i++) {
        const a = i * pi / 4;
        b.rod(s.edge, [.702 * side + .04 * Math.cos(a), .881, .323 * sign + .04 * Math.sin(a)],
          [.702 * side + .031 * Math.cos(a), .937, .323 * sign + .031 * Math.sin(a)], .002, .003, 4);
      }
      for (let i = -9; i <= 9; i++) {
        b.oval(s.brass, .073 * i, y, z + .008 * sign, .005, .005, .006, 0, 6);
      }
    }
  }
  b.place(0, 0, 0, g.mesh.rotation.y, () => {
    for (const sign of both) {
      const x = .358 * sign;
      b.bend(s.nickel, [[x - sign * .12, .887, .014], [x - sign * .041, .852, .041],
        [x + sign * .02, .86, .048], [x + sign * .06, .993, .032]], .019, 15, 9);
      b.cylinder(s.pewter, x, .841, .02, .055, .017, .047, 24);
      b.cylinder(s.brass, x, .851, .02, .05, .006, .038, 24);
    }
  });
  b.finish(deck, "Marquetry and silver");
  return { g, group, wheels, deck, settle };
}

function shadow() {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 128;
  const pen = surface.getContext("2d")!;
  const shade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, "rgba(0,0,0,.96)");
  shade.addColorStop(.58, "rgba(0,0,0,.77)");
  shade.addColorStop(1, "rgba(0,0,0,0)");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, 128, 128);
  const material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(surface), transparent: true, depthWrite: false });
  return { material, add(parent: T.Object3D, x: number, z: number, w: number, h: number, y = .008) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = -pi / 2;
    parent.add(mesh);
  } };
}

export function createSilver(scene: T.Scene, camera: T.PerspectiveCamera, x: number, panel: T.Texture, atlas: T.Texture) {
  const root = new T.Group();
  scene.add(root);
  const finish = materials(atlas);
  const service = serviceEntrance(root, finish);
  const cheval = makeCheval(root, x, finish);
  const cart = makeCart(root, finish, panel);
  const shade = shadow();
  shade.add(cart.group, 0, 0, 1.84, 1.04);
  const bounce = new T.PointLight(0xffc98c, .24, 1.35, 1.65);
  bounce.position.set(0, .22, .54);
  cart.deck.add(bounce);
  for (const wheel of cart.wheels) {
    shade.add(wheel.pivot, -wheel.trail, 0, .294, .148);
  }
  shade.add(cheval.mesh.parent!, 0, 0, 2.26, .68);
  for (const i of both) {
    for (const j of both) {
      shade.add(cheval.mesh.parent!, i * 1.015, j * .42, .43, .31);
      shade.add(cart.deck, i * .702, j * .323, .133, .105, .835);
    }
    shade.add(cart.deck, i * .298, i * .216, .31, .161, .835);
  }
  shade.add(cart.deck, 0, 0, .91, .33, .835);
  shade.add(root, FLOWERS.x, FLOWERS.z, .98, .79);
  camera.layers.enable(1);
  const glasses = [cart.g, cheval];
  for (const { mesh } of glasses) {
    (mesh.material as T.ShaderMaterial).uniforms.surface.value = finish.grain;
  }
  const life = makeKeepsakes(root, FLOWERS, KEY, finish, shade.material);
  return {
    tray: cart.g, cheval, doors: service.edges,
    update(t: number, taken: boolean, witnessZ: number, playerX: number, playerZ: number) {
      const { x, z, yaw } = serviceRoute(t);
      cart.group.position.set(x, 0, z);
      cart.group.rotation.y = yaw;
      service.update(t, witnessZ, playerX, playerZ);
      cart.settle(cart.deck, t);
      for (const wheel of cart.wheels) wheel.update(t);
      life(t, taken);
    },
    resize(width: number, height: number, low: boolean) {
      const extent = Math.min(width, height);
      const plate = Math.min(low ? 512 : 1056, Math.max(432, Math.round(extent * 1.38)));
      cart.g.mesh.getRenderTarget().setSize(plate, plate);
      cheval.mesh.getRenderTarget().setSize(Math.round(plate * .62), Math.round(plate * .91));
    },
    dispose() {
      scene.remove(root);
      camera.layers.disable(1);
      for (const { mesh } of glasses) mesh.dispose();
      root.traverse(item => {
        if (!(item instanceof T.Mesh)) return;
        item.geometry.dispose();
        if (item.material instanceof T.Material) item.material.dispose();
      });
      shade.material.map!.dispose();
      finish.dispose();
      panel.dispose();
    },
  };
}
