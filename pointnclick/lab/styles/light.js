/**
 * Draws room and figure with light by code (WebGL 2). The figure is a flat drawing: how round it is follows from its blurred outline.
 * Whether a point of it stands in the golden light is geometry: the light passing it must reach the floor inside the room's `lit` shape.
 */
const COMMON = `#version 300 es
precision highp float; in vec2 at; out vec4 color;`;
const VERTEX = `#version 300 es
uniform vec4 box; uniform bool flip; out vec2 at;
void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2); at = c; vec2 p = mix(box.xy, box.zw, c); gl_Position = vec4(p.x * 2. - 1., flip ? 1. - p.y * 2. : p.y * 2. - 1., 0, 1); }`;
const SHARED = `
uniform sampler2D litMap; uniform vec4 stands; uniform vec2 fall, lamp; uniform float lampOn, scale; uniform sampler2D round;
const vec2 ROOM = vec2(1672., 941.);
// The map of the lit floor reaches beyond the picture: 400 to the left, 400 below.
float litAt(vec2 p) { return texture(litMap, clamp((p + vec2(400., 0.)) / vec2(2072., 1341.), .001, .999)).r; }`;
const roomShader = (LOW, TALL) => `${COMMON}${SHARED}
uniform sampler2D room, outside; uniform vec4 pane; uniform bool byCode;
uniform vec4 soles;
/** Height of the floor under the figure in its flat drawing: the soles of a wide stance do not lie on one line. */
float baseAt(float x) { return soles.x == soles.z ? 0. : mix(soles.y, soles.w, clamp((x - soles.x) / (soles.z - soles.x), 0., 1.)); }
float shadeAt(vec2 h) {
  vec2 uv = vec2((stands.z + h.x) / stands.w, 1. - (h.y - baseAt(h.x) + ${LOW}) / ${TALL});
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  vec2 soft = texture(round, uv).rg; return smoothstep(.12, .82, mix(soft.g, soft.r, clamp(h.y / 260., 0., 1.)));
}
float spotAt(vec2 q, vec2 sole) { float lifted = sole.y < -26. ? .35 : 1.; vec2 d = (q - vec2(sole.x, sole.y < -26. ? 0. : sole.y + 2.)) * vec2(1., 3.2) / 54.; return lifted * exp(-dot(d, d)); }
void main() {
  vec2 p = at * ROOM; vec3 c = texture(room, at).rgb;
  vec2 w = (p - pane.xy) / (pane.zw - pane.xy);
  if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) { vec4 o = texture(outside, w); c = c * (1. - o.a) + o.rgb; }
  float reach = length((p - lamp) * vec2(1., .85)) / 560.;
  c *= 1. + lampOn * vec3(1.25, .86, .5) * pow(max(0., 1. - reach), 1.7) * (p.y > lamp.y ? 1. : .55);
  c += lampOn * vec3(1., .75, .4) * .55 * exp(-dot(p - lamp, p - lamp) / 1400.);
  vec2 q = (p - stands.xy) / scale;
  // A soft dark spot under each sole, and the long shadow that the golden light throws.
  float spot = max(spotAt(q, soles.xy), spotAt(q, soles.zw)), shadow = 0.;
  if (byCode) {
    float high = q.y / fall.y; high = (q.y - baseAt(q.x - high * fall.x)) / fall.y;
    if (high > -8.) shadow = shadeAt(vec2(q.x - high * fall.x, max(high, 0.))) * litAt(p);
  }
  c *= mix(vec3(1.), vec3(.38, .36, .52), max(shadow * .9, spot * .78));
  color = vec4(c, 1.);
}`;
const FIGURE_SHADER = `${COMMON}${SHARED}
uniform sampler2D figure; uniform bool byCode; uniform vec3 glow; uniform float colour; uniform vec2 door; uniform vec4 box;
void main() {
  vec4 t = texture(figure, at); if (t.a < .004) discard;
  vec3 c = t.rgb / t.a;
  if (byCode) {
    vec2 px = 1. / vec2(textureSize(round, 0));
    float wide = 2.;
    vec2 slope = vec2(texture(round, at + vec2(px.x * wide, 0.)).r - texture(round, at - vec2(px.x * wide, 0.)).r, texture(round, at + vec2(0., px.y * wide)).r - texture(round, at - vec2(0., px.y * wide)).r);
    vec2 fine = vec2(texture(round, at + vec2(px.x, 0.)).g - texture(round, at - vec2(px.x, 0.)).g, texture(round, at + vec2(0., px.y)).g - texture(round, at - vec2(0., px.y)).g);
    vec3 n = normalize(vec3(-slope * 5. - fine * .7, .6));
    vec2 p = mix(box.xy, box.zw, at) * ROOM; float high = stands.y - p.y;
    float gold = litAt(vec2(p.x + high * fall.x, stands.y + high * fall.y));
    float turned = dot(n, normalize(vec3(.78, -.4, .34)));
    float rim = clamp(1. - texture(round, at + vec2(px.x * 1.8, -px.y * 1.4)).g * 1.25, 0., 1.);
    vec3 light = glow * mix(1.08, .9, clamp(high < 0. ? 1. : 1. - high / 420., 0., 1.));
    light += gold * (smoothstep(.4, .6, turned) * vec3(1.05, .74, .32) + vec3(.05, .03, 0.));
    // The way down to the shop, and the lamp.
    float near = exp(-pow((p.x - door.x) / 330., 2.));
    light += near * smoothstep(-.1, .5, dot(n.xy, normalize(vec2(door.x - p.x, door.y - p.y) + .01))) * vec3(.5, .28, .1);
    vec2 toLamp = lamp - p; float reach = max(0., 1. - length(toLamp) / 620.);
    light += lampOn * reach * (.35 + .65 * smoothstep(0., .5, dot(n, normalize(vec3(toLamp, 160.))))) * vec3(.95, .62, .3);
    c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, colour);
    c = c * light + rim * gold * vec3(.5, .33, .08) * (.35 + c);
    // Bright places keep their colour instead of burning out.
    float most = max(c.r, max(c.g, c.b)); if (most > .72) c *= (.72 + .28 * (1. - exp(-(most - .72) / .28))) / most;
  }
  color = vec4(min(c, vec3(1.)) * t.a, t.a);
}`;
const BLUR_SHADER = `${COMMON}
uniform sampler2D source; uniform vec2 along; uniform bool first;
void main() { vec2 s = vec2(0.); float a = 0., b = 0.;
  for (int i = -8; i <= 8; i++) { float f = float(i), wa = exp(-f * f / 32.), wb = exp(-f * f / 2.6); vec4 t = texture(source, at + along * f * 2.2), u = texture(source, at + along * f); s += (first ? vec2(t.a, u.a) : vec2(t.r, u.g)) * vec2(wa, wb); a += wa; b += wb; }
  color = vec4(s / vec2(a, b), 0., 1.); }`;

/** `canvas` for the figure: `wide` × `tall` units of the figure, feet `low` units above its lower edge. */
export function createLight(canvas, { wide, tall, low }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;
  const programs = {};
  const build = (name, source) => {
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(shader)}`);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    programs[name] = { program, places: {} };
  };
  build('room', roomShader(low.toFixed(1), tall.toFixed(1)));
  build('figure', FIGURE_SHADER);
  build('blur', BLUR_SHADER);
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return t;
  };
  const upload = (t, source, premultiply = false) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  const figure = texture(), outside = texture();
  const SMALL = [176, 192];
  const steps = [0, 1].map(() => {
    const t = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...SMALL, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, frame };
  });
  const run = (name, { pictures = {}, flags = {}, ...values }) => {
    const { program, places } = programs[name];
    gl.useProgram(program);
    const place = (key) => (places[key] ??= gl.getUniformLocation(program, key));
    Object.entries(pictures).forEach(([key, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(place(key), i); });
    gl.activeTexture(gl.TEXTURE0);
    for (const [key, on] of Object.entries(flags)) gl.uniform1i(place(key), on ? 1 : 0);
    for (const [key, value] of Object.entries(values)) gl[`uniform${[value].flat().length}f`](place(key), ...[value].flat());
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  return {
    /** A picture or canvas as a texture to keep. */
    keep(source) { const t = texture(); upload(t, source); return t; },
    draw({ room, litMap, drawing, window, pane, foot, scale, look, lampOn, byCode, soles }) {
      upload(figure, drawing, true);
      upload(outside, window, true);
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, ...SMALL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, steps[0].frame);
      run('blur', { pictures: { source: figure }, flags: { first: true, flip: false }, along: [1 / SMALL[0], 0], box: [0, 0, 1, 1] });
      gl.bindFramebuffer(gl.FRAMEBUFFER, steps[1].frame);
      run('blur', { pictures: { source: steps[0].t }, flags: { first: false, flip: false }, along: [0, 1 / SMALL[1]], box: [0, 0, 1, 1] });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const shared = { stands: [...foot, wide / 2, wide], fall: look.fall, lamp: look.lamp, lampOn, scale };
      run('room', { pictures: { litMap, room, outside, round: steps[1].t }, flags: { byCode, flip: true }, ...shared, pane, soles, box: [0, 0, 1, 1] });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const box = [(foot[0] - wide / 2 * scale) / 1672, (foot[1] - (tall - low) * scale) / 941, (foot[0] + wide / 2 * scale) / 1672, (foot[1] + low * scale) / 941];
      run('figure', { pictures: { figure, litMap, round: steps[1].t }, flags: { byCode, flip: true }, ...shared, glow: look.glow, colour: look.colour ?? 1, door: look.door, box });
    },
  };
}
