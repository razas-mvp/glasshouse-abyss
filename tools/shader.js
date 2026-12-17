// Paints a full-screen GLSL ES 3 fragment shader under the page, in strips so
// a slow software renderer never stalls on one huge draw.
const GLSL_LIB = `#version 300 es
precision highp float;
uniform vec2 R;
out vec4 fragColor;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float hash3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float noise3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x), mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x), mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm(vec2 p){ float a=0., w=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<7;i++){ a+=w*noise(p); p=m*p; w*=.5; } return a; }
float fbm3(vec3 p){ float a=0., w=.5; for(int i=0;i<6;i++){ a+=w*noise3(p); p=p*2.03+vec3(1.7,9.2,3.1); w*=.5; } return a; }
float ridged(vec2 p){ float a=0., w=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<7;i++){ a+=w*(1.-abs(noise(p)*2.-1.)); p=m*p; w*=.5; } return a; }
vec3 stars(vec2 uv, float density){ vec3 c=vec3(0); for(int l=0;l<3;l++){ float s=180.+float(l)*170.; vec2 g=uv*s; vec2 id=floor(g); vec2 f=fract(g)-.5;
  float h=hash(id+float(l)*13.1); if(h>1.-density){ vec2 o=vec2(hash(id+3.1),hash(id+7.7))-.5; float d=length(f-o*.7);
  float b=pow(hash(id+1.3),6.)*1.4+.15; c+=b*smoothstep(.09,0.,d)*mix(vec3(1,.85,.7),vec3(.75,.85,1),hash(id+9.)); } } return c; }
vec3 grade(vec3 c, vec2 uv){ c = 1.-exp(-c*1.15); c += (hash(uv*R+.5)-.5)/255.*3.; return pow(max(c,0.),vec3(1./1.06)); }
`;
function paintShader(body, opts) {
  opts = opts || {};
  const c = document.createElement('canvas');
  c.className = 'scene'; c.width = 1920; c.height = 1080;
  document.body.insertBefore(c, document.body.firstChild);
  const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p,0,1); }'); gl.compileShader(vs);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, GLSL_LIB + body); gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(fs); document.title = 'GLSL ' + e; throw new Error(e); }
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(pr, 'R'), 1920, 1080);
  for (const k in (opts.uniforms || {})) {
    const v = opts.uniforms[k], u = gl.getUniformLocation(pr, k);
    if (typeof v === 'number') gl.uniform1f(u, v); else gl['uniform' + v.length + 'f'](u, ...v);
  }
  gl.enable(gl.SCISSOR_TEST);
  const strip = opts.strip || 30;
  for (let y = 0; y < 1080; y += strip) { gl.scissor(0, y, 1920, strip); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
  return c;
}
// A 2D canvas layered over the shader, for sprites such as jellyfish.
function overlay() {
  const c = document.createElement('canvas'); c.className = 'scene'; c.width = 1920; c.height = 1080;
  document.body.insertBefore(c, document.body.children[1] || null);
  return c.getContext('2d');
}
