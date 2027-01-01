// Room 00 • geometry is cut in each performer's rest space, in metres.
// Each continuous seam shares normals. The loom packs all opaque surfaces,
// including the instrument and moving bow, into one skinned draw per player.
import * as THREE from "three";

export type Point = [x: number, y: number, z: number];
export type Sample = [x: number, y: number, z: number, shade?: number, soaked?: number, flush?: number];
export type Ring = [height: number, width: number, depth: number, z?: number, x?: number];
export type Joint = THREE.Bone & { slot: number; rest: THREE.Vector3 };
export const tau = Math.PI * 2;
export const { sin, cos, sqrt, pow, abs, max, min, PI } = Math;
export const clamp = (t: number) => min(1, max(0, t));
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const vec = (p: Point) => new THREE.Vector3(...p);
export const shades = {
  skin: 0, velvet: 1, silk: 2, lacquer: 3, gilt: 4, silver: 5, pearl: 6, onyx: 7,
} as const;

// Metrical surface grain follows the mesh in bind space. Independent channels
// keep small-scale normal variation out of the metal and roughness lookup.
function weave() {
  const n = 128;
  const map = new Uint8Array(n*n*4);
  const height = new Float32Array(n*n);
  let seed = 19128;
  const speck = () => ((seed = Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const thread = sin(tau*(x+y)/4)*cos(tau*(y-x)/8);
    height[y*n+x] = .36*thread+.47*speck()-.82*speck()**8;
  }
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const i=y*n+x;
    map[i*4]=128+47*(height[i]-height[y*n+(x+1)%n]);
    map[i*4+1]=128+47*(height[i]-height[(y+1)%n*n+x]);
    map[i*4+2]=255;
    map[i*4+3]=255;
  }
  const texture = new THREE.DataTexture(map,n,n);
  texture.channel=1;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// A tiny material swatch atlas keeps differences in gloss and alloy on the
// same draw. RGB = diffuse occlusion (unused), roughness, metalness.
export function makeCloth() {
  const swatches = [
    255, 144, 0, 255, 255, 204, 0, 255, 255, 102, 20, 255, 255, 103, 10, 255,
    255, 88, 210, 255, 255, 72, 226, 255, 255, 96, 34, 255, 255, 49, 22, 255,
  ];
  const wet = swatches.slice();
  wet[4*shades.skin+1] = 73;
  wet[4*shades.silk+1] = 38;
  wet[4*shades.silk+2] = 12;
  const atlas = new THREE.DataTexture(new Uint8Array([...swatches,...wet]), 8, 2);
  atlas.magFilter = atlas.minFilter = THREE.LinearFilter;
  atlas.needsUpdate = true;
  const normalMap = weave();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, metalness: 1, metalnessMap: atlas,
    roughnessMap: atlas, side: THREE.DoubleSide, envMapIntensity: 1.25,
    normalMap, normalScale:new THREE.Vector2(.26,.26),
  });
  material.name = "Ivory, opera velvet, wetted satin, varnish, gilt, silver, nacre and jet";
  return { material, dispose() { material.dispose(); atlas.dispose(); normalMap.dispose(); } };
}

export class Rig {
  readonly joints: Joint[] = [];
  readonly base = this.joint("ground", null, [0, 0, 0]);
  joint(name: string, parent: Joint | null, p: Point): Joint {
    const rest = vec(p);
    const j = Object.assign(new THREE.Bone(), { rest, slot: this.joints.length });
    j.name = name;
    j.position.copy(rest);
    if (parent) {
      parent.add(j);
      j.position.sub(parent.rest);
    }
    this.joints.push(j);
    return j;
  }
}

// Cubic cardinal interpolation between drafting stations. Heights remain
// monotonic so a narrow collar or a sharp chin does not double back.
export function station(rings: Ring[], t: number): Ring {
  const s = clamp(t) * (rings.length - 1), k = min(rings.length - 2, Math.floor(s));
  const a = rings[max(0, k - 1)], b = rings[k], c = rings[k + 1], d = rings[min(rings.length - 1, k + 2)];
  const f = s - k;
  function at(i: number) {
    const p = a[i] ?? 0, q = b[i] ?? 0, r = c[i] ?? 0, h = d[i] ?? 0;
    return q + .5 * f * (r - p + f * (2*p - 5*q + 4*r - h + f * (3*(q-r) - p + h)));
  }
  return [mix(b[0], c[0], f), max(.00005, at(1)), max(.00005, at(2)), at(3), at(4)];
}

export class Loom {
  private position: number[] = [];
  private pigment: number[] = [];
  private uv: number[] = [];
  private grain: number[] = [];
  private indices: number[] = [];
  private distant: number[] = [];
  private bones: number[] = [];
  private weights: number[] = [];
  private ink = new THREE.Color();
  private finish = 0;
  private bone = 0;
  private other = 0;
  private tail = -1;
  private anchor = -1;
  private bias?: (x: number, y: number, z: number, u: number, v: number) => number;
  bind(bone: Joint, other?: Joint, bias?: Loom["bias"]) {
    this.bone = bone.slot;
    this.other = other?.slot ?? bone.slot;
    this.tail = -1;
    this.anchor = -1;
    this.bias = bias;
    return this;
  }
  // Blend from the upper arm through a half-angle helper to the forearm.
  // A single linear skin at a tightly bent elbow collapses its cross-section.
  bend(arm: Joint, hinge: Joint, elbow: Joint) {
    this.bind(arm,hinge,(_,y)=>y>arm.rest.y-.06
      ? -ease((y-arm.rest.y+.06)/.108)
      : 2*ease((elbow.rest.y+.074-y)/.148));
    this.tail=elbow.slot;
    this.anchor=(arm.parent as Joint).slot;
    return this;
  }
  // Signed weights around the middle joint allow the front of a panel
  // to move with the knee and the tail to drag without a split in the mesh.
  panel(top:Joint,knee:Joint,tail:Joint,bias:NonNullable<Loom["bias"]>) {
    this.bind(knee,top,bias);
    this.anchor=tail.slot;
    return this;
  }
  dye(color: number, finish: number = shades.velvet) {
    this.ink.setHex(color);
    this.finish = (finish + .5) / 8;
    return this;
  }
  // u around the circumference, v along the grain.
  patch(cols: number, rows: number, sample: (u: number, v: number) => Sample, loop = false, nearOnly=false) {
    const start = this.position.length / 3, stride = loop ? cols : cols + 1;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let i = 0; i < stride; i++) {
        const u = i / cols;
        const [x, y, z, t = 1, wet = 0, flush = 0] = sample(u, v);
        const blend = this.bias ? this.bias(x, y, z, u, v) : 0;
        const later = this.tail>=0 && blend>1;
        const shoulder=this.anchor>=0 && blend<0;
        const w = clamp(shoulder ? -blend : later ? blend-1 : blend);
        this.position.push(x, y, z);
        const stain=this.finish<.125 ? 0 : wet;
        this.pigment.push(this.ink.r*t*(1-.38*stain+.09*flush),this.ink.g*t*(1-.17*stain-.32*flush),this.ink.b*t*(1-.05*stain-.19*flush));
        this.uv.push(this.finish, .25+.5*wet);
        const scale = this.finish < .375 ? 8.5 : 34;
        this.grain.push((x+.64*z)*scale,(y-.47*z)*scale);
        this.bones.push(later ? this.other : this.bone, shoulder ? this.anchor : later ? this.tail : this.other, 0, 0);
        this.weights.push(1 - w, w, 0, 0);
        if (j < rows && i < cols) {
          const a = start + j * stride + i, b = a + 1 === start + (j + 1) * stride ? a + 1 - stride : a + 1;
          this.indices.push(a, b, a + stride, b, b + stride, a + stride);
        }
      }
    }
    // A second index list reuses the same vertex, weight and pigment buffers.
    // Stay on the original seams and keep every endpoint of an open strip.
    if(nearOnly)return this;
    const dx=cols>=5 ? 2 : 1, dy=rows>=4 ? 2 : 1;
    for(let j=0;j<rows;j+=dy) for(let i=0;i<cols;i+=dx) {
      const k=min(cols,i+dx), h=(min(rows,j+dy)-j)*stride;
      const a=start+j*stride+i,b=start+j*stride+(loop && k===cols ? 0 : k);
      this.distant.push(a,b,a+h,b,b+h,a+h);
    }
    return this;
  }
  distanceGeometry(close:THREE.BufferGeometry) {
    const g=new THREE.BufferGeometry();
    for(const name in close.attributes) g.setAttribute(name,close.getAttribute(name));
    g.setIndex(this.distant);
    return g;
  }
  loft(rings: Ring[], sides: number, steps = 1, shape?: (point: Point, a: number, h: number) => Sample) {
    const rows = (rings.length - 1) * steps;
    const cuts = Array.from({ length: rows + 1 }, (_, i) => station(rings, i / rows));
    return this.patch(sides, rows, (u, v) => {
      const [y, w, d, z = 0, x = 0] = cuts[Math.round(v * rows)];
      const a = u * tau;
      const p: Point = [x + w * sin(a), y, z + d * cos(a)];
      return shape ? shape(p, a, v) : p;
    }, true);
  }
  drop([x, y, z]: Point, [w, h, d]: Point, sides = 10, steps = 6, tilt = 0) {
    const c = cos(tilt), s = sin(tilt);
    return this.patch(sides, steps, (u, v) => {
      const a = tau * u, b = PI * (v - .5);
      const X = w * cos(b) * sin(a), Y = h * sin(b);
      return [x + X*c - Y*s, y + X*s + Y*c, z + d * cos(b) * cos(a), .82 + .18*v];
    }, true,max(w,h,d)<.00132);
  }
  // Parallel transport the cross-section along the spline so bent lace,
  // strings and hand-twisted waves never pop through their own normal.
  tube(path: Point[], radius: number | number[], sides = 6, cuts = 0, closed = false) {
    const pts = path.map(vec);
    const grid = cuts ? new THREE.CatmullRomCurve3(pts, closed).getPoints(cuts) : pts;
    const last = grid.length - 1;
    const ax = new THREE.Vector3(), cross = new THREE.Vector3(), tangent = new THREE.Vector3();
    let line = -1, width = 0;
    // Individual lashes, loose filaments and pin points are narrower
    // than half a pixel in the wide view. Keep them on approach and zoom.
    const tiny=(typeof radius==="number" ? radius : max(...radius)) < .00128;
    return this.patch(sides, last, (u, v) => {
      const k = Math.round(v * last);
      if (k !== line) {
        line = k;
        tangent.subVectors(grid[min(k + 1, last)], grid[max(0, k - 1)]).normalize();
        if (k === 0) ax.set(0, Number(abs(tangent.y) < .93), Number(abs(tangent.y) >= .93));
        cross.crossVectors(tangent, ax).normalize();
        ax.crossVectors(cross, tangent).normalize();
        if (typeof radius === "number") width = radius;
        else {
          const i = v * (radius.length - 1), j = Math.floor(i);
          width = mix(radius[j], radius[min(j + 1, radius.length - 1)], i - j);
        }
      }
      const a = tau*u, p = grid[k], f = cos(a) * width, g = sin(a) * width;
      return [p.x + f*ax.x + g*cross.x, p.y + f*ax.y + g*cross.y, p.z + f*ax.z + g*cross.z];
    }, true,tiny);
  }
  geometry(tulle = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.pigment, 3));
    if (tulle) {
      const uv = new Float32Array(this.position.length/3*2);
      for (let i=0;i<uv.length/2;i++) {
        uv[2*i] = (this.position[i*3]+this.position[i*3+2]*.43)*14;
        uv[2*i+1] = (this.position[i*3+1]+this.position[i*3+2]*.21)*14;
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv,2));
    } else {
      g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute("uv1", new THREE.Float32BufferAttribute(this.grain,2));
    }
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.bones, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.weights, 4));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export interface Look {
  role: "bride" | "witness" | "violin" | "viola" | "cello" | "piano" | "guest" | "partner" | "chef" | "commis" | "attendant";
  gown: boolean;
  silk: number;
  trim: number;
  skin: number;
  hair: number;
  glint: number;
  lip: number;
}
