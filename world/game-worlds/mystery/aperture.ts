import { Matrix4, PerspectiveCamera, Vector4 } from "three";
import type { Reflector } from "three/addons/objects/Reflector.js";

/**
 * Concentrate the glass render on the visible oval. A full-screen reflection
 * spent most of its pixels on walls outside the frame. Reproject the pupil
 * before the reflector calculates its clipping plane and texture transform.
 * Its virtual camera reverses the eye's right axis. Never change the real
 * camera or the physical plane that the evidence rays intersect.
 */
export function fitAperture(mesh: Reflector, rx: number, ry: number) {
  const render = mesh.onBeforeRender;
  const eye = new PerspectiveCamera();
  const frame = new Matrix4(), crop = new Matrix4(), sample = new Vector4();
  const edge = Array.from({ length: 40 }, (_, i) => {
    const theta = Math.PI * i * .05;
    return new Vector4(Math.cos(theta) * rx, Math.sin(theta) * ry, 0, 1);
  });
  // Frames and metal backs remain in the reflected layer. The two panes
  // themselves are excluded, as is the marble's separate reflection pass.
  mesh.getReflectionCamera(eye).layers.set(0);
  mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (!(camera instanceof PerspectiveCamera)) return;
    frame.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    let left = 1, right = -1, bottom = 1, top = -1;
    for (const p of edge) {
      sample.copy(p).applyMatrix4(frame);
      if (sample.w <= camera.near) {
        left = bottom = -1;
        right = top = 1;
        break;
      }
      const x = -sample.x / sample.w, y = sample.y / sample.w;
      left = Math.min(x, left);
      right = Math.max(x, right);
      bottom = Math.min(y, bottom);
      top = Math.max(y, top);
    }
    if (right < -1 || left > 1 || top < -1 || bottom > 1) return;
    const padX = (right - left) * .022 + .003, padY = (top - bottom) * .022 + .003;
    left = Math.max(-1, left - padX);
    right = Math.min(1, right + padX);
    bottom = Math.max(-1, bottom - padY);
    top = Math.min(1, top + padY);
    const dx = right - left, dy = top - bottom;
    crop.set(
      2 / dx, 0, 0, -(right + left) / dx,
      0, 2 / dy, 0, -(top + bottom) / dy,
      0, 0, 1, 0,
      0, 0, 0, 1,
    );
    eye.matrixWorld.copy(camera.matrixWorld);
    eye.matrixWorldInverse.copy(camera.matrixWorldInverse);
    eye.near = camera.near;
    eye.far = camera.far;
    eye.projectionMatrix.multiplyMatrices(crop, camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    render.call(mesh, renderer, scene, eye, geometry, material, group);
  };
}
