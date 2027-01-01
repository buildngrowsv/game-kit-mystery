import * as T from "three";
import { pi, sequence } from "./hotel-atelier";
import type { Finishes } from "./hotel-finish";

/** Swells move the actual surface below the windows. The small capillary waves
 * are shaded per pixel so they don't form angular highlights on large facets. */
export function highTide(f: Finishes) {
  const rand = sequence(51822);
  const ripples = f.map(128, 128, (c, w, h) => {
    const noise = c.createImageData(w, h);
    for (let i = 0; i < noise.data.length; i += 4) {
      noise.data[i] = rand() * 255;
      noise.data[i + 1] = rand() * 255;
      noise.data[i + 2] = rand() * 255;
      noise.data[i + 3] = 255;
    }
    c.putImageData(noise, 0, 0);
  });
  ripples.colorSpace = T.NoColorSpace;
  const material = new T.ShaderMaterial({
    uniforms: { tide: { value: 0 }, glimmer: { value: 1 }, ripples: { value: ripples } },
    vertexShader: `
      uniform float tide;
      varying vec3 at;
      varying vec2 slope;
      void main() {
        vec3 p = position;
        // Compress the grid toward the hotel where the first breaks are seen
        // in profile. Lateral movement pinches the front face of each swell.
        p.xz *= .298 + .702 * abs(p.xz) / 64.;
        float a = dot(p.xz,vec2(.518,.293)) - tide*1.56;
        float b = dot(p.xz,vec2(-.548,.736)) - tide*1.88;
        float c = dot(p.xz,vec2(.537,1.475)) - tide*2.38;
        float d = dot(p.xz,vec2(-1.736,.586)) - tide*2.85;
        p.xz += vec2(.218,.127)*cos(a) + vec2(-.144,.167)*cos(b);
        p.y = -1.248 + .511*sin(a) + .308*sin(b) + .144*sin(c) + .093*sin(d);
        slope = vec2(.265,.15)*cos(a) + vec2(-.169,.227)*cos(b)
          + vec2(.078,.212)*cos(c) + vec2(-.162,.055)*cos(d);
        at = (modelMatrix * vec4(p,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(at,1.);
      }
    `,
    fragmentShader: `
      uniform float tide;
      uniform float glimmer;
      uniform sampler2D ripples;
      varying vec3 at;
      varying vec2 slope;
      void main() {
        vec2 travel = tide * vec2(.011,.018);
        vec3 tideA = texture2D(ripples,at.xz*vec2(.039,.056) + travel).rgb - .5;
        vec3 tideB = texture2D(ripples,at.xz*vec2(.067,.104) - travel.yx).rgb - .5;
        vec3 spray = texture2D(ripples,at.xz*vec2(.015,.031) - travel*.47 + .009*tideA.xy).rgb - .5;
        vec2 wind = slope + .36*tideA.xy + .24*tideB.xy + .207*spray.xy;
        vec3 n = normalize(vec3(-wind.x,1.,-wind.y));
        vec3 eye = normalize(cameraPosition-at);
        float glancing = 1. - clamp(dot(n,eye),0.,1.);
        float crest = at.y + 1.248 + .33*tideA.z + .195*tideB.x + .38*spray.y;
        float foam = smoothstep(.377,.813,crest) * (.57+.52*tideB.y);
        vec3 deep = vec3(.0018,.0048,.0095);
        vec3 sky = vec3(.077,.117,.168) * glimmer;
        vec3 ray = reflect(-eye,n);
        float skyBand = smoothstep(-.08,.22,ray.y) * (1. - smoothstep(.16,.69,ray.y));
        vec3 water = mix(deep,sky,(.096 + .69 * skyBand) * (.16 + .84*glancing));
        water += vec3(.017,.033,.056) * smoothstep(-.46,.49,crest);
        float beaconA = max(0.,dot(ray, normalize(vec3(-17.,5.64,31.) - at)));
        float beaconB = max(0.,dot(ray, normalize(vec3(24.,5.64,-4.) - at)));
        water += vec3(.824,.545,.232) * pow(max(beaconA,beaconB),87.);
        water += vec3(.405,.563,.69)*foam*glimmer;
        water = mix(water,vec3(.014,.029,.054),smoothstep(23.,62.,length(at.xz)));
        gl_FragColor = vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(128, 128, 112, 112).rotateX(-pi / 2), material);
  sea.name = "High tide";
  // The rooms occlude most of this surface. Shade only the pixels that pass
  // the depth buffer after the walls and floors have been drawn.
  sea.renderOrder = 3;
  return sea;
}
