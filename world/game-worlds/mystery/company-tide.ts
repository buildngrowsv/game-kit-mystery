// Ivory panels cut on the bias. Wet silk hangs from the left clip, gathers
// under the opposite knee, then turns along the floor behind the heel.
import { clamp, cos, ease, max, sin } from "./company-atelier";
import type { Point, Ring, Sample } from "./company-atelier";

export const ivoryPanels: Ring[] = [
  [.012,.384,.401,-.084], [.022,.362,.394,-.082], [.039,.339,.381,-.072],
  [.075,.32,.368,-.066], [.154,.296,.341,-.053], [.30,.257,.304,-.044],
  [.44,.22,.255,-.024], [.563,.198,.204,-.008], [.676,.18,.151,-.004],
  [.782,.17,.143,-.007], [.88,.164,.134,-.006], [.955,.147,.119],
  [1.065,.115,.097],
];
function bell(x:number) { return Math.exp(-x*x); }

export function tideCut([x,y,z]:Point,a:number):Sample {
  const u=sin(a), v=cos(a), front=max(0,v), back=max(0,-v);
  const fall=ease((.98-y)/.8), foot=ease((.25-y)/.234);
  const tension=ease((1.016-y)*6), pull=ease((.85-y)*3);
  // Keep one broad plane clear over the leading knee. Turn the other side
  // down into three hooked, undercut valleys beginning at the hip clasp.
  const grain=a+.113*fall+.073*sin(3*a-4*y)+.052*sin(5*a+3*y);
  const tuck=(phase:number,width:number)=>bell(sin(.5*(grain-phase))*2/width);
  const left=-.688+.49*pull+.11*foot;
  const right=.84-.379*pull+.031*foot;
  const hollows=tuck(left,.109)+.62*tuck(left-.34-.25*fall,.098)
    +.86*tuck(left+.17+.16*fall,.084)+.71*tuck(right,.103)+.82*tuck(right+.437,.142);
  const ribs=.57*tuck(left-.163,.186)+.74*tuck(right+.202,.216)+.53*tuck(left-.656,.156);
  const edge=sin(7*grain+1.18*sin(3*grain+2*y))+.44*cos(16*grain-2*y)
    +.26*sin(29*grain+4*y)+.11*cos(43*grain-11*y);
  const turn=62*y+4*sin(a*5+1.6*y)+11*u;
  const puckers=foot*(sin(turn)+.4*sin(1.72*turn+3*a)+.28*sin(131*y-7*a));
  const fold=tension*(.019+.043*fall)*(ribs-hollows)
    +(.0022+.019*fall)*edge*(1-.56*front)+.009*puckers;
  const knee=front**4*bell((u-.32)/.35)*bell((y-.533)/.233);
  const bias=sin(48*y-13*u+3*cos(2*a-11*y))*.0048*front**2*bell((y-.808)/.131);
  // The near hip is hitched up. Two wet compression creases run
  // obliquely across the knee and gather into a short return at the clip.
  const dart=y-.649-.19*u-.083*u*u;
  const hitch=front**2*bell((u+.089)/.77);
  const crease=hitch*(bell((dart+.063)/.044)-.87*bell(dart/.031)
    +.71*bell((dart-.054)/.038)-.61*bell((dart-.099)/.036));
  const depth=fold+bias+.031*knee+.0127*crease;
  const fan=foot*(.49+.51*max(0,-u))*(1-.65*front);
  const spread=fan*(.114+.044*sin(6*grain)+.017*cos(18*grain));
  const wrap=back**2*fall**2;
  const edgeHeight=foot*(.007+.008*sin(9*grain+3*y)+.0043*sin(21*a)+.008*max(0,puckers));
  const water=.132+.109*bell((u+.493)/.45)+.078*sin(4*a+1.2)+.043*cos(11*a)+.027*sin(23*a);
  const streaks=(.5+.5*sin(36*grain+4*y+1.41*sin(7*grain)))**3;
  const damp=clamp(.86*ease((water-y+.136)/.177)+.26*ease((.9-y)*3.2)
    +.37*streaks*tension+.28*hollows-.147*crease+.13*max(0,puckers));
  const light=(.889-.449*hollows+.053*edge+.091*ribs+.096*puckers+.143*knee
    +.031*sin(91*grain+8*y)+.077*streaks+.171*crease)*(.688+.312*ease(y*4.4));
  return [x+u*(depth+spread)-.082*fan-.026*wrap+.012*pull,
    max(.008,y+edgeHeight),z+v*(depth+spread)-.287*wrap**2-.079*fan*back,light,damp];
}
