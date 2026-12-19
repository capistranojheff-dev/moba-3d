import * as T from "three";

// A tapered strip between consecutive world-space blade positions. The texture
// scrolls independently of the combat clock, and all buffers are reused.
export function bladeEffects(scene, sword) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  g.addColorStop(0, "#008afa00");
  g.addColorStop(0.72, "#30dfff77");
  g.addColorStop(0.93, "#edfffffa");
  g.addColorStop(1, "#82e0ff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = "#ffffff88";
  for (let i = 0; i < 11; i++)
    ctx.fillRect((i * 41) % 128, 17 + (i % 9), 5 + i * 2, 1);
  const texture = new T.CanvasTexture(c);
  texture.wrapS = T.RepeatWrapping;
  const geometry = new T.BufferGeometry(),
    count = 7;
  const positions = new T.BufferAttribute(
    new Float32Array(count * 6),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const uv = [],
    indices = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2;
    uv.push(i / count, 1, i / count, 0);
    if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      map: texture,
      blending: T.AdditiveBlending,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const handle = new T.Vector3(),
    tip = new T.Vector3(),
    point = new T.Vector3();
  const src = sword.geometry.attributes.position;
  sword.updateWorldMatrix(true, false);
  sword.parent.getWorldPosition(handle);
  let far = 0;
  for (let i = 0; i < src.count; i++) {
    point.fromBufferAttribute(src, i).applyMatrix4(sword.matrixWorld);
    const d = point.distanceToSquared(handle);
    if (d > far) {
      far = d;
      tip.fromBufferAttribute(src, i);
    }
  }
  let samples = 0;
  return (dt, pose, high) => {
    if (
      !pose ||
      !(pose.trail || pose.active || (pose.cast && pose.weight > 0.7))
    ) {
      mesh.visible = false;
      samples = 0;
      return;
    }
    sword.updateWorldMatrix(true, false);
    point.copy(tip).applyMatrix4(sword.matrixWorld);
    sword.parent.getWorldPosition(handle);
    positions.array.copyWithin(6, 0);
    positions.setXYZ(0, handle.x, handle.y, handle.z);
    positions.setXYZ(1, point.x, point.y, point.z);
    samples = Math.min(samples + 1, high ? count : 4);
    for (let j = 1; j < samples; j++) {
      handle.fromBufferAttribute(positions, 2 * j);
      point.fromBufferAttribute(positions, 2 * j + 1).lerp(handle, 0.12);
      positions.setXYZ(2 * j + 1, point.x, point.y, point.z);
    }
    geometry.setDrawRange(0, (samples - 1) * 6);
    positions.needsUpdate = true;
    mesh.visible = samples > 1;
    texture.offset.x -= dt * 2;
  };
}
