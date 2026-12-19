import * as T from "three";

// One repeating detail map shared across the terrain chunks.
export function terrainFinish(land, scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fafafa";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6400; i++) {
    const x = Math.random() * 256,
      y = Math.random() * 256;
    c.fillStyle = i % 2 ? "#13302118" : "#53554121";
    c.fillRect(x, y, 1 + Math.random() * 3, 1);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    map,
  });
  land.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position,
      uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, pos.getX(i) / 9, (pos.getZ(i) + pos.getY(i)) / 9);
    m.geometry.setAttribute("uv", uv);
    m.material = mat;
  });
  const water = new T.Mesh(
    new T.PlaneGeometry(5, 60),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader:
        "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float clock;
   void main(){
    float a=v.y*120.+clock*1.6;
    float ripples=sin(a+2.*sin(18.*v.x+clock))+sin(a*3.+8.*v.x);
    float sky=smoothstep(.2,.48,abs(v.x-.5));
    vec3 col=mix(vec3(.012,.35,.46),vec3(.06,.61,.51),sky);
    gl_FragColor=vec4(col+.14*pow(max(0.,ripples*.5),4.),1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.044;
  scene.add(water);
  return (t, low) => {
    water.visible = !low;
    water.material.uniforms.clock.value = t;
    if (!!mat.map === low) {
      mat.map = low ? null : map;
      mat.needsUpdate = true;
    }
  };
}

export function softShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d"),
    gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#021731a0");
  gradient.addColorStop(0.54, "#03112464");
  gradient.addColorStop(1, "#091d3a00");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 64, 64);
  const geometry = new T.PlaneGeometry(2.95, 2.95);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  return (parent, r) => {
    const shadow = new T.Mesh(geometry, material);
    shadow.scale.setScalar(r);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    parent.add(shadow);
  };
}
