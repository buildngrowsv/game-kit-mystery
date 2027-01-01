import * as T from "three";
import { sequence, tau } from "./hotel-atelier";

type Pen = CanvasRenderingContext2D;
type Pt = [number, number];

// Crystal faces are smaller than a vein. Their normal field is used by the
// direct and reflected lenses, so the brass shimmers in the same patches.
export function clefts() {
  const n = 256, random = sequence(18809);
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    const direction = random() - .5;
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4;
      const strength = .13 + .77 * random() ** 2;
      const nx = (random() - .5) * strength;
      const ny = ((random() - .5) * .84 + direction * .16) * strength;
      data[k] = Math.round(127.5 * (1 + nx));
      data[k+1] = Math.round(127.5 * (1 + ny));
      data[k+2] = Math.round(127.5 * (1 + Math.sqrt(1 - nx * nx - ny * ny)));
      data[k+3] = Math.round(255 * strength);
    }
  }
  const map = new T.DataTexture(data,n,n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3.25,3.85);
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

/** Bookmatched black marble. Draw all layers in the units of the mason's
 * square. The saw crosses the veins and the reflected lights share the same
 * map for how much of the polished surface is exposed between scuffs. */
export function marble(c: Pen, w: number, h: number, response = false) {
  const random = sequence(240331);
  const wisps = sequence(1185);
  const gray = (v: number) => `rgb(${v},${v},${v})`;
  function wash(x: number, y: number, dx: number, dy: number, a: number, colour: string) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(dx, dy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, colour);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  c.save();
  c.scale(w / 1400, h / 1300);
  c.fillStyle = response ? "#e7e7e7" : "#121316";
  c.fillRect(0, 0, 1400, 1300);
  for (let y = 0; y < 13; y++) for (let x = 0; x < 14; x++) {
    c.save();
    c.translate(100 * x, 100 * y);
    c.beginPath();
    c.rect(.31, .31, 99.38, 99.38);
    c.clip();
    const cloudy = random(), grade = random();
    c.fillStyle = response ? gray(98 + Math.round(60 * grade + 19 * cloudy))
      : [ "#28292f", "#272731", "#282624", "#2c272a", "#24282a" ][Math.floor(5 * cloudy)];
    c.fillRect(0,0,100,100);
    const tilt = (-.16 + .82 * random()) * (x % 2 ? 1 : -1);
    for (let n = 0; n < 19; n++) {
      const sign = random();
      wash(104 * random(), 104 * random(), random() ** 1.7 * 52 + 3, random() * 15 + 2, tilt,
        response ? (sign > .5 ? "#ffffff36" : "#2520252e")
          : sign > .72 ? "#90817233" : sign > .43 ? "#79849823" : "#08061175");
    }
    function fracture(origin: Pt, end: Pt, extent: number, steps: number) {
      const points: Pt[] = [origin];
      function segment(a: Pt, b: Pt, r: number, depth: number) {
        if (depth < 1) { points.push(b); return; }
        const middle: Pt = [(a[0] + b[0]) / 2 + r * (random() - .5),
          (a[1] + b[1]) / 2 + r * (random() - .5)];
        segment(a, middle, r * .572, depth - 1);
        segment(middle, b, r * .572, depth - 1);
      }
      segment(origin, end, extent, steps);
      return points;
    }
    const primary = random() < .33;
    const y0 = random() * 130 - 15;
    const trace = fracture([-14, y0], [114, y0 + tilt * 117], 37, 6);
    function rake(points: Pt[], size: number, highlight: string, grain: string) {
      c.beginPath();
      for (const [x,y] of points) c.lineTo(x,y);
      c.lineWidth = size;
      c.strokeStyle = response ? grain : highlight;
      c.stroke();
    }
    c.lineJoin = "round";
    rake(trace, 2.36, primary ? "#9d8c7e4c" : "#6d77862c", "#ffffff2c");
    rake(trace, .73, primary ? "#e5c9a2b8" : "#c0ada17c", "#ffffff38");
    for (let n = 0; n < 9; n++) {
      const k = Math.floor(54 * random());
      const [u,v] = trace[k];
      const twig = fracture([u,v], [u + random() * 28, v + (random() - .53) * 46], 8, 4);
      rake(twig, .47 + .83 * random(), "#98978e27", "#2923282b");
      rake(twig.slice(0,9), .48, "#f7dfb679", "#fffefa49");
      if (response) continue;
      for (let j = 0; j < 12; j++) {
        const [a,b] = twig[j];
        c.fillStyle = j % 4 ? "#a4a1a434" : "#fff6de66";
        c.fillRect(a + 6 * wisps() - 3, b + 4 * wisps() - 2, .17 + 1.11 * wisps(), .2 + .77 * wisps());
      }
    }
    c.restore();
    c.lineWidth = .38;
    c.strokeStyle = response ? "#fdfdfd90" : "#a2866c9b";
    c.strokeRect(x * 100, y * 100, 100, 100);
    c.strokeStyle = response ? "#c6c6c667" : "#090b11cd";
    c.strokeRect(x * 100 + .51, y * 100 + .51, 99, 99);
  }
  // Shoe wear stays continuous across tile joints. These local changes in
  // roughness break up the lamp images only where the stone has been used.
  for (let i = 0; i < 520; i++) {
    const x = 194 + 1020 * random(), y = random() * 1300;
    const angle = tau * random(), width = random() ** 2 * 24 + 2;
    wash(x, y, width, (random() + .17) * width, angle, response ? "#fcfcfc4d" : "#dac6b91b");
    for (let j = 0; j < 3; j++) {
      c.lineWidth = random() * .73 + .16;
      c.beginPath();
      c.arc(x, y, width * (.9 + j * .034), angle, angle + .18 + .58 * random());
      c.strokeStyle = response ? "#2423288a" : "#f3ddca29";
      c.stroke();
    }
  }
  if (!response) {
    for (let i = 0; i < 18500; i++) {
      c.fillStyle = ["#fffbdd3f","#aab8bc34","#0200089c","#2b293f51"][i % 4];
      c.fillRect(random() * 1400, random() * 1300, random() + .2, random() * 1.8 + .16);
    }
    c.translate(700,650);
    for (const inset of [24, 31, 57, 139, 149, 160]) {
      c.lineWidth = inset === 31 || inset === 149 ? 3.5 : 1.1;
      c.strokeStyle = "#a6875f";
      c.strokeRect(-700 + inset, -650 + inset, 1400 - inset * 2, 1300 - inset * 2);
    }
    for (const side of [-1,1]) for (let i = -5; i <= 5; i++) {
      const x = 100 * i;
      c.beginPath();
      c.moveTo(x, side * 505);
      c.lineTo(x + 42, side * 550);
      c.lineTo(x, side * 596);
      c.lineTo(x - 42, side * 550);
      c.closePath();
      c.fillStyle = "#56514959";
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}
