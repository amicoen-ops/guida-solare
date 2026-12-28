/* Guida solare: vista tridimensionale del tetto disegnato, con le ombre del sole. WebGL 2, senza librerie. */
(function (radice) {
  'use strict';
  const D = radice.DisegnoSolare, RAD = Math.PI / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norma = a => { const n = Math.hypot(...a) || 1; return a.map(x => x / n); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const per = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const guarda = (e, c, su) => { const f = norma(sub(e, c)), s = norma(croce(su, f)), u = croce(f, s); return new Float32Array([s[0], u[0], f[0], 0, s[1], u[1], f[1], 0, s[2], u[2], f[2], 0, -dot(s, e), -dot(u, e), -dot(f, e), 1]); };
  const prospettiva = (g, r, n, l) => { const f = 1 / Math.tan(g * RAD / 2); return new Float32Array([f / r, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]); };
  const piatta = (w, n, l) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -2 / (l - n), 0, 0, 0, -(l + n) / (l - n), 1]);
  /* Triangoli di un poligono qualsiasi, tagliando un'orecchia alla volta. */
  function triangoli(p) {
    const v = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), k = p.map((_, i) => i), o = []; if (p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) k.reverse();
    for (let giri = 0; k.length > 3 && giri < 500; giri++) { let ok = false; for (let i = 0; i < k.length; i++) { const a = k[(i || k.length) - 1], b = k[i], c = k[(i + 1) % k.length]; if (v(p[a], p[b], p[c]) <= 1e-9) continue; if (k.some(q => q !== a && q !== b && q !== c && v(p[a], p[b], p[q]) >= 0 && v(p[b], p[c], p[q]) >= 0 && v(p[c], p[a], p[q]) >= 0)) continue; o.push([a, b, c]); k.splice(i, 1); ok = true; break; } if (!ok) break; }
    if (k.length === 3) o.push(k.slice()); return o;
  }
  const COL = { terra: [.62, .66, .56], tetto: [.72, .42, .32], scelto: [.88, .56, .36], muro: [.87, .83, .75], modulo: [.09, .19, .42], cornice: [.75, .78, .82], camino: [.6, .36, .3], lucernario: [.55, .72, .82], albero: [.3, .5, .27], edificio: [.76, .74, .7] };
  function maglia(dis, pose, sel) {
    const d = [], tri = (a, b, c, col) => { let n = norma(croce(sub(b, a), sub(c, a))); for (const p of [a, b, c]) d.push(...p, ...n, ...col); }, quad = (a, b, c, e, col) => { tri(a, b, c, col); tri(a, c, e, col); };
    const tappo = (p, z, col) => { for (const t of triangoli(p)) tri(...t.map(i => [p[i][0], p[i][1], z(p[i][0], p[i][1])]), col); }, muri = (p, z0, z, col) => p.forEach((a, i) => { const b = p[(i + 1) % p.length]; quad([...a, z0], [...b, z0], [...b, z(...b)], [...a, z(...a)], col); });
    const S = D.solidi(dis), tutti = S.flatMap(s => s.p.map(p => [...p, s.z(...p)])), c = tutti.length ? [0, 1].map(k => (Math.min(...tutti.map(p => p[k])) + Math.max(...tutti.map(p => p[k]))) / 2) : [0, 0], R = Math.max(8, ...tutti.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2]))), g = R * 2.2;
    quad([c[0] - g, c[1] - g, 0], [c[0] + g, c[1] - g, 0], [c[0] + g, c[1] + g, 0], [c[0] - g, c[1] + g, 0], COL.terra);
    quad([c[0], c[1] - g * .97, .05], [c[0] - g * .04, c[1] - g * .87, .05], [c[0], c[1] - g * .9, .05], [c[0] + g * .04, c[1] - g * .87, .05], [.2, .2, .2]);     // freccia del nord
    dis.fogli.forEach((f, i) => { const z = D.quota(f); tappo(f.p, z, sel === 'f' + i ? COL.scelto : COL.tetto); muri(f.p, 0, (x, y) => z(x, y) - .02, COL.muro); });
    dis.ost.forEach(o => { const h = D.cima(dis, o), p = D.sagoma(o), base = D.suTetto(o) ? Math.max(0, h - o.h - 1.5) : o.t === 'albero' ? h * .25 : 0; if (o.t === 'albero') muri(p.map(q => [o.x + (q[0] - o.x) * .12, o.y + (q[1] - o.y) * .12]), 0, () => base, [.42, .3, .2]); tappo(p, () => h, COL[o.t]); muri(p, base, () => h, COL[o.t]); });
    for (const P of pose) for (const m of P.moduli) if (!m.via) { const q = m.p3, dentro = q.map((a, i) => { const e = q[(i + 2) % 4]; return a.map((v, k) => v + (e[k] - v) * .025 + (k === 2 ? .015 : 0)); }); quad(...q, COL.cornice); quad(...dentro, COL.modulo); }
    return { dati: new Float32Array(d), c, R };
  }
  const VS = `#version 300 es
in vec3 p;in vec3 n;in vec3 c;uniform mat4 V,L;out vec3 N,C,W;out vec4 S;void main(){N=n;C=c;W=p;S=L*vec4(p,1.);gl_Position=V*vec4(p,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,C,W;in vec4 S;uniform vec3 sole,occhio;uniform float giorno;uniform sampler2DShadow mappa;out vec4 o;
void main(){vec3 n=normalize(N);if(dot(n,occhio-W)<0.)n=-n;float l=max(0.,dot(n,sole))*giorno,v=0.;vec3 s=S.xyz*.5+.5;float b=.0012+.003*(1.-max(0.,dot(n,sole)));for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)v+=texture(mappa,vec3(s.xy+vec2(i,j)/2048.,s.z-b));o=vec4(C*(.5+.12*n.z+.62*l*v/9.),1.);}`;
  class Vista3D {
    constructor(tela) {
      this.tela = tela; this.yaw = 200; this.alt = 38; this.zoom = 1; const g = this.g = tela.getContext('webgl2', { antialias: true, alpha: true }); if (!g) return;
      const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, P = this.P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
      this.u = Object.fromEntries(['V', 'L', 'sole', 'occhio', 'giorno', 'mappa'].map(k => [k, g.getUniformLocation(P, k)])); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); ['p', 'n', 'c'].forEach((k, i) => { const a = g.getAttribLocation(P, k); if (a >= 0) { g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 3, g.FLOAT, false, 36, i * 12); } });
      const T = this.T = g.createTexture(); g.bindTexture(g.TEXTURE_2D, T); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 2048, 2048); for (const [k, v] of [[g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
      this.F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.F); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, T, 0); g.drawBuffers([g.NONE]); g.enable(g.DEPTH_TEST);
      /* mentre si scrive la mappa delle ombre il programma non puo' leggerla: serve una seconda trama vuota */
      const Z = this.Z = g.createTexture(); g.bindTexture(g.TEXTURE_2D, Z); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 1, 1); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
    }
    get attiva() { return !!this.g; }
    scena(dis, pose, sel) { if (!this.g) return; this.m = maglia(dis, pose, sel); this.g.bufferData(this.g.ARRAY_BUFFER, this.m.dati, this.g.DYNAMIC_DRAW); this.disegna(); }
    /* sole: { az, el } in gradi */
    luce(s) { this.s = s; this.disegna(); }
    disegna() { if (this.g && !this.att) this.att = requestAnimationFrame(() => { this.att = 0; this.ora(); }); }
    ora() {
      const g = this.g, m = this.m, t = this.tela; if (!m || !t.clientWidth) return; const k = Math.min(2, devicePixelRatio || 1), w = Math.round(t.clientWidth * k), h = Math.round(t.clientHeight * k); if (t.width !== w || t.height !== h) { t.width = w; t.height = h; }
      const s = this.s || { az: 180, el: 40 }, ce = Math.cos(s.el * RAD), S = [Math.sin(s.az * RAD) * ce, -Math.cos(s.az * RAD) * ce, Math.max(.02, Math.sin(s.el * RAD))], c = [...m.c, m.R * .12], q = m.R * 1.6, n = m.dati.length / 9;
      const L = per(piatta(q, 1, q * 4), guarda([c[0] + S[0] * q * 2, c[1] + S[1] * q * 2, c[2] + S[2] * q * 2], c, [.01, 0, 1])); g.uniformMatrix4fv(this.u.L, false, L); g.uniform1i(this.u.mappa, 0);
      g.bindTexture(g.TEXTURE_2D, this.Z); g.bindFramebuffer(g.FRAMEBUFFER, this.F); g.viewport(0, 0, 2048, 2048); g.clear(g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(this.u.V, false, L); g.drawArrays(g.TRIANGLES, 0, n);
      const d = m.R * 3.1 * this.zoom, ca = Math.cos(this.alt * RAD), e = [c[0] + Math.sin(this.yaw * RAD) * ca * d, c[1] - Math.cos(this.yaw * RAD) * ca * d, c[2] + Math.sin(this.alt * RAD) * d];
      /* x est, y sud, z alto e' una terna sinistrorsa: l'immagine va specchiata in orizzontale */
      const V = per(new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), per(prospettiva(38, w / h, m.R * .05, m.R * 14), guarda(e, c, [0, 0, 1])));
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, this.T); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(this.u.V, false, V); g.uniform3fv(this.u.sole, S); g.uniform3fv(this.u.occhio, e); g.uniform1f(this.u.giorno, s.el > 0 ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, n);
    }
    gira(dx, dy) { this.yaw = (this.yaw + dx * .4 + 360) % 360; this.alt = Math.min(88, Math.max(6, this.alt + dy * .3)); this.disegna(); }
    ingrandisci(k) { this.zoom = Math.min(3, Math.max(.25, this.zoom * k)); this.disegna(); }
  }
  radice.VistaTetto = { Vista3D, triangoli, maglia };
})(typeof window !== 'undefined' ? window : globalThis);
