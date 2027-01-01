// The house quartet. All measurements and hand targets use the same plans
// as the soundboards, so changing a scale length also changes the fingering.
import * as THREE from "three";
import { abs, cos, ease, Loom, mix, PI, Rig, shades, sin, tau, vec } from "./company-atelier";
import type { Joint, Look, Point } from "./company-atelier";
import { pastry } from "./company-pass";
import { sides } from "./company-costume";
import type { Side } from "./company-costume";

export type Reach = (side: Side, wrist: Point, fingers: Point, pole: Point, roll: number, palmOut?: boolean, grip?:THREE.Quaternion) => void;
const ebony = 0x160f1c, gilt = 0xd3a765, ivory = 0xf3e3c4, mahogany = 0x512024, steel = 0xbfcbca;
const { lacquer, silk, silver, pearl } = shades;
const hall = 0x143032;

function cabinet(g: Loom, [x,y,z]: Point, [w,h,d]: Point) {
  const b = Math.min(.008,w*.1,h*.18,d*.1);
  const section = (a: number) => Math.sign(a)*Math.pow(abs(a),.105);
  const bands = [[0,.001],[0,.968],[b,.999],[h-b,.999],[h,.968],[h,.001]];
  g.patch(12,5,(u,v) => {
    const a = tau*u+PI/12, [height,r] = bands[Math.round(v*5)];
    return [x+w*.5*r*section(sin(a)),y+height-h/2,z+d*.5*r*section(cos(a))];
  },true);
}

function stool(g: Loom, floor: number) {
  for (const s of sides) for (const f of sides) {
    g.dye(mahogany,lacquer).loft([[floor,.018,.018,.16*f,.174*s],[floor+.034,.026,.026,.159*f,.173*s],
      [.55,.017,.017,.148*f,.168*s],[.76,.028,.028,.14*f,.164*s],[.824,.023,.023,.14*f,.164*s]],10);
    g.dye(gilt,shades.gilt).tube([[.17*s,.52,.151*f],[.17*s,.539,.15*f]],.023,8);
  }
  cabinet(g.dye(mahogany,lacquer),[0,.786,0],[.422,.075,.37]);
  cabinet(g.dye(0x673136,silk),[0,.835,0],[.431,.083,.378]);
  cabinet(g.dye(gilt,shades.gilt),[0,.812,0],[.439,.009,.381]);
}

function piano(g: Loom, rig: Rig, floor: number) {
  stool(g,floor);
  // The case faces local -Z, towards the pianist.
  cabinet(g.dye(mahogany,lacquer),[0,floor+.631,.934],[1.372,1.251,.425]);
  cabinet(g.dye(hall,lacquer),[0,floor+.951,.722],[1.321,.524,.082]);
  for (const s of sides) {
    for (const [x,width,tint] of [[.649,.069,mahogany],[.601,.012,gilt],[.565,.005,gilt]]) {
      cabinet(g.dye(tint,tint===gilt ? shades.gilt : lacquer),[s*x,floor+.952,.665],[width,.526,.051]);
    }
    g.dye(mahogany,lacquer).loft([[floor,.052,.052,.476,.641*s],[floor+.129,.046,.046,.476,.641*s],
      [floor+.42,.031,.031,.476,.641*s],[floor+.56,.052,.052,.476,.641*s],[floor+.619,.05,.05,.476,.641*s]],12,2);
    g.dye(gilt,shades.gilt).tube([[s*.64,floor+.06,.477],[s*.64,floor+.086,.477]],.051,9);
  }
  for (let i=0;i<39;i++) {
    const a = (i/38-.5)*2.05;
    g.dye(gilt,shades.gilt).tube([[.11*sin(a),floor+.807,.663],[.617*sin(a),floor+.841+.337*cos(a),.663]], [ .0015,.004 ],5);
  }
  for (const [y,h,tint] of [[1.23,.056,mahogany],[1.273,.013,gilt],[1.309,.06,ebony]]) {
    cabinet(g.dye(tint,tint===gilt ? shades.gilt : lacquer),[0,floor+y,.914],[1.425,h,.509]);
  }
  cabinet(g.dye(mahogany,lacquer),[0,floor+.66,.542],[1.393,.115,.383]);
  cabinet(g.dye(ebony,lacquer),[0,floor+.716,.545],[1.308,.026,.369]);
  cabinet(g.dye(gilt,shades.gilt),[0,floor+.642,.349],[1.34,.011,.013]);
  // The twenty-two keys in the current register have independent pivots. At the
  // bottom of each stroke the key and fingertip descend the same distance.
  const keys = new Map<number,ReturnType<Rig["joint"]>>();
  const keyY = floor+.757;
  for (let i=0;i<52;i++) {
    const x = (i-25.5)*.0245;
    if (i>=15 && i<=36) {
      const key = rig.joint("ivory",rig.base,[x,keyY,.649]);
      keys.set(i,key);
      g.bind(key);
    }
    cabinet(g.dye(ivory,pearl),[x,keyY-.016,.509],[.0235,.032,.251]);
    g.bind(rig.base);
    if (![1,4].includes(i%7) && i<51) cabinet(g.dye(ebony,lacquer),[x+.01225,keyY+.014,.566],[.014,.032,.154]);
  }
  for (let i=-1;i<=1;i++) {
    g.dye(gilt,shades.gilt).tube([[i*.075,floor+.076,.741],[i*.075,floor+.025,.605],[i*.075,floor+.047,.51]],[.009,.012,.019],9);
  }
  return (time: number, reach: Reach) => {
    const beat = time*1.5;
    for (const key of keys.values()) key.rotation.x = 0;
    for (const s of sides) {
      const phase = beat*(s>0 ? 1 : 2);
      const sub = phase%1;
      const index = (s>0 ? 31 : 20) + Math.round(3*sin(Math.floor(phase)*1.391));
      const next = (s>0 ? 31 : 20) + Math.round(3*sin((Math.floor(phase)+1)*1.391));
      const x = (mix(index,next,ease((sub-.58)/.42))-25.5)*.0245;
      const press = ease(sub*6)*ease((.66-sub)*6);
      const key = keys.get(index);
      if (key) key.rotation.x = -.05*press;
      reach(s,[x,keyY+.097-.017*press,.327],[0,-.083,.109],[s*.54,-.91,-.2],s*PI*.83);
    }
  };
}

function strings(g: Loom, rig: Rig, role: Look["role"], floor: number, spine:Joint, head:Joint) {
  const cello = role === "cello", scale = cello ? 1.983 : role==="viola" ? 1.105 : 1;
  if (cello) stool(g,floor);
  const start = vec(cello ? [0,.645,.275] : [.041,1.424,.033]);
  const axis = vec(cello ? [.145,.986,-.088] : [.639,-.124,.76]).normalize();
  // The treble bout rolls down away from the chin. Both the bridge and
  // the hair turn with it, leaving the right wrist below the jaw.
  const across = new THREE.Vector3().crossVectors(axis,vec(cello ? [0,0,1] : [0,1,0])).normalize();
  if (!cello) across.applyAxisAngle(axis,role==="viola" ? .673 : .591);
  const normal = new THREE.Vector3().crossVectors(across,axis);
  function p(x: number, y: number, z: number): Point {
    return [start.x+scale*(x*across.x+y*axis.x+z*normal.x),
      start.y+scale*(x*across.y+y*axis.y+z*normal.y), start.z+scale*(x*across.z+y*axis.z+z*normal.z)];
  }
  const rest=cello ? rig.base : rig.joint("chin rest",rig.base,p(.03,.027,.04));
  g.bind(rest);
  if (cello) {
    const [x,,z] = p(0,-.022,0);
    g.dye(steel,silver).tube([[x-.023,floor+.006,z],p(0,.017,0)],.005,8);
    g.dye(ebony).drop([x-.023,floor+.005,z],[.016,.007,.016],8,4);
  } else {
    // A shallow ebony chin rest, supported over the lower block by two
    // nickel clamps. The concave lip sits just under the turned jaw.
    g.dye(ebony,lacquer).patch(16,5,(u,v) => {
      const a = tau*u, r = sin(PI*v);
      const x = .032+.043*r*sin(a), y = .027+.025*r*cos(a);
      return p(x,y,.035+.006*(2*v-1)+.006*r*r);
    },true);
    for (const x of [.016,.038]) {
      g.dye(steel,silver).tube([p(x,.03,-.019),p(x,.004,-.018),p(x,.004,.034),p(x,.023,.036)],.0017,5);
    }
  }
  const ribs = [0,.048,.077,.095,.101,.097,.079,.071,.055,.054,.058,.076,.074,.082,.083,.076,.053,.031,0];
  function width(u: number) {
    const o = (ribs.length-1)*u, i = Math.floor(o), j = Math.min(i+1,ribs.length-1);
    return mix(ribs[i],ribs[j],o-i);
  }
  // Bookmatched spruce, grooved bouts, a maple rib and double purfling.
  for (const s of sides) {
    g.dye(s>0 ? 0xc15a26 : 0x903012,lacquer).patch(18,36,(u,v) => {
      const f = 2*u-1, z = .018 + .014*(1-f*f)*sin(PI*v);
      const [x,y,w] = p(width(v)*f,.356*v,s*z);
      return [x,y,w,(.67+.28*(1-f*f)+.061*sin(83*u+4*v))*(.83+.17*sin(PI*v))];
    });
    g.dye(0x6a200e,lacquer).patch(5,36,(u,v) => p(s*width(v)*.973,.356*v,.036*(u-.5)));
    for (let k=0;k<2;k++) {
      const edge = Array.from({length:37},(_,i) => p(s*width(i/36)*(1-k*.045),.356*i/36,.0185+k*.0013));
      g.dye(k ? ebony : 0xe89847,lacquer).tube(edge,.00135*scale,5);
    }
    const f: Point[] = [[.047,.121,.029],[.039,.113,.03],[.037,.123,.031],[.043,.156,.029],[.037,.181,.03],
      [.033,.197,.029],[.032,.207,.029],[.038,.207,.028]];
    g.dye(ebony).tube(f.map(([x,y,z]) => p(x*s,y,z)), [.003,.001,.002,.0036,.002,.001,.0025],5,14);
    g.drop(p(s*.045,.119,.029),[.0032*scale,.0032*scale,.0032*scale],7,4);
    g.dye(0xe9ac63,lacquer).tube([p(.018*s,.152,.029),p(.014*s,.152,.048)],.0034*scale,7);
  }
  g.dye(0xb35c29,lacquer).tube([p(0,.313,0),p(0,.368,.012),p(0,.53,.022),p(0,.552,.026)],
    [.025*scale,.016*scale,.012*scale,.011*scale],10);
  g.dye(ebony,lacquer).patch(6,7,(u,v) => p((u-.5)*(.042-v*.021),.21+.308*v,.042-.013*v-.003*(u*2-1)**2));
  g.patch(8,5,(u,v) => p((u-.5)*(.017+.015*v),.009+.091*v,.028+.013*v-.004*(u*2-1)**2));
  g.dye(0xe6b878,lacquer).tube([p(-.022,.152,.047),p(0,.152,.05),p(.022,.152,.047)],.003*scale,6);
  for (let i=0;i<4;i++) {
    const s = i%2 ? 1 : -1, a = (i-1.5)*.0075;
    g.dye(steel,silver).tube([p(a,.068,.04),p(a,.152,.051),p(a*.66,.523,.03)],.00052*scale,4);
    g.dye(ebony,lacquer).tube([p(-.011*s,.51+i*.013,.023),p(.027*s,.51+i*.013,.023)],.0028*scale,6);
    g.drop(p(.029*s,.51+i*.013,.023),[.006*scale,.007*scale,.006*scale],7,4);
  }
  const scroll = Array.from({length:18},(_,i) => {
    const a = i/17*PI*3, r = .017-.011*i/17;
    return p(0,.57-sin(a)*r,.026+r*cos(a));
  });
  g.dye(0x903415,lacquer).tube([p(0,.541,.024),...scroll],.009*scale,7);
  const contact=.172, height=.051-.021*(contact-.152)/(.523-.152);
  const bow = rig.joint("pernambuco bow",rest,p(0,contact,height));
  const sign = cello ? -1 : 1;
  const onBow = (d: number, h: number) => p(sign*d/scale,contact,height+h/scale);
  g.bind(bow).dye(0x6d2916,lacquer).tube([onBow(-.355,.013),onBow(-.18,.02),onBow(.15,.022),onBow(.361,.016)],[.0038,.004,.0045,.005],7,12);
  g.dye(ivory,silk).tube([onBow(-.354,.001),onBow(.319,.001)],.0027,6);
  g.dye(ebony,lacquer).tube([onBow(.304,.009),onBow(.346,.009)],.011,8);
  g.dye(ivory,pearl).tube([onBow(-.352,.001),onBow(-.355,.014)],.0036,6);
  g.dye(gilt,shades.gilt).tube([onBow(.302,.014),onBow(.317,.014)],.007,7);
  const viola=role==="viola", off = viola ? .32 : cello ? -.117 : 0;
  const direction = new THREE.Vector3(), frog = new THREE.Vector3();
  const grip=new THREE.Quaternion(), base=new THREE.Quaternion();
  const fingerSeat=new THREE.Vector3(0,-.096,.031),offset=new THREE.Vector3();
  // The grip is oblique. The heel of the thumb faces the player, the index
  // reaches over the lapping and the wrist trails the frog along the bow.
  const frame=new THREE.Matrix4();
  if(cello) frame.makeBasis(across,axis,normal);
  else frame.makeBasis(across,normal,axis.clone().negate());
  base.setFromRotationMatrix(frame);
  if(!cello) base.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.022,0,-.663)));
  const stopped = new THREE.Quaternion().setFromRotationMatrix(
    frame.makeBasis(axis,normal.clone().negate(),across.clone().negate()));
  const fingerOffset = new THREE.Vector3(0,-.108,cello ? .053 : .046).applyQuaternion(stopped);
  const wrist:Point=[0,0,0];
  const roll=new THREE.Quaternion(), neck=new THREE.Vector3(), palm=new THREE.Quaternion();
  const axisZ=new THREE.Vector3(0,0,1);
  const carry=(v:THREE.Vector3)=>v.sub(rest.rest).applyQuaternion(rest.quaternion).add(rest.position);
  return (time: number, reach: Reach) => {
    const beat = time*1.5+off;
    const phase=PI*beat*(viola ? .5 : 1);
    const pressure=.87+.117*cos(beat*2*PI/3);
    const stroke=.924*sin(phase)-.076*sin(3*phase);
    const slide = (cello ? .124 : viola ? .12 : .137)*stroke*pressure+.012*sin(beat*PI/3);
    if(!cello) {
      // A moving soundboard, fingerboard and bow frame share a virtual
      // pivot just below the jaw. Both wrist targets follow that frame.
      rest.position.set(.002,.004,.086).applyQuaternion(head.quaternion).add(head.position)
        .applyQuaternion(spine.quaternion).add(spine.position);
      rest.rotation.set(.026*sin(phase-.22),.056*cos(phase+.18),.031*stroke,"YXZ");
    }
    const tilt = cello ? .075*sin(beat*PI/3)
      : viola ? -.013+.081*sin(beat*PI*.52) : .057+.068*sin(beat*PI/3);
    bow.quaternion.setFromAxisAngle(axis,tilt);
    direction.copy(across).applyQuaternion(bow.quaternion);
    bow.position.copy(bow.rest).sub(rest.rest).addScaledVector(direction,sign*slide);
    grip.copy(bow.quaternion).multiply(base).multiply(roll.setFromAxisAngle(axisZ,.126*cos(phase)));
    frog.copy(bow.position).add(rest.rest).addScaledVector(direction,sign*.322);
    frog.addScaledVector(offset.copy(normal).applyQuaternion(bow.quaternion),.012);
    frog.sub(offset.copy(fingerSeat).applyQuaternion(grip));
    carry(frog);
    grip.premultiply(rest.quaternion);
    wrist[0]=frog.x; wrist[1]=frog.y; wrist[2]=frog.z;
    const finger = p(0,.425+.021*sin(PI*beat*.5)+.002*sin(28*time),.036);
    reach(-1,wrist,[0,-1,0],cello ? [-.85,-.94,-.12] : [-1,-.51,-.12],0,false,grip);
    carry(neck.set(...finger).sub(fingerOffset));
    reach(1,[neck.x,neck.y,neck.z],[0,1,0],cello ? [.26,-1,.21] : [.43,-1,.09],
      0,false,palm.copy(rest.quaternion).multiply(stopped));
  };
}

function service(g: Loom, rig: Rig) {
  // Measured to the west edge of the steel prep bench in the kitchen.
  g.dye(steel,silver).loft([[.922,.064,.064,.487],[.936,.078,.078,.487],[.958,.116,.116,.487],
    [1.011,.156,.156,.487],[1.034,.162,.162,.487],[1.04,.151,.151,.487]],28,2);
  g.dye(0xf2d198,pearl).drop([0,1.012,.487],[.145,.019,.145],24,6);
  const whisk = rig.joint("whisk",rig.base,[0,1.066,.477]);
  g.bind(whisk).dye(mahogany,lacquer).tube([[0,1.045,.477],[-.104,1.24,.411]],.013,9);
  for (let i=0;i<5;i++) {
    const a = i*PI/5;
    g.dye(steel,silver).tube([[0,1.055,.477],[.026+.035*sin(a),1.015,.492+.035*cos(a)],
      [.044,.986,.49],[.026-.035*sin(a),1.015,.492-.035*cos(a)],[0,1.055,.477]],.0018,5,10);
  }
  return (time: number, reach: Reach) => {
    whisk.position.copy(whisk.rest);
    whisk.position.x += .047*sin(time*7);
    whisk.position.z += .036*cos(time*7);
    reach(-1,[-.11+whisk.position.x,1.232,.348+whisk.position.z-.477],[.033,-.055,.09],[-1,-.27,-.24],.52);
    reach(1,[.203,1.073,.355],[-.087,-.056,.089],[1,-.75,-.47],-1.12);
  };
}

export function parts(g: Loom, rig: Rig, look: Look, floor: number, spine:Joint, head:Joint) {
  g.bind(rig.base);
  switch (look.role) {
    case "chef": return service(g,rig);
    case "commis": return pastry(g,rig);
    case "piano": return piano(g,rig,floor);
    case "violin":
    case "viola":
    case "cello": return strings(g,rig,look.role,floor,spine,head);
    default: return null;
  }
}
