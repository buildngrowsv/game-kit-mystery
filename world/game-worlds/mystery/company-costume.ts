import { handwork } from "./company-hands";
import { needlework } from "./company-lace";
import { ivoryPanels, tideCut } from "./company-tide";
import { abs, cos, ease, Loom, max, mix, PI, pow, Rig, shades, sin, sqrt, station, tau } from "./company-atelier";
import type { Joint, Look, Point, Ring, Sample } from "./company-atelier";

const jet = 0x141321, pearl = 0xffeac7, gold = 0xd5a25c;
const { skin, silk, lacquer, gilt, velvet } = shades;
export const armLength = .305, foreLength = .257;
export const sides = [-1,1] as const;
export type Side = typeof sides[number];

function dress(g: Loom, rig: Rig, spine: Joint, look: Look) {
  const bride = look.role === "bride", witness = look.role === "witness";
  const flare = witness ? .84 : .64;
  const train = rig.joint("bias cut • gathered hem", rig.base, [0,.88,0]);
  const tail = bride ? rig.joint("waterlogged train",rig.base,[0,.12,-.36]) : null;
  const skirt: Ring[] = bride ? ivoryPanels : [
    [.019,.39*flare,.407*flare,-.092*flare], [.048,.369*flare,.394*flare,-.081*flare],
    [.17,.331*flare,.344*flare,-.068*flare], [.35,.286*flare,.284*flare,-.061*flare],
    [.57,.204*flare+.041,.175*flare+.036,-.027], [.735,.165,.145,-.01],
    [.86,.166,.136,-.007], [.96,.144,.115], [1.065,.116,.098],
  ];
  const fold = ([x,y,z]: Point, a: number): Sample => {
    if(bride) return tideCut([x,y,z],a);
    const fall = ease((1.07-y)/.86), back = max(0,-cos(a));
    const grain = a + .082*sin(3*y+a) + .05*fall+.047*fall*sin(7*a+3*y)+.032*sin(4*a-2*y);
    const curl = sin(15*grain) + .46*sin(23*grain+.5) + .196*sin(37*grain);
    const gathers=sin(44*y+3*sin(6*a)+a*4)*ease((.38-y)*6);
    const ripple = (.016+.058*fall)*curl+.0098*gathers;
    const knees = .018*max(0,cos(a))**13*ease((.83-y)*5)*ease((y-.16)*4);
    const sweep = sin(62*y+6*a)*.0033*ease((y-.63)*3)+knees;
    const damp = witness ? .36*ease((.125+.049*cos(6*a)-y)/.085) : 0;
    return [x*(1+ripple)+sin(a)*sweep,
      y+.016*fall*(1 + sin(8*a))-.012*back*fall, z*(1+ripple)+cos(a)*sweep-.038*back**3*fall**3,
      (.81 + .13*curl + .055*cos(5*grain)+.063*gathers+.15*damp*max(0,curl))*(.74+.26*ease(y*4))*(1-.14*damp),damp];
  };
  if(tail) g.panel(spine,train,tail,(_,y,z)=>ease((y-.15)/.87)-ease((.36-y)/.23)*ease((-z-.103)/.277));
  else g.bind(train,spine,(_,y) => ease((y-.14)/.9));
  g.dye(look.silk,silk).loft(skirt,bride ? 124 : 60,bride ? 6 : 2,fold);
  for (const [band,width] of [[.008,.002],[.022,.0012]]) {
    const hem = Array.from({length:105},(_,i): Point => {
      const a = tau * i/104;
      const [h,r,d,zc=0]=skirt[0];
      const [x,y,z] = fold([(r+.002)*sin(a),h,(d+.002)*cos(a)+zc],a);
      return [x,y+band,z];
    });
    g.dye(look.trim,bride ? shades.pearl : gilt).tube(hem,width,4);
  }
  // Pinched folds fall across the waist beneath two embossed side clips.
  g.bind(spine).dye(look.silk,silk).loft([[.914,.164,.139],[.947,.156,.13],[.995,.148,.122],
    [1.038,.135,.113],[1.085,.125,.106]],64,6,([x,y,z],a,v) => {
    const angle=bride ? 124*y+5.4*sin(a+1.5*v)-5.7*cos(a)+1.7*sin(2*a-3*v) : y*106+2*sin(a)-4*cos(a);
    const fold=sin(angle)+.38*sin(1.91*angle)-.15*cos(2.94*angle);
    const r=(bride ? .00665 : .0048)*fold*(1-.42*abs(sin(a)));
    const knot=bride ? -.031*sin(a)*sin(3.45*v)+.006*cos(3*a+2*v) : 0;
    return [x+r*sin(a),y+.017*cos(a)*(1-v)-.012*sin(a)+knot,z+r*cos(a),.72+.172*fold,bride ? .247 : 0];
  });
  const front=(a:number,y:number):Point=>{
    let lo=0,hi=1;
    for(let i=0;i<10;i++){
      const k=(lo+hi)/2;
      if(station(skirt,k)[0]>y)hi=k;
      else lo=k;
    }
    const [,r,d,z=0]=station(skirt,hi);
    const [X,Y,Z]=fold([r*sin(a),y,d*cos(a)+z],a);
    return [X*.958,Y,max(Z,d*cos(a)+z)+.014];
  };
  for(let i=0;i<4;i++) {
    const arc=Array.from({length:41},(_,j)=>{
      const f=j/40;
      return front((f-.5)*2.32,.981-.024*i-(.103+.018*i)*sin(PI*f)**1.1);
    });
    g.bind(train,spine,(_,y)=>ease((y-.14)/.9)).dye(look.trim,gilt).tube(arc,bride ? .002 : .0015,5);
    if (bride || witness) for(let k=1;k<arc.length-1;k+=2) {
      const r=(k+i)%4===0 ? .0049 : bride ? .0041 : .0034;
      g.dye(bride ? pearl : gold,shades.pearl).drop(arc[k],[r,r,r],6,4);
    }
    if(bride && i===3) for(let j=5;j<36;j+=3) {
      const [x,y,z]=arc[j], h=.016+.017*(1-abs(j-20)/15);
      g.dye(gold,gilt).tube([[x,y,z],[x,y-h,z+.012]],.0014,4);
      g.dye(pearl,shades.pearl).drop([x,y-h,z+.012],[.004,.007,.004],7,4);
    }
  }
  if(look.role==="guest" || look.role==="viola") {
    // Fan beading falls from each side clip. Offset the sequins on the
    // seam instead of repeating rows on a flat surface.
    for(const s of sides)for(let j=0;j<4;j++){
      const run=Array.from({length:19},(_,i)=>{
        const f=i/18;
        return front(s*(1.033-.19*j*f+.11*sin(f*4)),.958-(.52-.081*j)*f);
      });
      g.bind(train,spine,(_,y)=>ease((y-.14)/.9)).dye(look.trim,gilt).tube(run,[.002,.0013,.0007],4);
      for(let k=2;k<run.length;k+=3) {
        g.dye(look.role==="guest" ? 0x9ccbcf : 0xf2b473,shades.pearl)
          .drop(run[k],[.003,.006,.0033],5,3,s*.27);
      }
    }
  }
  for (const s of sides) {
    const x=.132*s, y=.976;
    g.bind(spine).dye(look.trim,gilt).drop([x,y,.068],[.022,.025,.012],12,6);
    for(let i=0;i<9;i++) {
      const a=tau*i/9;
      g.dye(bride ? pearl : gold,shades.pearl).drop([x+.015*sin(a),y+.018*cos(a),.079],
        [.0032,.0059,.0045],7,4,-a);
    }
    g.dye(bride ? 0xe1dbd0 : 0x4bc8ad,shades.silver).drop([x,y,.081],[.008,.011,.006],9,5);
  }
  if (bride) {
    // Droplets on the low folds, with their own hard specular lobes.
    for (let i=0;i<46;i++) {
      const a = (i*2.39996)%tau, t = (i*7%47)/47;
      const [h,w,d,b=0]=station(skirt,(2+2*t)/(skirt.length-1));
      const p: Point = [(w+.002)*sin(a),h,(d+.002)*cos(a)+b];
      const [x,y,z] = fold(p,a), r = .0017+.002*(i%4)/3;
      if(tail)g.panel(spine,train,tail,(_,Y,Z)=>ease((Y-.15)/.87)-ease((.36-Y)/.23)*ease((-Z-.103)/.277));
      g.dye(0xd8f2ed,shades.onyx)
        .drop([x,y,z],[r,r*1.65,r],6,3);
    }
  }
  return {train,tail};
}

function trainLace(g: Loom, tulle: Loom, rig: Rig, head: Joint) {
  // The short comb follows the head. The long independent bone follows the
  // shoulders and takes the lag of a turn without stretching the veil.
  const lace = rig.joint("cathedral veil • free edge",rig.base,[0,1.614,-.113]);
  const drape = (u: number,v: number): Sample => {
    const side = 2*u-1, edge = abs(side), w = .079+.254*pow(v,.59);
    const tuck=ease((.209-v)/.166)*(1-edge**3);
    const scallop=ease((v-.829)/.171)*(.021*cos(PI*19*u)+.011*sin(PI*31*u));
    const wave = .023*sin(9*PI*u+1.7*v) + .009*sin(25*PI*u-v)+.011*sin(14*u+6*v);
    const x = w*side + v*.026*sin(7*v+4*u)-.037*v*v+.008*side*sin(19*v+u)*v;
    const y = 1.661 - v*(1.397-.294*edge*edge) + .022*v*cos(17*PI*u) - .021*edge+scallop;
    const behindArm=.074*edge**2*ease((v-.049)/.123)*ease((.658-v)/.185);
    const z = -.146-.322*v + (.238*v+.103)*edge**2 + wave*(.4+v)-.059*tuck-behindArm;
    return [x,y,z,.89+.21*cos(18*PI*u+v)+.13*sin(4*v)+.29*edge**8];
  };
  const weight = (_x: number, y: number) => ease((1.599-y)/.287);
  tulle.bind(head,lace,weight).dye(0xfffaed,silk).patch(64,26,drape);
  // Overlapping falls of netting, a short shoulder tier and a longer,
  // displaced train. Backlight picks up the doubled selvedge all the way
  // down, including between the knots of the raised embroidery.
  const tier=(u:number,v:number):Sample=>{
    const [x,y,z]=drape(u,v*(.672+.112*cos(7*u)+.041*sin(23*u)+.018*cos(53*u)));
    const f=2*u-1,k=sin(PI*u*18+f*v*3);
    return [x*(1+.101*v)+.014*v*k,y+.029*v*cos(31*u)-.036*f*v,
      z+.021+.029*v*cos(PI*9*u+v)+.026*f*f*v,.941+.14*k];
  };
  tulle.dye(0xfaf0db,silk).patch(52,17,tier);
  for(const s of sides){
    for(const cut of [drape,tier]) {
      tulle.dye(pearl,silk).patch(4,56,(u,v)=>{
        const [x,y,z]=cut(s<0 ? .023*u : 1-.023*u,v);
        return [x,y,z+.0025,1.34+.41*cos(PI*u*3)+.21*sin(114*v)];
      });
    }
    // Narrow turned corner falling over the shoulder. Only the front
    // edges overlap the embroidered silk, keeping her face uncovered.
    tulle.dye(0xffedd0,silk).patch(8,28,(u,v)=>{
      const [x,y,z]=tier(s<0 ? .028*u : 1-.028*u,v);
      const arc=sin(v*PI), tuck=u*arc;
      return [x-s*.029*tuck,y-.019*tuck,z+.039*tuck,.92+.25*sin(u*11+v*2)];
    });
  }
  g.bind(head,lace,weight);
  for (const side of [0,1,2]) {
    const edge = Array.from({length:57},(_,i): Point => {
      const [x,y,z] = side === 2 ? drape(i/56,1) : drape(side,i/56);
      return [x,y,z];
    });
    g.dye(pearl,shades.silk).tube(edge,.00222,5);
  }
  needlework(g,drape);
  // Needlework sprays catch side light on both faces of the net.
  for (let i=0;i<19;i++) {
    const u = (i+.5)/19;
    for (const s of sides) {
      const petal = Array.from({length:9},(_,j): Point => {
        const a = tau*j/8, [x,y,z] = drape(u+s*.012*sin(a),.977-.022*(1-cos(a))+.008*s*sin(a));
        return [x,y,z];
      });
      g.dye(pearl,silk).tube(petal,.00165,4);
    }
    const [x,y,z] = drape(u,.976);
    g.dye(pearl,shades.pearl).drop([x,y,z],[.0037,.0041,.0041],6,4);
  }
  return lace;
}

function bodice(g: Loom, look: Look, spine: Joint, head: Joint) {
  const { gown, role } = look, chef = role === "chef" || role === "commis";
  const shoulders: Ring[] = [[1.246,.136,.097],[1.308,.171,.092],[1.336,.189,.083,-.008],
    [1.353,.174,.077,-.008],[1.37,.129,.072,-.011],[1.393,.067,.065,-.012],[1.416,.048,.053,-.016],
    [1.46,.046,.053,-.016],[1.508,.059,.059,-.016]];
  g.bind(spine,head,(_,y) => .67*ease((y-1.38)/.108)).dye(look.skin,skin).loft(shoulders,56,5,([x,y,z],a)=>{
    const front=max(0,cos(a)), neck=ease((y-1.355)/.04), side=abs(x);
    const ridge=Math.exp(-(((y-1.343-side*.186)/.0053)**2));
    const notch=Math.exp(-((x/.018)**2+((y-1.356)/.018)**2));
    const tendon=Math.exp(-(((side-.019-(y-1.39)*.12)/.006)**2))*neck;
    const palm = role==="bride" ? .095*Math.exp(-(((x+.042)/.081)**2+((y-1.31-.39*(x+.042))/.033)**2))*front : 0;
    // Turn the shoulder edge under the strap. The deltoid wraps to the
    // same seam from below, avoiding a second shoulder through the arm.
    const taper=gown ? ease((side-.114)/.047) : 0;
    return [x*(1-.166*taper),y-.011*taper,z*(1-.52*taper)+(.0033*ridge-.005*notch+.003*tendon)*front-.0071*palm,
      .96-.339*ease((y-1.387)/.057)-.18*notch+.041*ridge-palm,.086*ridge,.38*ridge+.22*notch];
  });
  g.bind(spine);
  if (gown) {
    const corset: Ring[] = [[.955,.139,.114],[1.031,.12,.101],[1.078,.114,.097],
      [1.155,.127,.111],[1.207,.146,.138,.011],[1.254,.155,.137,.012],[1.302,.167,.111]];
    const shape = ([x,y,z]: Point,a: number,v: number): Sample => {
      const front = max(0,cos(a)), top = v**7;
      const drape=sin(92*y+12*a+2*cos(a*4+4*v))+.35*sin(156*y+24*a);
      const darts = .0033*drape*(1-top);
      const pleat = .003*cos(a*14+v);
      const wet = role==="bride" ? .47*ease((sin(a*16+3*v)+sin(27*a+v)*.6)*.78)*ease(3*v) : 0;
      return [x+(darts+pleat)*sin(a),y-(role==="bride" ? .059*top*front**8 : .035*top*front**6),
        z+(darts+pleat)*cos(a)-.009*front**17*ease(4*(y-1.115)),
        .787+.128*cos(a*14+v)+.146*drape*(1-top)-.099*wet,wet];
    };
    g.dye(look.silk,silk).loft(corset,role==="bride" ? 88 : 52,role==="bride" ? 7 : 4,shape);
    const scallop = Array.from({length:57},(_,i): Point => {
      const a = i*tau/56;
      const [x,y,z] = shape([.167*sin(a),1.302,.111*cos(a)],a,1);
      return [x,y,z];
    });
    g.dye(look.trim,shades.pearl).tube(scallop,.0024,6);
    for (const s of sides) {
      // Locate the high point of the shoulder at each edge of the strap.
      // A generic ellipse here would leave air between the dress and skin.
      const strap = (u: number, v: number): Sample => {
        const x = .101+.022*u, front = v<.5 ? 1 : -1;
        let lo = 4/8, hi = 5/8;
        for (let i=0;i<10;i++) {
          const t = (lo+hi)/2;
          if (station(shoulders,t)[1] > x) lo=t;
          else hi=t;
        }
        const k = sin(v*PI);
        const [y,w,d,z=0] = station(shoulders,mix(.86/8,hi,k));
        const depth = d*sqrt(max(0,1-(x/w)**2))+.005*cos((k-1)*.9);
        const gather = ease(1-k*3);
        const seam = .113*sqrt(1-(x/.167)**2);
        return [s*x,y+.003*k,z+front*mix(depth,seam,gather),.88+.1*sin(u*PI*3)];
      };
      g.dye(look.silk,silk).patch(5,16,strap);
      for (const edge of [0,1]) {
        const piping = Array.from({length:17},(_,i): Point => {
          const [x,y,z] = strap(edge,i/16);
          return [x,y,z];
        });
        g.dye(look.trim,silk).tube(piping,.0018,4);
      }
      if (role==="bride" || role==="witness") {
        for (let i=0;i<11;i++) {
          const [x,y,z] = strap(.5,i/20);
          g.dye(look.trim,shades.pearl).drop([x,y,z],[.0031,.0037,.0035],6,4);
        }
      }
      if(role!=="bride") g.dye(look.trim,gilt).tube([[s*.078,1.276,.122],[s*.084,1.214,.13],[s*.065,1.121,.094],[s*.07,1.034,.083]],.0015,5,12);
    }
    if (role==="bride") {
      // Oblique overlap from the right waist to the opposite shoulder.
      const pleat=(u:number,v:number):Sample=>{
        const x=-.114+.225*v+.037*(u-.5);
        const y=1.023+.265*v-.034*(u-.5);
        let lo=0,hi=1;
        for(let i=0;i<9;i++){
          const f=(lo+hi)/2;
          if (station(corset,f)[0]>y)hi=f;
          else lo=f;
        }
        const [,r,d,z=0]=station(corset,hi);
        const front=d*sqrt(max(0,1-(x/r)**2))+z;
        const f=sin(u*PI*5+sin(PI*v));
        return [x,y,front+.011+.003*f,.79+.2*f,.12];
      };
      g.dye(look.silk,silk).patch(11,29,pleat);
      for(const u of [.018,.982]) {
        const line=Array.from({length:41},(_,i):Point=>{
          const [x,y,z]=pleat(u,i/40);return [x,y,z+.001];
        });
        g.dye(look.trim,shades.pearl).tube(line,.0017,5);
        for(let j=0;j<line.length;j+=2) g.dye(pearl,shades.pearl).drop(line[j],[.003,.0034,.003],6,4);
      }
    } else {
      const count = role === "witness" ? 30 : 19;
      for (let i=0;i<=count;i++) {
        const a = 3.67*(i/count-.5), k = max(0,cos(a));
        const r = .0045+.002*k;
        g.dye(role === "witness" ? gold : pearl,shades.pearl)
          .drop([.1*sin(a),1.387-.058*k**2,.107*cos(a)-.001],[r,r,r],7,4);
      }
      g.dye(look.trim,gilt).drop([0,1.323,.109],[.009,.018,.005],9,5);
      g.dye(0xe13a48,lacquer).drop([0,1.32,.113],[.006,.011,.006],8,5);
    }
  } else {
    const coat: Ring[] = [[.804,.19,.144,-.005],[.865,.183,.139],[1.034,.153,.12],
      [1.16,.165,.126],[1.258,.196,.139],[1.323,.208,.127,-.005],[1.364,.193,.098,-.008],[1.389,.065,.061,-.009]];
    g.dye(look.silk,velvet).loft(coat,44,4,([x,y,z],a) => {
      const pleat=sin(14*a+6*y), back=max(0,-cos(a));
      const bias=sin(59*y+11*abs(sin(a))+2*cos(4*a))*ease((1.36-y)*5)*ease((y-.8)*6);
      const r=.0038*pleat+.0062*bias;
      const vent=.022*back**6*ease((1.08-y)*5);
      return [x+r*sin(a),y,z+r*cos(a)-vent,.869+.091*pleat+.138*bias-.12*back*.5];
    });
    // Rear vent, shoulder yoke and the paired darts are visible behind
    // the pianist. The lower coat edge hangs over the back of his stool.
    const backPoint=(a:number,v:number):Point=>{
      const [y,w,d,zc=0]=station(coat,v);
      const radius=.0038*sin(14*(PI-a)+6*y)+.0062*sin(59*y+11*abs(sin(a))+2*cos(4*a))*ease((1.36-y)*5)*ease((y-.8)*6);
      return [(w+radius)*sin(a),y,zc-(d+radius)*cos(a)-.022*cos(a)**6*ease((1.08-y)*5)-.0027];
    };
    for(const n of [-1,0,1]) {
      const seam=Array.from({length:22},(_,i)=>backPoint(n*(.681+.107*sin(PI*i/21)),i*.881/21));
      g.dye(chef ? 0xcdb8a1 : look.trim,silk).tube(seam,chef ? .00233 : n ? .00168 : .00227,5);
    }
    g.dye(chef ? 0xd6bfa5 : look.trim,silk).tube(Array.from({length:25},(_,i)=>{
      const a=i*.093-1.116;
      return backPoint(a,.693+.115*abs(a));
    }),.00231,5);
    g.dye(chef ? 0x8a2430 : 0xffedd3,silk).loft([[1.351,.136,.113],[1.373,.119,.098],
      [1.392,.092,.089],[1.41,.066,.074,-.009]],24,2);
    if (!chef) {
      g.dye(0xf9edd9).patch(8,10,(u,v) => {
        const x = (u-.5)*(.025+.154*v);
        return [x,1.134+.246*v,.13+.017*sin(PI*v)-.042*v**5-.013*(2*u-1)**2,.91+.09*cos(39*u)];
      });
      for (const s of sides) {
        const lapel:Point[]=[];
        g.dye(look.trim,silk).patch(5,12,(u,v) => {
          const y = 1.061+.31*v;
          const peak=.034*ease((v-.617)/.054)*ease((.754-v)/.086);
          const x=s*(.009+.074*v+(.047*sin(v*2.83)+.024*ease((v-.6)*11)+peak)*u);
          const z=.132+.026*sin(v*PI)-.027*u*v-.051*v**6;
          if(u===1)lapel.push([x,y,z+.001]);
          return [x,y,z,.66+.39*u+.128*sin(u*PI)];
        });
        g.dye(look.trim,silk).tube(lapel,.002,5);
        g.dye(look.trim,silk).drop([.031*s,1.365,.123],[.035,.023,.016],11,6,.24*s);
      }
      g.dye(pearl,silk).patch(8,4,(u,v)=>{
        const fold=sin(PI*3*u);
        return [.104+.051*u,1.237+v*(.023+.018*fold),.117-.034*u+.005*fold,.76+.19*fold];
      });
      g.dye(look.trim,silk).tube([[.098,1.236,.122],[.157,1.244,.088]],.005,6);
      for(let i=0;i<4;i++)g.dye(jet,lacquer).drop([0,1.331-i*.047,.152],[.004,.004,.003],7,4);
      g.dye(jet,silk).drop([0,1.365,.137],[.015,.014,.011],8,5);
      for (let i=0;i<3;i++) g.dye(gold,gilt).drop([0,1.104-.073*i,.13],[.007,.007,.005],7,4);
    } else {
      for (const s of sides) for (let i=0;i<5;i++) {
        g.dye(jet,lacquer).drop([s*.063,1.289-i*.081,.132-.012*i/4],[.009,.009,.007],7,4);
      }
      const cloth=role==="commis" ? 0xb9c9c0 : 0xe4dac6;
      const line=role==="commis" ? 0x3c6364 : 0x9a4d38;
      // An open-back wrap apron. At the waist the two ends almost meet.
      // The side hems open away from the legs and each pleat hangs from
      // the tape, taking up less and less cloth as it approaches the tie.
      const apron=(u:number,v:number):Sample=>{
        const a=(2*u-1)*(2.917-.871*v);
        const wave=sin(12*a-.451*v+2*sin(4*a+v*3))+.4*cos(22*a+v*2.4);
        const waist=.176+.032*ease(v*3)+.011*v;
        const hip=.149+.026*ease(v*3)+.016*v;
        const side=abs(sin(a));
        const pinch=sin(51*v+7*a)*ease(1-v*4);
        const r=.0088*wave*v+.0028*pinch+.0063*cos(a*2+v*7)*v;
        const y=1.023-v*(role==="commis" ? .391 : .463)
          +v*v*(.024*wave-.037*cos(2*a)+.024*side-.026*sin(3*a+v));
        return [(waist+r)*sin(a),y,(hip+r)*cos(a)+v*.022,.867+.124*wave+.071*pinch-.11*side];
      };
      g.dye(cloth,velvet).patch(60,24,apron);
      for(const h of [.937,.963])g.dye(line,silk).patch(60,2,(u,v)=>{
        const [x,y,z]=apron(u,h+.0083*v);
        return [x*1.009,y,z*1.013];
      });
      g.dye(cloth,velvet).loft([[.982,.183,.151],[.988,.189,.158],[1.017,.179,.151],[1.029,.174,.15]],
        40,2,([x,y,z],a,v)=>[x,y+.004*sin(a*4),z,.907+.116*sin(v*8+a*2)]);
      g.drop([.027,1.001,-.159],[.029,.021,.016],12,6,.21);
      for(const s of sides){
        g.dye(cloth,velvet).patch(5,14,(u,v)=>{
          const w=sin(v*PI), twist=cos(v*tau+.72*s);
          return [.025+s*(.077*w+.019*(2*u-1)*twist),1.002+.047*w*cos(v*PI)+.009*s,
            -.164-.038*w+.011*u*sin(v*tau),.81+.17*sin(6*u+v*4)];
        });
        g.patch(6,14,(u,v)=>[.027+.019*(2*u-1)+s*.047*v+.015*sin(v*5),
          1.002-v*(.197+.024*s+.019*u),-.158-.037*sin(v*PI*.8)-.004*sin(u*8)-.017*v,
          .826+.116*sin(8*u)]);
      }
    }
  }
}

function limbs(g: Loom, rig: Rig, spine: Joint, look: Look, s: Side) {
  const hero = look.role === "witness" || look.role === "bride";
  const glove = look.role === "witness";
  const x = (look.gown ? .161 : .188)*s, y = 1.326;
  const arm = rig.joint("upper sleeve",spine,[x,y,0]);
  const elbow = rig.joint("elbow",arm,[x,y-armLength,0]);
  const hinge = rig.joint("olecranon",arm,[x,y-armLength,0]);
  const hand = rig.joint("wrist",elbow,[x,y-armLength-foreLength,0]);
  const e = elbow.rest.y, w = hand.rest.y;
  const tint = 0xd51b2a;
  const fit = look.gown ? .774 : 1.06;
  const draft = (bands: [number,number,number][]): Ring[] => bands.map(([h,b,d]) => [h,b*fit,d*fit,0,x]);
  g.bend(arm,hinge,elbow);
  const sleeve = draft([[w+.011,.022,.021],[w+.012,.034,.032],[w+.025,.035,.033],[w+.099,.042,.039],
    [e-.091,.054,.049],[e-.052,.051,.047],[e-.023,.048,.043],[e,.046,.045],
    [e+.023,.047,.044],[e+.078,.056,.05],[y-.101,.063,.059],[y-.033,.069,.065],
    [y,.067,.061],[y+.026,.055,.049],[y+.042,.038,.037],[y+.047,.005,.008]]);
  if (look.gown) {
    sleeve[0]=[w+.012,.018,.016,0,x];
    sleeve[1]=[w+.023,.024,.023,0,x];
    sleeve.splice(-5);
  }
  const top = glove ? e+.124 : e-.069;
  const covered = glove;
  const tailoring = covered ? sleeve.filter(r => r[0]>top-.04) : sleeve;
  if (covered) tailoring.unshift([top-.042,.041,.041,0,x]);
  g.dye(look.gown ? look.skin : look.role==="attendant" ? 0xeedfc6 : look.silk, look.gown ? skin : velvet).loft(tailoring,hero ? 24 : 16,hero ? 3 : 2,([X,Y,Z],a) => {
    const pinch=(1-ease(abs(Y-e)*6));
    const fold = look.gown ? 0 : (.005*sin((Y-e)*90+a*2.1)
      +.003*sin((Y-e)*138+3*sin(a))+ .0014*sin(7*a+3*Y))*pinch;
    const elbow=look.gown ? ease((.09-abs(Y-e))/.079) : 0;
    const flush=.23*elbow*max(0,-cos(a))+.116*ease((Y-e)/.37);
    return [X+fold*sin(a),Y,Z+fold*cos(a),.935+.055*cos(a*3+Y*7)+fold*19,0,flush];
  });
  if(look.gown) {
    // Turn each biceps section through a quarter turn into the clavicle.
    // The outer strand runs up and over the shoulder while the inner one
    // folds into the axilla. The final section lies under the strap.
    const arc:Ring[]=[
      [1.225,.063*fit,.00005,0,.161],[1.269,.052,.003,-.001,.16],
      [1.3,.051,.013,-.003,.16],[1.318,.045,.026,-.005,.155],
      [1.325,.034,.036,-.006,.144],[1.33,.02,.04,-.007,.13],
      [1.331,.002,.043,-.007,.109],
    ];
    const depth=[.059*fit,.051,.054,.057,.061,.065,.065];
    const cuts=Array.from({length:19},(_,i)=>station(arc,i/18));
    g.bind(arm,spine,(_x,_y,_z,_u,v)=>ease((v-.124)/.816)).dye(look.skin,skin)
      .patch(hero ? 24 : 16,18,(u,v)=>{
        const a=u*tau, q=sin(a)*s, i=Math.min(5,Math.floor(v*6));
        const [yc,r,h,z=0,xc=0]=cuts[Math.round(v*18)];
        const d=mix(depth[i],depth[i+1],v*6-i), Y=yc+h*q;
        const base=.935+.055*cos(a*3+Y*7);
        return [s*(xc+r*q),Y,z+d*cos(a),mix(base,.978,v)-.22*ease(-q)*sin(PI*v),0,.078*(1-v)];
      },true);
    g.bend(arm,hinge,elbow);
  }
  if (glove) {
    const gauntlet: Ring[] = sleeve.filter(r => r[0]<top).map(([h,b,d]) => [h,b+.002,d+.002,0,x]);
    gauntlet.push([top-.012,.056,.052,0,x],[top,.057,.054,0,x],[top+.0005,.038,.036,0,x]);
    g.dye(tint,silk).loft(gauntlet,22,3,([X,Y,Z],a) => {
      const f = .002*sin(124*Y+3*a);
      const pinch=.0036*ease(1-abs(Y-e)*12);
      return [X+sin(a)*(f-pinch),Y,Z+cos(a)*(f-pinch),.87+.11*sin(122*Y+3*a)];
    });
    g.dye(look.trim,gilt).loft([[top-.008,.059,.056,0,x],[top,.059,.056,0,x]],22);
  } else if (!look.gown) {
    // Close the shirt against skin rather than exposing the open end of
    // the cuff when the bow changes direction and the wrist is pronated.
    g.bind(elbow).dye(pearl).loft([[w-.004,.012,.011,0,x],[w-.005,.028,.026,0,x],
      [w-.002,.031,.029,0,x],[w+.021,.032,.03,0,x]],18);
    g.dye(gold,gilt).drop([x+s*.031,w+.004,0],[.003,.005,.005],7,4);
  }
  const fingers = handwork(g,rig,hand,elbow,look,s);
  return { arm, elbow, hinge, hand, s, fingers };
}
export type Arm = ReturnType<typeof limbs>;

function trousers(g: Loom, rig: Rig, look: Look, s: Side, floor: number) {
  const sitting = floor > 0, x = .092*s;
  const spread = sitting && look.role === "cello" ? s*.169 : 0, X = x+spread;
  const z = sitting ? .339 : s*.035;
  const ankle = rig.joint("heel",rig.base,[X,floor+.078,z]);
  if (look.gown) {
    g.bind(ankle,rig.base,(_,y) => ease((y-.09)/.335)).dye(look.skin,skin)
      .loft([[.072,.032,.037,z-.012,X],[.145,.028,.036,z-.009,X],[.236,.046,.051,z-.02,X],
        [.32,.058,.063,-.013,X],[.46,.052,.055,.018,X]],12,2);
  } else {
    const color = (look.role === "chef" || look.role==="commis") ? 0x282534 : look.silk;
    g.bind(rig.base).dye(color,velvet);
    if (sitting) g.tube([[x,.947,-.064],[x,.922,.017],[x+spread*.5,.917,.184],[X,.927,.35],[X,.89,.372]],
      [.099,.104,.091,.088,.076],16,10);
    if(look.role==="attendant") {
      const knee=rig.joint("pleated knee",rig.base,[x,.452,0]);
      g.panel(rig.base,knee,ankle,(_,h)=>h<.452 ? -ease((.452-h)/.354) : ease((h-.452)/.451));
    }
    g.loft([[floor+.058,.057,.071,z,X],[floor+.084,.064,.075,z,X],[floor+.137,.058,.072,z,X],
      [floor+.304,.071,.082,z+.005,X],[floor+.454,.077,.076,z+.025,X],
      ...(sitting ? [[.982,.044,.05,z+.011,X] as Ring] : [[.716,.091,.101,0,x] as Ring,[.942,.096,.123,0,x] as Ring])],
      16,2,([u,y,v],a) => {
        const r = .005*cos(y*68+a*3)*ease(1-(y-floor)*3);
        return [u+r*sin(a),y,v+r*cos(a),.88+.08*sin(6*a)];
      });
    g.dye(look.trim,silk).tube([[X+s*.062,floor+.085,z],[X+s*.075,floor+.43,z+.019],
      [x+s*.085,.891,sitting ? .04 : 0]], .004,5,9);
  }
  g.bind(ankle).dye(look.role==="witness" ? 0x410e19 : look.gown ? look.trim : 0x191622,lacquer);
  const heel = look.gown ? .015 : 0;
  const shoe: Ring[] = [[floor+.003,.052,.133,z+.044,X],[floor+.019,.056,.136,z+.045,X],
    [floor+.042,.052,.129,z+.042,X],[floor+.061+heel,.047,.095,z+.018,X],
    [floor+.084+heel,.044,.061,z-.014,X],[floor+.099+heel,.032,.044,z-.012,X]];
  g.loft(shoe,16,2,([u,y,v],a) => [u,y,v,.85+.1*sin(a)]);
  g.dye(jet,velvet).loft(shoe.slice(0,2),16);
  return ankle;
}

export function tailor(g: Loom, tulle: Loom, rig: Rig, spine: Joint, head: Joint, look: Look, floor: number) {
  bodice(g,look,spine,head);
  const hem = look.gown ? dress(g,rig,spine,look) : null;
  const veil = look.role === "bride" ? trainLace(g,tulle,rig,head) : null;
  const arms = sides.map(s => limbs(g,rig,spine,look,s));
  const shoes = sides.map(s => trousers(g,rig,look,s,floor));
  return { hem:hem?.train, tail:hem?.tail, veil, arms, shoes };
}
