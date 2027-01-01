// Socket, temple, nasal cartilage, philtrum and zygoma share the same shell.
// All cosmetics, water and hair sit on that shell, including in profile.
import { abs, clamp, cos, ease, Loom, max, min, mix, PI, Rig, shades, sin, sqrt, tau } from "./company-atelier";
import type { Joint, Look, Point, Ring } from "./company-atelier";

const { skin, lacquer, gilt, onyx } = shades;
const bell = (x: number, r: number) => Math.exp(-((x/r)**2));
const gold = 0xce9c59, pearl = 0xffefdb;

export function portrait(g: Loom, rig: Rig, head: Joint, look: Look) {
  const { gown, role } = look, bride = role==="bride", witness = role==="witness";
  const hero = bride || witness;
  const w = witness ? .96 : role==="viola" ? .986 : role==="guest" ? 1.033 :
    gown ? 1 : role==="piano" ? 1.119 : role==="violin" ? 1.044 : 1.073;
  const cellist=role==="cello";
  const jaw = cellist ? 1.16 : witness ? 1.055 : role==="viola" ? .96 : role==="piano" ? 1.189 :
    role==="violin" ? 1.119 : gown ? 1.009 : 1.098;
  const skull: Ring[] = [
    [1.441,.003,.006,.042],[1.446,cellist ? .029 : .024,.034,.039],[1.454,(cellist ? .039 : .036)*jaw,.059,.024],
    [1.468,.049*jaw,.072,.015],[1.483,.057*jaw,.081,.01],[1.501,.066*w,.088,.004],
    [1.521,.072*w,.093,0],[1.543,.076*w,.099,-.006],[1.561,.076*w,.099,-.008],
    [1.581,.075*w,.102,-.007],[1.604,.076*w,.101,-.006],[1.625,.074*w,.095,-.008],
    [1.649,.064*w,.082,-.012],[1.668,.044*w,.060,-.016],[1.681,.013,.02,-.014],[1.682,.001,.002,-.014],
  ];
  // Unevenly spaced stations need derivatives per metre to avoid hard rings
  // at the jaw and brow. Return half width, half depth and skull centre.
  function sample(y: number): Point {
    const end = skull.length-1;
    let k=0;
    while (k<end-1 && y>skull[k+1][0]) k++;
    const a=skull[max(0,k-1)],b=skull[k],c=skull[k+1],d=skull[min(k+2,end)];
    const h=c[0]-b[0], t=clamp((y-b[0])/h), q=t*t;
    const field = (i: 1|2|3) => {
      const m=(c[i]!-a[i]!)*h/(c[0]-a[0]), n=(d[i]!-b[i]!)*h/(d[0]-b[0]);
      return b[i]!+(c[i]!-b[i]!)*q*(3-2*t)+t*(1-t)*(m*(1-t)-n*t);
    };
    return [field(1),field(2),field(3)];
  }
  const width = gown ? .009 : cellist ? .0096 : .0116;
  function planes(x: number,y: number) {
    const ax=abs(x), orbit=bell(ax-.031,.021);
    const cheek = (witness ? .0066 : gown ? .0053 : .0039)*bell(ax-.042,.025)*bell(y-(witness ? 1.541 : 1.537),.026)
      -(witness ? .0035 : .00056)*bell(ax-.05,.019)*bell(y-1.506,.023);
    const brow = orbit*(.0032*bell(y-1.586,.011)-.0106*bell(y-1.566,.014))
      -.0024*bell(ax-.051,.012)*bell(y-1.569,.01);
    // Lower orbital fat pad and the curved hollow beneath it. A crease
    // turns from the nose wing into the upper corner of the mouth.
    const trough=bell(ax-.029,.017)*(.00166*bell(y-1.55-.14*(ax-.024),.0064)
      -.00091*bell(y-1.545-.14*(ax-.024),.0046));
    const cheekLine=ax-.017-.57*(1.514-y)+.003*bell(y-1.515,.009);
    const furrow=(gown ? .00115 : .00183)*bell(y-1.502,.017)*
      (bell(cheekLine-.006,.009)-bell(cheekLine,.0039));
    const chin = .0033*bell(x,.027)*bell(y-1.461,.013)-.0011*bell(x,.018)*bell(y-1.475,.007);
    const muzzle = .0063*bell(x,.024)*bell(y-1.492,.014)
      +.0019*bell(ax-.004,.0027)*bell(y-1.504,.006)
      -.0024*bell(ax-.025-(1.489-y)*.48,.004)*bell(y-1.496,.016);
    const bridge = (.0093*bell(y-1.546,.036)+.0057*bell(y-1.531,.024))*bell(x,width);
    const alae = .0098*bell(ax-.0108,.0052)*bell(y-1.517,.0064)
      +.0091*bell(x,.009)*bell(y-1.524,.0088)
      +.0055*bell(x,.0034)*bell(y-1.514,.004)
      -.0015*bell(ax-.007,.0027)*bell(y-1.514,.0024);
    return cheek+brow+chin+muzzle+bridge+alae+trough+furrow;
  }
  const face = (x: number,y: number) => {
    const [r,d,z]=sample(y);
    const co=sqrt(max(0,1-(x/r)**2));
    return z+(d+planes(x,y))*co;
  };
  const lower=rig.joint("lower lip",head,[0,1.484,.091]);
  g.bind(head,lower,(x,y,z)=>ease((1.495-y)/.019)*ease((z+.009)/.087)
    *(.52+.47*bell(x,.041))).dye(look.skin,skin).patch(hero ? 126 : 68,hero ? 96 : 56,(u,v) => {
    // Place most of the vertices in the front 90 degrees, especially around
    // the 2 mm change in curvature between an ala and a nostril.
    const m=u*2-1, a=PI*(.32*m+.68*m*m*m);
    const y= v<.72 ? 1.441+v*.21 : 1.5922+(v-.72)*.32071;
    const [r,d,z]=sample(y),x=r*sin(a),ax=abs(x), front=max(0,cos(a));
    const orbit=bell(ax-.032,.022)*bell(y-1.57,.018);
    const lid=bell(ax-.034,.017)*bell(y-1.577,.007);
    const under=bell(ax-.03,.017)*bell(y-1.553,.004);
    const side=bell(ax-.012,.0057)*bell(y-1.53,.019);
    const hollow=bell(ax-.026,.007)*bell(y-1.486,.009);
    const hairline=ease((y-1.606)/.038);
    const blush=bell(ax-.044,.02)*bell(y-1.536,.019);
    const temple=bell(ax-.064,.013)*bell(y-1.572,.044);
    const shade=.84+.16*front-(.217*orbit+.235*lid+.118*under+.092*side+.128*hollow+.042*blush+.107*temple)*front
      -.23*hairline-.12*bell(x,.024)*bell(y-1.476,.005);
    const flush=.51*blush+.27*orbit+.36*bell(x,.015)*bell(y-1.52,.012)+.23*hollow;
    const pores=.014*cos(984*y+sin(a*48))+.011*sin(941*x+728*y)
      +.014*sin(291*x+131*y)*sin(307*y+7*a)+.021*cos(193*y+a*29)*blush;
    const spray=(.32*bell(x,.013)*bell(y-1.547,.046)+.21*blush+.38*under)*front;
    const beard=!gown && role!=="chef" ? ease((1.513-y)/.047)*ease((ax-.016)/.02) : 0;
    return [x,y,z+d*cos(a)+front*planes(x,y),shade+pores-.063*beard+.113*ease((1.496-y)/.044),spray,flush-.069*beard];
  },true);

  const lids: Joint[]=[], brows: Joint[]=[], pupils: Joint[]=[];
  for (const s of [-1,1]) {
    // Small pores, freckles and the soft brown opening under each ala.
    if (hero) {
      for (let j=0;j<21;j++) {
        const x=s*(.012+.044*(.5+.5*sin(71.1*j+s))), y=1.54+.01*cos(j*19.7+3*s);
        const r=.00025+.00033*(.5+.5*sin(j*5.3));
        g.bind(head).dye(bride ? 0xa76b53 : 0x774130,skin).drop([x,y,face(x,y)+.0001],[r,r*.88,.00034],5,3);
      }
    }
    g.bind(head).dye(bride ? 0x8e4e40 : 0x693829,skin).patch(10,4,(u,v) => {
      const x=s*(.0041+.0076*u), y=1.5136+.0013*u+(v-.5)*.00235*sin(PI*u);
      return [x,y,face(x,y)+.00057,.69+.3*v];
    });
    const ear=.075*w*s;
    g.dye(look.skin,skin).drop([ear,1.539,-.006],[.012,.027,.016],11,7,-s*.14);
    g.dye(gown ? 0x99503d : 0x753e2f,skin).drop([ear+.006*s,1.54,.001],[.005,.015,.006],8,5);
    const rim: Point[]=[[ear,1.519,.005],[ear+s*.009,1.536,.009],[ear+s*.008,1.555,.006],
      [ear+s*.002,1.56,-.006],[ear,1.55,-.015],[ear+.005*s,1.543,-.013]];
    g.dye(look.skin,skin).tube(rim,[.0023,.0035,.0025,.0011],5,10);
    if (gown) {
      const h=witness ? .046 : .033;
      g.dye(gold,gilt).tube([[ear,1.521,.009],[ear+s*.004,1.505,.011],[ear,1.521-h,.012]],.00096,5);
      g.dye(pearl,shades.pearl).drop([ear,1.521,.011],[.0043,.0044,.0043],8,5);
      g.dye(witness ? 0xc62a36 : look.trim,lacquer).drop([ear,1.519-h,.012],[.005,.009,.005],10,6);
    }

    const xx=s*.031, yy=1.565;
    const eye=rig.joint("palpebral opening",head,[xx,yy-.001,.082]);
    const pupil=rig.joint("focus",eye,[xx,yy+.001,.087]);
    lids.push(eye); pupils.push(pupil);
    const line=(u:number,upper:boolean) => yy+(witness ? .0042 : .002)*(u-.5)+(upper ? (witness ? .0049 : .00585) : -.00442)
      *sin(PI*u)*(1+(upper ? .151 : -.126)*cos(PI*u));
    const edgeX=(u:number) => s*(.0145+.032*u);
    const dome=(x:number,y:number) => {
      const u=(abs(x)-.0145)/.032;
      return .089-.019*u+.0074*sin(PI*u)-(y-yy)**2/.047;
    };
    const slices=hero ? 26 : 16;
    g.bind(eye).dye(0xe3d3c3,skin).patch(slices,6,(u,v) => {
      const x=edgeX(u), y=mix(line(u,false),line(u,true),v);
      return [x,y,dome(x,y),.52+.46*sin(u*PI)*sin(v*PI*.88),0,.55*(1-sin(u*PI))];
    });
    // One continuous corneal cap: the pupil, iris and limbus share
    // vertices. Very close, overlaid discs alternated depth in the silver.
    const ring=[.009,.32,.546,.614,.651,.817,.899,.953,1];
    const dark=[.029,.026,.039,.085,.547,.833,.648,.127,.079];
    g.bind(pupil).dye(bride ? 0x644931 : 0x653d28,shades.velvet).patch(hero ? 32 : 16,8,(u,v)=>{
      const i=Math.round(v*8), r=ring[i], a=u*tau;
      const x=xx+.00647*r*sin(a),y=yy+.00037+.00519*r*cos(a);
      const ray=1+.137*sin(23*a)+.073*cos(17*a+v*7);
      return [x,y,dome(x,y)+.00051+.00036*(1-r*r),dark[i]*ray*(1-.216*cos(a))];
    },true);
    g.dye(0xfff8ec,shades.pearl).drop([xx-.0022,yy+.0023,dome(xx-.0022,yy+.0023)+.0013],
      [.00138,.00113,.00069],8,4);
    if(hero) {
      const x=edgeX(.028), y=line(.028,false);
      g.bind(eye).dye(0xb86a5c,onyx).drop([x,y+.00047,dome(x,y)+.00026],[.00161,.00111,.00074],7,5);
      const crease=Array.from({length:19},(_,i):Point=>{
        const t=(i+1)/20, X=edgeX(t), Y=line(t,true)+.0046+.0013*sin(t*PI);
        return [X,Y,.54*dome(X,line(t,true))+.46*face(X,Y)+.00184];
      });
      g.bind(eye,head,()=>.49).dye(bride ? 0x864636 : 0x66322a,skin)
        .tube(crease,[.00003,.00058,.00053,.00009],5);
    }
    for (const upper of [false,true]) {
      // The inner rim follows the blink. The surrounding tissue remains on
      // the skull, closing over the cornea instead of leaving a vacant hole.
      g.bind(eye,head,(_x,_y,_z,_u,v)=>v).dye(look.skin,skin).patch(slices,6,(u,v)=>{
        const x=edgeX(u)+s*(u-.5)*v*.0075;
        const y0=line(u,upper);
        const side=upper ? 1 : -1;
        const y=y0+v*side*(.005+.0047*sin(PI*u));
        const z=mix(dome(edgeX(u),y0)+.00071,face(x,y)-.00068,v)
          +.00189*sin(v*PI)-.00033*bell(v-.69,.14);
        return [x,y,z,(upper ? .79 : .89)+.093*v+.104*sin(v*PI)-.066*bell(v-.68,.14),0,.21];
      });
      const edge=Array.from({length:slices+1},(_,i): Point=>{
        const f=i/slices,x=edgeX(f),y=line(f,upper);
        return [x,y,dome(x,y)+.00088];
      });
      g.bind(eye).dye(upper ? (bride ? 0x361d19 : 0x342022) : (gown ? 0x8c554a : 0x804f47),upper ? shades.velvet : skin)
        .tube(edge,upper ? [.00033,.00107,.00143,.00083] : [.00021,.00039,.00026],5);
      if (hero && upper) for (let i=4;i<slices;i++) {
        const [x,y,z]=edge[i], f=i/slices;
        g.dye(0x23161a).tube([[x,y,z],[x+.0017*s*f,y+.0007,z+.003],[x+.0031*s*f,y+.0027*f,z+.004]],
          [.00051,.00034,.00008],4);
      }
    }
    const brow=rig.joint("brow",head,[xx,1.589,.088]);
    brows.push(brow);
    const arch=(u:number) => (bride ? 1.588-.004*u : 1.584+.001*u)
      +(witness ? .004 : .0056)*sin(PI*u)+s*(witness ? .0015 : .00064);
    g.bind(brow).dye(look.hair).patch(19,4,(u,v) => {
      const x=s*(.012+.046*u);
      const y=arch(u)+v*(.0062-.0052*u)*(.38+.62*ease(u*8));
      return [x,y,face(x,y)+.00165,1.38+.52*sin(u*93+v*4)+1.17*ease(1-u*7)];
    });
    if (hero) for (let i=0;i<25;i++) {
      const u=i/25, x=s*(.012+.046*u), y=arch(u);
      const b=x+s*(.002+.003*u), h=y+.0064*(1-u)+.001*sin(i*54);
      g.dye(i%3 ? look.hair : look.glint).tube([[x,y-.00052,face(x,y)+.00187],[b,h,face(b,h)+.0016]],[.00048,.00012],4);
    }
  }
  g.bind(head);
  if (witness) g.dye(0x4c2422,skin).drop([.036,1.501,face(.036,1.501)+.0006],[.0021,.0021,.0012],7,4);
  if (bride) {
    const tear=Array.from({length:11},(_,i): Point=>{
      const x=-.038-.003*sin(PI*i/10),y=1.559-i*.0034;
      return [x,y,face(x,y)+.00054];
    });
    g.dye(0xbe8768,onyx).tube(tear,[.00067,.0011,.00084],5);
    g.dye(0xddaf91,onyx).drop(tear[10],[.00176,.0034,.0023],8,6);
  }

  // Link both lips to the same mouth corners, leaving the middle free to
  // part on a breath. The weight falls to zero at the philtrum.
  const corners=bride ? rig.joint("smile",head,[0,1.488,.091]) : undefined;
  const lift=(x:number)=>corners ? (x/.024)**2 : 0;
  const seam=(a:number)=>1.488-.00058*cos(PI*2*a)+(witness ? -.002 : -.00098)*a*a+.00068*a;
  g.bind(head,corners,lift).dye(bride ? 0x532827 : 0x541923).patch(24,4,(u,v)=>{
    const a=2*u-1,x=.024*a,y=seam(a)+(v-.63)*(bride ? .0098 : .0061)*(1-a*a);
    return [x,y,face(x,y)+.0021,.72+.24*v];
  });
  if(bride) {
    // The exposed strip below the upper lip on an intake of breath.
    g.dye(0xc8a58c,skin).patch(22,4,(u,v)=>{
      const a=2*u-1,x=.0158*a,y=seam(x/.024)+(.00163*v-.00121)*(1-a*a)+.00021*abs(sin(2*PI*a));
      return [x,y,face(x,y)+.00153,.43+.24*(1-a*a)-.091*abs(cos(PI*2*a))**12];
    });
  }
  for (const top of [false,true]) {
    g.bind(top ? head : lower,corners,lift).dye(look.lip, lacquer).patch(hero ? 36 : 20,8,(u,v)=>{
      const a=2*u-1, x=.024*a, k=1-a*a;
      const bow=top ? .005+.0021*bell(abs(a)-.32,.22) : -.00695;
      const gap=bride ? .00079 : .00023;
      const y=seam(a)+k*((top ? gap : -gap)+bow*v);
      const swell=.0028+.0024*sin(PI*v)-.0028*v**3;
      const z=face(x,y)+.0012+k*(swell+.00019*cos(a*48+v));
      const sheen=top ? 0 : .37*bell(a-.12,.42)*bell(v-.39,.115);
      return [x,y,z,(top ? .83 : 1.08)+.071*sin(a*64)-.15*v+sheen];
    });
  }
  if (role==="piano" || role==="chef" || role==="attendant") for (const s of [-1,1]) {
    g.bind(head).dye(look.hair).tube([[.001*s,1.503,.099],[.015*s,1.501,.097],[.029*s,1.493,.084],[.033*s,1.48,.077]],
      [.003,.006,.004,.0005],7,10);
  }
  return {lids,brows,pupils,lower,corners};
}
