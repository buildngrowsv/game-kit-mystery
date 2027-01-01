// Room 00 • The players at the Hotel Pelagos, in metres. Authored facing +Z.
// The score, both mirrors, the shutter replay and a restored save sample the
// same absolute clock. No per-frame integration or hidden animation state.
import * as THREE from "three";
import { abs, cos, ease, Loom, makeCloth, max, min, PI, Rig, sin, sqrt, tau } from "./company-atelier";
import type { Joint, Look, Point } from "./company-atelier";
import { sculptHead } from "./company-faces";
import { armLength, foreLength, tailor } from "./company-costume";
import type { Arm } from "./company-costume";
import { parts } from "./company-orchestra";
import { bridalNet } from "./company-lace";
import type { Reach } from "./company-orchestra";
import { palmShade } from "./company-contact";
import { sommelier } from "./company-service";
import { serviceRoute } from "./service";

type Ending = "rescue" | "accuse" | "lost";
type Role = Look["role"];
type Mark = [role: Role, x: number, z: number, yaw: number];
const aisle={x:-3.38,z:2.64};
const behindScreen={x:-4.15,z:5.88};
const place: Mark[] = [
  ["bride",aisle.x,aisle.z,Math.atan2(.005-aisle.x,1.06-aisle.z)], ["witness",4.15,.25,Math.atan2(-4.15,-2.25)],
  ["violin",-4.43,-2.62,.947], ["viola",-4.0,-4.2,.69],
  ["piano",-5.69,-3.95,-PI*.5], ["cello",-5.9,-2.36,1.04],
  ["guest",4.86,5.61,0], ["partner",4.86,6.19,PI], ["chef",-5.92,-10,PI*.5],
  ["attendant",4.34,-6,0], ["commis",-4.48,-11.54,Math.atan2(-.1,-.68)],
];
const wardrobe: Record<Role, [gown: boolean,silk: number,trim: number,skin: number,hair: number,glint: number,lip: number]> = {
  bride: [true,0xe6d2b8,0xffe5be,0xc28b73,0x271b1a,0x5b4336,0x9e4c46],
  witness: [true,0x78101c,0xd2a460,0xb97760,0x201517,0x352422,0x99182c],
  violin: [false,0x172536,0x314956,0x94593e,0x180e13,0x352422,0x69292d],
  viola: [true,0x14594f,0xdeb16c,0xeeae7e,0x7d391c,0xa95d2f,0xa92835],
  piano: [false,0x231627,0x62253b,0xc27a52,0x796f6c,0xd5cbc0,0x8b4642],
  cello: [false,0x101c21,0x203c3d,0xe6a979,0x35221b,0x604231,0x9b483c],
  guest: [true,0x144c68,0xcbcecc,0x915439,0x130e16,0x362633,0x95263a],
  partner: [false,0x352239,0x743348,0xe5a075,0x5d3422,0x855531,0x9e4943],
  attendant: [false,0x14141b,0x312a33,0xb97650,0x372829,0x8b7972,0x863a32],
  commis: [false,0xeee4d3,0x24353c,0x935f41,0x231d18,0x52383a,0x834e39],
  chef: [false,0xffefd7,0x722536,0xaa694c,0x282127,0x453b3a,0x76312b],
};

const down = new THREE.Vector3(0,-1,0);
const palmAxis = new THREE.Vector3(0,1,0);
const chestCurl=[.156,.081,.068,.127,.028], freeCurl=[.204,.418,.295,.143,.109];

// Solve the two segment reach in rest space, then take parent transforms
// back out. This also keeps the palm registered while the shoulders breathe.
function contact(spine: Joint, arms: Arm[], hero:boolean): Reach {
  const upper = new THREE.Quaternion(), lower = new THREE.Quaternion(), hand = new THREE.Quaternion();
  const shoulder = new THREE.Vector3(), axis = new THREE.Vector3(), normal = new THREE.Vector3();
  const direction = new THREE.Vector3(), twist = new THREE.Quaternion(), fore = new THREE.Vector3();
  const basis = new THREE.Matrix4(), forward = new THREE.Vector3(0,0,1);
  return (s, wrist, fingers, pole, roll, palmOut, grip) => {
    const a = arms[s < 0 ? 0 : 1];
    shoulder.copy(a.arm.rest).sub(spine.rest).applyQuaternion(spine.quaternion).add(spine.position);
    axis.set(...wrist).sub(shoulder);
    const d = max(.06,min(armLength+foreLength-.0001,axis.length()));
    axis.normalize();
    normal.set(...pole).addScaledVector(axis,-normal.dot(axis)).normalize();
    const along = (armLength*armLength - foreLength*foreLength + d*d) / (2*d);
    const high = sqrt(max(0,armLength*armLength-along*along));
    direction.copy(axis).multiplyScalar(along).addScaledVector(normal,high).normalize();
    upper.setFromUnitVectors(down,direction);
    direction.copy(axis).multiplyScalar(d-along).addScaledVector(normal,-high).normalize();
    fore.copy(direction);
    direction.set(...fingers).normalize();
    if (grip) hand.copy(grip);
    else if (palmOut) {
      direction.negate();
      axis.crossVectors(direction,forward).normalize();
      normal.crossVectors(axis,direction);
      hand.setFromRotationMatrix(basis.makeBasis(axis,direction,normal));
    } else hand.setFromUnitVectors(down,direction);
    hand.multiply(twist.setFromAxisAngle(palmAxis,roll));
    // Transport palm roll back through the wrist. Let the half-angle joint
    // distribute pronation before the elbow, without twisting the carpus shut.
    direction.copy(down).applyQuaternion(hand);
    lower.setFromUnitVectors(direction,fore).multiply(hand);
    if(hero) {
      // Rotate along the two long bones without displacing either end.
      // Putting the entire palm roll through a single bending elbow pinches
      // the radius to a point when the palm opens towards the trolley.
      twist.copy(upper).invert().multiply(lower);
      const angle=2*Math.atan2(twist.y,twist.w);
      const turn=Math.atan2(sin(angle),cos(angle));
      upper.multiply(twist.setFromAxisAngle(palmAxis,.31*turn));
      lower.multiply(twist.setFromAxisAngle(palmAxis,-.27*turn));
    }
    a.arm.quaternion.copy(spine.quaternion).invert().multiply(upper);
    a.elbow.quaternion.copy(upper).invert().multiply(lower);
    a.hinge.quaternion.identity().slerp(a.elbow.quaternion,.5);
    a.hand.quaternion.copy(lower).invert().multiply(hand);
  };
}

function walk(time: number, ending: Ending | undefined, elapsed: number, origin: THREE.Group, yaw: number) {
  const t = time%20, saved = ending === "rescue";
  // Mira recoils before turning away. At the first planted heel she is
  // still looking at the silver. The train follows her around that heel.
  const recoil=ease((t-5.91)/.619), pivot=ease((t-6.314)/.637);
  const away=ease((t-6.631)/2.369), back=ease((t-13)/2.861);
  const heelX=aisle.x-.574*sin(yaw), heelZ=aisle.z-.574*cos(yaw);
  const depart=Math.atan2(behindScreen.x-heelX,behindScreen.z-heelZ);
  const approach=Math.atan2(aisle.x-behindScreen.x,aisle.z-behindScreen.z);
  // In the rescue the sea doors are fully open at the first crossing.
  const corridor = ease((elapsed-.50)/2.57);
  const distance = 3.64*corridor;
  const leg = saved ? corridor : t<11 ? away : back;
  const retreat=saved ? 0 : ease(recoil*4)*ease((1-recoil)*4);
  const moving = ease(leg*8)*ease((1-leg)*8)+.69*retreat;
  const turn = saved ? 0 : yaw+(depart-yaw)*pivot+(approach-depart)*ease((t-10.1)/2.1)
    +(yaw-approach)*ease((t-15.438)/.574);
  const gait = saved ? distance*tau/.96 : tau*(1-recoil+3*away+3.5*back);
  const sill = saved ? .024*ease((.54-abs(distance-1.64))/.27) : 0;
  if(saved)origin.position.set(0,sill,-14.64+distance);
  else origin.position.set(aisle.x+(heelX-aisle.x)*recoil+(behindScreen.x-heelX)*away+(aisle.x-behindScreen.x)*back,
    0,aisle.z+(heelZ-aisle.z)*recoil+(behindScreen.z-heelZ)*away+(aisle.z-behindScreen.z)*back);
  origin.rotation.y = turn;
  return { gait, moving, retreat };
}

// The east service route has a short acceleration and braking zone. A fixed
// stride length ties both shoe contacts to the travelled distance.
function redRoute(time: number, group: THREE.Group, yaw: number) {
  const t=time%20;
  const glide=(u:number) => {
    const q=max(0,min(1,u)), ramp=.14;
    const d=q<ramp ? q*q/(2*ramp) : q>1-ramp
      ? 1-ramp-(1-q)**2/(2*ramp) : q-ramp/2;
    return d/(1-ramp);
  };
  const out=glide((t-9.6)/4.4), back=glide((t-15.1)/4.7);
  const gait=tau*(out+back)*8;
  const leg=t<14.6 ? out : back;
  const moving=ease(leg*11)*ease((1-leg)*11);
  const leaving=ease((t-9.59)/.54), arriving=ease((t-19.28)/.52);
  group.position.set(4.15,0,.25-7.65*(out-back));
  group.rotation.y=yaw+(-PI-yaw)*leaving+PI*ease((t-14)/1.1)+yaw*arriving;
  return {moving,gait,travel:leaving-arriving};
}

// A radially feathered contact patch with no textures or cast-shadow passes.
// The shape follows the same group as the performer, even in a reflection.
function footprint(role: Role, gown: boolean) {
  const geometry = new THREE.BufferGeometry();
  const p: number[] = [], c: number[] = [], indices: number[] = [];
  const patch = (x:number,z:number,w:number,d:number,strength:number) => {
    const n=20, start=p.length/3;
    for (let j=0;j<5;j++) {
      const radius = j*.25;
      for (let i=0;i<n;i++) {
        const a = tau*i/n;
        p.push(x+w*radius*sin(a),0,z+d*radius*cos(a));
        c.push(.005,.002,.008,strength*[1,.89,.58,.2,0][j]);
        if (j) {
          const u=start+(j-1)*n+i, v=start+(j-1)*n+(i+1)%n;
          indices.push(u,v,u+n,v,v+n,u+n);
        }
      }
    }
  };
  if(gown) {
    const r=role==="bride" ? .53 : role==="witness" ? .44 : .36;
    patch(0,-.04,r,r,.77);
    patch(.04,-.11,r*1.22,r*1.27,.41);
    if(role==="bride") patch(0,-.47,.36,.46,.66);
  } else {
    const seated=role==="piano" || role==="cello";
    patch(.04,.06,.39,seated ? .54 : .4,.41);
    for(const s of [-1,1]) {
      const x=s*(role==="cello" ? .261 : .092),z=seated ? .384 : .045+s*.035;
      patch(x,z,.113,.212,.85);
      patch(x,z+.061,.066,.116,.61);
      if(seated) for(const t of [-1,1]) patch(.174*s,.16*t,.094,.091,.84);
      if(role==="piano") patch(.641*s,.476,.12,.12,.84);
    }
    if(role==="piano") patch(0,.942,.89,.449,.89);
    if(role==="cello") patch(-.023,.278,.055,.055,.84);
  }
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(c,4));
  geometry.setIndex(indices);
  return geometry;
}

function actor(mark: Mark, serial: number, material: THREE.Material, shadow: THREE.MeshBasicMaterial) {
  const [role,x,z,yaw] = mark;
  const [gown,silk,trim,skin,hair,glint,lip] = wardrobe[role];
  const look = { role,gown,silk,trim,skin,hair,glint,lip };
  const sitting = role==="cello" || role==="piano", floor = sitting ? .42 : 0;
  const rig = new Rig(), design = new Loom(), tulle = new Loom();
  const spine = rig.joint("breath",rig.base,[0,1,0]);
  const head = rig.joint("glance",spine,[0,1.447,-.013]);
  const {lids,brows,pupils,lower,corners} = sculptHead(design,rig,head,look);
  const { arms,hem,tail,veil,shoes } = tailor(design,tulle,rig,spine,head,look,floor);
  const serve=role==="attendant" ? sommelier(design,rig,spine,head,shoes) : null;
  const play = parts(design,rig,look,floor,spine,head);
  const reach = contact(spine,arms,role==="bride" || role==="witness" || role==="attendant");
  const group = new THREE.Group();
  group.name = "Pelagos • "+role;
  const mesh = new THREE.SkinnedMesh(design.geometry(),material);
  mesh.name = role;
  const palm=role==="bride" ? palmShade(mesh.geometry,spine.slot) : undefined;
  const skeleton = new THREE.Skeleton(rig.joints);
  mesh.add(rig.base);
  mesh.bind(skeleton);
  // Include the arms' full arc and the keyboard without forcing a skinning
  // pass for frustum bounds every time a mirror first catches a performer.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1,sitting ? .34 : 0),sitting ? 1.42 : 1.18);
  // Each camera chooses independently. A zoomed view of the silver thus
  // restores the same filigree and facial resolution as a physical approach.
  const distant=new THREE.SkinnedMesh(design.distanceGeometry(mesh.geometry),material);
  distant.bind(skeleton,new THREE.Matrix4());
  distant.name=role+" • distance";
  distant.boundingSphere=mesh.boundingSphere;
  const levels=new THREE.LOD();
  levels.addLevel(mesh,0);
  levels.addLevel(distant,role==="bride" ? 8.25 : role==="witness" ? 6.1 : 4.2);
  distant.visible=false;
  group.add(levels);
  levels.position.y=-floor;
  let net: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined;
  if (veil) {
    net = new THREE.SkinnedMesh(tulle.geometry(true),bridalNet());
    net.bind(skeleton,new THREE.Matrix4());
    net.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1,-.3),.96);
    net.name = "Mira • tulle";
    group.add(net);
  }
  const shade = new THREE.Mesh(footprint(role,gown),shadow);
  shade.position.y=.006;
  group.add(shade);
  group.position.set(x,0,z);
  group.rotation.y = yaw;
  const actorSpace=new THREE.Quaternion(), direction=new THREE.Vector3();
  const wristPlace=new THREE.Vector3(), fingerAim=new THREE.Vector3();
  // Work backwards from a world target into the eye sockets. The short
  // baseline between pupils gives the different sight lines at arm's reach.
  function lookAt(x:number,y:number,z:number) {
    direction.set(x,y,z).sub(group.position).applyQuaternion(actorSpace.copy(group.quaternion).invert());
    direction.sub(spine.position).applyQuaternion(actorSpace.copy(spine.quaternion).invert());
    direction.sub(head.position).applyQuaternion(actorSpace.copy(head.quaternion).invert());
    for(const eye of pupils) {
      const dx=direction.x-eye.rest.x, dy=direction.y-(eye.rest.y-head.rest.y);
      const dz=max(.38,direction.z-.096);
      const length=sqrt(dx*dx+dy*dy+dz*dz);
      const move=max(-.00263,min(.00263,.0084*dx/length));
      const vertical=max(-.00109,min(.00128,.0091*dy/length));
      eye.position.set(move,.00194+vertical,.00617-.63*Math.sign(eye.rest.x)*move-.00024*(move/.00263)**2);
    }
  }
  function update(time: number, ending?: Ending, elapsed = 0) {
    // On the sill she picks out her sister, catches a breath, blinks and
    // lets go. Sample from the decision clock, independent of the waltz.
    const reunion=role==="bride" && ending==="rescue";
    // Eyes find the movement before her chin follows. The hand lands last,
    // then comes the held breath, the release and the look back at the cart.
    const mark=role==="bride" && !ending ? time%20 : -2;
    const seek=ease((mark-.653)/.156)-ease((mark-2.55)/.32);
    const turn=ease((mark-.743)/.549)-ease((mark-2.705)/.632);
    const inhale=ease((mark-.34)/.836)-ease((mark-1.87)/.904);
    const brace=ease((mark-.37)/.916)-ease((mark-2.937)/1.206);
    const lean=ease((mark-.78)/.719)-ease((mark-2.57)/.759);
    const belt=ease((mark-.937)/.809)-ease((mark-2.82)/.843);
    const trail=ease((mark-1.19)/1.165)-ease((mark-3.08)/1.206);
    const hold=ease((mark-.845)/.53)-ease((mark-2.02)/1.14);
    const recognition=reunion ? ease((elapsed-1.38)/.64) : 0;
    const relief=reunion ? ease((elapsed-1.91)/.73) : 0;
    const exhale=reunion ? ease((elapsed-1.985)/1.12) : 0;
    const catchBreath=recognition-exhale;
    const breath = reunion ? sin((elapsed-2.81)*2.12) : sin(1.82*time+serial*2.319), beat = PI*time;
    const side = sin(beat+serial*.31), pulse = sin(3*beat+.04*serial);
    const gaze = .5+.5*sin(time*1.28+serial*3.22);
    const cycle = (time+.28+serial*1.14)%(3.29+.16*(serial%4));
    const lidTime=(elapsed-1.91)%3.71;
    const open=reunion ? 1-ease(lidTime/.089)*ease((.307-lidTime)/.167) : ease(abs(cycle-.13)/.112);
    const blink = .026+(.884+.037*breath-.106*relief+.089*hold)*open;
    for (const lid of lids) lid.scale.y = blink;
    const glance=.21*sin(2.41*time)+.79*Math.tanh(4*sin(.92*time+serial));
    for (const eye of pupils) {
      eye.position.x=glance*.00114;
      eye.position.y=.00182+.00046*breath;
      eye.position.z=.00558-.63*Math.sign(eye.rest.x)*eye.position.x;
    }
    const bride=role==="bride";
    lower.position.y=lower.rest.y-head.rest.y-(bride ? (.00102+.00087*breath)*(1-exhale)+.00172*catchBreath+.0033*inhale : .00023*gaze);
    if(corners) {
      corners.position.y=corners.rest.y-head.rest.y+relief*(.00429+.00029*breath)-.0012*hold;
      corners.position.z=corners.rest.z-head.rest.z+.00071*relief;
      corners.scale.x=1+.074*relief-.051*hold;
    }
    for (const limb of arms) {
      for (let i=0;i<limb.fingers.length;i++) {
        const finger = limb.fingers[i];
        const playing = play && (role==="piano" || limb.s===1);
        const phase=sin(beat*3+i*1.81+serial);
        const motion = playing ? .156*phase : .035*phase + (bride ? (limb.s<0 ? .042 : .074)*breath : .041*side);
        // The index finds the skin first. The little finger uncurls
        // while the heel of her hand is still against the sternum.
        const press=ease((mark-.816-.058*(4-i))/.334)-ease((mark-2.24-.117*i)/.393);
        const curl=(limb.s<0 ? press*chestCurl[i] : hold*freeCurl[i]);
        finger.rotation.x=-(i===0 ? .32 : 1)*motion-relief*(i===0 ? .174 : (limb.s<0 ? .048 : .204)*(1.8-.24*i))-curl;
        finger.rotation.z=limb.s*(i-2)*.019*breath-.027*(i-2)*limb.s*relief;
        if(i>0 && limb.s===1 && (role==="violin" || role==="viola" || role==="cello")) {
          const note=beat*3*(role==="viola" ? .5 : 1)+.37*serial;
          const press=ease((cos(.5*note-(i-1)*PI*.5)+.21)*1.134);
          finger.rotation.x=(.213+.034*i)*(1-press)-.026*press;
          finger.rotation.z=.039*phase*(1-press);
        }
      }
    }
    const concern = role==="bride" ? (1.2+.27*breath)*(1-.918*relief) : role==="witness" ? -.32+.28*side : .17*breath;
    for (let i=0;i<2;i++) {
      const brow = brows[i];
      brow.rotation.z = (concern+.52*hold)*(i===0 ? .108 : -.108);
      brow.position.y = brow.rest.y - head.rest.y + concern*.0012 + (i===0 ? .0012*side : 0)+hold*(i===0 ? .00182 : .00032);
    }
    spine.position.set(0,1+.003*breath,0);
    spine.rotation.set(.012*breath,.031*side,.012*side,"YXZ");
    head.rotation.set(.024*breath,.14*(gaze-.5),.022*side,"YXZ");
    if (hem) {
      hem.position.copy(hem.rest);
      hem.rotation.set(0,.026*sin(time*2.1+serial),.011*breath);
    }
    if (role === "bride") {
      const { gait,moving,retreat } = walk(time,ending,elapsed,group,yaw);
      const step = sin(gait)*moving, saved = ending==="rescue";
      const lift = saved ? (1-relief)*.71 : (.5+.5*sin(1.13*time-.63))*(1-moving);
      const anxious = ending==="lost" || ending==="accuse";
      spine.position.x = .017*step-.029*lean+.012*belt;
      spine.position.y += .0141*inhale-.017*moving*abs(cos(gait))-.0083*belt;
      spine.rotation.set(moving*.088-.107*retreat-.011*breath-.044*inhale,-.098*step+.037*side-.146*lean,.031*step-.02*breath+.035*brace+.033*lean,"YXZ");
      head.rotation.set(.079+.055*breath+(anxious ? .25 : 0)-.06*lift-.018*hold,
        -.036-.057*sin(time*1.34)+.18*moving-.446*turn+.063*(1-turn)+.08*lean-.22*(ease((mark-6.12)/.388)-ease((mark-6.68)/.64)),.043*side-.029*lift-.019+.064*turn,"YXZ");
      if (saved) {
        const nod=ease((elapsed-2.025)/.33)-ease((elapsed-2.355)/.5);
        spine.position.y+=.011*catchBreath-.009*exhale;
        spine.rotation.set(.055*moving-.036*catchBreath+.019*exhale-.01*breath,
          -.09*step+.073*recognition,.03*step-.028*exhale,"YXZ");
        head.rotation.set(.109*(1-recognition)-.03*catchBreath+.084*nod-.014*exhale+.011*breath,
          -.11+.192*recognition+.063*step,-.024+.097*relief+.013*breath,"YXZ");
      }
      if (hem) {
        const drag=saved ? moving*sin(gait-.93) : step;
        hem.rotation.y = .12*drag+.031*breath-.115*belt+.044*trail;
        hem.position.x = -.025*drag+.023*belt-.017*trail;
        // A leading toe reaches .455 m from the hips on the brass sill.
        // Carry the weighted hem over that foot. The long back of the
        // train drags behind as the bias-cut front follows each stride.
        const advance = (.5+.5*cos(2*gait-.32))*moving;
        hem.position.z = .125*moving+.046*advance-.011*catchBreath+.033*belt-.095*retreat;
        hem.scale.z = 1+.281*moving+.137*advance;
        hem.position.y += .009*advance;
        shade.scale.z = 1+.218*moving+.077*advance;
        shade.position.z = .067*moving+.042*advance;
      }
      if(tail) {
        const wake=sin(gait-1.94)*moving;
        const yawLag=saved ? .038*exhale : .174*(ease((mark-6.31)/.61)-ease((mark-6.98)/.97))
          -.088*(ease((mark-10.23)/1.65)-ease((mark-12.16)/.71));
        tail.rotation.y=.076*wake+yawLag+.021*sin(time*1.483)-.104*trail;
        tail.position.x=.033*wake-.048*trail;
        tail.position.z=tail.rest.z-.051*moving+.006*sin(gait*.5)*moving;
        shade.position.x=.015*wake-.026;
      }
      if (veil) {
        if (saved) {
          const sway=sin(gait-1.34)*moving;
          veil.rotation.set(.047+.137*moving+.056*catchBreath+.018*breath,
            -.148*sway+.061*exhale,.035*sin(2.2*elapsed)+.118*sway);
        } else {
          const follow=ease((mark-1.085)/.654)-ease((mark-2.993)/.893);
          veil.rotation.set(.066+.093*moving+.034*sin(time*3.22)+.073*inhale,-.042*side-.142*step-.257*follow,
            .043*sin(2.4*time-.8)+.094*step+.092*(turn-follow)-.045*trail);
        }
      }
      for (let i=0;i<2;i++) {
        const foot = shoes[i];
        const u = ((gait/tau+i*.5)%1);
        const swing = u<.5 ? 0 : sin((u-.5)*tau);
        foot.position.copy(foot.rest);
        foot.position.z += (u<.5 ? .24-u*.96 : -.24+.48*ease((u-.5)*2))*moving;
        foot.position.y += swing*.061*moving;
        foot.rotation.x = -.23*swing*moving;
      }
      const silver=serviceRoute(time);
      if (saved) lookAt(.30,1.56,-9.19);
      else if (moving>.1 && !retreat) lookAt(group.position.x+2.6*sin(group.rotation.y),1.46,group.position.z+2.6*cos(group.rotation.y));
      else lookAt(silver.x-.836*seek,1.34+.251*seek,silver.z+2.302*seek);
      // Stay registered on the breathing sternum. The last two fingertips
      // fold into the hollow by the strap while the index rests on the bone.
      const lowered=mark<0 ? exhale : 1-brace;
      wristPlace.set(-.101+.009*lift-.014*lowered,.279+.014*lift+.003*breath-.216*lowered,
        .118-.003*lift+.053*lowered+.046*sin(PI*lowered));
      fingerAim.set(.145-.014*lowered,.048+.007*lift-.091*lowered,-.022-.013*lowered);
      palm?.(wristPlace,fingerAim,1-lowered);
      wristPlace.applyQuaternion(spine.quaternion).add(spine.position);
      fingerAim.applyQuaternion(spine.quaternion);
      reach(-1,[wristPlace.x,wristPlace.y,wristPlace.z],
        [fingerAim.x,fingerAim.y,fingerAim.z],[-.34-.507*brace,-.96,-.09],PI+.197+.357*(1-lowered),true);
      if (saved) reach(1,[.248-.025*relief,.865+.262*lift+.022*breath,.182-.071*step+.168*lift],
        [.047,.137*lift-.127,.081-.05*relief],[.55,-.88,-.39],-.88-.27*relief,true);
      else reach(1,[.221+.065*lift,.913+.184*lift,.194-.073*step+.096*lift],
        [.056+.048*lift,-.118+.095*lift,.089+.018*lift],[.32,-.89,-.72],-1.05-.273*lift,true);
    } else if (role === "witness") {
      // In the second mirror she signals twice. The red glove stays clear of
      // the eyes and sits against the dark partition, even between signals.
      const {moving,gait,travel}=redRoute(time,group,yaw);
      const signal = .5+.5*sin(beat-.49), step=moving*sin(gait);
      const stride=moving*cos(gait), support=moving*sin(gait-.36);
      // The load arrives over the near heel before the glove is highest.
      const balance=(1-travel)*sin(beat-.043);
      const sweep=(1-travel)*sin(beat-.992);
      const rise=moving*(1-cos(2*gait-.39))*.5;
      const distance=abs(group.position.z+6);
      const pressing=(group.position.z+6)*cos(group.rotation.y)<0;
      const push=pressing ? ease((1.23-distance)/.59)*ease(distance/.52) : 0;
      const accuse = ending==="accuse" ? ease(elapsed*.93) : 0;
      // At mid stance the pelvis is over the planted heel. The rib cage
      // rotates opposite the hips. Let the head counter the roll as she looks.
      spine.position.x=-.035*support-.032*balance;
      spine.position.y+=.026*rise-.019*moving+.0085*sweep;
      spine.rotation.set(.053*moving+.054*push+.022*stride+.036*balance,
        .071*sin(time*1.51)+.13*accuse+.224*stride+.087*push-.113*sweep,.072*support-.018*breath+.041*balance,"YXZ");
      head.rotation.set(.057-.066*signal-.019*stride,.31*(gaze-.5)-.17*stride+.056*balance,
        -.035*support-.041-.026*breath-.061*sweep,"YXZ");
      if (travel>.47) lookAt(4.1+2*sin(group.rotation.y),1.46,group.position.z+2*cos(group.rotation.y));
      else lookAt(0,1.52,-2);
      if(hem) {
        hem.rotation.set(.019*rise,-.178*stride+.031*breath+.103*sweep,-.037*step+.009*breath+.013*sweep);
        hem.position.x=-.013*support-.014*balance;
        hem.position.y=.88+.009*rise;
        hem.position.z=.128*moving+.027*rise;
        hem.scale.z=1+.722*moving-.109*rise;
        shade.scale.set(1+.05*rise,1,1+.612*moving-.12*rise);
        shade.position.set(-.052*step,.006,.118*moving-.043*rise);
      }
      for(let i=0;i<2;i++) {
        const foot=shoes[i], u=(gait/tau+i*.5)%1;
        const swing = u<.5 ? 0 : sin((u-.5)*tau);
        foot.position.copy(foot.rest);
        const stride=7.65/8;
        foot.position.z += stride*(u<.5 ? .25-u : -.25+.5*ease((u-.5)*2))*moving;
        foot.position.y += swing*.046*moving;
        foot.rotation.x = -.16*swing*moving;
      }
      const armX=-.237-.041*signal+.028*travel-.028*step-.046*sweep;
      const armY=(1.351+.133*signal-.233*accuse)*(1-travel)+travel*(.834+.058*rise-.032*stride);
      const armZ=.309+.034*breath-.236*travel-.17*stride;
      const plate=group.position.z>-6 ? -.046 : -.321;
      const reachZ=group.position.z>-6 ? .43 : .437;
      reach(-1,[armX+(plate-armX)*push,armY+(1.216-armY)*push,armZ+(reachZ-armZ)*push],
        [.042+(.081*signal-.082)*(1-travel),.156-.307*travel+.294*push,.076+.042*stride-.012*push],
        [-.16,-1,-.72],-.46+.36*signal-.66*travel+1.02*push,true);
      reach(1,[.072+.057*travel-.043*step,1.019+.025*side-.027*travel+.042*stride,
        .224-.035*travel+.065*stride],[-.158+.061*travel,.041-.101*travel+.047*stride,-.026+.039*travel],
        [.24,-.76,-.89],.63+.183*step);
    } else if (role==="guest" || role==="partner") {
      const s = role==="guest" ? 1 : -1;
      // A closed waltz hold. Both palms share a moving world mark.
      // Rise through the second beat, then sink together on the third.
      const sway=.052*sin(beat), rock=.5-.5*cos(2*beat);
      const check=ease((time%20-5.811)/.45)-ease((time%20-7.347)/.77);
      spine.position.x=s*sway;
      spine.position.y+=.017*rock;
      spine.rotation.set(.037+.039*rock,.065*sin(beat-.31),-.081*s*sin(beat-.42),"YXZ");
      head.rotation.set(.091+.029*cos(beat),s*(.134+.117*sin(beat*.5)-.66*check),-s*.112,"YXZ");
      if(check>.6)lookAt(0,1.27,1.35);
      if(hem){
        hem.position.x=.019*sin(beat-.55);
        hem.rotation.y=.139*sin(beat-.31);
      }
      reach(s,[s*(.365+sway),1.267+.057*sin(beat)+.017*rock,.274],
        [.021*s,.136,.011],[s,-.55,-.21],s*.113,true);
      reach(s===1 ? -1 : 1,[-.239*s+s*sway,(s===1 ? 1.321 : 1.103)+.019*rock,.434],
        [.084*s,.012,.114],[-s,-.4,0],-s*.41);
    } else if (serve) {
      serve(time,group,reach);
    } else if (play) {
      spine.rotation.x = (sitting ? .042 : .018)+.012*pulse;
      head.rotation.x = (sitting ? .219 : role==="chef" ? .31 : .095)+.037*pulse;
      head.rotation.y = (sitting ? -.045 : role==="chef" ? .007 : .256)+.069*side;
      head.rotation.z = (role==="violin" || role==="viola" ? -.214 : -.02)+.026*breath;
      if(role==="violin" || role==="viola" || role==="cello") {
        const phrase=PI*(time*1.5+(role==="viola" ? .32 : role==="cello" ? -.117 : 0))*(role==="viola" ? .5 : 1);
        const sway=sin(phrase-.45), counter=cos(phrase-.17);
        spine.position.x=(sitting ? .014 : .023)*sway;
        spine.position.y-=.0065*(1-cos(phrase*2));
        spine.rotation.set(.029+.019*counter,.051*sway,-.045*sway,"YXZ");
        head.rotation.x=(sitting ? .157 : .112)+.044*counter;
        head.rotation.y=(sitting ? .054 : .234)+.066*counter;
        head.rotation.z+=(sitting ? .039 : .061)*sway;
        const scan=ease((sin(.5*beat+serial)+.44)*2.6);
        direction.set(sitting ? .1 : .406,.956+.461*scan,.592)
          .applyQuaternion(group.quaternion).add(group.position);
        lookAt(direction.x,direction.y,direction.z);
      }
      if(role==="commis") {
        spine.rotation.x=.175+.038*pulse;
        spine.rotation.z=.067*sin(beat*.375);
        head.rotation.set(.322+.047*breath,.17*sin(beat*.375),-.061,"YXZ");
      }
      play(time,reach);
    }
  }
  return { group,update,dispose() {
    group.removeFromParent();
    skeleton.dispose();
    mesh.geometry.dispose();
    shade.geometry.dispose();
    distant.geometry.dispose();
    net?.geometry.dispose();
    net?.material.alphaMap?.dispose();
    net?.material.dispose();
  } };
}

export function createCompany(scene: THREE.Scene) {
  const cloth=makeCloth();
  const shadow=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  shadow.forceSinglePass=true;
  const actors = place.map((mark,i) => actor(mark,i,cloth.material,shadow));
  for (const player of actors) scene.add(player.group);
  function update(seconds: number, ending?: Ending, elapsed = 0) {
    for (const player of actors) player.update(seconds,ending,elapsed);
  }
  update(0);
  return {
    bride: actors[0].group, witness: actors[1].group, attendant: actors[9].group, update,
    dispose() {
      for (const player of actors) player.dispose();
      shadow.dispose();
      cloth.dispose();
    },
  };
}
