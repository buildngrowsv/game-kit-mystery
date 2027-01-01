import { abs, clamp, cos, ease, Loom, PI, Rig, shades, sin, tau } from "./company-atelier";
import type { Joint, Look, Point, Sample } from "./company-atelier";
import { portrait } from "./company-portrait";

const pearl = 0xfff2da, gold = 0xe2b566;
const { silk, lacquer, gilt } = shades;

function coiffure(g: Loom, look: Look) {
  const { role, gown } = look, bob = role === "witness" || role === "viola";
  const hero = role === "bride" || role === "witness";
  const waves = role==="violin" || role==="cello" || role==="partner";
  const silvered=role==="piano" || role==="attendant";
  const cap = (a: number, f: number, lift = 0): Sample => {
    const front = cos(a);
    const hairline=(waves ? .011*sin(7*a+.24)+.006*sin(11*a) : 0)+(silvered ? .025 : 0);
    const rim = 1.502 + .11*ease((front+.3)/1.3) + .014*front + .009*sin(a*3) - .008*sin(a)+hairline*ease(front+.1);
    const bottom = Math.acos(clamp((rim - 1.44)/.258)*2-1);
    const v = bottom*(1-f);
    const ripple = .003*sin(14*a + 6*f) + .002*sin(31*a + 10*f);
    const r = sin(v)*((gown ? .086 : .091)+ripple + lift) + .005*(1-f)+.003*(1-front);
    const comb=.13*sin(29*a+13*f)+.097*cos(61*a+19*f);
    return [sin(a)*r-.007*f, 1.569 + (.129+lift)*cos(v), -.016+cos(a)*r*1.26, .75+.23*sin(14*a+6*f)+comb];
  };
  g.dye(look.hair, shades.velvet).patch(hero ? 72 : 48, 14, (u,v) => cap(tau*u,v),true);
  const locks = hero ? 51 : waves || silvered ? 31 : 16;
  for (let k = 0; k < locks; k++) {
    const a = k*tau/locks;
    const curl = Array.from({length:13},(_,i): Point => {
      const f = i/13;
      const [x,y,z] = cap(a-.47*f-.14*sin(f*PI*2+k*.09),f,.0016+.0017*sin(3.7*k));
      return [x,y,z];
    });
    g.dye(k%3 === 0 ? look.glint : look.hair, k%4 ? shades.velvet : silk).tube(curl, [.00035,.00114,.00126,.0004],4);
  }
  if(waves || silvered) {
    // The front part sweeps up, then breaks into smaller curls against the
    // nape. Each ridge and its fine edge are carried by the actual skull.
    const count=silvered ? 21 : 26, handed=role==="violin" ? -1 : 1;
    for(let i=0;i<count;i++) {
      const seed=i*2.39996, a=tau*i/count, roll=silvered ? .08 : .176;
      const hair:Point[]=[], crest:Point[]=[];
      for(let j=0;j<11;j++) {
        const t=j/10, w=1-t, bend=sin(t*PI);
        const f=.58*w+.032*sin(seed)+.034*t, wave=sin(8*t+seed);
        const theta=a+handed*(.47*w+roll*wave);
        const curl=silvered ? 0 : .0073*bend+.0049*wave;
        const [x,y,z]=cap(theta,f,.003+curl);
        hair.push([x,y-.007*t,z]);
        crest.push([x+.007*sin(theta),y+.004*w,z+.008*cos(theta)]);
      }
      const r=silvered ? .0065 : .011+.0027*sin(seed);
      g.dye(look.hair,shades.velvet).tube(hair,[.0027,r*.87,r,r*.92,r*.62,.0003],6);
      g.dye(i%4 ? look.glint : look.hair,shades.silk).tube(crest,[.00011,.0016,.0011,.00008],4);
    }
  }
  if (bob) {
    // A Marcel wave with a tapered nape and a pair of turned-in side locks.
    g.dye(look.hair,silk).patch(44,11,(u,v) => {
      const a = 1.03 + u*(tau-2.06) + .08*sin(v*8);
      const r = .086+.016*sin(PI*v)+.004*sin(18*a + 3*v);
      return [r*sin(a),1.455+.148*v+.009*sin(5*a),r*1.13*cos(a)-.014,.74+.20*cos(18*a+3*v)];
    });
  }
  if (role === "bride" || role === "guest") {
    g.dye(look.hair,shades.velvet).drop([0,1.592,-.119],[.066,.061,.059],20,11);
    for (let k=0;k<7;k++) {
      const a = tau*k/7;
      g.dye(k%2 ? look.hair : look.glint,silk).drop([.045*sin(a),1.592+.041*cos(a),-.144],[.022,.032,.029],9,6,a+.4);
    }
  }
  // Swept finger waves with damp free ends. Each bundle is supported by
  // a dark understrand and separately lit filaments around a curved part.
  if (role!=="chef" && role!=="commis") for (const side of [-1,1]) {
    const offset = side>0 ? .01 : -.003;
    const locks = hero ? 5 : 3;
    for (let layer=0;layer<locks;layer++) {
      const w=layer*.004, drop=layer*.005;
      const sweep: Point[] = [[-.01,1.667+drop,.052-w],
        [side*.022,1.647+drop,.086-w],[side*.05,1.643+drop,.079-w],
        [side*.074,1.621+drop,.057-w],[side*(.074+w),1.601+drop,.051-w],
        [side*(.083+w),1.574+drop,.031-w],[side*.076,1.553+offset+drop,.014-w]];
      g.dye(look.hair,shades.velvet).tube(sweep,[.006,.011,.012,.009,.009,.008,.0008],8,16);
      for (let k=0;k<(hero ? 5 : 2);k++) {
        const angle = .48*k-.86;
        const strand = sweep.map(([x,y,z],i): Point => {
          const r = (.008+.0022*sin(4.1*i+k+layer))*(i===6 ? .3 : 1);
          return [x+side*r*sin(angle),y+r*cos(angle)*.48+sin(i*3.7+k)*.001,z+r*cos(angle)];
        });
        g.dye((k+layer)%3 ? look.hair : look.glint,silk).tube(strand,[.0003,.0011,.00075,.0002],4,14);
      }
    }
    if (hero) for (let k=0;k<7;k++) {
      const x=(.069+.0015*k)*side;
      const z=.061-.0028*k;
      const fall=.007*sin(4.32*k+.62*side);
      const wet: Point[] = [[.031*side,1.656,.077],[.053*side,1.613+fall,.082],[x,1.599,z],
        [x+.008*side,1.579+fall,z-.015],[x+.004*side,1.56+fall,z-.019],
        [x+.0075*side,1.542+fall,z-.02],[x,1.516+.004*k+offset,z-.024]];
      g.dye(k===3 ? look.glint : look.hair,shades.velvet)
        .tube(wet,k===2 ? [.0046,.0054,.0049,.0031,.00058] : [.0029,.0031,.0018,.0012,.00036],6,17);
      if (k<4) {
        const fringe:Point[]=[[.002*side,1.662,.079],[.016*side,1.627+fall,.095],
          [.038*side,1.612+fall,.092],[.052*side,1.604+fall,.08],[.063*side,1.589+fall,.068]];
        g.dye(look.hair,shades.velvet).tube(fringe,[.004,.0034,.0029,.002,.00024],6,14);
      }
    }
    if (role==="bride") {
      for (let k=0;k<5;k++) {
        const a=k*1.19;
        const curl=Array.from({length:14},(_,i): Point=>{
          const t=i/13, r=.066+.012*sin(PI*t);
          return [side*(r+.009*sin(a+8*t)),1.569-.071*t+.018*cos(a),-.035-.034*t+.022*cos(a+7*t)];
        });
        g.dye(look.hair,silk).tube(curl,[.008,.016,.014,.005],7);
      }
    }
  }
  if (role === "bride") {
    // Low platinum circlet with teardrop stones and two strings of seed
    // pearls. The central pendant falls just above the inner brows.
    const band = (a:number,delta:number): Point => [
      .106*sin(a),1.652-.049*abs(a)/1.64+.005*cos(7*a)+delta,.121*cos(a)-.009,
    ];
    for (let row=0;row<2;row++) {
      const arc = Array.from({length:49},(_,i)=>band((i-24)*.066,row*.008));
      g.dye(0xe8d7bf,shades.silver).tube(arc,.00125,5);
      for (let i=0;i<41;i++) {
        const a=(i-20)*.078;
        const p=band(a,.008*row);
        const r=i%4===0 ? .0038 : .0022;
        g.dye(i%3 ? 0xdcc9ae : 0xa9a19a,i%3 ? shades.pearl : shades.silver).drop(p,[r,r*1.14,r],6,4);
      }
    }
    for (let i=-6;i<=6;i++) {
      const a=i*.249;
      const [x,y,z]=band(a,.002);
      const h=i===0 ? .031 : .012+.004*sin(i*3.2);
      g.dye(0xc7a474,gilt).tube([[x,y,z],[x,y-h,z]],.001,4);
      g.dye(0xe4e3d9,shades.silver).drop([x,y-h,z],[.004,.006,.004],8,4);
      if (!i) g.dye(pearl,shades.pearl).drop([x,y-h-.009,z],[.0048,.007,.0047],7,5);
    }
  } else if (role === "witness") {
    g.dye(0x8e0e22,silk).drop([.028,1.669,-.006],[.113,.044,.116],26,10,-.24);
    g.dye(gold,gilt).drop([.109,1.648,.072],[.021,.019,.014],12,7);
    g.dye(0xfff4e2,shades.pearl).drop([.113,1.648,.083],[.012,.012,.011],10,6);
    // Curved cut barbs, in layers, rather than a planar feather texture.
    for (let i=0;i<4;i++) {
      g.dye(i%2 ? 0xaf152b : 0x4f1029, silk).patch(6, 16, (u,v) => {
        const s = (u-.5)*2, a = .044*i;
        return [.102+a*v+.012*sin(PI*v)+s*.019*sin(v*PI),1.654+(.17-.019*i)*v-.008*abs(s),
          .032-.113*v*v+.006*cos(u*PI)+.0016*sin(v*64+abs(s)*7), .8+.16*cos(v*64+abs(s)*7)];
      });
    }
  } else if (role==="commis") {
    g.dye(0xf8ebdc,shades.velvet).loft([[1.612,.098,.132,-.013],[1.68,.11,.129,-.016],
      [1.692,.117,.14,-.023],[1.707,.103,.121,-.029],[1.71,.005,.005,-.03]],32,2);
    for(const y of [1.632,1.643])g.dye(0x2c4a4d,silk)
      .loft([[y,.103,.134,-.014],[y+.004,.105,.134,-.014]],32);
  } else if (role === "chef") {
    g.dye(0xfff5de).loft([[1.606,.108,.138,-.012],[1.689,.106,.135,-.011],[1.701,.122,.14,-.015],
      [1.775,.13,.142,-.014],[1.803,.102,.12,-.017],[1.807,.002,.003]],48,2,([x,y,z],a,f) => {
      const crease = 1+.053*sin(18*a)*ease(3*f);
      return [x*crease,y+.006*sin(4*a)*f,z*crease,.88+.12*sin(18*a)];
    });
  }
}

export function sculptHead(g: Loom, rig: Rig, head: Joint, look: Look) {
  const expression = portrait(g,rig,head,look);
  coiffure(g.bind(head),look);
  return expression;
}
