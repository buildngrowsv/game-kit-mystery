import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { pi, sequence, tau, type Station } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

/**
 * Periodic microrelief. R holds height, G the roughness response and B the
 * intact metal fraction. A separate layer of long score marks cuts through
 * the fine, grainy surface, so a moving highlight breaks up across the metal.
 */
export function wearMap() {
  const w = 256;
  const rand = sequence(90125);
  const field = new Float32Array(w * w);
  for (const [cells, amplitude] of [[4, .27], [8, .31], [16, .22], [32, .19], [64, .14], [128, .097]]) {
    const grid = Float32Array.from({ length: cells * cells }, () => rand() - .5);
    for (let y = 0; y < w; y++) {
      const gy = y * cells / w, y0 = Math.floor(gy);
      const a = y0 * cells, b = ((y0 + 1) % cells) * cells;
      const dy = gy - y0;
      const v = dy * dy * (3 - 2 * dy);
      for (let x = 0; x < w; x++) {
        const gx = x * cells / w, x0 = Math.floor(gx), x1 = (x0 + 1) % cells;
        const dx = gx - x0;
        const u = dx * dx * (3 - 2 * dx);
        field[y * w + x] += amplitude * (
          (grid[a + x0] * (1 - u) + grid[a + x1] * u) * (1 - v) +
          (grid[b + x0] * (1 - u) + grid[b + x1] * u) * v);
      }
    }
  }
  const rgba = new Uint8Array(w * w * 4);
  for (let i = 0; i < field.length; i++) {
    const pit = Math.min(1, Math.max(0, field[i] * 2.17 + .376));
    const grain = rand() - .5;
    rgba[4 * i] = 124 + 74 * pit + grain * 52;
    rgba[4 * i + 1] = 69 + 159 * pit + 25 * grain;
    rgba[4 * i + 2] = 250 - 94 * pit * pit;
    rgba[4 * i + 3] = 255;
  }
  for (let i = 0; i < 635; i++) {
    const x = rand() * w, y = rand() * w, length = rand() ** 2 * 51 + 4;
    const slope = (rand() - .5) * (i % 3 ? .17 : 1.6);
    for (let j = 0; j < length; j++) {
      const at = 4 * ((Math.floor(y + j * slope) & 255) * w + (Math.floor(x + j) & 255));
      rgba[at] = Math.max(38, rgba[at] - 43);
      rgba[at + 1] = 183;
      rgba[at + 2] = 161;
    }
  }
  const map = new T.DataTexture(rgba, w, w);
  map.name = "Pelagos • scuffs and oxidisation";
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

/** Thin strips of brass, cut pearls and two-tone compass points. One indexed
 * mesh holds the whole inlay. The three depths are smaller than the thickness
 * of the polish, but keep the crossing bands clear at low camera angles. */
function compass(root: T.Group, f: Finishes) {
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], indices: number[] = [];
  const tint = new T.Color();
  const rand = sequence(93614);
  function vertex(angle: number, distance: number, across: number, y: number) {
    const dx = Math.sin(angle), dz = -Math.cos(angle);
    const x = distance * dx - across * dz, z = .5 + distance * dz + across * dx;
    positions.push(x, y, z);
    colours.push(tint.r, tint.g, tint.b);
    uv.push(x * .719, z * .719);
    return positions.length / 3 - 1;
  }
  function quad(i: number) {
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const gold = 0xc7a67f;
  for (let j = 0; j < 32; j++) {
    const a = tau * j / 32;
    const rank = j % 8 === 0 ? 0 : j % 4 === 0 ? 1 : j % 2 === 0 ? 2 : 3;
    const reach = [2.238, 1.841, 1.329, .863][rank];
    const width = [.075, .061, .042, .031][rank];
    for (const s of [-1, 1]) {
      tint.setHex(s < 0 ? 0x625855 : rank < 2 ? 0xe1c6a4 : 0xcbb38b);
      const p = vertex(a, .331, 0, .00039);
      vertex(a, .591, width * s, .00039);
      vertex(a, reach, 0, .00039);
      if (s > 0) indices.push(p, p + 1, p + 2);
      else indices.push(p, p + 2, p + 1);
    }
    if (rank === 0) continue;
    const end = rank === 3 ? 2.181 : 2.065;
    tint.setHex(0xd2b888);
    const tick = vertex(a, end, -.009, .00039);
    vertex(a, end, .009, .00039);
    vertex(a, 2.258, .009, .00039);
    vertex(a, 2.258, -.009, .00039);
    quad(tick);
  }
  for (const r of [.37, .94, 1.01, 1.90, 1.94, 2.28, 2.36]) {
    tint.setHex(gold);
    const steps = r < 1.1 ? 104 : 224;
    const width = r > 2 ? .009 : .0065;
    const start = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const a = i * tau / steps;
      vertex(a, r - width, 0, .00081);
      vertex(a, r + width, 0, .00081);
      if (i === 0) continue;
      const k = start + 2 * (i - 1);
      indices.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
    }
  }
  for (const r of [2.32, 1.92]) {
    const w = r > 2 ? .023 : .009;
    const step = tau / 264;
    for (let j = 0; j < 264; j++) {
      tint.setHex([0x93826a, 0xe1bb8a, 0xb29067, 0xdbc9a8][Math.floor(4 * rand())]);
      const a = j * step, b = a + step * .91;
      const k = vertex(a, r - w, 0, .00081);
      vertex(b, r - w, 0, .00081);
      vertex(b, r + w, 0, .00081);
      vertex(a, r + w, 0, .00081);
      quad(k);
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const inlay = new T.Mesh(g, f.inlay()[0]);
  inlay.name = "Mariner's rose";
  inlay.receiveShadow = true;
  root.add(inlay);
}

// A finite light has a sharp core and a much longer, fainter reflection in
// the buffed stone. Keep those subpixel sources separate from the lower
// resolution planar image, which provides the room, actors and occlusion.
// Positions match the three rings of pendants, sconces and kitchen lights.
const emitters = [
  [-.48,3.41,-3.24,1.33], [.34,3.17,-3.08,1.89], [.12,3.26,-2.19,.73],
  [-1.9,2.47,-5.68,.8], [1.9,2.47,-5.68,.83],
  [-6.15,2.38,-5.68,1.17], [6.15,2.38,-5.68,1.17],
  [-4,3.02,-7.617,1.53], [4,3.02,-7.617,1.53],
  [-4,3.02,-11.096,1.19], [4,3.02,-11.096,1.19],
  [-6.55,2.23,-1.67,.95], [6.55,2.23,.5,.9],
  [0,3.17,3.4,1.28], [-4.2,2.12,6.64,.91], [4.2,2.12,6.64,.91],
] as const;

function reflections() {
  const point = emitters.map(() => new T.Vector4());
  const axis = emitters.map(() => new T.Vector4());
  const eye = new T.Vector3();
  function project(camera: T.Camera) {
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (let i = 0; i < emitters.length; i++) {
      const [x,y,z,power] = emitters[i];
      const dx = x - eye.x, dz = z - eye.z;
      const distance = Math.hypot(dx,dz);
      const k = eye.y / (eye.y + y);
      const radius = .0073 + distance * .00149;
      const length = .115 + distance * (.026 + distance * .00148);
      const px = eye.x + dx * k, pz = eye.z + dz * k;
      point[i].set(px,pz,power / (1 + .0048 * distance ** 2),1 / radius);
      if (distance < .001) axis[i].set(1,0,0,1/length);
      else axis[i].set(dz / distance,-dx / distance,dx / distance / length,dz / distance / length);
    }
  }
  return { point, axis, project };
}

/**
 * The compass is always a solid physical floor. A thin coat of polish above
 * it reflects the same actors and furniture, roughening the image at scuffs.
 * The two photographic mirrors stay on their own path. No reflection camera
 * renders into any of the other lenses, so recursion is bounded at one.
 */
export function floorPolish(root: T.Group, f: Finishes, animate: Station[]) {
  compass(root, f);
  const lights = reflections();
  const shader = {
    name: "Pelagos • black marble",
    uniforms: {
      color: { value: null }, textureMatrix: { value: null }, tDiffuse: { value: null },
      patina: { value: null }, stone: { value: null }, crystal: { value: null }, storm: { value: 0 },
      centre: { value: null }, direction: { value: null },
    },
    vertexShader: `
      varying vec4 ray;
      varying vec3 worldPoint;
      uniform mat4 textureMatrix;
      void main() {
        ray = textureMatrix * vec4(position,1.);
        worldPoint = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D patina;
      uniform sampler2D stone;
      uniform sampler2D crystal;
      uniform vec4 centre[${emitters.length}];
      uniform vec4 direction[${emitters.length}];
      uniform float storm;
      varying vec4 ray;
      varying vec3 worldPoint;

      void main() {
        vec2 p = worldPoint.xz;
        vec3 eye = normalize(cameraPosition - worldPoint);
        vec3 grit = texture2D(patina,p * vec2(.41,.638)).rgb;
        vec3 cut = texture2D(patina,p * vec2(.858,1.67) + vec2(.1,.84)).rgb;
        vec2 slabUV = vec2(.5 + p.x / 14., (7. - p.y) / 13.);
        vec4 cleavage = texture2D(crystal,slabUV * vec2(3.25,3.85));
        float rough = mix(.635, texture2D(stone,slabUV).g, step(-6.,p.y));
        float wet = smoothstep(.16,.74,.28 * cut.y + .24 * grit.y + .48 * (1. - rough));
        float grazing = 1. - clamp(eye.y,0.,1.);
        float angle = grazing * grazing;
        float gloss = .119 + .315 * angle + .239 * wet;
        vec2 contact = ray.xy / ray.w;
        vec2 chip = cleavage.xy - .5;
        vec2 scratch = grit.xy - vec2(.596,.49);
        contact += (scratch * vec2(.005,.011) + chip * vec2(.017,.044)) * (.91 - wet * .58);
        vec2 streak = vec2(.00045,.0016 + .0072 * rough * (1. - wet));
        vec3 returnLight = texture2D(tDiffuse,contact).rgb;
        vec3 spec = returnLight * .424;
        spec += texture2D(tDiffuse,contact + streak).rgb * .205;
        spec += texture2D(tDiffuse,contact - streak).rgb * .205;
        spec += texture2D(tDiffuse,contact + streak * 2.25).rgb * .083;
        spec += texture2D(tDiffuse,contact - streak * 2.25).rgb * .083;
        // Wet patches hold the cool storm light a little longer than dry stone.
        float luminance = dot(spec,vec3(.2126,.7152,.0722));
        spec *= vec3(1.1,1.09,1.12) + storm * wet * vec3(.102,.204,.255);
        spec *= (.274 + .726 / (1. + 5. * luminance)) * (1.19 - .611 * cleavage.a);
        vec2 micro = .21 * scratch + .25 * (cut.xy - vec2(.596,.49)) + chip * .88;
        float lamps = 0.;
        for (int i = 0; i < ${emitters.length}; ++i) {
          vec2 d = p - centre[i].xy;
          vec2 slope = vec2(dot(d,direction[i].xy) * centre[i].w, dot(d,direction[i].zw));
          slope += micro * vec2(1.926,3.94);
          float r = dot(slope,slope);
          lamps += centre[i].z * (.788 / (1. + r * r) + .212 / (1. + r * .68));
        }
        // A passing shoe or a door leaf masks the emitter in the actual
        // reflection. Reject unlit samples before adding the sharp component.
        float visibility = smoothstep(.012,.12,dot(returnLight,vec3(.213,.715,.072)));
        float fleck = clamp(1.685 + 3.85*micro.x + 2.81*micro.y - rough*.97 - .83*cleavage.a,.018,1.85);
        float glint = lamps * visibility * fleck;
        spec += vec3(1.49,.991,.543) * glint;
        float alpha = gloss * (.641 + min(luminance,.381)) + .681 * min(1.,glint);
        gl_FragColor = vec4(spec,clamp(alpha,.085,.855));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const film = new Reflector(new T.PlaneGeometry(13.994, 19.992), {
    textureWidth: 544, textureHeight: 306, clipBias: .0006, multisample: 0, shader,
  });
  film.name = "The wet dance floor";
  film.position.set(0, .0013, -3);
  film.rotation.x = -pi / 2;
  film.layers.set(1);
  film.renderOrder = -1;
  const material = film.material as T.ShaderMaterial;
  material.uniforms.patina.value = f.relief;
  material.uniforms.stone.value = f.stone;
  material.uniforms.crystal.value = f.crystal;
  material.uniforms.centre.value = lights.point;
  material.uniforms.direction.value = lights.axis;
  material.transparent = true;
  material.depthWrite = false;
  root.add(film);
  const capture = film.onBeforeRender;
  const volume = new T.Frustum();
  const clip = new T.Matrix4();
  const corner = new T.Vector4();
  const floor = new T.Box3(new T.Vector3(-7, 0, -13), new T.Vector3(7, .002, 7));
  let time = 0;
  let last = -100;
  let door = 0, capturedDoor = 0;
  const view = new T.Matrix4();
  const lens = new T.Matrix4();
  const invalidate = () => { last = -100; };
  film.getRenderTarget().addEventListener("dispose", invalidate);
  animate.push((t, opening) => {
    time = t;
    door = opening;
    material.uniforms.storm.value = Math.exp(-((t % 18 - 7.4) ** 2) / .43);
  });
  film.onBeforeRender = function(renderer, scene, camera, geometry, m, group) {
    // A held view can reuse the soft image between actor samples. A changed
    // camera, jump in time or resumed context always redraws before display.
    const low = renderer.domElement.dataset.worldQuality === "low";
    const stationary = view.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix) && door === capturedDoor;
    if (stationary && time >= last && time - last < (low ? .113 : .065) && !film.forceUpdate) return;
    // Three's broad-phase bounding sphere encloses the player's head in
    // almost the entire hotel. Cull the actual slab for ceiling and close-ups.
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!volume.setFromProjectionMatrix(clip).intersectsBox(floor)) return;
    const mirrorCamera = film.getReflectionCamera(camera);
    mirrorCamera.layers.disable(1);
    const target = film.getRenderTarget();
    const aspect = Math.max(.4, Math.min(2.4, renderer.domElement.width / Math.max(1,renderer.domElement.height)));
    const edge = low ? 336 : 544;
    target.setSize(Math.round(edge * Math.min(1,aspect)), Math.round(edge / Math.max(1,aspect)));
    // The mirror reverses horizontal screen direction but preserves height.
    // Clip the unused rows above the farthest visible edge of the floor. As
    // long as the eye is above the floor, corners behind the camera can only
    // meet the near plane below the frame. Retain space for the blur taps.
    let rows = .05;
    for (const x of [floor.min.x,floor.max.x]) for (const z of [floor.min.z,floor.max.z]) {
      corner.set(x,film.position.y,z,1).applyMatrix4(clip);
      if (corner.w > .001) rows = Math.max(rows,.557 + .5 * corner.y / corner.w);
    }
    if (Math.abs(camera.matrixWorld.elements[1]) > .01) rows = 1;
    target.scissorTest = rows < 1;
    target.scissor.set(0,0,target.width,Math.ceil(target.height * Math.min(1,rows)));
    lights.project(camera);
    capture.call(film, renderer, scene, camera, geometry, m, group);
    view.copy(camera.matrixWorld);
    lens.copy(camera.projectionMatrix);
    capturedDoor = door;
    last = time;
  };
  return () => {
    film.getRenderTarget().removeEventListener("dispose", invalidate);
    film.dispose();
  };
}
