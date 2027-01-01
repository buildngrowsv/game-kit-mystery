import { abs, cos, ease, Loom, max, mix, PI, Rig, shades, sin, tau } from "./company-atelier";
import type { Joint, Look, Point } from "./company-atelier";
import type {Side} from "./company-costume";

// Local -Y follows a finger, +Z points into the palm. Bend the distal joints
// about the proximal interphalangeal crease, preserving the web at the base.
export function handwork(g:Loom,rig:Rig,hand:Joint,elbow:Joint,look:Look,s:Side) {
  const {role}=look, bride=role==="bride", gloved=role==="witness";
  const player=role==="violin" || role==="viola" || role==="cello";
  const grip=player || (role==="attendant" && s<0) || role==="chef" || role==="commis";
  const focus=gloved || bride;
  const stopped=player && s>0;
  const cello=role==="cello";
  const chest=bride && s<0;
  const {x,y:w}=hand.rest;
  const tint=gloved ? 0xd51b2a : look.skin, finish=gloved ? shades.silk : shades.skin;
  const bone: Joint[]=[];
  const size=look.gown ? .93 : 1;
  g.bind(hand,elbow,(_,y)=>ease((y-w+.04)/.069)).dye(tint,finish);
  // A closed, sloping knuckle line. The little finger starts nearer the
  // wrist, with the metacarpals making a shallow arch across the hand.
  g.loft([[w-.096,.0001,.0001,.002,x+s*.002],[w-.094,.021,.005,.001,x+s*.001],
    [w-.089,.031,.008,.001,x],[w-.082,.035,.010,.001,x],
    [w-.069,.037,.012,.002,x],[w-.048,.035,.015,.002,x],
    [w-.029,.031,.017,.002,x],[w-.014,.026,.019,.001,x],[w+.009,.025,.021,0,x],
    [w+.031,.026,.022,0,x],[w+.041,.019,.018,0,x]],
    focus ? 24 : 14,2,([X,Y,Z],a,v)=>{
      const f=(X-x)*s, crease=sin(v*23+f*53), distal=ease((w-Y-.048)/.039);
      const arch=.004*max(0,cos(a))*(1-abs(f)/.038)*sin(v*PI);
      const cords=cos(f*390+.1*v)*max(0,-cos(a))*sin(v*PI);
      const h=.013*ease((-f-.006)/.022)+.003*ease((f-.013)/.018);
      return [x+(X-x)*size,Y+h*distal,Z-arch+.00121*cords+.0004*crease,
        .96+.046*crease-.057*sin(v*PI)-.046*cords,0,.13+.27*distal];
    });
  // A broad thenar pad and opposable thumb, including the base web.
  g.bind(hand).dye(tint,finish).drop([x+.019*s,w-.046,.009],[.017,.029,.014],10,7,.34*s);
  const thumb: Point[]=[[x+.017*s,w-.031,.008],[x+.03*s,w-.044,.014],[x+.04*s,w-.052,.02],
    [x+.044*s,w-.061,.025],[x+(grip ? .037 : .049)*s,w-.072,.032],
    [x+(grip ? .025 : .048)*s,w-.081,.04],[x+(grip ? .02 : .047)*s,w-.086,.043]];
  if(stopped) for(let i=2;i<thumb.length;i++) {
    const f=ease((i-2)/4);
    thumb[i][1]+=(cello ? .031 : .015)*f;
    thumb[i][2]+=(cello ? .025 : .02)*f;
    thumb[i][0]-=.011*f;
  }
  if(chest) for(let i=2;i<thumb.length;i++) {
    const q=i/6;
    thumb[i][2]-=.025*q;
    thumb[i][1]-=.011*q;
    thumb[i][0]-=.006*q*s;
  }
  const opposer=rig.joint("thumb",hand,thumb[2]);
  bone.push(opposer);
  g.bind(hand,opposer,(_x,_y,_z,_u,v)=>ease((v-.28)*4)).tube(thumb,
    [.015,.015,.013,.0111,.0103,.0104,.009,.008,.006,.0004],focus ? 10 : 7,focus ? 14 : 9);
  if(chest) g.bind(opposer).dye(0xc78c7e,shades.lacquer).patch(7,4,(u,v)=>{
    const [X,Y,Z]=thumb[5], a=2*u-1;
    return [X+a*.005+.0018*v,Y+.009-.012*v+.001*a*a,Z-.009+.0015*a*a+.0019*v,.83+.14*v];
  });
  const lengths=chest ? [.047,.061,.073,.067] : [.055,.071,.079,.071];
  const width=[.00687,.00758,.00806,.00756];
  for(let i=0;i<4;i++){
    const f=i-1.5, X=x+s*f*(chest ? .01555 : .0161)*size, H=w-(i===0 ? .077 : i===3 ? .084 : .087);
    const len=lengths[i]*(look.gown ? 1 : 1.06);
    const r=width[i]*size;
    const bend=player ? (s<0 ? [.878,1.035,1.102,.966] : [1.113,1.068,1.049,1.011])[i]
      : grip ? 1.06 : gloved ? [.72,.48,.24,.117][i] : chest ? [.517,.327,.128,.236][i]
      : bride ? [.331,.218,.164,.095][i] : .24;
    const spread=s*(chest ? [-.0057,-.0009,.0021,.0101][i] : gloved && s<0 ? [-.009,-.004,.0007,.005][i] :
      bride ? [-.006,-.002,.001,.01][i] : player ? (s<0 ? [-.004,-.002,.001,.009] : [-.007,-.001,.003,.011])[i] : f*.0021);
    if(focus && i!==3){
      const h=H-.004;
      const C=X+s*(chest ? .00722 : .00749);
      // The web descends to a fine saddle on the palm side. Leave the
      // interdigital cleft open beyond it even in a tightly curled grip.
      g.bind(hand).dye(tint,finish).loft([[h-.003,.005,.001,.003,C],[h,.007,.004,.002,C],
        [h+.009,.008,.007,.001,C],[h+.02,.006,.004,.001,C]],10,2,
        ([u,v,z],a,t)=>[u,v-.004*abs(sin(a)),z,.68+.29*t,0,.25]);
    }
    const curve=(v:number):Point=>{
      const phase=ease((v-.055)/.925);
      if(stopped) {
        // Fingerboard coordinates run across the hand. The four fingertips
        // stop the strings at different heights, even during a shift.
        const breadth=cello ? .011 : .0056;
        const string=(cello ? .053 : .046)+f*breadth;
        const pad=.107+[.0039,.0044,.0054,.0059][i];
        const peak=[.118,.127,.132,.126][i];
        const start=w-H;
        const m=(v-.435)/.32,n=(v-.755)/.245;
        const dist=v<.435 ? mix(start,peak-.007,v/.435)
          : v<.755 ? mix(peak-.007,peak,m) : mix(peak,pad,n);
        const z=v<.435 ? .002+.016*v/.435 : v<.755
          ? mix(.018,string-.006,m) : mix(string-.006,string,n);
        return [X+spread*phase,w-dist,z];
      }
      const first=bend*(chest ? .108 : .33), second=bend*(chest ? 1.1 : 1.46), end=bend*(chest ? 1.76 : 2.26);
      const path=(fn:(a:number)=>number)=>len*(
        Math.min(v,.45)*fn(first)+max(0,Math.min(v,.76)-.45)*fn(second)+max(0,v-.76)*fn(end));
      return [X+spread*phase,H-path(cos),-.001+.004*ease(v*2.4)+path(sin)];
    };
    const joint=rig.joint("middle and distal phalanges",hand,curve(.44));
    bone.push(joint);
    const path=[-.19,-.12,-.03,.09,.24,.38,.445,.52,.68,.75,.82,.92,.973,.995,1.012];
    const radii=[.12,1.017,1.113,1.083,.997,.936,1.035,.952,.853,.929,.8,.758,.62,.389,.055];
    g.bind(hand,joint,(_x,_y,_z,_u,v)=>ease((v-.34)/.17)).dye(tint,finish)
      .tube(path.map(curve),radii.map(a=>r*a),focus ? 9 : player ? 8 : 6);
    if(!gloved && focus){
      // The nail lies on the back face of the last phalanx.
      g.bind(joint).dye(0xc98980,shades.lacquer).patch(6,5,(u,v)=>{
        const f=2*u-1, at=.813+.151*v+.017*f*f*(1-2*v);
        const [a,b,c]=curve(at), angle=bend*(chest ? 1.76 : 2.26);
        const depth=r*(.891-.203*f*f-.125*v**3);
        return [a+f*r*.64*(.71+.29*sin(v*PI)),b-depth*sin(angle),c-depth*cos(angle),.8+.23*cos(f*PI)+.25*v**4];
      });
    }
    if (bride && i===1 && s===1) {
      g.bind(hand).dye(0xe4b773,shades.gilt).tube([curve(.124),curve(.184)],r*1.2,11);
      const [a,b,c]=curve(.157);
      g.dye(0xfff9ec,shades.silver).drop([a,b,c-r*1.19],[.0036,.0038,.0032],7,4);
    }
  }
  if(role==="viola") {
    for(const j of [0,1]) {
      const y=w+.017+.007*j;
      g.bind(elbow).dye(j ? 0xd39957 : 0xf6d6a0,shades.gilt).loft([[y-.001,.022,.021,0,x],[y,.027,.026,0,x],
        [y+.004,.027,.026,0,x],[y+.005,.022,.021,0,x]],16);
    }
  }
  if (focus) {
    g.bind(elbow);
    for (let j=0;j<(bride ? 3 : 1);j++) {
      const h=.018+.009*j, b=.0305+.0012*j;
      g.dye(0xe4b773,shades.gilt).loft([[w+h,b,b-.002,0,x],[w+h+.004,b,b-.002,0,x]],18);
      if (bride) for(let k=0;k<19;k++){
        const a=tau*(k+.42*j)/19;
        g.dye(k%3 ? 0xf1dfc7 : 0xd6cfc3,k%3 ? shades.pearl : shades.silver)
          .drop([x+b*sin(a),w+h+.0025,(b-.002)*cos(a)],[.00382,.00383,.0038],6,4);
      }
    }
    if(gloved) g.dye(0xfff5e3,shades.pearl).drop([x,w+.021,.031],[.008,.008,.005],8,4);
  }
  return bone;
}
