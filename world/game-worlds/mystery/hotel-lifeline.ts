import { Bench, pi, tau, both, type XYZ } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

// The witness has knotted the same scarlet silk as on the key around a
// cork lifebelt. Everything rides on the port leaf as the sea door opens.
export function lifeline(b: Bench, f: Finishes) {
  const brass = f.metal(0xca8a44), rope = f.paint(0xcdaf80);
  const paint = f.paint(0xb12723), seam = f.paint(0x87201b);
  const silk = f.paint(0xc8213c), border = f.paint(0x701126);
  b.place(-.022, 1.232, .174, 0, () => {
    const point = (a: number, r: number, z = 0): XYZ => [r*Math.cos(a), r*Math.sin(a), z];
    b.ring(seam, 0, 0, -.012, .154, .154, .047, false, tau, 0, 56);
    b.ring(paint, 0, 0, 0, .154, .154, .044, false, tau, 0, 56);
    b.ring(brass, 0, .231, -.04, .022, .017, .006, false, tau, 0, 24);
    b.rod(brass, [0, .231, -.09], [0, .231, -.047], .012);
    for (const sign of both) b.rod(rope, [0, .231, -.041], [sign*.101, .126, -.015], .007);
    for (let i = 0; i < 4; i++) {
      const theta = i * pi / 2 + .62;
      b.ring(f.paint(0xf6ebd3), 0, 0, 0, .154, .154, .047, false, .516, theta-.258, 12);
      for (const side of both) {
        const a = theta + side*.209;
        b.ring(rope, 0, 0, 0, .154, .154, .048, false, .027, a, 3);
      }
      const h = theta + pi / 4;
      b.bend(rope, [point(theta,.191), point(theta+.29,.208),point(h,.262,.009),point(h+.49,.214),point(theta+pi/2,.191)], .0056, 24);
      for (let j=-2; j<=2; j++) b.bend(rope, [point(theta+.036*j,.19,-.025),point(theta+.036*j,.21,0),point(theta+.036*j,.19,.025)], .0036, 6);
    }
    // Silk ties to a tow line, folds over and trails around the handle.
    b.bend(silk, [[.075,.153,.023],[.179,.134,.079],[.315,.134,.036],[.395,.133,.025],[.35,.111,.059]],.011,24);
    b.oval(silk, .352,.117,.057,.023,.017,.016,-.7);
    for (const side of both) {
      const at = (u:number,v:number):XYZ => {
        const t = v * (.196+side*.021-.013*Math.abs(u-.5));
        const x = .352 + (u-.5)*(.019+.008*v) + side * (.021*v + .007*Math.sin(26*t));
        return [x,.119-t,.069+.017*Math.sin(34*t+.5*side)+.009*(u-.5)*Math.cos(28*t)];
      };
      b.surface(silk,6,26,(u,v)=>at(u,1-v));
      for(const edge of [0,1]) b.bend(border,Array.from({length:14},(_,j)=>at(edge,j/13)),.001,16);
    }
  });
}
