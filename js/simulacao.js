/* Raio-X de um servidor — modelo térmico simplificado (modo demo).
   Cada passo equivale a 1 segundo simulado. As fórmulas são aproximadas, feitas para
   reagir de forma plausível às falhas, não para prever temperaturas reais. */
const SIM = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r = () => Math.random() - .5;
  const s = {
    t: 0, entrada: 23, saida: 31, carga: [.33, .3], throttle: [false, false],
    rpm: [5200, 5200, 5200, 5200], cpu: [54, 52], disco: [33, 34, 33, 34], smart: ['ok', 'ok', 'ok', 'ok'], realoc: 0,
    ram: 46, fonte: 40, watts: 240, rede: 44,
    falhas: { fan2: false, pasta: false, disco: false, filtro: false, carga: false }
  };
  // faixas de alerta: abaixo do 1º = ok, abaixo do 2º = atenção, acima = crítico
  const FX = { cpu: [70, 88], disco: [45, 55], ram: [70, 85], fonte: [60, 75], rede: [65, 80], dt: [15, 22] };
  const nivel = (v, [a, b]) => v < a ? 'ok' : v < b ? 'warn' : 'bad';
  const pior = (...n) => n.includes('bad') ? 'bad' : n.includes('warn') ? 'warn' : 'ok';
  // fluxo de ar de cada ventoinha (0 a ~1,15), reduzido se a entrada estiver obstruída
  const fluxo = k => Math.min(s.rpm[k] / 6000, 1.15) * (s.falhas.filtro ? .55 : 1);

  function passo() {
    s.t += 1;
    s.entrada += (23 - s.entrada) * .05 + r() * .06;
    for (const i of [0, 1]) {
      let alvo = s.falhas.carga ? .98 : .33 + .12 * Math.sin(s.t / 40 + i * 2);
      if (s.throttle[i]) alvo = Math.min(alvo, .55);
      s.carga[i] = clamp(s.carga[i] + (alvo - s.carga[i]) * .2 + r() * .03, .05, 1);
    }
    // curva das ventoinhas: aceleram conforme a CPU mais quente
    const alvoRpm = clamp(3200 + (Math.max(...s.cpu) - 45) * 140, 3000, 9500);
    s.rpm = s.rpm.map((v, k) => {
      if (k === 1 && s.falhas.fan2) return v < 40 ? 0 : v * .55;
      return v + (alvoRpm + r() * 160 - v) * .25;
    });
    const F = [0, 1, 2, 3].map(fluxo);
    const fl = [(F[0] + F[1]) / 2 + .05, (F[2] + F[3]) / 2 + .05];   // CPU 1 fica atrás das ventoinhas 1-2; CPU 2, das 3-4
    for (const i of [0, 1]) {
      const W = 35 + 115 * s.carga[i];
      const R = 1 / (2.2 * fl[i] + .33) + (i === 0 && s.falhas.pasta ? .3 : 0);
      s.cpu[i] += (s.entrada + W * R - s.cpu[i]) * .18 + r() * .2;
      if (s.cpu[i] >= 95) s.throttle[i] = true; else if (s.cpu[i] < 84) s.throttle[i] = false;
    }
    s.disco = s.disco.map((v, k) => v + (s.entrada + 6 + 3 / (F[k] + .25) + (k === 2 && s.falhas.disco ? 17 : 0) - v) * .08 + r() * .1);
    if (s.falhas.disco && Math.random() < .35) s.realoc += 1 + Math.floor(Math.random() * 6);
    s.smart = s.smart.map((_, k) => k === 2 && s.realoc > 0 ? (s.realoc > 60 ? 'falha' : 'atencao') : 'ok');
    const fm = (F[0] + F[1] + F[2] + F[3]) / 4 + .03;
    const cm = (s.carga[0] + s.carga[1]) / 2;
    s.ram += (s.entrada + 12 + 14 * cm / (fm + .3) - s.ram) * .1 + r() * .1;
    s.watts = 70 + (35 + 115 * s.carga[0]) + (35 + 115 * s.carga[1]) + s.rpm.reduce((a, b) => a + b, 0) / 1000 * 1.6;
    s.fonte += (s.entrada + s.watts / 22 - s.fonte) * .08;
    s.rede += (s.entrada + 16 + 4 / (fm + .2) - s.rede) * .06;
    s.saida += (s.entrada + s.watts / (fm * 30 + 4) - s.saida) * .15;
  }
  function restaura() {
    for (const k in s.falhas) s.falhas[k] = false;
    s.realoc = 0;
  }
  function estados() {
    return {
      cpu: s.cpu.map((v, i) => pior(nivel(v, FX.cpu), s.throttle[i] ? 'bad' : 'ok')),
      fan: s.rpm.map(v => v < 300 ? 'bad' : v > 8600 ? 'warn' : 'ok'),
      disco: s.disco.map((v, k) => pior(nivel(v, FX.disco), s.smart[k] === 'falha' ? 'bad' : s.smart[k] === 'atencao' ? 'warn' : 'ok')),
      ram: nivel(s.ram, FX.ram), fonte: nivel(s.fonte, FX.fonte), rede: nivel(s.rede, FX.rede), dt: nivel(s.saida - s.entrada, FX.dt)
    };
  }
  return { s, FX, passo, restaura, estados, fluxo, nivel, pior, clamp };
})();
