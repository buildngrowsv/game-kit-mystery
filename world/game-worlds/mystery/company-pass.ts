// Pastry station in the west galley. The marble top and porcelain are
// hotel fittings. All dimensions are measured from the commis' heels.
import { cos, ease, Loom, Rig, shades, sin, tau } from "./company-atelier";
import type { Point } from "./company-atelier";
import type { Reach } from "./company-orchestra";

export function pastry(g:Loom,rig:Rig) {
  const z=Math.hypot(.68,.1);
  const butter=0xffdda0, sponge=0x9b5625, sugar=0xfff5d9, fruit=0xa32c22;
  const {silk,velvet,pearl,silver,lacquer}=shades;
  g.bind(rig.base);
  for(const [height,r,colour] of [[.965,.088,sponge],[.982,.085,butter],[.995,.087,sponge],[1.011,.082,sugar]]) {
    g.dye(colour,velvet).loft([[height-.011,r-.004,r-.004,z],[height,r,r,z],[height+.005,r-.004,r-.004,z],
      [height+.006,.002,.002,z]],22,1,([x,y,Z],a)=>[x+.001*sin(a*12),y,Z,.86+.078*sin(a*9)]);
  }
  for(let j=0;j<8;j++) {
    const a=tau*j/8,x=.056*sin(a),Z=.056*cos(a)+z;
    g.dye(sugar,pearl).loft([[1.013,.021,.021,Z,x],[1.024,.022,.022,Z,x],
      [1.033,.015,.016,Z,x],[1.039,.006,.006,Z,x]],14,1,([X,Y,D],angle,t)=>{
      const p=.0026*sin(angle*6-t*3);
      return [X+p*sin(angle),Y,D+p*cos(angle),.86+p*48];
    });
    if(j%2===0)g.dye(fruit,lacquer).drop([x,1.036,Z],[.009,.012,.009],8,5);
  }
  const bag=rig.joint("piping cone",rig.base,[0,1.25,.475]);
  const shaft:Point[]=[[0,1.043,z],[-.011,1.087,.649],[-.036,1.15,.594],[-.042,1.205,.548],
    [-.062,1.251,.487],[-.088,1.309,.435],[-.102,1.335,.391]];
  g.bind(bag).dye(0xf3dfbc,velvet).tube(shaft,[.006,.016,.032,.049,.044,.021,.038],14,15);
  g.dye(0xb9c6c3,silver).tube(shaft.slice(0,2),[.005,.018],10);
  g.dye(0x672023,silk).tube([[-.087,1.304,.44],[-.091,1.312,.43]],.023,12);
  for(let i=0;i<7;i++){
    const a=i*tau/7;
    const ridge:Point[]=shaft.slice(1,6).map(([x,y,v],j)=>{
      const r=[.017,.032,.049,.044,.02][j];
      return [x+sin(a)*r,y+cos(a)*r*.71,v+cos(a)*r*.71];
    });
    g.dye(0xd5bf99,velvet).tube(ridge,[.0013,.0024,.0029,.0014],4,6);
  }
  return (time:number, reach:Reach)=>{
    const t=time*1.5, beat=t%1, point=tau*(Math.floor(t)+ease((beat-.49)/.51))/8;
    const press=1-ease((beat-.27)/.2)+ease((beat-.83)/.17);
    const x=.048*sin(point)+.007*sin(tau*beat);
    const y=.047*(1-press), d=.041*cos(point);
    bag.position.set(x,1.25+y,.475+d);
    reach(-1,[-.162+x,1.246+y,.391+d],[.103,-.032,.095],[-1,-.74,-.24],.51);
    reach(1,[.083+x,1.196+y,.417+d],[-.099,-.043,.115],[.81,-.61,-.17],-.56);
  };
}
