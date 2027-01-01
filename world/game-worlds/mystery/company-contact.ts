// Fine contact under Mira's palm is below the resolution of a light's
// shadow map in both mirrors. Evaluate it in the same moving chest space
// that the arm solver uses. A shared colour buffer serves both LODs.
import * as T from "three";
import { clamp, ease, max, min } from "./company-atelier";
export function palmShade(g:T.BufferGeometry,spine:number) {
  const p=g.getAttribute("position"), joints=g.getAttribute("skinIndex");
  const rgb=g.getAttribute("color") as T.BufferAttribute;
  const points:number[]=[], spans:number[][]=[];
  let last=-512;
  for(let i=0;i<p.count;i++) {
    if(joints.getX(i)!==spine)continue;
    const x=p.getX(i), y=p.getY(i)-1, z=p.getZ(i);
    if(x<-.174 || x>.102 || y<-.068 || y>.403 || z<.031) continue;
    points.push(x,y,3*i,rgb.getX(i),rgb.getY(i),rgb.getZ(i));
    if(i>last+129)spans.push([i,i]);
    spans[spans.length-1][1]=i;
    last=i;
  }
  const cut=new Float32Array(points);
  rgb.setUsage(T.DynamicDrawUsage);
  return (hand:T.Vector3,axis:T.Vector3,near:number)=>{
    const x=hand.x-.007, y=hand.y-.014, dx=axis.x, dy=axis.y;
    const inv=1/(dx*dx+dy*dy), strength=.163+.427*near;
    for(let i=0;i<cut.length;i+=6){
      const a=cut[i]-x,b=cut[i+1]-y,t=clamp((a*dx+b*dy)*inv);
      const k=cut[i+2], d=(a-t*dx)**2+(b-t*dy)**2;
      const width=.057+.015*(1-near)-.028*max(0,t-.55);
      const shade=strength*ease(1-d/(width*width))+.134*ease(1-d/.011);
      rgb.array[k]=cut[i+3]*(1-.81*shade);
      rgb.array[k+1]=cut[i+4]*(1-.96*shade);
      rgb.array[k+2]=cut[i+5]*(1-min(.88,1.08*shade));
    }
    rgb.clearUpdateRanges();
    for(const [first,last] of spans)rgb.addUpdateRange(3*first,3*(last-first+1));
    rgb.needsUpdate=true;
  };
}
