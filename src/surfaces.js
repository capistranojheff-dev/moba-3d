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
  // Scattered grass strokes and pale mineral veins share a tiled atlas.
  for (let i = 0; i < 340; i++) {
    const x = Math.random() * 256,
      y = Math.random() * 256;
    c.strokeStyle = i % 3 ? "#45634448" : "#3e543239";
    c.beginPath();
    c.moveTo(x - 2, y - 3);
    c.lineTo(x, y);
    c.lineTo(x + 1, y - 4);
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    map,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      #ifdef USE_MAP
       vec2 tile=fract(vMapUv*vec2(7.2,8.0357)+.5);
       vec2 border=min(tile,1.-tile);
       float stone=step(.43,vColor.r)*step(vColor.g,vColor.r);
       float rim=smoothstep(.0,.06,min(border.x,border.y));
       diffuseColor.rgb*=mix(1.,.72+.32*rim,stone);
       float grass=step(vColor.r*1.35,vColor.g);
       diffuseColor.rgb*=1.+grass*.085*sin(vMapUv.x*14.)*cos(vMapUv.y*19.);
      #endif
    `,
    );
  };
  land.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return;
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
    float caustic=abs(sin(21.*v.x+sin(a)+clock)+sin(a*1.8+v.x*8.));
    float fleck=.15*(1.-smoothstep(.0,.08,caustic));
    float reflection=.085*sin(8.*v.x+ripples*.33+clock*.5);
    gl_FragColor=vec4(col+fleck+reflection+.36*pow(max(0.,ripples*.5),4.),1.);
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
