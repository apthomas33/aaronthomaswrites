// The night desk on the home page, drawn live with WebGL (three.js).
// index.html shows desk.jpg first and loads this file afterwards, so a browser without WebGL keeps the picture.
import * as T from './vendor/three.min.js';

const C = { red: 0xd23a1f, green: 0x1c7446, sun: 0xffc93c, blue: 0x2b7fc4, wood: 0xa65f2a, ink: 0x22234a, paper: 0xfffdf5, steel: 0xcfd6ea };
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .55, ...o });
const V = (x, y, z = 0) => new T.Vector3(x, y, z);

export async function start({ hero, canvas, tip, still, onOpen }) {
  await Promise.race([document.fonts.load('700 40px Quicksand'), new Promise(r => setTimeout(r, 1500))]);
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene();
  const env = new T.PMREMGenerator(gl);
  scene.environment = env.fromScene(new T.RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .34;
  const cam = new T.PerspectiveCamera(28, 1, 1, 80);

  // ---------- helpers ----------
  const add = (parent, geo, material, x = 0, y = 0, z = 0, shadow = true) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; parent.add(m); return m;
  };
  const box = (w, h, d, r = .06) => new T.RoundedBoxGeometry(w, h, d, 4, r);
  const cyl = (a, b, h, n = 40) => new T.CylinderGeometry(a, b, h, n);
  const rod = (parent, a, b, r, m) => {
    const o = add(parent, cyl(r, r, a.distanceTo(b), 12), m);
    o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize()); return o;
  };
  const paint = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const letter = (ch, bg, fg = '#fff', size = 170) => paint(256, 256, (g, w) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, w); g.fillStyle = fg;
    g.font = `700 ${size}px Quicksand, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, w / 2 + 10);
  });
  const toy = (x, y, z, turn, name, href) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = turn; scene.add(g);
    g.userData = { name, href, y, turn, lift: 0, hop: -9 }; return g;
  };

  // ---------- light ----------
  scene.add(new T.HemisphereLight(0x8a90ff, 0x6b3d17, 1.05));
  const moonlight = new T.DirectionalLight(0xaab4ff, 1.5); moonlight.position.set(-7, 9, -3); scene.add(moonlight);
  const fill = new T.DirectionalLight(0xffe2c0, .75); fill.position.set(-2, 5, 12); scene.add(fill);

  // ---------- desk ----------
  const grain = paint(1024, 256, (g, w, h) => {
    g.fillStyle = '#c97b3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = (i * 61.8) % h; g.strokeStyle = i % 3 ? 'rgba(122,64,22,.13)' : 'rgba(255,205,140,.13)'; g.lineWidth = 1 + (i % 4);
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 9, w * .6, y - 9, w, y); g.stroke();
    }
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(3, 1);
  const top = add(scene, box(60, .34, 6.4, .12), mat(0xffffff, { map: grain, roughness: .42 }), 0, -.17, .2); top.castShadow = false;
  add(scene, box(59, 6, 5.6, .1), mat(0x8d4e20), 0, -3.3, .1);
  for (const x of [-10.6, -3.6, 3.4, 10.4]) { add(scene, box(6.2, 1.5, .16, .06), mat(0xa65f2a), x, -1.35, 2.94); add(scene, new T.SphereGeometry(.15, 24, 16), mat(C.sun, { metalness: .5, roughness: .25 }), x, -1.3, 3.16); }

  // ---------- sky: moon, stars, hills with palms ----------
  const craters = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#ffe9a3'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0cf72';
    for (const [x, y, r] of [[.17, .4, 40], [.27, .58, 52], [.29, .32, 22], [.2, .66, 18], [.34, .46, 16], [.13, .55, 15], [.6, .5, 50], [.8, .4, 30]]) { g.beginPath(); g.ellipse(x * w, y * h, r, r, 0, 0, 7); g.fill(); }
  });
  const moon = add(scene, new T.SphereGeometry(1.25, 48, 32), new T.MeshBasicMaterial({ map: craters, toneMapped: false }), 2.1, 6.1, -10, false);
  const halo = paint(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * .16, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,233,163,.5)'); r.addColorStop(1, 'rgba(255,233,163,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const glow = new T.Sprite(new T.SpriteMaterial({ map: halo, depthWrite: false, blending: T.AdditiveBlending, opacity: .7 })); glow.scale.set(6.4, 6.4, 1); glow.position.set(2.1, 6.1, -10.6); scene.add(glow);

  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const N = 170, pos = new Float32Array(N * 3), kind = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { pos.set([(rnd() - .5) * 44, rnd() * 15 + 1, -14], i * 3); kind.set([rnd() * 6.3, rnd() ** 4 * 3 + .8], i * 2); }
  const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.BufferAttribute(pos, 3)); starGeo.setAttribute('kind', new T.BufferAttribute(kind, 2));
  const starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 }, words: { value: new T.Vector4() } },
    vertexShader: 'attribute vec2 kind;uniform float t,px;varying float a;void main(){a=.55+.45*sin(t*1.3+kind.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*kind.y*(5.+a*3.);}',
    // Big stars are four-pointed like the illustrations; small ones read as dots.
    fragmentShader: 'uniform vec4 words;varying float a;void main(){vec2 e=min(gl_FragCoord.xy-words.xy,words.zw-gl_FragCoord.xy);if(min(e.x,e.y)>0.)discard;vec2 p=abs(gl_PointCoord-.5)*2.;float s=pow(p.x,.55)+pow(p.y,.55);float m=smoothstep(1.,.82,s);gl_FragColor=vec4(1.,.98,.9,m*a);}' });
  scene.add(new T.Points(starGeo, starMat));

  const flat = (pts, color, z) => {
    const s = new T.Shape(); s.moveTo(-30, -6); s.lineTo(-30, pts[0]); s.splineThru(pts.map((y, i) => new T.Vector2(-30 + i * 60 / (pts.length - 1), y))); s.lineTo(30, -6);
    return add(scene, new T.ShapeGeometry(s, 24), new T.MeshBasicMaterial({ color, toneMapped: false }), 0, 0, z, false);
  };
  flat([1, 1.7, 1.1, 2.3, 1.5, 2.6, 1.6, 2.4, 1.2], 0x4247a3, -9.4);
  flat([.6, .5, 1.3, .7, 1.1, .5, 1.5, .8, 1.2], 0x343884, -8.6);
  const palmMat = new T.MeshBasicMaterial({ color: 0x282b6c, toneMapped: false, side: T.DoubleSide });
  for (const [x, h, s] of [[-7.6, 3, 1], [-6.6, 2.3, .8], [9.3, 3, 1], [-13, 2.7, 1], [13.6, 2.6, .9]]) {
    const p = new T.Group(); p.position.set(x, .2, -8.3); scene.add(p);
    add(p, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0), V(.12, h * .5), V(0, h)]), 12, .06 * s, 6), palmMat, 0, 0, 0, false);
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1, up = [.75, .75, .3, .3, -.1, -.1, 1][i], out = [.8, .8, 1.05, 1.05, .75, .75, .3][i] * side;
      const f = new T.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(out * .55, up + .28, out, up - .55); f.quadraticCurveTo(out * .5, up + .02, 0, 0);
      add(p, new T.ShapeGeometry(f), palmMat, 0, h, .01 * i, false).scale.setScalar(s);
    }
  }

  // ---------- lamp ----------
  const lamp = toy(6.35, 0, -1, 0, 'Lamp'), red = mat(C.red, { roughness: .35 }), dark = mat(0xa92a13, { roughness: .4 }), gold = mat(C.sun, { metalness: .4, roughness: .3 });
  const elbow = V(.75, 2.35), neck = V(-1.15, 4.05), aim = V(3.15, 0, .7).sub(V(6.35, 0, -1));
  add(lamp, cyl(.78, .88, .2, 56), dark, 0, .1); rod(lamp, V(0, .1), elbow, .085, red); rod(lamp, elbow, neck, .085, red);
  add(lamp, new T.SphereGeometry(.17, 24, 16), gold).position.copy(elbow); add(lamp, new T.SphereGeometry(.13, 24, 16), gold, 0, .26);
  const head = new T.Group(); head.position.copy(neck); head.quaternion.setFromUnitVectors(V(0, -1), aim.clone().sub(neck).normalize()); lamp.add(head);
  const profile = [[.14, .34], [.3, .3], [.44, .18], [.6, -.12], [.78, -.62], [.8, -.68], [.75, -.64], [.55, -.12], [.38, .12], [0, .2]].map(p => new T.Vector2(...p));
  add(head, new T.LatheGeometry(profile, 64), mat(C.red, { roughness: .35, side: T.DoubleSide }));
  add(head, cyl(.14, .16, .22), gold, 0, .4);
  const bulbMat = new T.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }), bulb = add(head, new T.SphereGeometry(.27, 24, 16), bulbMat, 0, -.32, 0, false);
  const spot = new T.SpotLight(0xffdc96, 230, 22, .66, .75, 2);
  spot.position.set(0, -.35, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0006; spot.shadow.normalBias = .03; spot.shadow.radius = 5; spot.shadow.camera.near = .8;
  head.add(spot); spot.target.position.copy(aim); lamp.add(spot.target);
  // The bulb must not shade its own light.
  const warm = new T.PointLight(0xffcf80, 9, 9, 2); warm.position.set(-1.4, 2.6, 1.2); lamp.add(warm);
  const beamMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { on: { value: 1 } },
    vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float on;varying float h;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),v)),1.6);gl_FragColor=vec4(1.,.84,.5,on*f*h*h*.3);}' });
  const reach = neck.distanceTo(aim) - .75, beam = add(head, new T.CylinderGeometry(.74, 2.25, reach, 64, 1, true), beamMat, 0, -.66 - reach / 2, 0, false);

  // Dust floating in the lamplight
  const D = 46, dust = new Float32Array(D * 3), dustSeed = [...Array(D)].map(() => [rnd(), rnd() * 6.3, rnd()]);
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dust, 3));
  const dustMat = new T.PointsMaterial({ color: 0xffe9b0, size: .035, transparent: true, opacity: .7, depthWrite: false }); scene.add(new T.Points(dustGeo, dustMat));

  // ---------- manuscript and a pencil that keeps writing ----------
  const page = new T.Group(); page.position.set(3.3, 0, 1.2); page.rotation.y = .12; scene.add(page);
  for (let i = 0; i < 4; i++) { const s = add(page, box(1.9, .025, 2.2, .01), mat(i === 3 ? C.paper : 0xe9ecf7, { roughness: .9 }), i * .02 - .04, .015 + i * .026, 0); s.rotation.y = [.12, -.07, .05, 0][i]; }
  const inkMat = mat(0x7b83b5, { roughness: 1 }), lines = [1.0, 1.4, 1.3, 1.45, 1.2, .8].map((w, i) => {
    const g = new T.PlaneGeometry(w, .055); g.translate(w / 2, 0, 0); g.rotateX(-Math.PI / 2);
    const m = add(page, g, inkMat, -.72, .112, -.78 + i * .29); m.castShadow = false; m.userData.w = w; return m;
  });
  const pencil = new T.Group(); page.add(pencil); const lean = new T.Group(); lean.rotation.set(.5, 0, -.62); pencil.add(lean);
  add(lean, new T.ConeGeometry(.075, .24, 6), mat(0xf0c98f), 0, .12).rotation.x = Math.PI; add(lean, new T.ConeGeometry(.026, .08, 6), mat(C.ink), 0, .04).rotation.x = Math.PI;
  add(lean, cyl(.075, .075, 1.35, 6), mat(C.sun), 0, .91); add(lean, cyl(.08, .08, .12, 16), mat(C.steel, { metalness: .8, roughness: .3 }), 0, 1.64); add(lean, cyl(.075, .075, .14, 16), mat(0xf08a7a), 0, 1.76);

  // ---------- books with the stethoscope ----------
  const books = new T.Group(); books.position.set(.35, 0, -1.25); scene.add(books);
  [[2.9, .52, C.green, .05], [2.6, .46, C.sun, -.06], [2.7, .46, C.blue, .09]].reduce((y, [w, h, c, r]) => {
    const b = new T.Group(); b.position.y = y; b.rotation.y = r; books.add(b);
    add(b, box(w, .06, 1.7, .03), mat(c), 0, .03); add(b, box(w, .06, 1.7, .03), mat(c), 0, h - .03); add(b, box(w, h, .1, .05), mat(c), 0, h / 2, .82);
    add(b, box(w - .14, h - .1, 1.58, .02), mat(0xf6f1e2, { roughness: .95 }), .02, h / 2);
    add(b, box(w * .5, h * .34, .02, .01), mat(0xfff3d6), -.1, h * .5, .868); return y + h;
  }, 0);
  const hose = mat(0x17183c, { roughness: .35 }), steel = mat(C.steel, { metalness: .9, roughness: .22 });
  const tube = (pts, r, m) => add(scene, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 90, r, 12), m);
  tube([[-.5, .12, .75], [-.95, .08, 1.3], [-1.7, .08, 1.0], [-2.1, .08, 1.7], [-1.2, .08, 2.15], [-.2, .08, 1.75], [.45, .08, 1.95], [.72, .1, 1.95]], .07, hose);
  tube([[-.5, .12, .75], [-.35, .12, .35], [-.75, .12, .1], [-1.25, .1, .2]], .045, steel); tube([[-.5, .12, .75], [-.1, .12, .5], [.0, .12, .15], [-.3, .1, .0]], .045, steel);
  const chest = add(scene, cyl(.3, .34, .15, 48), steel, 1.02, .08, 1.95); add(chest, cyl(.23, .23, .02, 48), mat(0xf4f6ff, { roughness: .3 }), 0, .08);

  // ---------- Captain Cookie's ship, sailing on the books ----------
  const ship = toy(.35, 1.44, -1.2, .16, 'Captain Cookie’s Lost Words', '#cookie'), hullMat = mat(0xb06a30), trim = mat(0x7a431a);
  const wave = new T.Shape(); wave.moveTo(-1.2, 0); wave.lineTo(-1.2, .16); for (let i = 0; i < 4; i++) wave.quadraticCurveTo(-1.05 + i * .6, .42, -.9 + i * .6, .22), wave.quadraticCurveTo(-.75 + i * .6, .04, -.6 + i * .6, .16); wave.lineTo(1.2, 0);
  for (const [z, c] of [[.3, 0x2f97a0], [-.52, 0x1b7c87]]) add(ship, new T.ExtrudeGeometry(wave, { depth: .2, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 }), mat(c, { roughness: .25 }), 0, 0, z);
  const boat = new T.Group(); boat.position.y = .14; ship.add(boat);
  const hull = new T.Shape(); hull.moveTo(-1.02, .78); hull.lineTo(-.62, .74); hull.lineTo(-.52, .56); hull.lineTo(.5, .56); hull.lineTo(.58, .86); hull.lineTo(1.06, .9); hull.quadraticCurveTo(.98, .2, .56, .02); hull.lineTo(-.5, .02); hull.quadraticCurveTo(-.92, .2, -1.02, .78);
  add(boat, new T.ExtrudeGeometry(hull, { depth: .44, bevelSize: .06, bevelThickness: .1, bevelSegments: 5 }), hullMat, 0, 0, -.22);
  add(boat, box(1.62, .07, .7, .03), trim, .02, .36); for (const x of [-.4, .03, .46]) add(boat, cyl(.085, .085, .06, 28), gold, x, .22, .34).rotation.x = Math.PI / 2;
  rod(boat, V(.02, .4), V(.02, 2.65), .045, trim); rod(boat, V(-.62, 2.0, .05), V(.66, 2.0, .05), .03, trim);
  const map = paint(512, 448, (g, w, h) => {
    g.fillStyle = '#f6dfa8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8d5a24'; g.lineWidth = 14; g.lineCap = 'round'; g.setLineDash([26, 30]);
    g.beginPath(); g.moveTo(90, 350); g.bezierCurveTo(130, 160, 230, 190, 260, 250); g.bezierCurveTo(300, 320, 360, 230, 370, 190); g.stroke();
    g.setLineDash([]); g.strokeStyle = '#d23a1f'; g.lineWidth = 24; g.beginPath(); g.moveTo(370, 80); g.lineTo(430, 140); g.moveTo(430, 80); g.lineTo(370, 140); g.stroke();
  });
  const sailGeo = new T.PlaneGeometry(1.26, 1.08, 24, 16), sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, .3 * Math.cos(x * 2.2) * Math.cos(y * 1.8)); if (y < -.5) sp.setY(i, y + .05 * Math.sin(x * 17)); if (Math.abs(x) > .6) sp.setX(i, x + .03 * Math.sin(y * 19)); }
  sailGeo.computeVertexNormals(); add(boat, sailGeo, mat(0xffffff, { map, side: T.DoubleSide, roughness: .9 }), .02, 1.45, .02);
  const cookie = paint(256, 160, (g, w, h) => { g.fillStyle = '#22234a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0a45e'; g.beginPath(); g.arc(128, 80, 52, 0, 7); g.fill(); g.fillStyle = '#6b3d17'; for (const [x, y] of [[108, 62], [146, 70], [118, 102], [148, 106], [132, 46]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } });
  const flagGeo = new T.PlaneGeometry(.62, .4, 14, 4); flagGeo.translate(-.31, 0, 0); const flagAt = flagGeo.attributes.position, flagX = Float32Array.from(flagAt.array);
  add(boat, flagGeo, mat(0xffffff, { map: cookie, side: T.DoubleSide }), 0, 2.45, 0);

  // ---------- Mom-Mart's cart ----------
  const cart = toy(5.85, 0, 1.75, -.3, 'Welcome to Mom-Mart!', '#mom-mart'), wire = mat(0xe8ecfa, { metalness: .75, roughness: .25 }), rim = [[-.72, -.4], [.72, -.46], [.72, .46], [-.72, .4]], hi = rim.map(([x, z]) => V(x, 1.12, z)), lo = rim.map(([x, z]) => V(x * .78 + .02, .56, z * .8));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, k = i % 2 ? 4 : 6; rod(cart, hi[i], hi[j], .035, red); rod(cart, lo[i], lo[j], .026, wire);
    for (const t of [.33, .66]) rod(cart, lo[i].clone().lerp(hi[i], t), lo[j].clone().lerp(hi[j], t), .014, wire);
    for (let n = 0; n < k; n++) rod(cart, lo[i].clone().lerp(lo[j], n / k), hi[i].clone().lerp(hi[j], n / k), n ? .014 : .026, wire);
  }
  add(cart, box(1.1, .03, .66, .01), wire, .02, .56); const cartWheels = [];
  for (const z of [-.3, .3]) {
    rod(cart, V(-.5, .24, z), V(.6, .24, z), .03, wire); rod(cart, V(-.5, .24, z), V(-.56, .58, z), .03, wire); rod(cart, V(-.7, 1.1, z), V(-1.02, 1.36, z), .03, wire);
    for (const x of [-.46, .54]) { const w = add(cart, cyl(.13, .13, .09, 28), mat(C.ink, { roughness: .4 }), x, .13, z); w.rotation.x = Math.PI / 2; add(w, cyl(.05, .05, .1, 20), gold); cartWheels.push(w); }
  }
  rod(cart, V(-1.02, 1.36, -.4), V(-1.02, 1.36, .4), .055, red);
  const mystery = new T.Group(); mystery.position.set(.04, 1.02, 0); mystery.rotation.set(0, .25, -.1); cart.add(mystery);
  add(mystery, box(.82, .8, .6, .03), ['+x', '-x', '+y', '-y'].map(() => mat(0xe0a45e)).concat([mat(0xffffff, { map: letter('?', '#e0a45e', '#22234a', 190) }), mat(0xe0a45e)])); add(mystery, box(.9, .13, .68, .03), mat(0xf0c080), 0, .42);

  // ---------- Baby Monster's blocks ----------
  const blocks = toy(7.95, 0, .3, -.22, 'Baby Monster', '#baby-monster'), cube = (ch, hex, x, y, z, r, s = .68) => {
    const c = '#' + hex.toString(16).padStart(6, '0'), m = mat(0xffffff, { map: letter(ch, c), roughness: .45 }), b = add(blocks, box(s, s, s, .07), m, x, y, z); b.rotation.y = r; return b;
  };
  const stack = [cube('A', C.blue, 0, .34, 0, .1), cube('B', C.red, .04, 1.02, 0, -.12), cube('C', C.green, -.03, 1.7, 0, .16)];
  const roof = add(blocks, new T.ConeGeometry(.5, .5, 4), mat(0xe8a80f), -.03, 2.29, 0); roof.rotation.y = Math.PI / 4 + .16; stack.push(roof);
  const loose = cube('!', 0xe8a80f, -.98, .3, .72, .5, .6);

  // ---------- FORE!'s golf ball and flag ----------
  const golf = toy(-1.05, 0, -.35, 0, 'One, Two, Three, FORE!', '#fore');
  golf.position.set(1.6, 0, 2.35); golf.userData.y = 0;
  add(golf, cyl(.62, .66, .07, 56), mat(0x46a266, { roughness: .95 }), 0, .035); add(golf, cyl(.11, .11, .01, 28), mat(0x0f4c2d), .32, .073, -.12);
  rod(golf, V(.32, .05, -.12), V(.32, 1.45, -.12), .024, mat(0xffffff));
  const pennant = new T.Shape(); pennant.moveTo(0, 0); pennant.lineTo(.55, .19); pennant.lineTo(0, .4); add(golf, new T.ExtrudeGeometry(pennant, { depth: .02, bevelEnabled: false }), mat(C.sun), .32, 1.04, -.13);
  const ballGeo = new T.SphereGeometry(.24, 110, 80), bp = ballGeo.attributes.position, p = V(0, 0), dimples = [...Array(180)].map((_, i) => { const y = 1 - 2 * (i + .5) / 180, r = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); });
  for (let i = 0; i < bp.count; i++) { p.fromBufferAttribute(bp, i).normalize(); let d = 9; for (const q of dimples) d = Math.min(d, p.distanceToSquared(q)); p.multiplyScalar(.24 - .011 * Math.max(0, 1 - d / .0052)); bp.setXYZ(i, p.x, p.y, p.z); }
  ballGeo.computeVertexNormals(); const ball = add(golf, ballGeo, mat(0xffffff, { roughness: .3 }), -.16, .31, .2);

  // ---------- framing: the toys keep their size and sit right of the words, or below them on a phone ----------
  const heart = V(4.05, 0, 0); let W = 0, H = 0, dist = 20, wide = true, quality = Math.min(devicePixelRatio || 1, 2);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }; let scroll = 0;
  const frame = () => {
    const r = hero.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); if (!W || !H) return;
    wide = W > 1000; const span = wide ? Math.max(9.9 / .58, 0) : 10.1; // desk width shown across the screen
    gl.setPixelRatio(quality); gl.setSize(W, H, false); starMat.uniforms.px.value = quality;
    cam.aspect = W / H; cam.fov = 28; cam.clearViewOffset(); cam.updateProjectionMatrix();
    const tanV = Math.tan(cam.fov * Math.PI / 360); dist = span / (2 * tanV * cam.aspect);
    if (wide) dist = Math.max(dist, 7.8 / (2 * tanV)); // very wide, short windows
    // A tall phone canvas would need a very close camera, so narrow the lens instead.
    if (!wide) { dist = 21; cam.fov = 2 * Math.atan(span / (2 * dist * cam.aspect)) * 180 / Math.PI; cam.updateProjectionMatrix(); }
    // No stars behind the words
    const b = [...hero.querySelectorAll('h1,h1~*')].map(e => e.getBoundingClientRect()), k = quality;
    starMat.uniforms.words.value.set((Math.min(...b.map(e => e.left)) - r.left - 14) * k, (r.bottom - Math.max(...b.map(e => e.bottom)) - 10) * k, (Math.max(...b.map(e => e.right)) - r.left + 14) * k, (r.bottom - Math.min(...b.map(e => e.top)) + 10) * k);
    place(); cam.updateMatrixWorld(); const q = heart.clone().project(cam);
    cam.setViewOffset(W, H, Math.round(((q.x + 1) / 2 - (wide ? .715 : .5)) * W), Math.round(((1 - q.y) / 2 - (wide ? .85 : 1 - Math.min(W * .33, 190) / H)) * H), W, H);
  };
  const place = () => { cam.position.set(heart.x + mouse.sx * .9, 3.6 - mouse.sy * .5 + scroll * 2.6, dist); cam.lookAt(heart.x, 1.7 - scroll * .6, 0); };

  // ---------- pointer ----------
  const toys = [cart, golf, ship, blocks, lamp], ray = new T.Raycaster(), at = new T.Vector2(); let over = null, lit = true, power = 1;
  const pick = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, cam); for (const hit of ray.intersectObjects(toys)) { if (hit.object === beam) continue; let o = hit.object; while (o && !toys.includes(o)) o = o.parent; return o; } return null; };
  const label = () => {
    if (!over) return tip.hidden = true;
    const b = new T.Box3().setFromObject(over === lamp ? head : over), c = b.getCenter(V(0, 0)); c.y = b.max.y; if (over === lamp) c.y = lamp.position.y + 4.6; c.project(cam);
    tip.textContent = over === lamp ? (lit ? 'Lights out' : 'Lights on') : over.userData.name; tip.hidden = false;
    const half = tip.offsetWidth / 2 + 12; tip.style.transform = `translate(${Math.min(W - half, Math.max(half, (c.x + 1) / 2 * W))}px,${(1 - c.y) / 2 * H - 14}px) translate(-50%,-100%)`;
  };
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; const o = e.target === canvas ? pick(e) : null; if (o !== over) { over = o; canvas.style.cursor = o ? 'pointer' : ''; if (o) o.userData.hop = clock; label(); } wake(); });
  hero.addEventListener('pointerleave', () => { over = null; mouse.x = mouse.y = 0; label(); wake(); });
  canvas.addEventListener('click', e => { const o = pick(e); if (!o) return; if (o === lamp) { lit = !lit; if (over) label(); wake(); } else onOpen(o.userData.href); });

  // ---------- the loop ----------
  let clock = 0, last = 0, raf = 0, playing = !still, seen = true, slow = 0, frames = 0, gap = 0, settle = 0;
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3;
  const pose = (t, dt) => {
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3); place();
    power += ((lit ? 1 : 0) - power) * Math.min(1, dt * 9); spot.intensity = 230 * power; warm.intensity = 9 * power; beamMat.uniforms.on.value = power; dustMat.opacity = .7 * power; bulbMat.color.setHex(0x6d5a4a).lerp(new T.Color(0xfff3c4), power);
    starMat.uniforms.t.value = t; moon.rotation.y = -.45 + Math.sin(t * .07) * .1;
    // One toy gives a little hop every few seconds, as a hint that they can be opened.
    const turn = Math.floor(t / 3.4), who = toys[turn % 4]; if (playing && turn > 0 && who.userData.turnHop !== turn) { who.userData.turnHop = turn; who.userData.hop = t; }
    for (const o of toys.slice(0, 4)) { const u = o.userData, a = t - u.hop, h = a < 1.1 ? Math.abs(Math.sin(a * 5.7)) * Math.exp(-a * 3) : 0; u.lift += ((o === over ? 1 : 0) - u.lift) * Math.min(1, dt * 8); o.position.y = u.y + h * .34 + u.lift * .1; o.rotation.y = u.turn + u.lift * Math.sin(t * 2.4) * .16; o.scale.setScalar(1 + u.lift * .05); }
    boat.rotation.z = Math.sin(t * 1.1) * .055; boat.position.y = .14 + Math.sin(t * 1.1 + 1) * .035;
    for (let i = 0; i < flagAt.count; i++) { const x = flagX[i * 3]; flagAt.setZ(i, Math.sin(x * 9 + t * 4) * .07 * -x * 2); } flagAt.needsUpdate = true;
    { const a = t - golf.userData.hop, r = a < 1.1 ? a / 1.1 : 0; ball.position.y = .31 + (r ? Math.abs(Math.sin(r * Math.PI * 2)) * .7 * (1 - r) : 0); ball.rotation.x = ease(r) * 6.283; }
    { const a = t - blocks.userData.hop, k = a < 1.4 ? Math.sin(a * 13) * Math.exp(-a * 2.6) : 0; stack.forEach((b, i) => { b.rotation.z = k * .05 * i; b.position.x = [0, .04, -.03, -.03][i] - k * .05 * i * i * .5; }); loose.rotation.z = k * .16; }
    { const a = t - cart.userData.hop, r = a < 1.6 ? Math.sin(a / 1.6 * Math.PI) : 0; cart.position.x = 5.85 + r * .3; for (const w of cartWheels) w.rotation.y = -r * 2.3; mystery.rotation.z = -.1 + r * .12; }
    // Writing: each line grows under the pencil, then the page starts again.
    const each = 1.5, cycle = t % (each * 6 + 3); lines.forEach((l, i) => { const q = still && !playing ? 1 : ease((cycle - i * each) / (each * .85)); l.scale.x = Math.max(.001, q); });
    const n = Math.min(5, Math.floor(cycle / each)), L = lines[n], done = cycle >= each * 6; pencil.position.set(-.72 + L.userData.w * L.scale.x, .12 + (done ? .1 : Math.abs(Math.sin(t * 17)) * .025), L.position.z + (done ? 0 : Math.sin(t * 23) * .035));
    for (let i = 0; i < D; i++) { const [r, a, s] = dustSeed[i], h = (s + t * .012) % 1, w = r * (.4 + 1.5 * h); dust.set([5.2 - 2.05 * h + Math.cos(a + t * .12) * w * .8, 3.6 * (1 - h) + .1, -1 + 1.7 * h + Math.sin(a + t * .12) * w * .8], i * 3); } dustGeo.attributes.position.needsUpdate = true;
  };
  const tick = now => {
    raf = 0; const raw = (now - last) / 1000; if (gap && raw < gap) { raf = requestAnimationFrame(tick); return; }
    const dt = Math.min(.05, Math.max(0, raw)); last = now; if (playing) clock += dt; pose(clock, dt); gl.render(scene, cam); if (over) label();
    // Slow graphics: fewer pixels first, then a calmer frame rate.
    if (++frames > 12 && frames < 90 && raw < 1) { slow += raw > .045 ? 1 : -.25; slow = Math.max(0, slow); if (slow > 14) { slow = 0; if (quality > 1) { quality = 1; frame(); } else gap = .06; } }
    if (seen && !document.hidden && (playing || --settle > 0)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { settle = 40; if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(hero);
  new ResizeObserver(() => { frame(); if (W && H) { pose(clock, 0); gl.render(scene, cam); wake(); } }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  addEventListener('scroll', () => { if (!seen) return; scroll = playing ? Math.min(1, scrollY / (H || 1)) : 0; wake(); }, { passive: true });
  canvas.addEventListener('webglcontextlost', () => hero.classList.remove('live'));
  frame(); pose(0, 0); gl.compile(scene, cam); gl.render(scene, cam); wake();
  return { play(on) { playing = on; wake(); } };
}
