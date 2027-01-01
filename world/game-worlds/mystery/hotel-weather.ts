import * as T from "three";
import { Bench, both, pi, sequence, tau, type Station } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";
import { highTide } from "./hotel-tide";

function breakwater(b: Bench, f: Finishes, x: number, z: number) {
  const random = sequence(176);
  b.place(x, -1.8, z, 0.3, () => {
    for (let i = -6; i <= 6; i++) {
      b.oval(f.paint(0x122e40), i * 2.7, -0.2, random() - 1,
        2.4 + random(), 0.9 + 1.85 * random(), 2.8, random() * 0.4, 8);
    }
    for (let i = -5; i <= 5; i++) {
      if (Math.abs(i) <= 1) continue;
      b.cylinder(f.paint(0x1e2930), i * 2.6, 1.14, 0, 0.16, 2.9, 0.135);
      b.oval(f.light(0xffcb8b), i * 2.6, 2.64, 0, 0.096, 0.096, 0.096);
    }
    for (let i = 0; i < 4; i++) {
      b.cylinder(f.paint(i % 2 ? 0x854146 : 0xc3c9ba), 0, 2.34 + i * 1.3, 0,
        1.028 - i * 0.108, 1.31, 0.92 - i * 0.108);
    }
    b.cylinder(f.metal(0x2b3943), 0, 6.95, 0, 1.034, 0.25);
    b.cylinder(f.light(0xffefbd), 0, 7.44, 0, 0.596, 0.765);
    b.cylinder(f.paint(0x983e42), 0, 8.138, 0, 0.928, 0.613, 0.095);
    b.cylinder(f.metal(0x414549), 0, 8.998, 0, 0.043, 1.2);
    for (let i = 0; i < 9; i++) b.place(0, 7.49, 0, tau * i / 9, () => {
      b.cylinder(f.metal(0x213749), 0, 0, 0.59, 0.036, 1);
    });
  });
}

/** Real water, horizon and rain surround the hotel, visible through all three
 * elevations. The storm clock follows the world so a replay hits the same swell. */
export function harbour(root: T.Group, f: Finishes, animate: Station[]) {
  const b = new Bench();
  breakwater(b, f, 24, -4);
  breakwater(b, f, -17, 31);
  const rand = sequence(43671);
  // Two overlapping shorelines, broken up by smaller crags at water level.
  for (const layer of [0, 1]) {
    const heights = Array.from({ length: 911 }, (_, k) => {
      const a = k * tau / 910;
      return 0.11 + layer * 0.67 + 1.172 * Math.sin(a * 7 + layer)
        + 0.434 * Math.sin(a * 19) + 0.171 * Math.sin(a * 57) + .211 * rand() + 0.172 * Math.sin(a * 32);
    });
    heights[910] = heights[0];
    b.surface(f.light(layer ? 0x2a394a : 0x152331), 910, 1, (u, v) => {
      const a = u * tau;
      const radius = 47 + 9.4 * layer + 1.86 * Math.cos(a * 9);
      return [radius * Math.cos(a), v ? heights[Math.round(u * 910)] : -4, radius * Math.sin(a)];
    });
    for (let i = 0; i < 84; i++) {
      const a = i * tau / 84;
      if (heights[Math.round(i * 910 / 84)] > .9) {
        const rad = 43 + 9.4 * layer;
        b.oval(f.light(i % 3 ? 0xf5bc74 : 0xf2dbb4), rad * Math.cos(a),
          rand() * .5 - .38, rad * Math.sin(a), .045, .048, .043, 0, 6);
      }
    }
  }
  b.finish(root, "South breakwater");
  // Weather-study sky. Paint a low, raked cloud deck over the horizon using
  // seeded turbulent bands. Angular variation keeps both elevations distinct.
  const sky = f.map(1024, 512, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#0c1321");
    gradient.addColorStop(0.34, "#0f1b29");
    gradient.addColorStop(0.422, "#16263d");
    gradient.addColorStop(0.465, "#355777");
    gradient.addColorStop(0.492, "#a9c3dc");
    gradient.addColorStop(0.53, "#1a344a");
    gradient.addColorStop(1, "#14232e");
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    // The storm front is layered in azimuth, with narrow breaks behind the
    // land and darker, closer shelves above. Keep the seam behind the hotel.
    for (let i = 0; i < 1650; i++) {
      const x = rand() * w;
      const shelf = 13 * Math.sin(x * tau * 5 / w) + 4.2 * Math.cos(x * tau * 11 / w);
      const y = 250 - rand() ** 1.7 * 108 + shelf * .52;
      const r = 2 + rand() ** 1.73 * 27;
      const width = r * (1.5 + rand() * 1.4);
      const spread = r * (.17 + .48 * rand());
      const edge = y > 235 + shelf * .38;
      const tint = edge ? (i % 3 ? "#3248607d" : "#a9cce772")
        : i % 5 ? "#0e1929aa" : "#51749b69";
      for (const off of [-w, 0, w]) {
        if (x + off + width < 0 || x + off - width > w) continue;
        c.save();
        c.translate(x + off, y);
        c.rotate(.087);
        c.scale(width,spread);
        const cloud = c.createRadialGradient(0,0,0,0,0,1);
        cloud.addColorStop(0,tint);
        cloud.addColorStop(.45,tint);
        cloud.addColorStop(1,"transparent");
        c.fillStyle = cloud;
        c.fillRect(-1,-1,2,2);
        c.restore();
      }
    }
    // Backlight through a gap in the low cloud, wider than a lightning bolt.
    // Keep the two banks asymmetric in the west windows and the serving tray.
    for (const x of [w*.052, w*.39, w*.713, w*.946]) {
      c.save();
      c.translate(x,244 + 4 * Math.cos(x*.09));
      c.rotate(-.14);
      c.scale(48,18);
      const light = c.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,"#c9e4f2ba");
      light.addColorStop(.27,"#92bedd8a");
      light.addColorStop(1,"transparent");
      c.fillStyle = light;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
  });
  const overcast = new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false, depthWrite: false });
  const dome = new T.Mesh(new T.SphereGeometry(94, 48, 28), overcast);
  dome.renderOrder = 4;
  dome.name = "Squall";
  root.add(dome);

  const sea = highTide(f);
  root.add(sea);

  const drops = new Float32Array(1120 * 6);
  const fall = new Float32Array(drops.length / 6);
  const lengths = new Float32Array(fall.length);
  for (let i = 0; i < drops.length; i += 6) {
    const side = i % 18;
    const depth = 7.08 + rand() * 3.5;
    drops[i] = side ? (side === 6 ? -depth : depth) : 22 * rand() - 11;
    drops[i + 2] = side ? 22 * rand() - 11 : depth;
    fall[i / 6] = rand() * 9;
    lengths[i / 6] = 0.13 + 0.33 * rand();
    drops[i + 3] = drops[i] + 0.048 * rand();
    drops[i + 5] = drops[i + 2] + 0.12 * rand();
  }
  const rainfall = new T.BufferGeometry();
  const dropsBuffer = new T.BufferAttribute(drops, 3).setUsage(T.DynamicDrawUsage);
  rainfall.setAttribute("position", dropsBuffer);
  rainfall.boundingSphere = new T.Sphere(new T.Vector3(0, 1.5, 0), 17);
  const streaks = new T.LineSegments(rainfall,
    new T.LineBasicMaterial({ color: 0xa4defe, transparent: true, opacity: 0.18, depthWrite: false }));
  streaks.name = "Spindrift";
  root.add(streaks);

  const pane = f.map(512, 768, (c, w, h) => {
    for (let i = 0; i < 7300; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const d = .31 + Math.pow(rand(), 3) * 1.412;
      c.beginPath();
      c.ellipse(x, y, d, 1.53 * d, 0.065, 0, tau);
      c.fillStyle = "#0b212eaa";
      c.fill();
      c.fillStyle = "#eaf5ffcd";
      c.fillRect(x, y + 0.44 * d, d * 0.7, d * 0.79);
      if (d > 1.35) {
        c.lineWidth = .35 + .638 * rand();
        c.strokeStyle = "#d5e9f584";
        c.beginPath();
        c.moveTo(x, y);
        const fall = 9 + 116 * rand() ** 2;
        c.bezierCurveTo(x + rand() * 5, y - fall * .281, x - rand() * 6, y - fall * .638,
          x + rand() * 5, y - fall);
        c.stroke();
      }
    }
  });
  // Water clings to the glass in two layers. Beads stay where they struck
  // while runoff changes speed down the pane. The soft glints track the two
  // actual chandeliers as the photographer or the silver changes angle.
  const glass = new T.ShaderMaterial({
    uniforms: { beads: { value: pane }, time: { value: 0 }, flash: { value: 0 } },
    transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `
      varying vec2 tc;
      varying vec3 surface;
      varying vec3 axis;
      void main() {
        tc = uv;
        surface = (modelMatrix * vec4(position,1.)).xyz;
        axis = normalize(mat3(modelMatrix)*normal);
        gl_Position = projectionMatrix*viewMatrix*vec4(surface,1.);
      }`,
    fragmentShader: `
      uniform sampler2D beads;
      uniform float time;
      uniform float flash;
      varying vec2 tc;
      varying vec3 surface;
      varying vec3 axis;
      float shine(vec3 ray, float z) {
        float aim = max(0.,dot(ray,normalize(vec3(0.,3.39,z) - surface)));
        return pow(aim,146.) + .23*pow(aim,15.);
      }
      void main() {
        vec2 fixedUV = tc * vec2(7.34,1.76);
        float drift = .031 * time + .017 * sin(21.1*tc.x + time*.875);
        vec2 movingUV = tc * vec2(4.637,1.04) + vec2(.0014*sin(time+tc.y*11.3),drift);
        vec4 fine = texture2D(beads, fixedUV);
        vec4 drops = texture2D(beads, movingUV);
        vec3 eye = normalize(cameraPosition - surface);
        vec3 ray = reflect(-eye,axis);
        float amber = shine(ray,-2.62) + shine(ray,3.4);
        float frost = .032 + .17 * pow(max(0.,1.-abs(dot(eye,axis))),3.);
        float weather = .81 + .19*sin(tc.x*37.+sin(tc.y*2.91 + time*.122));
        float water = (.35*fine.a + .449*drops.a)*weather;
        float bank = 1.-smoothstep(.01,1.36,abs(surface.y-1.52));
        vec3 light = mix(vec3(.009,.021,.039),vec3(.061,.125,.182),bank)*frost +
          (.232*fine.rgb*fine.a + .282*drops.rgb*drops.a) * weather * (1. + flash);
        light += vec3(.75,.384,.18) * amber * (.03 + .92*water);
        float a = clamp(frost + water + .085*amber,.001,.77);
        gl_FragColor = vec4(light/a,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  glass.forceSinglePass = true;
  for (const side of [-1, 0, 1]) {
    const window = new T.Mesh(new T.PlaneGeometry(side ? 13 : 14, 3.655), glass);
    window.name = "Rain on glass";
    window.position.set(side * 7.011, 2.487, side ? 0.5 : 7.011);
    window.rotation.y = side ? -side * pi / 2 : pi;
    root.add(window);
  }

  const mist = new T.HemisphereLight(0xffefdf, 0x7f6a64, .658);
  const moon = new T.DirectionalLight(0xb0cff6, 0.87);
  // Raking light through the glazing casts the tracery onto the floor. Only
  // immovable joinery casts into this map, so all three lenses can reuse the
  // first pass even while the sea moves and the brightness changes.
  moon.position.set(19, 10.5, 12);
  moon.castShadow = true;
  moon.shadow.autoUpdate = false;
  moon.shadow.needsUpdate = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -13, right: 15, top: 11, bottom: -9, near: 1, far: 48 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = 0.019;
  moon.shadow.bias = -0.00016;
  root.add(mist, moon);
  for (const [x, y, z, colour, intensity, reach] of [
    // Two pendants, the three pools beneath the galley lamps, then the
    // upright and quartet. The closer lights model the warm bounce on the
    // bride, the catch on her wet veil and the face in the second glass.
    [-.72, 3.249, 3.023, 0xffd6ad, 21.4, 8.5],
    [.56, 3.171, -2.891, 0xffd5af, 31.2, 8.3],
    [0, 3.14, -10.145, 0xffd6b6, 22, 8.15],
    [-4.507, 2.808, -9.373, 0xffd6b4, 19.3, 5.76],
    [4.215, 2.808, -9.878, 0xffd7ad, 21.1, 5.74],
    [-6.407, 1.624, -3.87, 0xffb35f, .825, 2.24],
    [-3.746, 2.72, -1.624, 0xffdbb6, 8.92, 4.95],
    [-2.074, 2.326, 1.523, 0xffdfca, 4.023, 3.21],
    [-4.536, 2.375, 4.327, 0xffd9b8, 5.83, 3.27],
    [3.142, 2.28, -.824, 0xffddbe, 4.97, 3.74],
    [5.455, 2.468, 3.553, 0xffc493, 6.55, 4.63],
  ]) {
    const bulb = new T.PointLight(colour, intensity, reach, 2);
    bulb.position.set(x, y, z);
    if (z === -10.145) {
      // The glass over the door opens to sea light. Ease the hard overhead
      // pool as Mira steps out and let the front of the face see the room.
      animate.push((_time, opening) => {
        const k = opening * opening * (3 - 2 * opening);
        bulb.intensity = intensity - 10.7 * k;
        bulb.position.set(-1.12 * k, y - .91 * k, z + 1.23 * k);
      });
    }
    root.add(bulb);
  }
  animate.push(seconds => {
    const moment = seconds % 18;
    // A distant rolling sheet of light. No hard flashes or strobe.
    const squall = Math.exp(-((moment - 7.4) ** 2) / 0.43) + 0.53 * Math.exp(-((moment - 9.2) ** 2) / 1.6);
    moon.intensity = .976 + squall * .924;
    overcast.color.setScalar(.524 + squall * .71);
    dome.rotation.y = .0042 * seconds;
    // A drop wraps only while below the window sill. Independent phases keep
    // the rain continuous across cuts and do not redraw any canvas texture.
    for (let i = 0; i < fall.length; i++) {
      const y = 6.2 - (fall[i] + seconds * (6.5 + lengths[i] * 5)) % 9;
      drops[i * 6 + 1] = y;
      drops[i * 6 + 4] = y + lengths[i];
    }
    dropsBuffer.needsUpdate = true;
    glass.uniforms.time.value = seconds;
    glass.uniforms.flash.value = squall;
    sea.material.uniforms.tide.value = seconds;
    sea.material.uniforms.glimmer.value = .49 + .465 * squall;
  });
  return () => {
    moon.shadow.dispose();
    overcast.dispose();
    glass.dispose();
    sea.material.dispose();
    streaks.material.dispose();
  };
}
