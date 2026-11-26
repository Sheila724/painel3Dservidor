/* Raio-X de um servidor — motor 3D mínimo em SVG.
   Câmera girável com perspectiva leve; caixas com faces ordenadas por profundidade.
   Eixos do mundo: x = profundidade (x maior = frente do servidor), y = largura, z = altura. */
const M3 = (() => {
  const V = { yaw: 38, pitch: 40, D: 34, k: 30, cx: 500, cy: 330 };
  const CEN = [7.1, 4.5, 1.1];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const media = a => [0, 1, 2].map(i => a.reduce((s, p) => s + p[i], 0) / a.length);
  let cam, itens = [];

  function camera() {
    const t = V.yaw * Math.PI / 180, p = V.pitch * Math.PI / 180;
    const f = [-Math.cos(p) * Math.cos(t), -Math.cos(p) * Math.sin(t), -Math.sin(p)];
    cam = {
      f, r: [-Math.sin(t), Math.cos(t), 0],
      u: [-Math.sin(p) * Math.cos(t), -Math.sin(p) * Math.sin(t), Math.cos(p)],
      pos: CEN.map((c, i) => c - f[i] * V.D)
    };
  }
  function proj(x, y, z, k = V.k, cx = V.cx, cy = V.cy) {
    const d = [x - CEN[0], y - CEN[1], z - CEN[2]], dep = dot(d, cam.f), s = V.D / (V.D + dep) * k;
    return [cx + dot(d, cam.r) * s, cy - dot(d, cam.u) * s, dep];
  }
  const P = (x, y, z) => { const q = proj(x, y, z); return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; };
  const pts = a => a.map(p => P(...p).join(',')).join(' ');
  const prof = c => dot([c[0] - CEN[0], c[1] - CEN[1], c[2] - CEN[2]], cam.f);

  // enquadra uma lista de cantos 3D numa área do viewBox
  function ajusta(cantos, larg, alt, cx, cy) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of cantos) {
      const q = proj(c[0], c[1], c[2], 1, 0, 0);
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    }
    V.k = Math.min(larg / (x1 - x0), alt / (y1 - y0));
    V.cx = cx - V.k * (x0 + x1) / 2; V.cy = cy - V.k * (y0 + y1) / 2;
  }

  const add = (d, s) => itens.push([d, s]);
  const inicio = () => { itens = []; };
  const fim = () => { itens.sort((a, b) => b[0] - a[0]); return itens.map(i => i[1]).join(''); };

  // caixa: faces visíveis preenchidas; faces de costas viram traço tracejado (efeito raio-X)
  // cor = nome de uma variável CSS (ex.: '--t-c0') que a simulação atualiza
  function box(x0, x1, y0, y1, z0, z1, cls, at = '', cor = '') {
    const F = [
      [[-1, 0, 0], [[x0, y1, z1], [x0, y0, z1], [x0, y0, z0], [x0, y1, z0]], 'fx'],
      [[1, 0, 0], [[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]], 'fx'],
      [[0, -1, 0], [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], 'fy'],
      [[0, 1, 0], [[x1, y1, z1], [x0, y1, z1], [x0, y1, z0], [x1, y1, z0]], 'fy'],
      [[0, 0, -1], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], 'fb'],
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 'ft']];
    const vis = [];
    for (const [n, c, o] of F) {
      const m = media(c), v = dot(n, [m[0] - cam.pos[0], m[1] - cam.pos[1], m[2] - cam.pos[2]]) < 0;
      const st = cor ? (v ? ` style="fill:var(${cor});stroke:var(${cor})"` : ` style="stroke:var(${cor})"`) : '';
      add(prof(m), `<polygon class="${cls} ${v ? o : 'hf'}" ${at}${st} points="${pts(c)}"/>`);
      if (v) vis.push({ n, c, m });
    }
    return vis;
  }
  // linhas paralelas sobre uma face (aletas, grades); cruz = também na outra direção
  function linhas(c, n, cruz = false) {
    let d = '';
    for (let i = 1; i < n; i++) {
      const t = i / n;
      d += `M${P(...lerp(c[0], c[3], t))}L${P(...lerp(c[1], c[2], t))}`;
      if (cruz) d += `M${P(...lerp(c[0], c[1], t))}L${P(...lerp(c[3], c[2], t))}`;
    }
    return d;
  }
  function plane(x0, x1, y0, y1, z, cls, at = '') {
    const c = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    add(prof(media(c)), `<polygon class="${cls}" ${at} points="${pts(c)}"/>`);
  }
  // matriz SVG que desenha em coordenadas locais (u, v) sobre uma face: u ao longo de 'du', v ao longo de 'dv'
  function matriz(o3, du, dv) {
    const o = P(...o3), u = P(o3[0] + du[0], o3[1] + du[1], o3[2] + du[2]), v = P(o3[0] + dv[0], o3[1] + dv[1], o3[2] + dv[2]);
    return `matrix(${(u[0] - o[0]).toFixed(2)} ${(u[1] - o[1]).toFixed(2)} ${(v[0] - o[0]).toFixed(2)} ${(v[1] - o[1]).toFixed(2)} ${o[0]} ${o[1]})`;
  }
  return { V, CEN, camera, proj, P, pts, prof, ajusta, add, inicio, fim, box, linhas, plane, matriz, lerp, media };
})();
