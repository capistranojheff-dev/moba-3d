import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const load = (name) => loader.loadAsync("./models/" + name + ".glb");
let knight, terrain, minion, poses;
export async function loadKnight(bytes) {
  knight = bytes ? await loader.parseAsync(bytes, "") : await load("aurel");
}
export async function loadWorld() {
  const [map, unit] = await Promise.all([load("crossing"), load("minion")]);
  terrain = map.scene;
  terrain.updateMatrixWorld(true);
  minion = bakeMinion(unit);

  poses = [0, 0.25, 0.5, 0.75].map(
    (t) => bakeMinion(unit, "Running_A", t).geometry,
  );
}

// Sample the moving blade at the simulation's impact, even at low frame rates.
// The clip already rotates the hips during Whirlwind so the root faces forward.
const attacks = [
  "1H_Melee_Attack_Slice_Horizontal",
  "1H_Melee_Attack_Slice_Diagonal",
  "1H_Melee_Attack_Chop",
];
const casts = [
  "2H_Melee_Attack_Spin",
  "1H_Melee_Attack_Stab",
  "2H_Melee_Attack_Chop",
];
export function knightRig(parent, rival = false) {
  const root = new T.Group(),
    model = clone(knight.scene);
  root.add(model);
  parent.add(root);
  // Preserve the painted skin tones. Tint red cloth and add cool steel highlights.
  const armor = new T.MeshPhongMaterial({ shininess: 22, specular: 0x687b95 });
  armor.customProgramCacheKey = () => (rival ? "ember" : "sun");
  armor.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
    #include <map_fragment>
    vec3 dye=diffuseColor.rgb;
    float cloth=smoothstep(.014,.095,dye.r-dye.g*2.15);
    float steel=1.-smoothstep(.01,.075,abs(dye.r-dye.b));
    dye*=mix(vec3(1.),vec3(.95,1.26,1.65),steel);
    diffuseColor.rgb=mix(dye,vec3(${rival ? "1.4,.09,.05" : ".035,.41,1.58"})*dye.r,cloth);
  `,
    );
  };
  model.traverse((o) => {
    if (o.isMesh) {
      armor.map = o.material.map;
      o.material = armor;
    }
  });

  const mixer = new T.AnimationMixer(model);
  const actions = new Map();
  for (const clip of knight.animations) {
    const action = mixer.clipAction(clip);
    action.paused = true;
    actions.set(clip.name, action);
  }
  let current,
    age = 0;
  function animate(t, dt, speed, pose, h) {
    let key, phase;
    if (h && !h.hp) {
      key = "Death_A";
      phase = Math.min(0.999, (6 - h.timer) / 0.76);
    } else if (h?.channel > 0) {
      key = "Spellcast_Long";
      phase = 1 - h.channel / 3;
    } else if (pose) {
      const { index, cast, clock, impact } = pose;
      key = (cast ? casts : attacks)[index];
      const contact = (cast ? [0.28, 0.26, 0.5] : [0.23, 0.37, 0.565])[index];
      const end = cast ? [0.9, 0.59, 0.82][index] : impact + 0.34;
      phase =
        clock < impact
          ? (contact * clock) / impact
          : contact + ((1 - contact) * (clock - impact)) / (end - impact);
    } else key = speed > 0.07 ? "Running_A" : "Idle";
    const next = actions.get(key);
    if (current !== next) {
      current?.fadeOut(0.085);
      next
        .reset()
        .play()
        .fadeIn(current ? 0.085 : 0);
      next.paused = true;
      current = next;
      age = 0;
    }
    const duration = next.getClip().duration;
    age += dt * (key === "Running_A" ? 1.1 + speed * 0.64 : 1);
    next.time =
      phase == null
        ? age % duration
        : T.MathUtils.clamp(phase, 0, 0.999) * duration;
    mixer.update(dt);
  }
  animate(0, 0.016, 0);
  return { root, animate, armor, sword: model.getObjectByName("1H_Sword") };
}

// Bake one deformed minion in model space. Reuse its single draw geometry and
// texture for every member of both waves instead of cloning a rig per unit.
function bakeMinion(gltf, clip = "Idle", t = 0.2) {
  const rig = gltf.scene,
    mixer = new T.AnimationMixer(rig);
  mixer.clipAction(T.AnimationClip.findByName(gltf.animations, clip)).play();
  mixer.update(t * 0.8);
  rig.updateMatrixWorld(true);
  const pieces = [],
    v = new T.Vector3();
  let map;
  rig.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.uv) return;
    map = o.material.map;
    const src = o.geometry,
      geo = new T.BufferGeometry();
    const pos = new T.BufferAttribute(
      new Float32Array(src.attributes.position.count * 3),
      3,
    );
    for (let i = 0; i < pos.count; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.setAttribute("position", pos);
    geo.setAttribute("uv", src.attributes.uv);
    geo.setIndex(src.index);
    geo.computeVertexNormals();
    pieces.push(geo);
  });
  return new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshLambertMaterial({ map }),
  );
}
export function footman(team, ranged) {
  if (!minion) return null;
  const g = new T.Group(),
    body = minion.clone();
  body.scale.setScalar(0.81);
  body.material = body.material.clone();
  body.material.color.setHex(team === 1 ? 0x81ceff : 0xff907e);
  g.add(body);
  const color = team === 1 ? 0x2a95ff : 0xff3427;
  const cap = new T.Mesh(
    new T.CylinderGeometry(0.31, 0.38, 0.16, 8),
    new T.MeshLambertMaterial({ color }),
  );
  cap.position.y = 1.55;
  g.add(cap);
  const weapon = new T.Mesh(
    new T.CylinderGeometry(0.04, 0.04, 1.2, 6),
    new T.MeshLambertMaterial({ color: 0x704731 }),
  );
  weapon.position.set(-0.44, 0.7, 0.23);
  g.add(weapon);
  const tip = new T.Mesh(
    ranged ? new T.OctahedronGeometry(0.2) : new T.ConeGeometry(0.16, 0.6, 5),
    new T.MeshLambertMaterial({ color: ranged ? color : 0xcbdbea }),
  );
  tip.position.set(-0.44, 1.4, 0.23);
  g.add(tip);
  return g;
}
export function scenery(name) {
  return terrain?.getObjectByName(name);
}
export function batchProps(parent, name, placements) {
  const src = scenery(name);
  if (!src || !placements.length) return;
  if (placements.length > 80) {
    const cells = new Map();
    for (const a of placements) {
      const key = Math.floor(a[0] / 12) + "," + Math.floor(a[2] / 10);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(a);
    }
    if (cells.size > 1) {
      for (const p of cells.values()) batchProps(parent, name, p);
      return;
    }
  }
  const batch = new T.InstancedMesh(
    src.geometry,
    src.material,
    placements.length,
  );
  const m = new T.Matrix4();
  placements.forEach(([x, y, z, size, angle = 0, sy = size], i) => {
    m.makeRotationY(angle)
      .scale(new T.Vector3(size, sy, size))
      .setPosition(x, y, z);
    batch.setMatrixAt(i, m.multiply(src.matrixWorld));
  });
  parent.add(batch);
}

export function march(e, t) {
  if (!poses) return;
  const body = e.model.children[0];
  body.geometry = e.moving
    ? poses[Math.floor(t * 9 + e.home.z + 32) % poses.length]
    : minion.geometry;
}
