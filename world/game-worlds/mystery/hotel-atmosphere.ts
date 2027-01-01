import * as T from "three";
import { both, pi, sequence, type Station } from "./hotel-atelier";

/** Amber light through cooking vapour and the rain blown off the participants'
 * coats. The depth-tested scattering volumes end at the real worktops. */
export function air(root: T.Group, animate: Station[]) {
  const light = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec3 axis;
      varying vec3 at;
      varying float travel;
      void main() {
        vec4 p = instanceMatrix * vec4(position,1.);
        axis = normalize(mat3(instanceMatrix) * normal);
        at = (modelMatrix * p).xyz;
        travel = 1. - uv.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(at,1.);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec3 axis;
      varying vec3 at;
      varying float travel;
      void main() {
        float chord = clamp(abs(dot(normalize(cameraPosition-at),axis)),0.,1.);
        float taper = (1.-smoothstep(.025,.98,travel)) * smoothstep(0.,.19,travel);
        float drift = .79 + .1 * sin(at.x*4.8 + at.y*3.3 + at.z*.91 + clock*.9)
          + .11 * sin(at.y*8.7 - clock*1.07 + at.z*6.2);
        gl_FragColor = vec4(vec3(1.,.784,.592),.101*drift*taper*chord*chord*chord);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const shafts = new T.InstancedMesh(new T.CylinderGeometry(.226, 1.612, 2.69, 32, 1, true), light, 4);
  shafts.name = "Light in the steam";
  let count = 0;
  for (const sign of both) {
    for (const z of [-7.617, -11.096]) {
      const matrix = new T.Matrix4().makeRotationZ(.334 * sign);
      matrix.setPosition(sign * 4.442, 1.79, z);
      shafts.setMatrixAt(count++, matrix);
    }
  }
  shafts.renderOrder = 2;
  root.add(shafts);

  const motes = new T.BufferGeometry();
  const rand = sequence(19357);
  const p = new Float32Array(462 * 3);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = 13 * rand() - 6.5;
    p[i + 1] = 3.726 * rand() + .25;
    p[i + 2] = 18.51 * rand() - 12.5;
  }
  const dust = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: light.uniforms,
    vertexShader: `
      uniform float clock;
      varying float exposure;
      void main(){
        vec3 p = position;
        float a = p.z * 37.1 + p.x * 8.1;
        p.x += .063 * sin(clock*.22 + a);
        p.y += .147 * sin(clock*.27 + p.x + p.z);
        p.z += .076 * cos(clock*.237 + a*1.43);
        vec4 view = modelViewMatrix * vec4(p,1.);
        float scale = 1. / max(1.,-view.z);
        gl_PointSize = clamp(8.*scale,1.,3.);
        exposure = (.14+.09*sin(clock*.74+a))*smoothstep(.21,1.5,p.y)*smoothstep(0.,.112,scale);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying float exposure;
      void main(){
        float falloff = max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor = vec4(1.,.805,.582,exposure*falloff);
        #include <colorspace_fragment>
      }`,
  });
  motes.setAttribute("position", new T.BufferAttribute(p, 3));
  const particles = new T.Points(motes, dust);
  particles.name = "Motes in the gallery";
  root.add(particles);
  animate.push(t => { light.uniforms.clock.value = t % (pi * 2000); });
  return () => {
    light.dispose();
    shafts.dispose();
    dust.dispose();
    motes.dispose();
  };
}
