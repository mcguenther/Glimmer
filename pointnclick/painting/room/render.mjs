// Renders a room model as a lit grey picture: node pointnclick/painting/room/render.mjs <room.glsl> <out.png> [samples] [width]
// The picture gives an image model camera, perspective and light, and nothing of a drawing manner.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [room, out, samples = '160', width = '1536'] = process.argv.slice(2);
const [W, H] = [Number(width), Math.round(Number(width) * 9 / 16)];
const shader = `#version 300 es
precision highp float; out vec4 color; uniform float seed; uniform vec2 size;
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float capsule(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float torus(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
float ell(vec3 p, vec3 r) { float k = length(p / r); return (k - 1.) * min(r.x, min(r.y, r.z)); }
vec3 rotz(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.y, c * p.y - s * p.x, p.z); }
${readFileSync(room, 'utf8')}
uint state;
float rnd() { state = state * 747796405u + 2891336453u; uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
float march(vec3 o, vec3 d, float far) { float t = .004; for (int i = 0; i < 150; i++) { float h = map(o + d * t); if (h < .0012) return t; t += h * .85; if (t > far) break; } return -1.; }
vec3 normal(vec3 p) { vec2 e = vec2(.0015, 0.); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
vec3 dir(vec3 n) { float z = rnd() * 2. - 1., a = rnd() * 6.2832, r = sqrt(1. - z * z); return normalize(n * 1.001 + vec3(r * cos(a), r * sin(a), z)); }
void main() {
  state = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(seed) * 26699u; rnd(); rnd();
  vec2 uv = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5 * size) / size.y;
  uv *= 1. - .10 * dot(uv, uv); // bulges a little, like a wide lens
  vec3 f = normalize(LOOK - EYE), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f), o = EYE, d = normalize(f * ZOOM + uv.x * r * 1.12 + uv.y * u);
  vec3 sum = vec3(0.), through = vec3(1.);
  for (int bounce = 0; bounce < 4; bounce++) {
    float t = march(o, d, 14.);
    if (t < 0.) { sum += through * (bounce == 0 ? vec3(.05, .08, .16) : vec3(.35, .5, .85)); break; }
    vec3 p = o + d * t, n = normal(p);
    sum += through * shine(p) * (bounce == 0 ? .35 : 1.);
    through *= .62;
    o = p + n * .006;
    vec3 s = normalize(SUN + .018 * vec3(rnd() - .5, rnd() - .5, rnd() - .5));
    float c = dot(n, s);
    if (c > 0. && march(o, s, 9.) < 0.) sum += through * c * vec3(9., 7., 3.6);
    d = dir(n);
    if (bounce == 3) sum += through * vec3(.22, .28, .42); // what further bounces would bring
  }
  color = vec4(min(sum, vec3(8.)), 1.);
}`;
const page = await (await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })).newPage({ viewport: { width: 400, height: 300 } });
page.on('console', (message) => console.log(message.text()));
await page.setContent('<canvas></canvas>');
const url = await page.evaluate(async ([source, w, h, n]) => {
  const canvas = document.querySelector('canvas'); canvas.width = w; canvas.height = h;
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
  const make = (fragment) => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, fragment]]) {
      const part = gl.createShader(type); gl.shaderSource(part, text); gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(part));
      gl.attachShader(program, part);
    }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.log('link', gl.getProgramInfoLog(program)); return program;
  };
  const trace = make(source);
  const show = make('#version 300 es\nprecision highp float;out vec4 c;uniform sampler2D t;uniform float n;void main(){vec3 a=texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb/n;a*=1.25;a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);c=vec4(pow(a,vec3(1./2.2)),1);}');
  const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, w, h); gl.useProgram(trace); gl.uniform2f(gl.getUniformLocation(trace, 'size'), w, h);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
  const tile = 192, seed = gl.getUniformLocation(trace, 'seed');
  for (let i = 0; i < n; i++) {
    gl.uniform1f(seed, i + 1);
    for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) { gl.scissor(x, y, tile, tile); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
    if (i % 4 === 0) await new Promise((go) => setTimeout(go));
  }
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(show); gl.uniform1f(gl.getUniformLocation(show, 'n'), n); gl.drawArrays(gl.TRIANGLES, 0, 3);
  return canvas.toDataURL('image/png');
}, [shader, W, H, Number(samples)]);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await page.context().browser().close();
