import * as THREE from "three";
import { abs, clamp, cos, ease, Loom, max, PI, shades, sin, tau } from "./company-atelier";
import type { Point, Sample } from "./company-atelier";

// A 7 cm repeat. Woven diamond net, six-petal sprays and an embroidered
// loop at each intersection. The net receives the same lighting as the gown.
export function bridalNet() {
  const n=128, pixels=new Uint8Array(n*n*4);
  for (let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const x=i/n-.5, y=j/n-.5;
    const thread=abs(cos(PI*13*(x+y))*cos(PI*13*(y-x)));
    const r=Math.hypot(x,y), angle=Math.atan2(y,x);
    const lace=abs(r-(.098+.06*cos(6*angle)));
    const bud=1-ease((r-.046)/.019);
    const threadwork=max(1-ease(lace/.022),bud);
    pixels[4*(j*n+i)+1] = Math.round(255*clamp(.148+.311*(1-ease(thread/.34))+.56*threadwork));
  }
  const net=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
  net.wrapS=net.wrapT=THREE.RepeatWrapping;
  net.generateMipmaps=true;
  net.magFilter=THREE.LinearFilter;
  net.minFilter=THREE.LinearMipmapLinearFilter;
  net.needsUpdate=true;
  const material=new THREE.MeshStandardMaterial({vertexColors:true,color:0xfff4da,
    alphaMap:net,opacity:.86,transparent:true,depthWrite:false,roughness:.58,side:THREE.DoubleSide});
  material.forceSinglePass=true;
  return material;
}

// Individually swept scalloped borders give the folded edge a silhouette,
// including on the secondary hem which floats just behind the shoulders.
export function needlework(g: Loom, drape:(u:number,v:number)=>Sample) {
  for(const side of [0,1]) {
    const point=(i:number,v:number):Point=>{
      const u=side?1-i:i;
      const [x,y,z]=drape(u,v);
      return [x,y,z];
    };
    for(let i=0;i<25;i++) {
      const a=(i+.5)/25, width=.016+.01*(1-a);
      const scallop=Array.from({length:9},(_,j)=>point(width*(1.08-cos(tau*j/8)),a+(j/8-.5)/25));
      g.dye(0xf8e5c5,shades.silk).tube(scallop,.00118,4);
      const size=i%3===0 ? .003 : .00188;
      g.dye(0xfff6d8,shades.pearl).drop(point(.005,a),[size,size,size],6,4);
      if(i%3===0) {
        // Leave the first and last leaves inside the comb and hem. The
        // curved edge has a fractional-power falloff beyond the gathering.
        const length=i===0 || i===24 ? .018 : .022;
        const leaf=Array.from({length:9},(_,j)=>point(width*(2+.76*sin(tau*j/8)),a+length*cos(tau*j/8)));
        g.dye(0xfbeada,shades.silk).tube(leaf,.00106,4);
      }
    }
  }
}
