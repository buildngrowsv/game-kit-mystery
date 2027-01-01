import type { MeshPhysicalMaterial } from "three";
import type { Finish } from "./hotel-atelier";

// A view-dependent reflection of the actual standing silver and chandelier
// occurs within a few centimetres of the deck. Keep this local to its varnish,
// including when seen through the ballroom cheval. Hardware, rim and scratched
// undercoat still share the room's physical lights and contact shadows.
export function varnish(wood: Finish): Finish {
  const material = (wood[0] as MeshPhysicalMaterial).clone();
  material.name = "Pelagos · oxblood and shellac";
  material.emissive.setHex(0x851715);
  material.clearcoat = .32;
  const surface = `
    varying vec3 carriagePoint;
    varying vec3 hallPoint;
    varying vec3 carriageEye;
  `;
  material.onBeforeCompile = shader => {
    shader.vertexShader = surface + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      carriagePoint = position;
      hallPoint = (modelMatrix * vec4(position, 1.)).xyz;
      carriageEye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix);
    `);
    shader.fragmentShader = surface + `
      // Virtual image of a pendant droplet in a moving horizontal plane.
      float pendant(vec3 source, vec2 scuff, float size) {
        vec2 dir = source.xz - cameraPosition.xz;
        float d = max(length(dir), .003);
        float incidence = (cameraPosition.y - hallPoint.y) / max(.1, cameraPosition.y + source.y - 2. * hallPoint.y);
        vec2 delta = hallPoint.xz - (cameraPosition.xz + dir * incidence);
        vec2 axis = dir / d;
        vec2 slope = vec2(dot(delta, vec2(-axis.y,axis.x)),dot(delta,axis));
        slope /= size * vec2(.018, min(.42,.065+.034*d));
        slope += scuff;
        float r = dot(slope,slope);
        return .72 / (1. + 2. * r * r) + .28 / (1. + r);
      }
    ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (carriagePoint.y > .8334 && carriageEye.y > .834) {
        vec3 score = texture2D(roughnessMap, vRoughnessMapUv * vec2(1.25, 2.36)).rgb;
        vec2 scuff = (score.rg - vec2(.52,.62)) * vec2(1.53,3.2);
        float shine = pendant(vec3(.118,2.728,-3.39),scuff,.82)
                    + pendant(vec3(-.245,2.65,-3.241),scuff,.54)
                    + pendant(vec3(.658,2.98,-3.429),scuff,.65)
                    + pendant(vec3(-1.9,2.47,-5.68),scuff,.95)
                    + pendant(vec3(1.9,2.47,-5.68),scuff,.96);

        vec3 eyeRay = normalize(carriagePoint - carriageEye);
        eyeRay.y *= -1.;
        vec3 plane = vec3(-.53796,0.,.84297);
        float planeSide = dot(eyeRay, plane);
        float travel = -dot(carriagePoint, plane) / (abs(planeSide) > .0001 ? planeSide : .0001);
        float rim = 0., shadow = 0.;
        if (travel > .001 && travel < 2.) {
          vec3 impact = carriagePoint + travel * eyeRay;
          vec2 xy = vec2(dot(impact.xz, vec2(.84297,.53796)), impact.y - 1.405);
          float radius = length(xy / vec2(.659,.512)) + scuff.x * .014;
          shadow = 1. - smoothstep(1.1,1.17,radius);
          rim = smoothstep(1.01,1.079,radius) * shadow * (.7+.3*cos(atan(xy.y,xy.x)*48.));
        }
        float grain = clamp(.93 + scuff.x * 1.83 - scuff.y, .22, 1.52);
        float fresnel = pow(1.-abs(eyeRay.y),3.);
        outgoingLight *= 1. - shadow * .56;
        outgoingLight += vec3(.93,.54,.29) * grain * (.6+fresnel) *
          (.73 * shine * (1.-shadow) + rim * .153);
      }
      #include <opaque_fragment>
    `);
  };
  return [material, wood[1]];
}
