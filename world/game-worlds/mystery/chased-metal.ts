import * as T from "three";
import { Bench, both, pi, tau, type Finish, type XYZ } from "./hotel-atelier";
import { wearMap } from "./hotel-polish";

// A UV-aligned relief for both the drooping myrtle and serrated outer leaves.
// The main rib and staggered veins are lighter and less waxy than the blade.
// All three channels contribute to both colour and microrelief.
function myrtle() {
  const w = 128, h = 192, pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = 4 * (y * w + x);
      const u = (x + .5) / w * 2 - 1, v = (y + .5) / h;
      const side = Math.abs(u);
      const phase = 7.61 * v - side * (1.2 - .37 * v) + .12 * Math.sin(5.2 * u + v * 16) + .22 * Math.sign(u);
      const primary = Math.exp(-side * side * 521) * (1 - .49 * v);
      const lateral = Math.exp(-39 * Math.sin(phase * pi) ** 2) * (1 - .61 * side);
      const cells = Math.sin(phase * 16) * Math.sin(u * 51 + phase * 7);
      const vein = primary * .61 + lateral * .48 + .072 * cells;
      const scar = .087 * Math.cos(y * .94 + x * .5) * Math.sin(y * .13 - x * .35);
      const tone = .41 + .22 * side + .11 * v + .086 * Math.cos(phase * tau) + scar;
      pixels[p] = Math.min(255, 212 * tone + 139 * vein);
      pixels[p + 1] = Math.min(255, 246 * tone + 128 * vein);
      pixels[p + 2] = Math.min(255, 148 * tone + 119 * vein);
      pixels[p + 3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, w, h);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

// One atlas, one underlying GPU image. Gutter insets avoid colour leakage
// between the four independently UV-mapped finishes on the cart and flowers.
export function materials(atlas: T.Texture) {
  function swatch(x: number, y: number) {
    const tile = atlas.clone();
    tile.repeat.set(.472, .472);
    tile.offset.set(x / 2 + .014, y / 2 + .014);
    tile.needsUpdate = true;
    return tile;
  }
  const petal = swatch(0, 1), marble = swatch(1, 1), wood = swatch(0, 0), plate = swatch(1, 0);
  const grain = wearMap(), craze = grain.clone();
  craze.repeat.set(4.64, 2.65);
  craze.needsUpdate = true;
  const brushed = new T.MeshStandardMaterial({
    name: "Oxidised ormolu", map: plate, vertexColors: true, roughness: .48,
    roughnessMap: grain, metalness: .86, metalnessMap: grain, side: T.DoubleSide,
    bumpMap: grain, bumpScale: .0045, envMapIntensity: 1.45,
  });
  const silver = new T.MeshStandardMaterial({
    name: "Repoussé silver", vertexColors: true, roughness: .44, roughnessMap: grain,
    metalness: .89, metalnessMap: grain, bumpMap: grain, bumpScale: .0034, side: T.DoubleSide, envMapIntensity: 1.51,
  });
  const lacquer = new T.MeshPhysicalMaterial({
    name: "Hand rubbed shellac", vertexColors: true, roughness: .49,
    map: wood, roughnessMap: craze, clearcoat: .29, clearcoatRoughness: .37,
    clearcoatRoughnessMap: grain, metalness: .14, bumpMap: craze, bumpScale: .0028,
    emissive: 0x67120d, emissiveMap: wood, emissiveIntensity: .83,
  });
  const malachite = new T.MeshPhysicalMaterial({
    name: "Polished malachite", vertexColors: true, map: marble, roughness: .36,
    roughnessMap: grain, bumpMap: marble, bumpScale: .004, metalness: .15,
    clearcoat: .79, clearcoatRoughness: .17, side: T.DoubleSide,
  });
  const buds = new T.MeshPhysicalMaterial({ name: "Velvet rose", map: petal, vertexColors: true,
    roughness: .53, sheen: .51, sheenRoughness: .48, sheenColor: 0xe14a58, emissive: 0x3a0309, emissiveIntensity: .425, side: T.DoubleSide, bumpMap: petal, bumpScale: .0006 });
  const veins = myrtle();
  const leaves = new T.MeshStandardMaterial({
    name: "Wet myrtle", map: veins, vertexColors: true, roughness: .72, roughnessMap: veins,
    bumpMap: veins, bumpScale: .00136, side: T.DoubleSide,
  });
  const dark = new T.MeshStandardMaterial({ name: "Ebony", vertexColors: true, roughness: .37 });
  const lamp = new T.MeshStandardMaterial({ name: "Amber opaline", vertexColors: true,
    emissive: 0xf6ae56, emissiveIntensity: .68, emissiveMap: grain, roughness: .43, map: plate });
  const tone = (material: T.Material, colour: number): Finish => [material, colour];
  return { brass: tone(brushed, 0xffdaaa), edge: tone(silver, 0xffd7a2), pewter: tone(brushed, 0x84766e),
    nickel: tone(silver, 0xfffaf4), black: tone(dark, 0x121013), wood: tone(lacquer, 0xfff6de),
    enamel: tone(malachite, 0xcfeae6), light: tone(lamp, 0xffe5a9), buds, leaves, grain,
    dispose() {
      for (const tile of [atlas, petal, marble, wood, plate, grain, craze, veins]) tile.dispose();
    } };
}
export type Surfaces = ReturnType<typeof materials>;

// Raised acanthus over a recessed dark channel. The ridges are modelled,
// carrying glints from the hall as the observer walks around the tray.
export function chase(b: Bench, s: Surfaces, rx: number, ry: number, h: number) {
  const k = ry / rx;
  const trim = (a: number, dr: number, z: number): XYZ =>
    [Math.sin(a) * (rx + dr), h + Math.cos(a) * (ry + dr * k), z];
  b.ring(s.pewter, 0, h, .008, rx + .042, ry + .042 * k, .032, false, tau, 0, 112);
  for (const [offset, depth] of [[.004, .022], [.017, .03], [.071, .028], [.084, .014]]) {
    b.ring(offset < .02 ? s.edge : s.nickel, 0, h, depth, rx + offset, ry + offset * k,
      .007, false, tau, 0, 112);
  }
  // The flutes rise from one continuous casting.
  b.surface([s.nickel[0], 0x72543c], 288, 9, (u, v) => {
    const dome = Math.sin(pi*v);
    const ridge = .002 * Math.cos(tau * 72 * u + v * 3) + .001 * Math.sin(tau * 151*u);
    return trim(u * tau, .008 + .071 * v, .021 + dome * (.018 + ridge));
  });
  for (let n = 0; n < 4; n++) {
    const axis = n * pi / 2;
    // Four scallop shells with a central pearl and radiating silver flutes.
    for (let r = -5; r <= 5; r++) {
      b.surface(r % 2 === 0 ? s.edge : s.brass, 5, 4, (u, v) => {
        const a = axis + (r + u - .5) * (.002 + .013 * v);
        const d = -.008 + v * (.088 - .00156 * r * r);
        return trim(a, d, .038 + Math.sin(u * pi) * .008 * v + .024 * Math.sin(v * pi));
      });
    }
    b.oval(s.edge, ...trim(axis, .006, .056), .021, .021, .02);
    for (const side of both) {
      for (let i = 0; i < 6; i++) {
        const start = axis + side * (.078 + i * .115);
        const span = .109;
        const leaf: Finish = [s.nickel[0], [0xbaa991, 0x92836d, 0x887865, 0x867e74, 0xafa799][(n * 2 + i) % 5]];
        b.surface(leaf, 6, 9, (u, v) => {
          const width = Math.sin(v * pi);
          const d = .045 + (.023 * Math.cos(pi * v) + (u - .5) * .041 * width) * (i % 2 === 0 ? -1 : 1);
          return trim(start + side * span * (v + .105 * u * width), d,
            .038 + width * (.011 * Math.cos((u - .5) * 3) + .005 * Math.cos(u * 4 * pi)));
        });
        const bottom = trim(start + side * .004, .039, .047);
        const stem = trim(start + side * .056, .043, .055);
        const point = trim(start + side * .097, .048, .046);
        b.bend(s.pewter, [bottom, stem, point], .0023, 7, 4);
        b.oval(s.edge, ...trim(start + side * .02, .029, .047), .006, .006, .006, 0, 6);
      }
      for (let j = 0; j < 8; j++) {
        const a = axis + side * (.071 + j * .094);
        b.oval(s.brass, ...trim(a, .009, .028), .009, .009, .011, 0, 7);
      }
    }
  }
  // Fine inlaid quills cut into the outer silver beside each hinge.
  // Keep the inner field clear so no line crosses the reflected face.
  if (rx < ry) {
    const frosting: Finish = [s.nickel[0], 0xb6ada2];
    for (const sign of both) {
      const cut = (angle: number, radial: number) => trim(sign * angle, -radial, .0013);
      const stem = (u: number) => .047 + .012 * Math.cos(u * 6 + sign * .34);
      for (let j = 0; j < 16; j++) {
        const a = .113 + j * .183;
        b.bend(frosting, [cut(a, stem(a)), cut(a + .094, stem(a+.094)), cut(a+.183, stem(a+.183))],
          .0028, 7, 4);
        for (const dir of both) {
          b.surface(frosting, 4, 6, (u, v) => {
            const angle = a + v * (.116 + .022 * Math.cos(a*7)) + .046 * (dir+1);
            const belly = Math.sin(pi * v);
            return cut(angle, stem(angle) + dir * ((.029+.006*Math.sin(7*a)) * v +
              (.007 + .013 * (u-.5)) * belly));
          });
        }
      }
    }
  }
  // Recessed hub and slotted rivets on the reverse.
  for (const d of [.22, .24, .88, .92, .955]) {
    b.ring(d < .9 ? s.edge : s.brass, 0, h, -.099, rx * d, ry * d, .006, false, tau, 0, 76);
  }
  for (let n = 0; n < 12; n++) {
    const a = n * tau / 12;
    b.oval(s.brass, ...trim(a, -.07, -.103), .019, .019, .009);
    b.rod(s.black, trim(a - .016, -.065, -.112), trim(a + .016, -.075, -.112), .0025);
  }
}
