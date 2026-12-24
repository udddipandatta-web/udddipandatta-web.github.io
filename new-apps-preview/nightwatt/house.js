// Draws the house: every lamp was rendered on its own in Blender, and the shader adds them back together.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 v; out vec4 o;
uniform sampler2DArray L; uniform float I[16]; uniform float G[16]; uniform vec4 box; uniform vec2 res; uniform vec3 sky; uniform float dawn, T; uniform vec2 moon; uniform int N;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec3 tone(vec3 x){ return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.), vec3(1./2.2)); }
void main(){
  vec2 px = (v*.5+.5)*res; px.y = res.y - px.y;
  vec2 u = (px-box.xy)/box.zw;
  float y = px.y/res.y;
  vec3 s = sky*(1. + .35*(y-.5)) + dawn*vec3(.16,.13,.07)*smoothstep(.35,1.,y);
  float unit = box.z/26.;
  vec2 c = floor(px/unit), f = fract(px/unit)-.5; float r = h(c);
  if(r>.86){ vec2 j = vec2(h(c+3.),h(c+7.))*.7-.35; float d = length(f-j)*unit; float b = (.35+.65*h(c+11.))*(.75+.25*sin(T*(.6+r)+r*60.));
    s += (1.-dawn)*b*smoothstep(res.x/390.*(.5+h(c+5.)*.6)+.6, 0., d)*(1.-smoothstep(.35,.8,y))*vec3(.7,.85,.9); }
  vec2 mc = moon; float R = unit*.62;
  float d1 = length(px-mc), d2 = length(px-mc-vec2(R*.55,-R*.25));
  float m = smoothstep(R+1.,R-1.,d1)*smoothstep(R*.92-1.,R*.92+1.,d2);
  s = mix(s, vec3(.93,.96,.9), m*(1.-dawn));
  vec3 col = vec3(0.); float a = 0.;
  if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){
    a = texture(L, vec3(u, float(N))).r;
    for(int i=0;i<N;i++){ if(I[i]>.002){ vec3 t = texture(L, vec3(u,float(i))).rgb; col += t*t*G[i]*I[i]; } }
  }
  o = vec4(tone(col) + s*(1.-a), 1.);
}`;

export async function House(canvas, dir) {
  const meta = await (await fetch(`${dir}/house.json`)).json();
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const N = meta.groups.length, S = meta.size, names = [...meta.groups, 'alpha'];
  const images = await Promise.all(names.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `${dir}/${n}.webp`; })));
  let U, tex;
  const setup = () => {
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['I', 'G', 'box', 'res', 'sky', 'dawn', 'moon', 'T', 'N'].map(n => [n, gl.getUniformLocation(P, n)]));
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB8, S, S, N + 1);
    images.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGB, gl.UNSIGNED_BYTE, im));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    gl.uniform1fv(U.G, Float32Array.from({ length: 16 }, (_, i) => meta.gain[i] || 0)); gl.uniform1i(U.N, N);
  };
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);
  return {
    meta,
    draw({ I, box, sky, dawn, moon, T }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform4fv(U.box, box);
      gl.uniform1fv(U.I, Float32Array.from({ length: 16 }, (_, i) => I[meta.groups[i]] || 0));
      gl.uniform3fv(U.sky, sky); gl.uniform1f(U.dawn, dawn); gl.uniform2fv(U.moon, moon); gl.uniform1f(U.T, T);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
