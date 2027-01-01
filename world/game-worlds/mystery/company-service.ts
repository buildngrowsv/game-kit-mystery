// The maître d' crosses the double doors twice. The cart, waiter's palms,
// bottle, liquid and both bowls all sample the same time, including replay.
import * as T from "three";
import { cos, ease, Loom, mix, PI, Rig, shades, sin, tau } from "./company-atelier";
import type { Joint, Point, Ring } from "./company-atelier";
import type { Reach } from "./company-orchestra";

const route = [
  // time, x, z, heading, accumulated length, speed (m/s)
  [1.45,4.94,-3.66,PI/2,0,0], [5.5,4.94,-3.66,PI/2,0,0],
  [6.62,4.35,-4.44,3.56,.978,1.23],[8,4,-6,PI,2.577,1.32],
  [9.2,4.22,-7.68,2.59,4.271,1.44],[10.75,5.788,-8.44,PI/2,6.011,0],
  [16.25,5.788,-8.44,PI/2,6.011,0],[17.8,4.28,-7.95,.013,7.71,1.38],
  // Clear the open right-hand leaf at x5.18, z−4.74 with the
  // outside rim of the salver as well as the shoulder.
  [19.24,4.34,-6,.18,9.66,1.32],[20.18,4.592,-4.8,.216,10.886,1.27],
  [21.45,4.94,-3.66,PI/2,12.076,0],
];
function path(t:number, group:T.Group) {
  if(t<1.45)t+=20;
  let i=1;
  while(route[i][0]<t)i++;
  const a=route[i-1], b=route[i], span=b[0]-a[0], u=(t-a[0])/span;
  const f=ease(u), d=b[4]-a[4];
  const arc=d*f+span*u*(1-u)*((1-u)*a[5]-u*b[5]);
  const v=d ? arc/d : 0;
  // Lead the first walking step with a turn. Both hands are full.
  const heading=i===6 ? a[3]-3.15*ease((t-15.71)/.54)
    : i===7 ? a[3]-3.15+(3.15-a[3]+b[3])*ease((u-.51)/.49)
    : mix(a[3],b[3],i===2 ? ease(u/.46) : i===10 ? ease((u-.56)/.44) : f);
  const x=mix(a[1],b[1],v), z=mix(a[2],b[2],v);
  group.rotation.y=heading;
  group.position.set(x,0,z);
  const moving=d ? (a[5] ? 1 : ease(u*3.5))*(b[5] ? 1 : ease((1-u)*3.5)) : 0;
  return {gait:tau*(a[4]+arc)/1.164,moving};
}

export function sommelier(g:Loom,rig:Rig,spine:Joint,head:Joint,heels:Joint[]) {
  const knees=rig.joints.filter(bone=>bone.name==="pleated knee");
  const {gilt,silver,lacquer,pearl,silk}=shades;
  const tray=rig.joint("salver",rig.base,[0,0,0]);
  const bottle=rig.joint("bottle neck",rig.base,[0,0,0]);
  const stream=rig.joint("pour",rig.base,[0,0,0]);
  const brass=0xcb9754, cold=0xc8d2d3;
  function turn(rings:number[][],x=0,z=0,sides=20){
    g.loft(rings.map(([y,r]):Ring=>[y,r,r,z,x]),sides);
  }
  g.bind(tray).dye(cold,silver);
  turn([[0,.001],[0,.154],[.003,.187],[.019,.202],[.026,.199],[.024,.193],[.009,.178],[.009,.002]],0,0,44);
  g.dye(brass,gilt);
  turn([[.018,.201],[.023,.204],[.026,.198]],0,0,44);
  for(let i=0;i<44;i++){
    const a=tau*i/44;
    g.drop([.186*sin(a),.017,.186*cos(a)],[.005,.004,.005],5,3);
  }
  const rounds:Joint[]=[];
  for(const [x,z] of [[-.074,-.064],[-.074,.064],[.065,0]]){
    g.bind(tray).dye(cold,silver);
    turn([[.01,.04],[.013,.041],[.016,.034],[.021,.011],[.026,.005],[.097,.004],[.103,.011],
      [.114,.038],[.13,.051],[.145,.053],[.145,.051],[.128,.047],[.118,.034],[.114,.001]],x,z);
    g.dye(brass,gilt);
    turn([[.141,.053],[.145,.054],[.147,.052]],x,z);
    const liquid=rig.joint("coupe",tray,[x,.132,z]);
    rounds.push(liquid);
    g.bind(liquid).dye(0xc18d49,lacquer);
    turn([[.129,.048],[.131,.047],[.132,.001]],x,z);
    g.dye(0xa1122a,pearl).drop([x+.021,.137,z+.009],[.008,.008,.008],7,5);
  }
  // Pivot at the lip. A second joint grows a tapered stream under the lip.
  g.bind(bottle).dye(0x10352d,lacquer);
  turn([[-.313,.001],[-.316,.031],[-.309,.041],[-.286,.043],[-.132,.042],[-.105,.035],[-.089,.023],
    [-.072,.017],[-.026,.014],[-.017,.016],[-.005,.016],[0,.012],[-.01,.009]]);
  g.dye(0xe3c593,pearl); turn([[-.257,.043],[-.172,.043]]);
  g.dye(brass,gilt); turn([[-.091,.026],[-.072,.018],[-.015,.018],[-.011,.019],[0,.017]]);
  for(const y of [-.25,-.178]) turn([[y-.003,.0435],[y,.0435]]);
  g.dye(0x782331,silk).drop([0,-.209,.044],[.018,.026,.004],9,6);
  g.bind(stream).dye(0xffcf72,pearl).tube([[0,0,0],[0,-.45,.001],[0,-1,0]],[.003,.0027,.004],6);
  const support=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI*.5);
  const hold=new T.Quaternion().setFromEuler(new T.Euler(-PI*.5,0,-PI*.5,"ZXY"));
  const hand=new T.Quaternion(), offset=new T.Vector3();
  return (time:number,group:T.Group,reach:Reach)=>{
    const t=time%20, {moving,gait}=path(t,group);
    const step=moving*sin(gait), rise=moving*(.5-.5*cos(2*gait));
    const serve=ease((t-1.49)/.91)-ease((t-4.72)/.75);
    const change=ease((t-3.25)/.51);
    const tilt=ease((t-2.09)/.45)-ease((t-3.05)/.35)+ease((t-3.61)/.35)-ease((t-4.55)/.51);
    const pour=ease((tilt-.819)/.18);
    const returnTrip=ease((t-6)/2)-ease((t-16)/2);
    // A cherry follows the surface of each pour. The bowl is narrower
    // at the bottom, so the liquid contracts as it settles in the glass.
    const reset=ease((t-11.7)/1.16);
    for(let i=0;i<rounds.length;i++){
      const fill=i===2 ? 1 : ease((t-2.491-1.43*i)/.77)-reset;
      const cup=rounds[i];
      cup.position.y=.119+.019*fill;
      cup.scale.x=cup.scale.z=.821+.211*fill;
      cup.rotation.x=.029*sin(time*4.33+i)*moving;
    }
    spine.position.x=.023*step;
    spine.position.y+=.019*rise-.011*moving-.023*serve;
    spine.rotation.set(.06*moving+.117*serve,-.087*moving*cos(gait)+.132*serve,-.051*step,"YXZ");
    head.rotation.set(.058+.289*serve+.012*rise,.037-.319*serve-.138*step+.124*returnTrip,-.047-.078*serve,"YXZ");
    for(let i=0;i<2;i++){
      const heel=heels[i], u=(gait/tau+.5*i)%1, swing=u<.5 ? 0 : sin((u-.5)*tau);
      heel.position.copy(heel.rest);
      heel.position.z=(.035*(2*i-1))*(1-moving)+1.164*(u<.5 ? .25-u : -.25+.5*ease(2*u-1))*moving;
      heel.position.y+=.082*swing*moving;
      heel.rotation.x=-.25*swing*moving;
      const knee=knees[i];
      knee.position.z=.51*heel.position.z+.188*swing*moving;
      knee.position.y=.452+.018*rise+.046*swing*moving;
    }
    const x=.189-.099*serve,y=1.164-.147*serve+.008*rise,z=.367+.066*serve-.019*step;
    tray.position.set(x,y,z);
    reach(1,[x,y-.017,z-.098],[0,0,1],[.74,-1,-.36],0,false,support);
    const lipX=mix(-.256+.026*step,x-.074,serve);
    const lipY=mix(1.199+.012*rise,y+.276,serve)+.082*sin(PI*serve);
    const lipZ=mix(.249+.067*moving*cos(gait),z-.064+.128*change,serve);
    bottle.position.set(lipX,lipY,lipZ);
    bottle.rotation.z=-.13-.952*serve-.771*tilt;
    stream.position.copy(bottle.position);
    stream.scale.set(.001+.999*pour,.001+(.278-rounds[change>.5 ? 1 : 0].position.y)*pour,.001+.999*pour);
    hand.copy(bottle.quaternion).multiply(hold);
    offset.set(-.046,-.181,-.092).applyQuaternion(bottle.quaternion).add(bottle.position);
    const wrist:Point=[offset.x,offset.y,offset.z];
    reach(-1,wrist,[0,0,1],[-.81,-1,-.21],0,false,hand);
  };
}
