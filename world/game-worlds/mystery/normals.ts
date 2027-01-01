import { Mesh, Vector3, type BufferGeometry, type Object3D } from "three";

// A closed teardrop, a strand tip and a gathered seam each meet in one
// point. At this scale several samples can round to that same float32
// position. A triangle that collapses there contributes no normal. A second
// LOD can still reference the vertex, and normalizing zero in the reflection
// pass poisons the half-float radiance buffer before bloom.
function mendPoles(g: BufferGeometry) {
  const position = g.getAttribute("position"), normal = g.getAttribute("normal");
  if (!normal || !position) return;
  const bad: number[] = [];
  for (let i = 0; i < normal.count; i++) {
    const x = normal.getX(i), y = normal.getY(i), z = normal.getZ(i);
    if (!(x * x + y * y + z * z > .25)) bad.push(i);
  }
  if (!bad.length) return;
  // Use the average of coincident surface samples at the pole where
  // possible. Sample the next ring if the entire index fan is a point.
  const point = new Vector3(), neighbour = new Vector3(), smooth = new Vector3(), n = new Vector3();
  for (const i of bad) {
    point.fromBufferAttribute(position, i);
    smooth.setScalar(0);
    let best = Infinity;
    for (let j = Math.max(0, i - 96); j <= Math.min(normal.count - 1, i + 96); j++) {
      n.fromBufferAttribute(normal, j);
      if (!(n.lengthSq() > .25)) continue;
      neighbour.fromBufferAttribute(position, j);
      const d = point.distanceToSquared(neighbour);
      if (d < best) {
        best = d;
        smooth.copy(n);
      } else if (d === best) smooth.add(n);
    }
    if (!(smooth.lengthSq() > .000001)) smooth.set(0, 1, 0);
    smooth.normalize();
    normal.setXYZ(i, smooth.x, smooth.y, smooth.z);
  }
  normal.needsUpdate = true;
}

export function settleNormals(root: Object3D) {
  const shared = new Set<object>();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const g: BufferGeometry = node.geometry;
    const normal = g.getAttribute("normal");
    if (!normal || shared.has(normal)) return;
    shared.add(normal);
    mendPoles(g);
  });
}
