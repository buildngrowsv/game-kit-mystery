import * as T from "three";
import { wearMap } from "./hotel-polish";
import { clefts, marble } from "./hotel-stone";
import { pi, sequence, tau, type Finish } from "./hotel-atelier";

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function radial(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, colour);
  wash.addColorStop(1, "transparent");
  c.fillStyle = wash;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Contact extends almost to the foot of the joinery. A circular fade on a
// rectangular counter would put the darkest part out of sight under the top.
const footprint: Painter = (c, w, h) => {
  const mask = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = Math.max(0, Math.abs((x + 0.5) * 2 / w - 1) - 0.55);
    const dy = Math.max(0, Math.abs((y + 0.5) * 2 / h - 1) - 0.55);
    const i = (y * w + x) * 4;
    mask.data[i] = mask.data[i + 1] = mask.data[i + 2] = 255;
    mask.data[i + 3] = 243 * Math.max(0, 1 - Math.hypot(dx, dy) / 0.45) ** 1.375;
  }
  c.putImageData(mask, 0, 0);
};

const jasper: Painter = (c, w, h) => {
  const random = sequence(880);
  c.fillStyle = "#1a3934";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 640; i++) {
    radial(c, random() * w, random() * h, random() * 110, random() * 75,
      ["#a5996420", "#457b7154", "#00020738"][i % 3]);
  }
  for (let i = 0; i < 31; i++) {
    let x = (random() * 1.36 - .36) * w, y = (random() * 1.32 - .32) * h;
    const grain = i % 7 ? .68 : -.485;
    let dir = grain;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 91; j++) {
      dir += (grain - dir) * .148 + (random() - .5) * .79;
      const length = 1.2 + 9 * random();
      x += length * Math.cos(dir);
      y += length * Math.sin(dir);
      c.lineTo(x, y);
      if (random() > .95) {
        let fork = dir - .74, fx = x, fy = y;
        for (let k = 0; k < 7; k++) {
          fork += .48 * (random() - .426);
          c.lineTo(fx += 4 * Math.cos(fork), fy += 4 * Math.sin(fork));
        }
        c.moveTo(x, y);
      }
    }
    c.lineJoin = "round";
    c.strokeStyle = "#c9c3a916";
    c.lineWidth = 2.3 + 4 * random();
    c.stroke();
    c.lineWidth = random() + .47;
    c.strokeStyle = i % 5 ? "#cfa7695a" : "#ffe4b1a8";
    c.stroke();
  }
};

// The ceiling receives indirect light reflected by the lacquered wood. Paint
// that bounce and the recess shadows on the plane below the joists in metres.
const coffer: Painter = (c, w, h) => {
  const rand = sequence(183);
  c.scale(w / 14, h / 13);
  c.fillStyle = "#162326";
  c.fillRect(0, 0, 14, 13);
  for (const z of [-2.62,3.4]) {
    radial(c,7,7-z,4.53,4.11,"#cb87519c");
    radial(c,7,7-z,2.745,2.745,"#dd8c438d");
    radial(c,7,7-z,1.93,1.93,"#180e0991");
  }
  for (const x of [1,13]) radial(c,x,6.5,1.65,6.32,"#458ba85c");
  for (let j = 0; j < 1100; j++) radial(c,rand()*14,rand()*13,
    .04+rand()*.24,.05+rand()*.2,j%2 ? "#abab9812" : "#00020512");
  for (const [width,depth,pitch] of [[14,13,2.54],[13,14,2.47]]) {
    for (let i = -2; i <= 2; i++) {
      const x = width/2 + i*pitch;
      const edge = c.createLinearGradient(x-.34,0,x+.34,0);
      edge.addColorStop(0,"transparent");
      edge.addColorStop(.42,"#0a0605aa");
      edge.addColorStop(.58,"#0a0605ab");
      edge.addColorStop(1,"transparent");
      c.fillStyle = edge;
      c.fillRect(x-.34,0,.68,depth);
      c.fillStyle = "#b7815036";
      for (const sign of [-1,1]) c.fillRect(x + sign*.136,0,.016,depth);
    }
    c.translate(width,0);
    c.rotate(pi/2);
  }
};

const brocade: Painter = (c, w, h) => {
  const background = c.createLinearGradient(0, 0, 0, h);
  background.addColorStop(0, "#0b1314");
  background.addColorStop(0.5, "#1d383a");
  background.addColorStop(1, "#0b1314");
  c.fillStyle = background;
  c.fillRect(0, 0, w, h);
  for (let y = 0; y <= h + 64; y += 64) for (let x = -64; x <= w + 64; x += 128) {
    const cx = x + (y % 128 ? 64 : 0);
    for (let i = 0; i < 11; i++) {
      const a = (i - 5) * pi / 20;
      c.beginPath();
      c.moveTo(cx, y);
      c.lineTo(cx + Math.sin(a) * 84, y - Math.cos(a) * 84);
      c.strokeStyle = i === 5 ? "#d2a564" : "#a1876493";
      c.lineWidth = i % 5 ? 1 : 2;
      c.stroke();
    }
    for (const radius of [64, 75, 84, 89]) {
      c.beginPath();
      c.arc(cx, y, radius, -3 * pi / 4, -pi / 4);
      c.strokeStyle = "#c2a063bd";
      c.stroke();
    }
  }
};

const scullery: Painter = (c, w, h) => {
  const rand = sequence(551);
  c.fillStyle = "#364041";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) {
    const x = w / 4 * (j + (i % 2 ? 0.5 : 0));
    const y = h * i / 8;
    const g = c.createLinearGradient(x, y, x, y + h / 8);
    g.addColorStop(0, "#fff9d7");
    g.addColorStop(0.08, ["#b4a695","#cfbdaa","#9faaa0","#a4a59e"][Math.floor(rand()*4)]);
    g.addColorStop(0.84, rand() > 0.5 ? "#8e9385" : "#b7b0a7");
    g.addColorStop(1, "#625f5a");
    c.fillStyle = g;
    c.fillRect(x + 1, y + 1, w / 4 - 2, h / 8 - 2);
    c.fillStyle = "#0000001a";
    for (let k = 0; k < 110; k++) c.fillRect(x + rand() * w / 4, y + rand() * h / 8, 1, 1);
    const chip = x + 5 + rand() * (w/4-18);
    radial(c,chip,y+1,14,13,"#653f2d49");
    radial(c,chip,y+5,3,32,"#5e321f24");
    if (rand() < .36) {
      c.beginPath();
      c.moveTo(chip,y);
      for (let k = 1; k < 6; k++) c.lineTo(chip+rand()*7+k,y+k*4);
      c.lineWidth = .64;
      c.strokeStyle = "#39281886";
      c.stroke();
    }
  }
};

// The passage of cookware leaves directional scuffs and broken water rings
// on the zinc. Keep the material a neutral colour to receive warm task light.
const zinc: Painter = (c, w, h) => {
  const rand = sequence(882);
  c.fillStyle = "#e3e5e3";
  c.fillRect(0,0,w,h);
  for (let i = 0; i < 3500; i++) {
    c.fillStyle = i % 2 ? "#68524122" : "#c6cece60";
    c.fillRect(w * rand(),h * rand(),1 + w * rand() ** 2 * .59,1.35 * rand());
  }
  for (let j = 0; j < 97; j++) {
    const x = rand()*w, y = rand()*h;
    radial(c,x,y,rand()*65,rand()*18,j % 2 ? "#714f3324" : "#fffcee33");
    c.beginPath();
    const angle = tau*rand();
    c.lineWidth = .25 + rand();
    c.strokeStyle = j % 2 ? "#211d1738" : "#ffffffb9";
    if (j % 6) {
      const l = rand() * 53;
      c.moveTo(x,y);
      c.lineTo(x+l*Math.cos(angle),y+l*Math.sin(angle));
    } else {
      c.arc(x,y,7+25*rand(),angle,angle+.745+rand()*4.018);
    }
    c.stroke();
  }
};

const tideMark: Painter = (c, w, h) => {
  const rand = sequence(4701);
  c.scale(w / 128, h / 256);
  c.fillStyle = "#cfedebc0";
  c.beginPath();
  c.moveTo(19, 61);
  c.bezierCurveTo(26, -2, 100, -4, 108, 59);
  c.bezierCurveTo(116, 114, 91, 145, 68, 144);
  c.bezierCurveTo(30, 143, 13, 120, 19, 61);
  c.fill();
  c.beginPath();
  c.moveTo(32, 181);
  c.lineTo(96, 181);
  c.bezierCurveTo(117, 256, 11, 256, 32, 181);
  c.fill();
  c.globalCompositeOperation = "destination-out";
  c.strokeStyle = "#00000095";
  c.lineWidth = 3;
  for (let i = 0; i < 17; i++) {
    c.beginPath();
    c.moveTo(20, 32 + i * 12);
    c.lineTo(64, 21 + i * 12);
    c.lineTo(108, 32 + i * 12);
    c.stroke();
  }
  for (let i = 0; i < 130; i++) c.fillRect(rand() * 120, rand() * 249, 1 + 9 * rand(), 2 + 6 * rand());
  c.globalCompositeOperation = "source-over";
  for (let i = 0; i < 65; i++) {
    c.beginPath();
    c.arc(rand() * 128, rand() * 256, 0.4 + rand() * 2.3, 0, tau);
    c.fill();
  }
};

// Broad warm bounce from the gallery and cold vertical mullions are visible
// even on small turned brass fittings. The evidence mirrors use their own views.
const ambient: Painter = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [n, colour] of [[0, "#2e211b"], [0.34, "#412e23"], [0.57, "#0e1d29"], [1, "#151720"]] as const)
    g.addColorStop(n, colour);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = i * w / 16;
    c.fillStyle = i % 2 ? "#7399b3" : "#c79967";
    c.fillRect(x + 4, h / 3, 11, h * 0.26);
    c.fillStyle = "#192e34";
    c.fillRect(x + 7, h / 3, 1, h * 0.26);
    c.fillStyle = "#fff7d4";
    c.fillRect(x + 19, h * 0.46, 3, 13);
    c.fillStyle = i % 2 ? "#b1cede" : "#ffda99";
    c.fillRect(x + 12, h * .354, 1.75, h * .221);
    c.fillRect(x + 4, h * .353, 13, 2);
    c.fillStyle = "#181819";
    c.fillRect(x + 4, h * .441, 11, 2);
  }
  for (const x of [0.2, 0.7]) {
    radial(c, w * x, h * 0.24, 86, 50, "#ffc057");
    c.fillStyle = "#fffde6";
    for (let i = -8; i <= 8; i++) {
      c.fillStyle = i % 2 ? "#fff9de" : "#dda261";
      c.fillRect(w * x + i * 3, h * .195, 2.25, 24 - Math.abs(i));
    }
  }
};

export function createFinishes() {
  const maps: T.Texture[] = [];
  const mats: T.Material[] = [];
  function map(w: number, h: number, paint: Painter) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d")!;
    paint(c, w, h);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    maps.push(t);
    return t;
  }
  const relief = wearMap();
  maps.push(relief);
  const marbleRelief = relief.clone();
  marbleRelief.repeat.set(8.11, 7.72);
  maps.push(marbleRelief);
  const stone = map(896, 832, (c, w, h) => marble(c, w, h, true));
  stone.colorSpace = T.NoColorSpace;
  const crystal = clefts();
  maps.push(crystal);
  const slabs = map(2048, 1902, marble);
  stone.anisotropy = slabs.anisotropy = 8;
  const environment = map(512, 256, ambient);
  environment.mapping = T.EquirectangularReflectionMapping;
  const scratches = map(256, 256, (c, w, h) => {
    const random = sequence(6624);
    c.fillStyle = "#e6dfd9";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = i % 2 ? "#6a51452a" : "#ffffff99";
      c.fillRect(random() * w, random() * h, random() ** 3 * 83 + 1, random() * 1.3);
    }
  });
  const halo = map(128, 128, c => radial(c, 64, 64, 64, 64, "#ffffff"));
  const rectangular = map(128, 128, footprint);
  halo.wrapS = halo.wrapT = T.ClampToEdgeWrapping;
  const fabric = map(128, 128, c => {
    c.fillStyle = "#f1dfce";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 3) {
      c.fillStyle = "#6c492222";
      c.fillRect(0, i, 128, 1);
      c.fillRect(i, 0, 1, 128);
    }
  });
  const linen = fabric.clone();
  linen.repeat.set(4, 2);
  maps.push(linen);
  const finish = (name: string, material: T.Material) => {
    material.name = name;
    material.vertexColors = true;
    mats.push(material);
    return (colour = 0xffffff): Finish => [material, colour];
  };
  const pbr = (name: string, roughness: number, metalness: number, texture?: T.Texture, response = relief) => {
    const m = new T.MeshStandardMaterial({ roughness, metalness, side: T.DoubleSide });
    m.map = texture ?? null;
    m.userData.hotelGrain = texture === scratches;
    m.roughnessMap = response === marbleRelief ? stone : response;
    m.metalnessMap = response;
    if (response === marbleRelief) {
      m.normalMap = crystal;
      m.normalScale.set(.201,.267);
    } else {
      m.bumpMap = response;
      m.bumpScale = metalness > .8 ? .012 : .006;
    }
    m.aoMap = response;
    m.aoMapIntensity = .26;
    if (metalness > .8) {
      m.envMap = environment;
      m.envMapIntensity = 1.67;
    }
    return finish(name, m);
  };
  const radiance = new T.MeshBasicMaterial({ transparent: true, map: halo, opacity: 0.43,
    blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const glint = new T.MeshBasicMaterial({ toneMapped: false, fog: false, side: T.DoubleSide });
  const diffuser = map(256,96,(c,w,h) => {
    const g = c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,"#945025");
    g.addColorStop(.21,"#ffca78");
    g.addColorStop(.61,"#ffdf9f");
    g.addColorStop(.84,"#fff4d5");
    g.addColorStop(1,"#ddb57a");
    c.fillStyle = g;
    c.fillRect(0,0,w,h);
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = "#51382541";
      c.fillRect(x,0,1.12,h);
      c.fillStyle = "#ffe9a949";
      c.fillRect(x+1,0,1.44,h);
    }
  });
  const opal = new T.MeshStandardMaterial({ emissive: 0xfff9eb, emissiveMap: diffuser, emissiveIntensity: .93,
    map: diffuser, color: 0x875d31, roughness: .472, side: T.DoubleSide });
  const prism = new T.MeshStandardMaterial({ roughness: .119, metalness: .852, transparent: true,
    opacity: .588, envMap: environment, envMapIntensity: 2.08, side: T.DoubleSide, depthWrite: false, flatShading: true });
  prism.forceSinglePass = true;
  const glass = new T.MeshStandardMaterial({ roughness: 0.1, metalness: 0.59,
    opacity: 0.35, transparent: true, depthWrite: false, envMapIntensity: 2.2, side: T.DoubleSide });
  glass.forceSinglePass = radiance.forceSinglePass = true;
  return {
    metal: pbr("Chased fittings", 0.414, 0.945, scratches),
    paint: pbr("Enamel", 0.726, 0.105, scratches),
    cloth: pbr("Velour", 1, 0, fabric),
    linen: pbr("Pressed linen", .931, 0, linen),
    rug: (pattern: T.Texture) => pbr("Knotted wool", 1, 0, pattern)(),
    damask: pbr("Shell damask", 0.73, 0.16, map(512, 512, brocade)),
    ceiling: pbr("Lacquer coffers", .849, .151, map(896,832,coffer)),
    tiles: pbr("Crackle glaze", .741, .089, map(512, 512, scullery)),
    zinc: pbr("Rolled zinc", .668, .412, map(512,512,zinc)),
    floor: pbr("Marble", .427, .142, slabs, marbleRelief),
    inlay: pbr("Inlaid brass and pearl", .472, .34),
    jasper: pbr("Veined verde", .533, .22, map(512, 512, jasper)),
    water: finish("Wet sole", new T.MeshStandardMaterial({
      map: map(128, 256, tideMark), transparent: true, opacity: 0.67, depthWrite: false,
      metalness: 0.26, roughness: 0.094, polygonOffset: true, polygonOffsetFactor: -1,
    })),
    glass: finish("Crystal", glass),
    prism: finish("Cut glass", prism),
    light: finish("Milk glass", glint),
    opal: finish("Fluted glass", opal),
    glow: finish("Light spill", radiance),
    wash: finish("Obscured spill", new T.MeshBasicMaterial({ map: halo, transparent: true,
      opacity: .418, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })),
    occlusion: finish("Joinery shadows", new T.MeshBasicMaterial({ map: rectangular, transparent: true,
      opacity: 0.76, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })),
    shadow: finish("Contact", new T.MeshBasicMaterial({ map: halo, transparent: true,
      opacity: 0.81, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })),
    environment, map, halo, relief, stone, crystal,
    dispose() {
      for (const m of mats) m.dispose();
      for (const t of maps) t.dispose();
    },
  };
}

export type Finishes = ReturnType<typeof createFinishes>;
