// Запотевшее стекло: город из размытых огней, капли и следы пальца. Чистый WebGL.
function createGlass(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 res;uniform float t,flash,warm,high;uniform sampler2D wipe,drops;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 tint(float k){return k<.22?vec3(1.,.72,.3):k<.42?vec3(1.,.28,.36):k<.58?vec3(.3,.95,.85):k<.74?vec3(1.,.93,.75):k<.88?vec3(.45,.65,1.):vec3(.75,1.,.35);}
// Город без текстур: чем больше b, тем сильнее расфокус
vec3 city(vec2 p,float b){
  float y=p.y;vec3 c=mix(vec3(.02,.09,.12),vec3(.03,.21,.25),smoothstep(1.,.35,y));
  c=mix(c,vec3(.42,.2,.24),exp(-pow((y-.4)*4.2,2.))*.62);
  c=mix(c,vec3(.02,.06,.08),smoothstep(.36,.1,y)*.8);
  c+=flash*vec3(.55,.68,.85)*smoothstep(.1,1.,y);
  for(int i=0;i<5;i++){float f=float(i),x=(h1(f+3.)-.5)*2.4,w=.1+.12*h1(f+8.),top=.5+.38*h1(f+15.);
    float m=smoothstep(w+.02+b*.09,w-b*.09,abs(p.x-x))*smoothstep(top+.01+b*.09,top-b*.09,y);
    c=mix(c,vec3(.015,.075,.1)+flash*.05,m*.72);}
  for(int i=0;i<44;i++){float f=float(i),a=h1(f+1.),q=h1(f+51.),z=h1(f+91.);
    vec2 o=vec2((a-.5)*2.5,.3+.5*q*q);float s=1.;
    if(i<9){o.y=.19+.07*q;o.x=mod(a*3.+t*(.03+.05*z)*(z>.5?1.:-1.),3.)-1.5;s=1.35;}
    float r=(.009+.062*b*(.5+.8*z))*s,d=length(p-o);
    float disc=smoothstep(r,r*(.9-.35*b),d)*(.72+.28*smoothstep(r*.4,r,d));
    vec3 k=i<9?(z>.5?vec3(1.,.2,.14):vec3(1.,.95,.8)):tint(h1(f+131.));
    c+=k*disc*(.34+.62*(1.-b))*(.75+.25*sin(t*.7+f*2.));
    float dx=abs(p.x-o.x),yy=.27-(o.y-.3)*.5-p.y;
    c+=k*.17*smoothstep(r*1.2,0.,dx)*smoothstep(0.,.05,yy)*smoothstep(.34,.0,yy);}
  c+=warm*vec3(.5,.17,.03)*smoothstep(1.1,0.,length(p-vec2(-.9,-.1)))*(.8+.2*sin(t*9.)*sin(t*5.3));
  return c;}
// Конденсат: стекло покрыто крошечными бусинками тумана, поэтому видно саму поверхность
float mist(vec2 g){vec2 id=floor(g),f=fract(g)-.5-(vec2(h2(id+2.7),h2(id+8.1))-.5)*.7;float r=.1+.32*h2(id+5.3),l=length(f);
  return smoothstep(r,r*.5,l)*(.35+f.y/r*.9)*step(.25,h2(id));}
void main(){
  vec2 q=gl_FragCoord.xy/res,uv=(gl_FragCoord.xy-vec2(.5*res.x,0.))/res.y;
  // Карта капель: rg это наклон поверхности воды, a толщина. Порог по толщине сплавляет соседние капли
  vec4 m=texture2D(drops,q);float k=smoothstep(.36,.6,m.a);vec2 n=(m.rg-.5)*2.*k;
  vec2 w=texture2D(wipe,q).rg;float clear=clamp(max(k,max(smoothstep(.08,.75,w.r),smoothstep(.05,.8,w.g)*.7)),0.,1.);
  float wide=max(1.,res.x/res.y*.62);vec2 p=uv;p.x/=wide;
  vec3 c=city(p,mix(1.,.1,clear));float css=res.y/high;vec2 g=gl_FragCoord.xy/css;
  vec3 fogged=c*.9+vec3(.085,.115,.125)+(mist(mat2(.86,.5,-.5,.86)*g/5.3)*.075+mist(mat2(.8,-.6,.6,.8)*g/8.6+31.)*.085)*(.55+c*1.6);c=mix(fogged,c*1.12,clear);
  // Капля это линза: внутри весь город вверх ногами, поэтому она ловит огни, даже когда за ней темно
  if(k>0.){vec2 e=vec2(p.x-n.x*.42,.43-n.y*.27);vec3 lens=city(e,.3)*1.75+vec3(.05,.085,.1)*(1.3-n.y*.6);c=mix(c,lens,k);}
  c*=1.-.42*smoothstep(.6,1.05,length(n))*k;c+=k*(.3*smoothstep(.34,.0,length(n-vec2(-.36,.46)))+.1*smoothstep(.3,.9,-n.y));
  c*=1.-.42*pow(length(q-.5)*1.25,2.6);
  c+=(h2(gl_FragCoord.xy+fract(t))-.5)*.022;
  gl_FragColor=vec4(pow(c,vec3(.92)),1.);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 't', 'flash', 'warm', 'high', 'wipe', 'drops'].map(n => [n, gl.getUniformLocation(pr, n)]));

  // Капля как картинка: наклон поверхности в красном и зелёном, толщина в прозрачности
  const SP = 96, sprite = document.createElement('canvas'); sprite.width = sprite.height = SP;
  { const c = sprite.getContext('2d'), im = c.createImageData(SP, SP); for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) { const u = ((x + .5) / SP * 2 - 1) * 1.45, v = ((y + .5) / SP * 2 - 1) * 1.45, l = Math.hypot(u, v), i = (y * SP + x) * 4, z = Math.max(1, l); im.data[i] = 127.5 + 127.5 * u / z; im.data[i + 1] = 127.5 - 127.5 * v / z; im.data[i + 3] = 255 * Math.min(1, Math.max(0, (1.45 - l) / .93)); } c.putImageData(im, 0, 0); }
  // Стекло помнит следы: в красном палец, в зелёном дорожки капель
  const canvas2 = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, [fog, fc] = canvas2(), [wet, wc] = canvas2();
  [0, 1].forEach(i => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.uniform1i(u.wipe, 0); gl.uniform1i(u.drops, 1);
  let W, H, scale = Math.min(devicePixelRatio, 1.5), last = null, slow = 0, prev = 0, seen = 0, sim = null, dry = 0;
  const F = 2; // след хранится в половинном размере
  function sharp() { canvas.width = W * scale; canvas.height = H * scale; gl.viewport(0, 0, canvas.width, canvas.height); }
  function resize() { W = innerWidth; H = innerHeight; sharp(); fog.width = Math.ceil(W / F); fog.height = Math.ceil(H / F); fc.fillStyle = '#000'; fc.fillRect(0, 0, fog.width, fog.height); const q = Math.min(1.5, Math.max(1, devicePixelRatio)); wet.width = W * q; wet.height = H * q; wc.setTransform(q, 0, 0, q, 0, 0); sim?.size(W, H); }
  addEventListener('resize', resize); resize();
  function rub(x, y) { fc.globalCompositeOperation = 'lighter'; fc.strokeStyle = '#f00'; fc.lineWidth = 46 / F; fc.lineCap = 'round'; fc.beginPath(); fc.moveTo((last?.x ?? x) / F, (last?.y ?? y) / F); fc.lineTo(x / F, y / F + .01); fc.stroke(); last = { x, y }; if (sim) for (const d of sim.list) if (Math.hypot(d.x - x, d.y - y) < 24) d.dead = true; }
  // Каждая капля протирает за собой дорожку: крупная широкую и чистую, мелкая тонкую и бледнее. Потом стекло медленно запотевает
  function trails(dt) {
    fc.globalCompositeOperation = 'lighten'; fc.lineCap = 'round'; const same = new Map();
    for (const d of sim.list) { const big = d.r > 6.5, w = Math.max(1, Math.round(d.show * (big ? .95 : .6) / F * 2) / 2), k = big ? w : -w; (same.get(k) || same.set(k, []).get(k)).push(d); }
    for (const [k, list] of same) { fc.strokeStyle = k > 0 ? '#0f0' : 'rgb(0,112,0)'; fc.lineWidth = Math.abs(k); fc.beginPath(); for (const d of list) { fc.moveTo((d.x - d.vx * dt * 1.5) / F, (d.y - d.vy * dt * 1.5 - d.r * .4) / F); fc.lineTo(d.x / F, d.y / F); } fc.stroke(); }
    dry += dt; if (dry > .2) { dry = 0; fc.globalCompositeOperation = 'multiply'; fc.fillStyle = 'rgb(244,244,255)'; fc.fillRect(0, 0, fog.width, fog.height); }
  }
  function water(dt) {
    trails(dt);
    wc.clearRect(0, 0, W, H); const put = (x, y, r, sx, sy) => { const w = r * 1.45 * sx, h = r * 1.45 * sy; wc.drawImage(sprite, x - w, y - h, w * 2, h * 2); };
    for (const d of sim.list) { const long = Math.min(.34, d.vy / 700), w = Math.sin(d.wob * 9) * d.wob * .22; if (d.r > 6.5) put(d.x - d.vx / (d.vy + 1) * d.show * .95, d.y - d.show * (.75 + long), d.show * .64, 1, 1.15); put(d.x, d.y, d.show, 1 - long * .3 + w, 1 + long * .5 - w); }
  }
  addEventListener('pointermove', e => rub(e.clientX, e.clientY)); addEventListener('pointerdown', e => { last = null; rub(e.clientX, e.clientY); });
  addEventListener('pointerup', () => { last = null; }); document.addEventListener('pointerleave', () => { last = null; });
  return function draw(ms, s) {
    if (!sim) { sim = createDrops(W, H); for (let i = 0; i < 170; i++) { sim.step(.05, s.rain); trails(.05); } water(.02); }
    const dt = Math.min(.05, (ms - (prev || ms)) / 1000); if (!s.still && dt > 0) { sim.step(dt, s.rain); water(dt); }
    if (prev && ms - prev < 400) { slow = slow * .95 + (ms - prev) * .05; if (++seen > 90 && slow > 30 && scale > .6) { scale *= .75; seen = 0; sharp(); } } prev = ms; // слабая видеокарта: снижаем чёткость
    [fog, wet].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.t, s.still ? 40 : ms / 1000 % 3600); gl.uniform1f(u.flash, s.flash); gl.uniform1f(u.warm, s.warm); gl.uniform1f(u.high, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
