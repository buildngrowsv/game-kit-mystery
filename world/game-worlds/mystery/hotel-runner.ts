import { Bench, pi, sequence, tau } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

/** The quartet's carpet. A border of repeating eight-petal carnations is
 * knotted around a field of offset rosettes. Old pile fades along the seats. */
export function bandCarpet(b: Bench, f: Finishes) {
  const weave = f.map(768, 768, (c, w, h) => {
    const random = sequence(1914);
    const cream = "#c7a275", petrol = "#2d4044", wine = "#5e1724", rust = "#983731";
    c.fillStyle = wine;
    c.fillRect(0, 0, w, h);
    function rosette(x: number, y: number, r: number, a: string, d: string) {
      c.save();
      c.translate(x, y);
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-r * .24, -r * .59);
        c.lineTo(0, -r);
        c.lineTo(r * .238, -r * .57);
        c.closePath();
        c.fillStyle = i % 2 ? a : d;
        c.fill();
        c.rotate(pi / 4);
      }
      c.beginPath();
      c.arc(0, 0, .19 * r, 0, tau);
      c.fillStyle = "#e1c19b";
      c.fill();
      c.restore();
    }
    for (let y = 0; y < 15; y++) for (let x = 0; x < 9; x++) {
      rosette(83 + 77 * x + (y % 2 ? 39 : 0), 99 + 41 * y, y % 2 ? 24 : 29,
        y % 2 ? cream : rust, y % 2 ? petrol : "#bf843d");
    }
    for (const [r, colour] of [[8, cream], [12, petrol], [20, "#925443"], [65, petrol], [71, cream], [76, rust]] as const) {
      c.strokeStyle = colour;
      c.lineWidth = r === 20 ? 5 : 4;
      c.strokeRect(r, r, w - 2 * r, h - 2 * r);
    }
    c.lineWidth = 38;
    c.strokeStyle = petrol;
    c.strokeRect(43, 43, w - 86, h - 86);
    for (let i = 0; i < 21; i++) {
      const offset = 42 + i * (w - 84) / 20;
      for (const edge of [42, w - 42]) {
        rosette(edge, offset, 17.5, rust, cream);
        rosette(offset, edge, 17.5, cream, rust);
      }
    }
    for (const [r, colour] of [[152, petrol], [143, cream], [135, rust], [108, petrol], [90, wine]] as const) {
      c.fillStyle = colour;
      c.beginPath();
      for (let i = 0; i < 32; i++) {
        const a = i * tau / 32;
        const extent = r * (i % 2 ? .78 : 1);
        c.lineTo(w / 2 + extent * Math.cos(a), h / 2 + extent * Math.sin(a));
      }
      c.closePath();
      c.fill();
    }
    rosette(w / 2, h / 2, 69, cream, "#ce7550");
    for (let i = 0; i < 8000; i++) {
      c.fillStyle = i % 2 ? "#0b1b2a48" : "#e3cd8d49";
      c.fillRect(random() * w, random() * h, random() * 5, random() * 2);
    }
    for (let y = 0; y < h; y += 3) {
      c.fillStyle = "#1c050b2c";
      c.fillRect(0, y, w, 1);
    }
  });
  b.panel(f.rug(weave), -5.169, .003, -3.159, 3.37, 3.18, -pi / 2);
  for (let i = 0; i < 76; i++) {
    b.box(f.cloth(i % 2 ? 0xb47950 : 0xd1b584), -3.45, .003, -4.717 + i * .0414, .082, .005, .017);
  }
}
