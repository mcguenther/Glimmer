// The attic bedroom as a plain model: x right, y up, z towards the viewer; the wall with the window is at z = 0. Metres.
const vec3 EYE = vec3(.7, 1.62, 4.9), LOOK = vec3(-.2, 1.3, 0.);
const float ZOOM = 1.02;
const vec3 SUN = normalize(vec3(1.9, 1.3, -1.2));

float map(vec3 p) {
  // The hollow under the roof: low on the left, ridge off the middle, walls that lean.
  float hollow = max(max(-p.y, -p.z), p.z - 5.6);
  hollow = max(hollow, max(-3.05 - p.x, p.x - 2.95 - .06 * p.y));
  hollow = max(hollow, dot(p - vec3(-3.05, 1.15, 0.), normalize(vec3(-.95, 1.1, 0.))));
  hollow = max(hollow, dot(p - vec3(.35, 3.75, 0.), normalize(vec3(.5, 1., 0.))));
  vec3 w = p - vec3(.28, 1.62, 0.);
  float arch = max(abs(w.x) - .92, w.y > .1 ? length(w.xy - vec2(0., .1)) - .92 : -w.y - .82);
  float hole = max(arch, abs(p.z) - .62);
  vec3 q = p - vec3(2.25, .72, 0.);
  float door = max(max(abs(q.x + .04 * q.y) - .4, q.y > .25 ? length(q.xy - vec2(0., .25)) - .42 : -q.y - 1.7), abs(p.z + .8) - .9);
  float d = -min(min(hollow, hole), door);
  // Outside there is only sky, apart from the shaft of the stairs.
  d = max(d, min(-p.z - .5, box(p - vec3(2.25, .2, -1.1), vec3(.6, 1.4, .9))));
  // Boards run to the back.
  float board = abs(fract((p.x + .05 * p.z) / .34) - .5) * .34;
  d = max(d, min(d + .02, .012 - (.17 - board)) * step(abs(p.y), .03));
  // Window: frame, sill, two casements with one bar each.
  d = min(d, max(max(abs(arch - .05) - .07, abs(p.z - .02) - .09), -w.y - .9));
  d = min(d, box(w - vec3(0., -.88, .12), vec3(1.12, .05, .2)) - .02);
  float bars = min(min(abs(w.x) - .045, abs(w.y - .28) - .025), abs(arch + .05) - .045);
  d = min(d, max(max(bars, arch), abs(p.z + .3) - .03));
  d = min(d, box(w - vec3(0., .86, -.2), vec3(.2, .05, .07)) - .015);
  d = min(d, torus(w - vec3(0., .66, -.2), .085, .017));
  // One curtain, pushed to the right.
  vec3 c = p - vec3(1.36, 1.55, .16);
  d = min(d, (max(length(vec2(c.x + .03 * sin(c.y * 3.), c.z * 1.5)) - .17 - .03 * sin(atan(c.z, c.x) * 9.) - .05 * abs(c.y), abs(c.y) - 1.05)) * .6);
  // Roof beams, bent.
  float bend = .1 * sin(p.x * 1.3 + 1.);
  d = min(d, capsule(p - vec3(0., bend, 0.), vec3(-3., 2.62, 1.2), vec3(3., 2.72, .75), .13));
  d = min(d, capsule(p, vec3(-3.1, 1.1, 1.25), vec3(.1, 3.75, 1.2), .14));
  d = min(d, capsule(p, vec3(-3.1, 1.0, 3.2), vec3(.2, 3.8, 3.1), .2));
  d = min(d, capsule(p, vec3(2.9, 2.3, .8), vec3(.3, 3.75, .9), .12));
  d = min(d, capsule(p, vec3(2.75, -.1, 3.35), vec3(2.35, 3.2, 2.9), .17));
  // Chimney through the wall.
  d = min(d, box(rotz(p - vec3(-1.45, 1.5, .0), .06), vec3(.24 + .05 * step(p.y, .9), 1.9, .2)) - .03);
  // Bed along the left wall, head at the back.
  vec3 b = p - vec3(-2.3, 0., 1.35);
  d = min(d, box(b - vec3(0., .3, 0.), vec3(.62, .12, 1.05)) - .03);
  d = min(d, max(length((b - vec3(0., .5, -1.12)) * vec3(1., 1., 1.)) - .74, abs(b.z + 1.12) - .06));
  d = min(d, max(length(b - vec3(0., .02, 1.1)) - .68, abs(b.z - 1.1) - .06));
  d = min(d, capsule(b, vec3(.64, 0., 1.1), vec3(.66, .78, 1.1), .05));
  d = min(d, ell(b - vec3(-.02, .62, -.72), vec3(.46, .17, .25)));
  float quilt = ell(b - vec3(.02, .43, .25), vec3(.76, .27 + .03 * sin(b.z * 7. + b.x * 3.) + .02 * sin(b.x * 9.), .92));
  d = min(d, quilt * .8);
  // Lamp: an umbrella, with bulb and cord.
  vec3 l = p - vec3(-1.12, 2.02, 1.55);
  float dome = max(abs(length(l * vec3(1., 1.25, 1.)) - .42) - .015, -l.y + .03 * cos(atan(l.z, l.x) * 8.));
  d = min(d, dome * .8);
  d = min(d, length(l - vec3(0., .02, 0.)) - .085);
  d = min(d, capsule(l, vec3(0., .3, 0.), vec3(0., 1.3, 0.), .012));
  d = min(d, capsule(l, vec3(.2, .1, .1), vec3(.2, -.78, .1), .008));
  d = min(d, length(l - vec3(.2, -.8, .1)) - .035);
  // Shelves at the right, crooked, with things on them.
  vec3 s = rotz(p - vec3(2.1, 1.72, .17), .05);
  d = min(d, box(s, vec3(.55, .025, .17)));
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    d = min(d, box(rotz(s - vec3(-.45 + f * .13, .17 + .03 * sin(f * 2.3), 0.), .12 * sin(f * 1.7)), vec3(.035 + .012 * sin(f * 3.), .13 + .035 * sin(f * 2.3), .11)));
  }
  d = min(d, box(rotz(p - vec3(1.95, 2.2, .14), -.07), vec3(.36, .022, .14)));
  d = min(d, length((p - vec3(1.8, 2.33, .14)) * vec3(1., .8, 1.)) - .09);
  d = min(d, box(p - vec3(2.1, 2.3, .14), vec3(.1, .08, .08)));
  // Bucket with umbrellas beside the door.
  vec3 k = p - vec3(1.52, 0., .5);
  d = min(d, max(abs(length(k.xz) - .16 - .06 * k.y) - .015, abs(k.y - .2) - .2));
  d = min(d, capsule(k, vec3(0., .1, 0.), vec3(-.2, .85, .05), .045));
  d = min(d, capsule(k, vec3(.03, .1, 0.), vec3(.12, .95, -.05), .04));
  d = min(d, capsule(k, vec3(0., .1, .05), vec3(.28, .75, .1), .045));
  // Satchel and slippers beside the bed, rug, a chest close to the viewer.
  d = min(d, box(rotz(p - vec3(-.95, .2, .55), -.12), vec3(.2, .17, .1)) - .03);
  d = min(d, ell(p - vec3(-1.45, .05, 2.5), vec3(.07, .06, .15)));
  d = min(d, ell(p - vec3(-1.2, .05, 2.62), vec3(.07, .06, .15)));
  d = min(d, max(length((p.xz - vec2(1.0, 2.3)) * vec2(1., 1.3)) - .85, abs(p.y) - .025));
  d = min(d, box(rotz(p - vec3(-2.75, .28, 3.45), .05), vec3(.42, .3, .35)) - .03);
  d = min(d, ell(p - vec3(-2.6, .72, 3.4), vec3(.3, .16, .25)));
  // Steps down behind the door.
  d = min(d, max(p.y + .16 * floor((-p.z) / .22 + 1.), max(abs(q.x) - .45, max(p.z + .02, -p.z - 1.7))) * .6);
  return d;
}
// Light of its own: the way down to the shop.
vec3 shine(vec3 p) { return p.z < -.9 && p.x > 1.7 && p.y < 1.6 ? vec3(.8, .38, .12) : vec3(0.); }
