import { paint, polygon, line, oval, sheet, shade, mix, noise, tau } from "./raster.mjs";
import { metal, wood } from "./surfaces.mjs";

function egret() {
  const jade = 0x11413f, gold = 0xe3b576, pearl = 0xfff1cf;
  const lacquer = metal(jade, 0x376963);
  const panel = paint((u, v, g) => {
    const edge = Math.min(u * 3, (1 - u) * 3, v, 1 - v);
    return Math.abs(edge - .044) < .009 || Math.abs(edge - .079) < .006
      ? shade(gold, g * 22) : lacquer(u, v, g);
  }, 480, 160);
  oval(panel, gold, .5,.47,.114,.342);
  oval(panel, 0x9e3728, .5,.47,.105,.315);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = .5 + s * (.18 + i * .036);
      const h = .275 + .18 * Math.sin(i * 2.4);
      line(panel, gold, .009, [[x,.851],[x-.045*s,.62],[x-.035*s,h+.19]]);
      polygon(panel, i % 2 ? gold : pearl,
        [[x-.035*s,h+.22],[x-.052*s,h+.09],[x-.045*s,h],[x-.027*s,h+.1]]);
    }
  }
  for (const x of [.44,.48]) line(panel, gold, .015, [[x,.55],[x+.013,.74],[x+.025,.85]]);
  line(panel, pearl, .041, [[.505,.513],[.543,.405],[.534,.29],[.546,.238],[.573,.235]]);
  oval(panel, pearl, .47,.51,.069,.098);
  polygon(panel, pearl, [[.496,.452],[.431,.392],[.335,.418],[.378,.45],[.32,.51],
    [.417,.521],[.452,.563]]);
  polygon(panel, gold, [[.406,.468],[.477,.501],[.417,.499],[.363,.481]]);
  oval(panel, pearl, .57,.239,.022,.033);
  oval(panel, jade, .578,.233,.005,.015);
  polygon(panel, gold, [[.589,.23],[.641,.271],[.584,.253]]);
  for (const v of [.791,.835]) line(panel, gold, .01, [[.32,v],[.68,v]]);
  return panel;
}

function petals(u, v, g) {
  const folds = Math.cos(tau * (17 * u + .61 * noise(u, v, 8, 3)));
  return shade(mix(0xff9494, 0x9c1227, v), 9 * folds + 23 * g);
}
function malachite(u, v, g) {
  const vein = noise(u, v, 4) + .2 * noise(u, v, 11);
  return shade(mix(0x093b3c, 0x4db17c, .47 + .40 * Math.sin(vein * 56)), 15 * g);
}

export const materials = {
  egret,
  finishes: () => sheet([petals, malachite, wood(0x8b462c), metal(0xd7d6cf, 0xafa38e)]),
};
