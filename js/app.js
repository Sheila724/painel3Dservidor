/* Raio-X de um servidor — cena 3D, partículas de ar, rótulos, leituras, falhas, gráfico e eventos */
{
const CONFIG = { demo: true, api: '/api/servidor', intervaloDemo: 500, intervaloReal: 5000 };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => Number(v).toFixed(d).replace('.', ',');
const fmtRpm = v => (Math.round(v / 10) * 10).toLocaleString('pt-BR');
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = SIM.s;
const svg = $('#cena');

/* ---------- cor por temperatura: ciano → âmbar → vermelho ---------- */
const STOPS = [[63, 213, 245], [255, 195, 92], [255, 93, 108]];
function corT(v, lo, hi) {
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))), i = t < .5 ? 0 : 1, f = t < .5 ? t * 2 : (t - .5) * 2;
  return `rgb(${STOPS[i].map((c, j) => Math.round(c + (STOPS[i + 1][j] - c) * f)).join(',')})`;
}
const COR_N = { ok: '#5fe0a2', warn: '#ffc35c', bad: '#ff5d6c' };

/* ---------- geometria do servidor (gabinete 2U sem tampa) ---------- */
const L = 14.2, W = 9, H = 2.2;
const COMP = [];
for (let k = 0; k < 4; k++) {
  const y0 = .15 + k * 2.2;
  COMP.push({ id: 'd' + k, tipo: 'disco', k, b: [12.7, 14.0, y0 + .08, y0 + 2.0, .3, 1.75], ex: [2.8, 0, 0], cor: '--t-d' + k, info: 'disco' + k });
  COMP.push({ id: 'f' + k, tipo: 'fan', k, b: [10.4, 11.2, y0, y0 + 2.05, .12, 2.05], ex: [0, 0, 1.9], cor: '--t-f' + k, info: 'fan' + k });
}
COMP.push({ id: 'c0', tipo: 'cpu', i: 0, b: [5.7, 8.3, 1.0, 3.5, .3, 1.9], ex: [0, 0, 3.6], cor: '--t-c0', info: 'cpu0' });
COMP.push({ id: 'c1', tipo: 'cpu', i: 1, b: [5.7, 8.3, 5.5, 8.0, .3, 1.9], ex: [0, 0, 3.6], cor: '--t-c1', info: 'cpu1' });
[.35, .62, 3.72, 4.0, 4.98, 5.26, 8.2, 8.48].forEach((y, n) => COMP.push({ id: 'r' + n, tipo: 'ram', b: [5.9, 8.1, y, y + .14, .25, 1.45], ex: [0, 0, 2.6], cor: '--t-ram', info: 'ram' }));
COMP.push({ id: 'psu', tipo: 'psu', b: [.15, 4.0, .25, 2.75, .15, 1.95], ex: [-2.6, 0, .5], cor: '--t-psu', info: 'fonte' });
COMP.push({ id: 'nic', tipo: 'nic', b: [.5, 4.2, 6.6, 8.6, .45, 1.25], ex: [-2.0, 0, 1.3], cor: '--t-nic', info: 'rede' });
COMP.push({ id: 'bp', tipo: 'backplane', b: [12.3, 12.45, .15, 8.85, .2, 1.9], ex: [1.5, 0, 0], cor: '', info: 'backplane' });
COMP.push({ id: 'hba', tipo: 'hba', b: [.6, 3.6, 3.4, 5.4, .5, 1.15], ex: [-1.8, 0, 1.0], cor: '--t-nic', info: 'hba' });
const byId = id => COMP.find(c => c.id === id);

/* ---------- cabos (pontos de controle em 3D; a curva passa por todos) ---------- */
const CABOS = [
  { tipo: 'energia', cor: '#f5c542', w: 3.2, pts: [[4.0, 1.9, 1.35], [4.7, 2.1, 1.7], [5.0, 1.2, 1.2], [5.3, .55, .4]] },
  { tipo: 'energia', cor: '#f5c542', w: 3.2, pts: [[4.0, 2.3, 1.2], [4.55, 3.2, .7], [4.6, 6.0, .4], [4.8, 8.3, .4], [5.3, 8.45, .4]] },
  { tipo: 'energia', cor: '#f5c542', w: 4.4, pts: [[4.0, 2.5, .9], [4.6, 3.3, .5], [5.2, 4.5, .35]] },
  { tipo: 'energia', cor: '#f5c542', w: 2.6, pts: [[3.2, .25, .5], [5, .08, .3], [9, .08, .3], [11.6, .08, .35], [12.3, .4, .7]] },
  { tipo: 'sas', cor: '#ff8f7a', w: 2.6, pts: [[12.3, 1.2, 1.0], [11.9, 3.2, .6], [11.2, 4.45, .4], [9, 4.45, .3], [6, 4.45, .3], [4.6, 4.45, .4], [3.6, 4.2, .85]] },
  { tipo: 'sas', cor: '#ff8f7a', w: 2.6, pts: [[12.3, 7.8, 1.0], [11.9, 5.8, .6], [11.2, 4.65, .4], [9, 4.65, .3], [6, 4.65, .3], [4.6, 4.65, .4], [3.6, 4.6, .85]] },
  ...[0, 1, 2, 3].map(k => { const yc = .15 + k * 2.2 + 1.02; return { tipo: 'fan', cor: '#a8b9d4', w: 1.5, pts: [[10.4, yc + .6, .3], [10.0, yc + .75, .2], [9.55, yc + .55, .14]] }; }),
  { tipo: 'rede', cor: '#4dc3ff', w: 3, pts: [[.5, 7.2, .85], [-.6, 7.2, .85], [-1.8, 7.3, .6], [-3.2, 7.6, .05]] },
  { tipo: 'rede', cor: '#5fe0a2', w: 3, pts: [[.5, 8.0, .85], [-.6, 8.0, .85], [-1.6, 8.2, .5], [-2.8, 8.6, .05]] },
  { tipo: 'forca', cor: '#d0d8e0', w: 4.4, pts: [[.15, 1.5, 1.0], [-.8, 1.5, 1.0], [-2.0, 1.3, .6], [-3.4, 1.0, .05]] }
];
// curva Catmull-Rom passando pelos pontos de controle
function curva(p, n = 8) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(a => .5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
const st0 = { cabos: true };

let E = 0, Et = 0;   // fator de "explodir peças" (0 = montado, 1 = separado)
const B = c => [c.b[0] + c.ex[0] * E, c.b[1] + c.ex[0] * E, c.b[2] + c.ex[1] * E, c.b[3] + c.ex[1] * E, c.b[4] + c.ex[2] * E, c.b[5] + c.ex[2] * E];
const topo = c => { const b = B(c); return [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, b[5]]; };
const ang = [0, 0, 0, 0];
const BLADES = [0, 51.4, 102.8, 154.3, 205.7, 257.1, 308.6].map(a => `<path transform="rotate(${a})" d="M0 0 C .16 -.18 .48 -.42 .62 -.2 C .52 -.04 .2 .03 0 0Z"/>`).join('');

function construir() {
  M3.inicio();
  const { P, add, box, linhas, plane, matriz, prof, media } = M3;
  let g = '';
  for (let x = -4; x <= 19; x += 1.5) g += `M${P(x, -2, 0)}L${P(x, 11, 0)}`;
  for (let y = -2; y <= 11; y += 1.5) g += `M${P(-4, y, 0)}L${P(19, y, 0)}`;
  add(1e6, `<path class="grid" d="${g}"/>`);
  plane(.2, 10.2, .15, 8.85, .1, 'placa', 'data-info="placa"');
  box(0, L, 0, W, 0, H, 'chassi', 'data-info="chassi"');
  const gr = [[0, 0, H - .15], [0, 0, .15], [0, W, .15], [0, W, H - .15]];
  add(prof(media(gr)) - .01, `<path class="grade" d="${linhas(gr, 26)}"/>`);
  const dim = t => TOUR.destaque && !TOUR.destaque.includes(t) ? ' dim' : '';
  for (const c of COMP) {
    const b = B(c), dm = dim(c.tipo), at = `data-info="${c.info}"`;
    if (c.tipo === 'disco') {
      const vis = box(...b, 'disco' + dm, at, c.cor), fr = vis.find(f => f.n[0] === 1);
      if (fr) add(prof(fr.m) - .002, `<g class="deco${dm}" ${at} transform="${matriz([b[1], b[2], b[5]], [0, 1, 0], [0, 0, -1])}">
        <path class="dl" d="M.22 .42h1.2M.22 .64h1.2M.22 .86h1.2"/><circle class="led" cx="1.66" cy=".3" r=".12" style="fill:var(--led${c.k})"/>
        <text class="dtx" x=".22" y="1.24">DISCO ${c.k + 1}</text></g>`);
    } else if (c.tipo === 'fan') {
      const vis = box(...b, 'fan' + dm, at, c.cor), fr = vis.find(f => f.n[0] === 1);
      if (fr) add(prof(fr.m) - .002, `<g class="deco${dm}" ${at} transform="${matriz([b[1], b[2], b[5]], [0, 1, 0], [0, 0, -1])}">
        <circle class="aro" cx="1.02" cy=".96" r=".84"/><g transform="translate(1.02 .96)"><g id="rot${c.k}" class="pas" style="fill:var(--t-f${c.k})" transform="rotate(${ang[c.k].toFixed(1)})">${BLADES}</g><circle class="hub" r=".15"/></g></g>`);
    } else if (c.tipo === 'cpu') {
      const vis = box(...b, 'cpu' + dm, at, c.cor), tp = vis.find(f => f.n[2] === 1);
      if (tp) add(prof(tp.m) - .002, `<path class="aleta${dm}" ${at} style="stroke:var(${c.cor})" d="${linhas(tp.c, 14)}"/>`);
    } else if (c.tipo === 'psu') {
      const vis = box(...b, 'psu' + dm, at, c.cor), tp = vis.find(f => f.n[2] === 1);
      if (tp) add(prof(tp.m) - .002, `<path class="aleta fina${dm}" ${at} style="stroke:var(${c.cor})" d="${linhas(tp.c, 8, true)}"/>`);
    } else if (c.tipo === 'nic') {
      const vis = box(...b, 'nic' + dm, at, c.cor), tp = vis.find(f => f.n[2] === 1);
      if (tp) add(prof(tp.m) - .002, `<path class="aleta fina${dm}" ${at} style="stroke:var(${c.cor})" d="${linhas(tp.c, 6)}"/>`);
    } else box(...b, c.tipo + dm, at, c.cor);
  }
  const op = Math.max(0, 1 - E * 4);
  if (st0.cabos && op > 0) for (const cb of CABOS) {
    const pts = curva(cb.pts), dm = dim('cabo-' + cb.tipo), sw = (cb.w * M3.V.k / 30).toFixed(2);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b2 = pts[i + 1];
      add(prof(M3.lerp(a, b2, .5)), `<path class="cabo${dm}" data-info="cabo-${cb.tipo}" stroke="${cb.cor}" stroke-width="${sw}" opacity="${op}" d="M${P(...a)}L${P(...b2)}"/>`);
    }
  }
  return M3.fim();
}

/* ---------- rótulos com leitura ao vivo ---------- */
const ROT = [
  { a: () => [L + .9 + E * 2.8, W / 2, 1.0], t: 'ENTRADA DE AR', v: 'v-in', c: 'c', info: 'entrada' },
  { a: () => topo(byId('d1')), t: 'DISCOS', v: 'v-d', info: 'disco1' },
  { a: () => topo(byId('f2')), t: 'VENTOINHAS', v: 'v-f', info: 'fan2' },
  { a: () => topo(byId('c0')), t: 'CPU 1', v: 'v-c0', info: 'cpu0' },
  { a: () => topo(byId('c1')), t: 'CPU 2', v: 'v-c1', info: 'cpu1' },
  { a: () => topo(byId('r3')), t: 'MEMÓRIA', v: 'v-ram', info: 'ram' },
  { a: () => topo(byId('psu')), t: 'FONTE', v: 'v-psu', info: 'fonte' },
  { a: () => topo(byId('nic')), t: 'PLACA DE REDE', v: 'v-nic', info: 'rede' },
  { a: () => [-.9 - E * 2.6, W / 2, 1.0], t: 'SAÍDA DE AR', v: 'v-out', c: 'h', info: 'saida' }
];
function cantos() {
  const c = [];
  for (const x of [-1.2 - E * 2.6, L + 1.2 + E * 2.8]) for (const y of [0, W]) for (const z of [0, H + E * 3.6]) c.push([x, y, z]);
  return c;
}
function rotulos() {
  if (compacto() || TOUR.ativo) return '';
  let bx0 = 1e9, bx1 = -1e9;
  for (const c of cantos()) { const q = M3.P(...c); bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); }
  const meio = (bx0 + bx1) / 2, colL = Math.max(175, bx0 - 22), colR = Math.min(825, bx1 + 22);
  const Ls = [], Rs = [];
  for (const r of ROT) { const p = M3.P(...r.a()); (p[0] < meio ? Ls : Rs).push({ ...r, p, y: p[1] }); }
  let s = '';
  for (const [lista, lado] of [[Ls, 'L'], [Rs, 'R']]) {
    lista.sort((a, b) => a.y - b.y);
    let fundo = 26;
    for (const r of lista) { r.y = Math.max(r.y - 8, fundo); fundo = r.y + 46; }
    let teto = 548;
    for (const r of [...lista].reverse()) { if (r.y + 36 > teto) r.y = teto - 36; teto = r.y - 10; }
    for (const r of lista) {
      const x = lado === 'L' ? colL : colR, anc = lado === 'L' ? 'end' : 'start', lx = lado === 'L' ? x + 8 : x - 8;
      s += `<g data-info="${r.info}"><path class="ld" d="M${r.p}L${lx},${(r.y - 5).toFixed(1)}"/><circle class="ponto" cx="${r.p[0]}" cy="${r.p[1]}" r="3"/>
        <text class="lb ${r.c || ''}" x="${x}" y="${r.y.toFixed(1)}" text-anchor="${anc}">${r.t}</text>
        <text class="lv" id="${r.v}" x="${x}" y="${(r.y + 19).toFixed(1)}" text-anchor="${anc}"></text></g>`;
    }
  }
  return s;
}

/* ---------- partículas de ar (caminho no mundo 3D, cor pela temperatura do ar) ---------- */
const lane = k => [.15 + k * 2.2, .15 + k * 2.2 + 2.05];
function rota(k) {
  const rn = Math.random, [ya, yb] = lane(k), yc = (ya + yb) / 2;
  const y = ya + .25 + rn() * (yb - ya - .5), z = .35 + rn() * 1.5, zf = .3 + rn() * 1.6;
  const i = k < 2 ? 0 : 1, Ti = S.entrada, Td = Ti + (S.disco[k] - Ti) * .25, Tc = Td + (S.cpu[i] - Td) * .32;
  const To = Tc + (k === 0 ? (S.fonte - Tc) * .3 : k === 3 ? (S.rede - Tc) * .15 : 0);
  const yf = yc + (y - yc) * .55, zz = 1.08 + (zf - 1.08) * .55;
  return [[16.4, y, z, Ti], [14.2, y, z, Ti], [12.4, y, z, Td], [11.25, yf, zz, Td], [10.1, y, zf, Td], [8.6, y, zf, Td],
    [5.4, y, zf + .08, Tc], [2.4, y, zf, To], [-1.8, y, zf, To]];
}
function monta(w) {
  const c = [0];
  for (let i = 1; i < w.length; i++) c.push(c[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1], w[i][2] - w[i - 1][2]));
  return { w, c, len: c[c.length - 1] };
}
const N = 200, parts = [];
{
  const gp = $('#particulas');
  for (let k = 0; k < N; k++) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = '<circle r="5.5" opacity=".18"/><circle r="2.2"/>';
    gp.appendChild(g);
    parts.push({ g, halo: g.firstChild, core: g.lastChild, k });
  }
}
const fluxos = () => [0, 1, 2, 3].map(SIM.fluxo);
const ativos = () => Math.round(50 + 150 * Math.min(1, fluxos().reduce((a, b) => a + b, 0) / 4));
function nasce(q, inicio) {
  const F = fluxos(), tot = F.reduce((a, b) => a + b, 0) + 1e-6;
  let x = Math.random() * tot, k = 0;
  while (k < 3 && x > F[k]) { x -= F[k]; k++; }
  q.path = monta(rota(k)); q.v = (1.4 + 4.4 * F[k]) * (.85 + Math.random() * .3);
  q.s = inicio ? Math.random() * q.path.len : 0; q.i = 0;
}
function desenhaParticula(q) {
  const { w, c, len } = q.path;
  while (q.i < c.length - 2 && c[q.i + 1] < q.s) q.i++;
  const i = q.i, f = Math.min(1, (q.s - c[i]) / ((c[i + 1] - c[i]) || 1)), p = M3.lerp(w[i], w[i + 1], f), xy = M3.P(p[0], p[1], p[2]);
  const col = corT(p[3], 22, 46);
  q.g.setAttribute('transform', `translate(${xy[0]} ${xy[1]})`);
  q.g.style.opacity = (Math.max(0, Math.min(1, q.s / .8, (len - q.s) / .8)) * (1 - E)).toFixed(2);
  q.core.setAttribute('fill', col); q.halo.setAttribute('fill', col);
}

/* ---------- cena ---------- */
const compacto = () => svg.clientWidth > 0 && svg.clientWidth < 600;   // celular: sem rótulos na cena (os valores ficam em Leituras)
const VISTAS = { diagonal: [38, 40], topo: [0, 80], frente: [0, 12] };
let infoAtual = null;
const CAM = { zoom: 1, foco: [7.1, 4.5, 1.1], w: 0 };
// aproxima a câmera de um ponto: w = quanto o foco vai para o centro (0 a 1), zoom = ampliação
function aplicaFoco() {
  if (CAM.w <= 0 && CAM.zoom === 1) return;
  const V = M3.V, q = M3.proj(...CAM.foco, 1, 0, 0), sx = V.cx + V.k * q[0], sy = V.cy + V.k * q[1], z = CAM.zoom, w = CAM.w;
  V.cx = 500 * w + sx * (1 - w) - z * sx + z * V.cx;
  V.cy = 285 * w + sy * (1 - w) - z * sy + z * V.cy;
  V.k *= z;
}
function cena() {
  M3.camera();
  if (compacto()) M3.ajusta(cantos(), 1120, 620, 500, 285); else M3.ajusta(cantos(), 610, 500, 500, 285);
  aplicaFoco();
  $('#estatico').innerHTML = construir();
  $('#rotulos').innerHTML = rotulos();
  valoresRotulos();
  for (const q of parts) if (q.path) desenhaParticula(q);
}
let pend = false;
const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; cena(); }); } };
const st = { rodando: !reduz };
/* ---------- tour automático ---------- */
const PARADAS = [
  { titulo: 'Visão geral', yaw: 38, pitch: 40, zoom: 1, foco: null, texto: () => `Servidor 2U sem a tampa. O ar entra frio pela frente, a ${fmt(S.entrada, 1)} °C, atravessa as peças e sai por trás a ${fmt(S.saida, 1)} °C.` },
  { titulo: 'Entrada de ar e discos', yaw: 22, pitch: 26, zoom: 1.9, foco: [13.2, 4.5, 1.0], destaque: ['disco', 'backplane'], texto: () => `4 discos na frente, com LED de atividade, agora a ${S.disco.map(v => fmt(v)).join(', ')} °C. O ar frio passa entre eles antes de chegar ao resto.` },
  { titulo: 'Backplane e cabos SAS', yaw: 150, pitch: 34, zoom: 2.0, foco: [12.0, 4.5, .9], destaque: ['backplane', 'disco', 'cabo-sas', 'cabo-energia'], texto: () => 'Atrás dos discos fica o backplane: recebe energia da fonte (cabo amarelo) e liga cada disco à controladora pelos cabos SAS (coral), que passam por baixo, entre as ventoinhas 2 e 3.' },
  { titulo: 'Parede de ventoinhas', yaw: 12, pitch: 16, zoom: 1.9, foco: [10.8, 4.5, 1.0], destaque: ['fan', 'cabo-fan'], texto: () => `4 ventoinhas puxam o ar dos discos e empurram sobre as CPUs. Agora: ${S.rpm.map(v => v < 300 ? 'parada' : fmtRpm(v)).join(' · ')} RPM. Cada uma liga num conector da placa-mãe.` },
  { titulo: 'CPUs e memória', yaw: 62, pitch: 55, zoom: 1.8, foco: [7.0, 4.5, 1.0], destaque: ['cpu', 'ram'], texto: () => `Dissipadores com aletas alinhadas ao fluxo de ar. CPU 1 a ${fmt(S.cpu[0])} °C, CPU 2 a ${fmt(S.cpu[1])} °C. Os 8 pentes de memória, a ${fmt(S.ram)} °C, também ficam no sentido do ar.` },
  { titulo: 'Cabos de energia', yaw: 118, pitch: 46, zoom: 1.9, foco: [4.8, 3.2, .8], destaque: ['psu', 'cabo-energia', 'cpu'], texto: () => 'A fonte alimenta a placa-mãe (conector de 24 pinos) e cada CPU (conector EPS de 8 pinos). Os cabos correm baixos, rente à placa, para não bloquear o ar.' },
  { titulo: 'Fonte e saída de ar', yaw: 205, pitch: 24, zoom: 1.8, foco: [1.4, 2.0, 1.0], destaque: ['psu', 'cabo-forca'], texto: () => `A fonte entrega ${fmt(S.watts)} W e recebe ar já aquecido, por isso fica no fundo, junto da saída. O cabo de força entra por trás.` },
  { titulo: 'Rede e controladora', yaw: 215, pitch: 30, zoom: 1.8, foco: [1.6, 6.4, .8], destaque: ['nic', 'hba', 'cabo-rede', 'cabo-sas'], texto: () => 'A placa de rede leva 2 cabos: um para a rede de dados, outro para a de gerência. Ao lado, a controladora (HBA) recebe os cabos SAS dos discos.' },
  { titulo: 'Peças separadas', yaw: 38, pitch: 40, zoom: 1, foco: null, E: 1, texto: () => 'Todas as peças separadas: discos, backplane, ventoinhas, CPUs, memória, fonte, controladora e placa de rede.' }
];
const TOUR = { ativo: false, i: 0, t0: 0, destaque: null };
const TRANS = 1700, PARADA = 7500;
let TR = null;   // transição de câmera em andamento
function voa(alvo, dur = TRANS) {
  const V = M3.V;
  TR = { t0: performance.now(), dur: reduz ? 1 : dur,
    de: { yaw: V.yaw, pitch: V.pitch, zoom: CAM.zoom, foco: CAM.foco.slice(), w: CAM.w },
    para: { yaw: V.yaw + ((((alvo.yaw - V.yaw) % 360) + 540) % 360 - 180), pitch: alvo.pitch, zoom: alvo.zoom, foco: alvo.foco || CAM.foco.slice(), w: alvo.foco ? 1 : 0 } };
}
function vaiPara(i) {
  TOUR.i = (i + PARADAS.length) % PARADAS.length;
  const p = PARADAS[TOUR.i];
  TOUR.t0 = performance.now(); TOUR.destaque = p.destaque || null;
  Et = p.E || 0; voa(p);
  legenda(); marcaTour();
}
function iniciaTour() {
  TOUR.ativo = true; $('#btn-tour').setAttribute('aria-pressed', true); $('#btn-tour').textContent = 'Parar tour';
  document.querySelectorAll('.tctl').forEach(b => b.hidden = false);
  $('#explode').setAttribute('aria-pressed', false); $('#explode').textContent = 'Explodir peças';
  document.querySelectorAll('#vista button').forEach(b => b.setAttribute('aria-pressed', false));
  vaiPara(0);
}
function paraTour(voltar = true) {
  if (!TOUR.ativo) return;
  TOUR.ativo = false; TOUR.destaque = null; Et = 0;
  $('#btn-tour').setAttribute('aria-pressed', false); $('#btn-tour').textContent = 'Tour automático';
  document.querySelectorAll('.tctl').forEach(b => b.hidden = true);
  $('#tourbar i').style.width = '0';
  if (voltar) voa({ yaw: 38, pitch: 40, zoom: 1, foco: null }, 900); else { CAM.zoom = 1; CAM.w = 0; TR = null; }
  marcaTour(); legenda(); agenda();
}
function marcaTour() { $('#tourpos').textContent = TOUR.ativo ? `${TOUR.i + 1}/${PARADAS.length}` : ''; }
let ultimo = 0;
function quadro(ts) {
  const dt = Math.min(.05, (ts - (ultimo || ts)) / 1000); ultimo = ts;
  if (TR) {
    const k = Math.min(1, (performance.now() - TR.t0) / TR.dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, a = TR.de, b = TR.para;
    M3.V.yaw = a.yaw + (b.yaw - a.yaw) * e; M3.V.pitch = a.pitch + (b.pitch - a.pitch) * e;
    CAM.zoom = a.zoom + (b.zoom - a.zoom) * e; CAM.w = a.w + (b.w - a.w) * e; CAM.foco = M3.lerp(a.foco, b.foco, e);
    if (k >= 1) TR = null;
    cena();
  }
  if (TOUR.ativo) {
    const el = performance.now() - TOUR.t0;
    $('#tourbar i').style.width = Math.min(100, el / PARADA * 100).toFixed(1) + '%';
    if (el >= PARADA) vaiPara(TOUR.i + 1);
  }
  if (Math.abs(Et - E) > .002) { E += (Et - E) * Math.min(1, dt * 5); if (Math.abs(Et - E) <= .002) E = Et; cena(); }
  if (st.rodando) {
    const na = ativos();
    for (const q of parts) {
      if (q.k >= na) { if (q.g.style.display !== 'none') q.g.style.display = 'none'; continue; }
      if (q.g.style.display === 'none') { q.g.style.display = ''; nasce(q, true); }
      q.s += q.v * dt;
      if (q.s >= q.path.len) nasce(q, false);
      desenhaParticula(q);
    }
    for (let k = 0; k < 4; k++) {
      if (S.rpm[k] < 40) continue;
      ang[k] = (ang[k] + dt * 260 + dt * 700 * S.rpm[k] / 9500) % 360;
      const r = document.getElementById('rot' + k); if (r) r.setAttribute('transform', `rotate(${ang[k].toFixed(1)})`);
    }
  }
  requestAnimationFrame(quadro);
}

/* ---------- leituras, veredito e textos ---------- */
const NOME = { ok: 'normal', warn: 'atenção', bad: 'crítico' };
function problemas() {
  const out = [], N = SIM.nivel, FX = SIM.FX;
  S.rpm.forEach((v, k) => { if (v < 300) out.push(['bad', 'fan' + k, `Ventoinha ${k + 1} parada`]); else if (v > 8600) out.push(['warn', 'fan' + k, `Ventoinha ${k + 1} no limite (${fmtRpm(v)} RPM)`]); });
  [0, 1].forEach(i => {
    if (S.throttle[i]) out.push(['bad', 'thr' + i, `CPU ${i + 1} reduzindo o clock (throttling)`]);
    const n = N(S.cpu[i], FX.cpu); if (n !== 'ok') out.push([n, 'cpu' + i, `CPU ${i + 1} a ${fmt(S.cpu[i])} °C`]);
  });
  S.disco.forEach((v, k) => {
    if (S.smart[k] === 'falha') out.push(['bad', 'smart' + k, `Disco ${k + 1}: SMART indica falha iminente`]);
    else if (S.smart[k] === 'atencao') out.push(['warn', 'smart' + k, `Disco ${k + 1}: setores realocados no SMART`]);
    const n = N(v, FX.disco); if (n !== 'ok') out.push([n, 'dsk' + k, `Disco ${k + 1} a ${fmt(v)} °C`]);
  });
  const extra = [['ram', S.ram, FX.ram, 'Memória'], ['fonte', S.fonte, FX.fonte, 'Fonte'], ['rede', S.rede, FX.rede, 'Placa de rede']];
  for (const [id, v, fx, nome] of extra) { const n = N(v, fx); if (n !== 'ok') out.push([n, id, `${nome} a ${fmt(v)} °C`]); }
  const n = N(S.saida - S.entrada, FX.dt); if (n !== 'ok') out.push([n, 'dt', `Ar saindo ${fmt(S.saida - S.entrada)} °C mais quente que a entrada`]);
  return out.sort((a, b) => (a[0] === 'bad' ? 0 : 1) - (b[0] === 'bad' ? 0 : 1));
}
function valoresRotulos() {
  const set = (id, t, n) => { const e = document.getElementById(id); if (e) { e.textContent = t; e.setAttribute('class', 'lv ' + (n || '')); } };
  const es = SIM.estados();
  set('v-in', `${fmt(S.entrada, 1)} °C`);
  set('v-out', `${fmt(S.saida, 1)} °C`, es.dt);
  set('v-d', S.disco.map(v => fmt(v)).join(' · ') + ' °C', SIM.pior(...es.disco));
  const par = S.rpm.filter(v => v < 300).length;
  set('v-f', par ? `${par} parada${par > 1 ? 's' : ''} · ${fmtRpm(Math.max(...S.rpm))} RPM` : `${fmtRpm(S.rpm.reduce((a, b) => a + b, 0) / 4)} RPM`, SIM.pior(...es.fan));
  set('v-c0', `${fmt(S.cpu[0])} °C · ${fmt(S.carga[0] * 100)} %`, es.cpu[0]);
  set('v-c1', `${fmt(S.cpu[1])} °C · ${fmt(S.carga[1] * 100)} %`, es.cpu[1]);
  set('v-ram', `${fmt(S.ram)} °C`, es.ram);
  set('v-psu', `${fmt(S.fonte)} °C · ${fmt(S.watts)} W`, es.fonte);
  set('v-nic', `${fmt(S.rede)} °C`, es.rede);
}
function cores() {
  const el = svg.style;
  el.setProperty('--t-c0', corT(S.cpu[0], 35, 95)); el.setProperty('--t-c1', corT(S.cpu[1], 35, 95));
  S.disco.forEach((v, k) => el.setProperty('--t-d' + k, corT(v, 25, 58)));
  el.setProperty('--t-ram', corT(S.ram, 30, 85)); el.setProperty('--t-psu', corT(S.fonte, 28, 75)); el.setProperty('--t-nic', corT(S.rede, 28, 75));
  const es = SIM.estados();
  S.rpm.forEach((v, k) => el.setProperty('--t-f' + k, v < 300 ? '#ff5d6c' : v > 8600 ? '#ffc35c' : '#cfe3f2'));
  es.disco.forEach((n, k) => el.setProperty('--led' + k, COR_N[n]));
}
function barra(nome, sub, v, max, n, txt) {
  return `<div class="lr"><div class="ln">${nome}${sub ? `<small>${sub}</small>` : ''}</div><div class="lb"><i style="width:${Math.max(2, Math.min(100, v / max * 100)).toFixed(1)}%;background:${COR_N[n]}"></i></div><b class="lvv ${n}">${txt}</b></div>`;
}
function leituras() {
  const es = SIM.estados();
  let h = '';
  [0, 1].forEach(i => { h += barra(`CPU ${i + 1}`, `carga ${fmt(S.carga[i] * 100)} %${S.throttle[i] ? ' · throttling' : ''}`, S.cpu[i], 100, es.cpu[i], `${fmt(S.cpu[i])} °C`); });
  h += barra('Memória', '', S.ram, 100, es.ram, `${fmt(S.ram)} °C`);
  h += barra('Fonte', `${fmt(S.watts)} W`, S.fonte, 100, es.fonte, `${fmt(S.fonte)} °C`);
  h += barra('Placa de rede', '', S.rede, 100, es.rede, `${fmt(S.rede)} °C`);
  h += `<div class="lg"><div class="ln">Ventoinhas <small>RPM</small></div><div class="cells">${S.rpm.map((v, k) => `<div class="cell ${es.fan[k]}"><span>V${k + 1}</span><b>${v < 300 ? 'parada' : fmtRpm(v)}</b><i style="height:${Math.min(100, v / 95).toFixed(0)}%"></i></div>`).join('')}</div></div>`;
  h += `<div class="lg"><div class="ln">Discos <small>temperatura · SMART</small></div><div class="cells">${S.disco.map((v, k) => `<div class="cell ${es.disco[k]}"><span>D${k + 1}</span><b>${fmt(v)} °C</b><em>${S.smart[k] === 'ok' ? 'SMART ok' : S.smart[k] === 'atencao' ? `${S.realoc} realoc.` : 'falha'}</em></div>`).join('')}</div></div>`;
  h += `<div class="ar"><span>Entrada <b>${fmt(S.entrada, 1)} °C</b></span><span class="seta">→</span><span>Saída <b class="${es.dt}">${fmt(S.saida, 1)} °C</b></span><span class="dtv">ΔT ${fmt(S.saida - S.entrada, 1)} °C</span></div>`;
  $('#leit').innerHTML = h;
}
const mmss = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
function veredito() {
  const pb = problemas(), n = pb.length ? pb[0][0] : 'ok';
  const vt = $('#vt'); vt.textContent = { ok: 'Saudável', warn: 'Atenção', bad: 'Crítico' }[n]; vt.className = 'vt ' + n;
  $('#vr').textContent = pb.length ? pb.slice(0, 3).map(p => p[2]).join(' · ') : 'Temperaturas, ventoinhas e discos dentro do normal.';
  $('#meta').textContent = CONFIG.demo ? `Tempo simulado ${mmss(S.t)} · ${fmt(S.watts)} W` : `${fmt(S.watts)} W`;
  return pb;
}
function legenda() {
  const k = infoAtual, cap = $('#cap');
  const T = {
    entrada: ['Entrada de ar', `O ar entra pela frente a ${fmt(S.entrada, 1)} °C, passando entre os discos.`],
    saida: ['Saída de ar', `Sai por trás a ${fmt(S.saida, 1)} °C: ganhou ${fmt(S.saida - S.entrada, 1)} °C dentro do servidor.`],
    ram: ['Memória', `${fmt(S.ram)} °C. Os pentes ficam alinhados com o fluxo de ar, ao lado das CPUs.`],
    fonte: ['Fonte', `${fmt(S.fonte)} °C entregando ${fmt(S.watts)} W. Fica no caminho do ar de saída, por isso recebe ar já aquecido.`],
    rede: ['Placa de rede', `${fmt(S.rede)} °C, no fundo do gabinete.`],
    placa: ['Placa-mãe', 'Liga CPUs, memória, discos e placa de rede.'],
    chassi: ['Gabinete 2U', 'Visto sem a tampa. O ar corre da frente para trás, empurrado pela parede de ventoinhas.']
  };
  [0, 1].forEach(i => { T['cpu' + i] = [`CPU ${i + 1}`, `${fmt(S.cpu[i])} °C com ${fmt(S.carga[i] * 100)} % de carga. Fica atrás das ventoinhas ${i ? '3 e 4' : '1 e 2'}${S.throttle[i] ? '; está reduzindo o clock para não superaquecer' : ''}${i === 0 && S.falhas.pasta ? '; a pasta térmica seca dificulta a troca de calor com o dissipador' : ''}.`]; });
  S.rpm.forEach((v, k) => { T['fan' + k] = [`Ventoinha ${k + 1}`, v < 300 ? `Parada: o ar dessa faixa quase não circula e a CPU ${k < 2 ? 1 : 2} esquenta.` : `${fmtRpm(v)} RPM. Puxa o ar da frente e empurra sobre a CPU ${k < 2 ? 1 : 2}.`]; });
  S.disco.forEach((v, k) => { T['disco' + k] = [`Disco ${k + 1}`, `${fmt(v)} °C · SMART ${S.smart[k] === 'ok' ? 'sem alertas' : S.smart[k] === 'atencao' ? `com ${S.realoc} setores realocados: fazer backup e planejar a troca` : 'indicando falha iminente: trocar o disco'}.`]; });
  T['cabo-energia'] = ['Cabos de energia', 'Da fonte para a placa-mãe (24 pinos), para cada CPU (EPS de 8 pinos) e para o backplane dos discos.'];
  T['cabo-sas'] = ['Cabos SAS', 'Ligam o backplane dos discos à controladora (HBA). Passam por baixo, entre as ventoinhas 2 e 3.'];
  T['cabo-fan'] = ['Cabos das ventoinhas', 'Cada ventoinha liga num conector da placa-mãe, que controla a rotação conforme a temperatura.'];
  T['cabo-rede'] = ['Cabos de rede', 'Dois cabos na placa de rede: um para a rede de dados, outro para a de gerência.'];
  T['cabo-forca'] = ['Cabo de força', 'Entra na fonte pela parte de trás do servidor.'];
  T.backplane = ['Backplane', 'Placa atrás dos discos: distribui energia e liga cada disco aos cabos SAS.'];
  T.hba = ['Controladora (HBA)', `Recebe os cabos SAS e entrega os discos ao sistema. ${fmt(S.rede)} °C.`];
  if (TOUR.ativo && !k) {
    const p = PARADAS[TOUR.i];
    cap.innerHTML = ''; const b = document.createElement('b'); b.textContent = `${TOUR.i + 1}/${PARADAS.length} · ${p.titulo}`;
    cap.append(b, ' · ' + p.texto()); return;
  }
  const i = k && T[k];
  cap.innerHTML = '';
  const b = document.createElement('b'); b.textContent = i ? i[0] : 'Como ler';
  cap.append(b, ' · ' + (i ? i[1] : 'o ar entra frio pela frente, passa pelos discos, ventoinhas, CPUs e memória e sai quente por trás. A cor de cada peça e de cada partícula mostra a temperatura.'));
}

/* ---------- eventos ---------- */
const recupera = id => {
  const n = +id.replace(/\D/g, '') + 1;
  if (id.startsWith('fan')) return `Ventoinha ${n} voltou ao normal`;
  if (id.startsWith('thr')) return `CPU ${n} voltou ao clock normal`;
  if (id.startsWith('cpu')) return `CPU ${n} voltou à temperatura normal`;
  if (id.startsWith('smart')) return `Disco ${n}: SMART sem alertas`;
  if (id.startsWith('dsk')) return `Disco ${n} voltou à temperatura normal`;
  return { ram: 'Memória voltou à temperatura normal', fonte: 'Fonte voltou à temperatura normal', rede: 'Placa de rede voltou à temperatura normal', dt: 'Diferença entre entrada e saída de ar normalizou' }[id] || 'Normalizou';
};
const prev = new Map(), ultimoLog = new Map(), eventos = [];
function evento(n, txt) {
  eventos.unshift({ n, txt, h: new Date().toLocaleTimeString('pt-BR'), t: S.t });
  eventos.length = Math.min(eventos.length, 14);
  $('#eventos').innerHTML = eventos.map(e => `<li class="${e.n}"><time>${esc(e.h)}${CONFIG.demo ? `<small>${mmss(e.t)}</small>` : ''}</time><span>${esc(e.txt)}</span></li>`).join('');
}
function confereEventos(pb) {
  const agora = new Map(pb.map(p => [p[1], p]));
  for (const [id, p] of agora) {
    const antes = prev.get(id);
    if ((!antes || antes[0] !== p[0]) && S.t - (ultimoLog.get(id) ?? -99) >= 4) { evento(p[0], p[2]); ultimoLog.set(id, S.t); prev.set(id, p); }
  }
  for (const [id, p] of prev) if (!agora.has(id) && S.t - (ultimoLog.get(id) ?? -99) >= 4) { evento('ok', recupera(id)); prev.delete(id); ultimoLog.set(id, S.t); }
}

/* ---------- gráfico ---------- */
const hist = { t: [], c0: [], c1: [], out: [] };
const fig = $('#graf'), gsvg = fig.querySelector('svg'), tip = fig.querySelector('.tip');
function grafico() {
  const W2 = gsvg.clientWidth, H2 = gsvg.clientHeight; if (!W2 || !H2 || hist.t.length < 2) return;
  const m = { l: 40, r: 10, t: 10, b: 22 }, iw = W2 - m.l - m.r, ih = H2 - m.t - m.b;
  const ser = [['c0', 'var(--g1)', 'CPU 1'], ['c1', 'var(--g2)', 'CPU 2'], ['out', 'var(--g3)', 'Saída de ar']];
  let lo = Math.min(20, ...hist.out), hi = Math.max(60, ...hist.c0, ...hist.c1) + 5;
  const t0 = hist.t[0], t1 = hist.t[hist.t.length - 1];
  const X = t => m.l + (t - t0) / ((t1 - t0) || 1) * iw, Y = v => m.t + (1 - (v - lo) / (hi - lo)) * ih;
  let o = '';
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); o += `<line x1="${m.l}" x2="${W2 - m.r}" y1="${y}" y2="${y}" class="gl"/><text x="${m.l - 6}" y="${y + 4}" text-anchor="end">${fmt(v)}°</text>`; }
  const lim = SIM.FX.cpu[0];
  if (lim > lo && lim < hi) o += `<line x1="${m.l}" x2="${W2 - m.r}" y1="${Y(lim)}" y2="${Y(lim)}" class="glim"/><text x="${m.l + 6}" y="${Y(lim) - 5}" class="tlim">limite de atenção da CPU</text>`;
  const nx = W2 < 380 ? 3 : 5;
  for (let k = 0; k < nx; k++) { const t = t0 + (t1 - t0) * k / (nx - 1); o += `<text x="${X(t)}" y="${H2 - 4}" text-anchor="${k === 0 ? 'start' : k === nx - 1 ? 'end' : 'middle'}">${CONFIG.demo ? mmss(Math.round(t)) : new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</text>`; }
  for (const [k, cor] of ser) o += `<path d="${hist[k].map((v, i) => (i ? 'L' : 'M') + X(hist.t[i]).toFixed(1) + ',' + Y(v).toFixed(1)).join('')}" fill="none" stroke="${cor}" stroke-width="2.2" stroke-linejoin="round"/>`;
  o += `<line id="gx" y1="${m.t}" y2="${H2 - m.b}" class="gx" visibility="hidden"/>`;
  gsvg.innerHTML = o;
  gsvg.onpointermove = e => {
    const r = gsvg.getBoundingClientRect(), t = t0 + (e.clientX - r.left - m.l) / iw * (t1 - t0);
    let i = 0, best = Infinity; hist.t.forEach((v, k) => { const d = Math.abs(v - t); if (d < best) { best = d; i = k; } });
    const x = X(hist.t[i]), gx = gsvg.querySelector('#gx'); gx.setAttribute('x1', x); gx.setAttribute('x2', x); gx.setAttribute('visibility', 'visible');
    tip.style.display = 'block'; tip.textContent = ser.map(([k, , n]) => `${n} ${fmt(hist[k][i])}°`).join(' · ');
  };
  gsvg.onpointerleave = () => { tip.style.display = 'none'; const gx = gsvg.querySelector('#gx'); if (gx) gx.setAttribute('visibility', 'hidden'); };
}
new ResizeObserver(grafico).observe(gsvg);
let larguraCena = 0;
new ResizeObserver(() => { const w = svg.clientWidth; if ((w < 600) !== (larguraCena < 600) || !larguraCena) agenda(); larguraCena = w; }).observe(svg);

/* ---------- ciclo de atualização ---------- */
function atualiza() {
  cores(); valoresRotulos(); leituras(); legenda();
  const pb = veredito(); confereEventos(pb);
  hist.t.push(CONFIG.demo ? S.t : Date.now()); hist.c0.push(S.cpu[0]); hist.c1.push(S.cpu[1]); hist.out.push(S.saida);
  if (hist.t.length > 240) for (const k in hist) hist[k].shift();
  grafico();
}
async function carregaReal() {
  try {
    const r = await fetch(CONFIG.api, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    S.entrada = +d.entrada; S.saida = +d.saida;
    S.cpu = d.cpus.map(c => +c.temp); S.carga = d.cpus.map(c => (+c.carga || 0) / 100); S.throttle = d.cpus.map(c => !!c.throttling);
    S.rpm = d.ventoinhas.map(Number); S.disco = d.discos.map(x => +x.temp); S.smart = d.discos.map(x => x.smart || 'ok');
    S.ram = +d.memoria; S.fonte = +d.fonte.temp; S.watts = +d.fonte.watts; S.rede = +d.rede;
    atualiza();
  } catch (e) { $('#meta').textContent = 'Sem dados da API: ' + e.message; }
}

/* ---------- controles ---------- */
let arr = null;
svg.addEventListener('pointerdown', e => { arr = { x: e.clientX, y: e.clientY, yaw: M3.V.yaw, pitch: M3.V.pitch, mov: false, id: e.pointerId }; });
svg.addEventListener('pointermove', e => {
  if (!arr) return;
  const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
  if (!arr.mov && Math.hypot(dx, dy) > 5) { arr.mov = true; paraTour(false); TR = null; svg.setPointerCapture(arr.id); svg.classList.add('arrasta'); document.querySelectorAll('#vista button').forEach(b => b.setAttribute('aria-pressed', false)); }
  if (arr.mov) { M3.V.yaw = arr.yaw - dx * .35; M3.V.pitch = Math.max(5, Math.min(85, arr.pitch + dy * .25)); agenda(); }
});
const solta = () => { arr = null; svg.classList.remove('arrasta'); };
svg.addEventListener('pointerup', solta); svg.addEventListener('pointercancel', solta);
svg.addEventListener('pointerover', e => { if (arr) return; const i = e.target.closest('[data-info]'); const k = i ? i.dataset.info : null; if (k !== infoAtual) { infoAtual = k; legenda(); } });
svg.addEventListener('pointerleave', () => { if (infoAtual) { infoAtual = null; legenda(); } });
let animV = 0;
$('#vista').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  if (TOUR.ativo) paraTour(false);
  if (CAM.zoom !== 1 || CAM.w > 0) { const [y1, p1] = VISTAS[b.dataset.v]; document.querySelectorAll('#vista button').forEach(x => x.setAttribute('aria-pressed', x === b)); voa({ yaw: y1, pitch: p1, zoom: 1, foco: null }, 650); return; }
  document.querySelectorAll('#vista button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const [y1, p1] = VISTAS[b.dataset.v], y0 = M3.V.yaw, p0 = M3.V.pitch, t0 = performance.now(), dur = reduz ? 1 : 650;
  const dy = ((y1 - y0) % 360 + 540) % 360 - 180;
  cancelAnimationFrame(animV);
  const passo = t => { const k = Math.min(1, (t - t0) / dur), e2 = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; M3.V.yaw = y0 + dy * e2; M3.V.pitch = p0 + (p1 - p0) * e2; cena(); if (k < 1) animV = requestAnimationFrame(passo); };
  animV = requestAnimationFrame(passo);
});
$('#explode').addEventListener('click', () => {
  paraTour();
  Et = Et ? 0 : 1; $('#explode').setAttribute('aria-pressed', !!Et); $('#explode').textContent = Et ? 'Montar peças' : 'Explodir peças';
  if (reduz) { E = Et; cena(); }
});
$('#pausa').addEventListener('click', () => { st.rodando = !st.rodando; $('#pausa').textContent = st.rodando ? 'Pausar' : 'Continuar'; $('#pausa').setAttribute('aria-pressed', !st.rodando); });
$('#pausa').textContent = st.rodando ? 'Pausar' : 'Continuar';
const NOMES_F = { fan2: 'ventoinha 2 travada', pasta: 'pasta térmica seca na CPU 1', disco: 'disco 3 degradando', filtro: 'entrada de ar obstruída', carga: 'carga máxima (stress test)' };
$('#falhas').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]'); if (!b) return;
  const f = b.dataset.f; S.falhas[f] = !S.falhas[f];
  if (f === 'disco' && !S.falhas.disco) S.realoc = 0;
  b.setAttribute('aria-pressed', S.falhas[f]);
  evento('info', `${S.falhas[f] ? 'Simulação iniciada' : 'Simulação encerrada'}: ${NOMES_F[f]}`);
});
$('#restaura').addEventListener('click', () => {
  SIM.restaura(); document.querySelectorAll('#falhas button').forEach(b => b.setAttribute('aria-pressed', false));
  evento('info', 'Simulação: tudo restaurado');
});

$('#btn-tour').addEventListener('click', () => TOUR.ativo ? paraTour() : iniciaTour());
$('#tprev').addEventListener('click', () => vaiPara(TOUR.i - 1));
$('#tnext').addEventListener('click', () => vaiPara(TOUR.i + 1));
$('#cabos').addEventListener('click', () => { st0.cabos = !st0.cabos; $('#cabos').setAttribute('aria-pressed', st0.cabos); agenda(); });

/* ---------- início ---------- */
if (!CONFIG.demo) { $('#card-falhas').hidden = true; $('#modo').textContent = 'Dados ao vivo'; }
cena(); parts.forEach(q => { nasce(q, true); desenhaParticula(q); });
evento('ok', CONFIG.demo ? 'Servidor ligado · simulação iniciada' : 'Conectado à API');
if (CONFIG.demo) { for (let i = 0; i < 30; i++) { SIM.passo(); hist.t.push(S.t); hist.c0.push(S.cpu[0]); hist.c1.push(S.cpu[1]); hist.out.push(S.saida); } atualiza(); setInterval(() => { SIM.passo(); atualiza(); }, CONFIG.intervaloDemo); }
else { carregaReal(); setInterval(carregaReal, CONFIG.intervaloReal); }
requestAnimationFrame(quadro);
if (location.hash === '#tour') iniciaTour();   // abre direto no tour (bom para telão ou gravação)
}
