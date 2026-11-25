// Prueba de punta a punta: juega una partida completa en un navegador sin pantalla
// y verifica puntaje, reintentos, pantalla final y el verificador del docente.
// Uso: servir la carpeta (python3 -m http.server 8765) y correr: node tests/partida.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL = process.env.PPAS_URL || 'http://localhost:8765/';
const fail = (m) => { console.error('FALLÓ:', m); process.exitCode = 1; };

const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 800, height: 600 } });
await ctx.addInitScript(() => { try { localStorage.setItem('ppas-calidad', '"baja"'); } catch {} });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(URL);
await p.fill('#nameInput', 'Ana Prueba');
await p.click('#startBtn');
await p.waitForTimeout(600);
await p.evaluate(() => { window.__ppas.resume(); document.getElementById('pause').classList.add('hidden'); });

let lostBinary = false;
let lostRetry = false;
const n = await p.evaluate(() => window.__ppas.STATIONS.length);
for (let si = 0; si < n; si++) {
  await p.evaluate((si) => window.__ppas.openTask(window.__ppas.STATIONS[si]), si);
  for (;;) {
    const info = await p.evaluate(() => {
      const T = window.__ppas.task(); const st = T.steps[T.i];
      return { type: st.type, ans: st.answer, nOpt: st.options?.length, i: T.i, n: T.steps.length };
    });
    // 1) una pregunta de 2 opciones respondida mal: no debe permitir reintento
    if (!lostBinary && info.type === 'choice' && info.nOpt === 2) {
      await p.evaluate(() => { const T = window.__ppas.task(); T.steps[T.i]._opts.find((o) => !o.ok).el.click(); });
      await p.click('#tCheck');
      const fb = await p.textContent('#tFeedback');
      if (!fb.startsWith('Incorrecto, 0 pts')) fail('una pregunta de 2 opciones permitió reintento: ' + fb);
      lostBinary = true;
      await p.click('#tNext');
      if (info.i === info.n - 1) break;
      continue;
    }
    // 2) una de 4 opciones mal y después bien: vale 3 de 10
    if (!lostRetry && info.type === 'choice' && info.nOpt >= 4) {
      await p.evaluate(() => { const T = window.__ppas.task(); T.steps[T.i]._opts.find((o) => !o.ok).el.click(); });
      await p.click('#tCheck');
      lostRetry = true;
    }
    if (info.type === 'choice' || info.type === 'multi') {
      await p.evaluate(() => { const T = window.__ppas.task(); T.steps[T.i]._opts.filter((o) => o.ok).forEach((o) => o.el.click()); });
    } else if (info.type === 'number') {
      await p.fill('#numIn', String(Number(info.ans.toFixed(3))).replace('.', ','));
    } else if (info.type === 'order') {
      await p.evaluate(() => { const T = window.__ppas.task(); T.order = T.steps[T.i].items.slice(); });
    }
    await p.click('#tCheck');
    const fb = await p.textContent('#tFeedback');
    if (!fb.startsWith('¡Correcto')) fail(`estación ${si} paso ${info.i}: ${fb}`);
    await p.click('#tNext');
    if (info.i === info.n - 1) break;
  }
}
await p.waitForTimeout(1500);
const res = await p.evaluate(() => {
  const s = window.__ppas.state();
  return { total: Object.values(s.results).reduce((a, r) => a + r.pts, 0), max: window.__ppas.MAX_TOTAL };
});
const esperado = res.max - 10 - 7; // -10 por la binaria perdida, -7 por el segundo intento (3 de 10)
console.log(`puntaje ${res.total} de ${res.max} (esperado ${esperado})`);
if (res.total !== esperado) fail('puntaje inesperado');
if (!(await p.isVisible('#final'))) fail('no apareció la pantalla final');
const code = await p.textContent('#fCode');
console.log(code);

// Resumen para el docente y verificador
const text = await p.evaluate(async () => {
  const v = await import('./js/verif.js');
  const t = await import('./js/tasks.js');
  const MAX = Object.fromEntries(t.STATIONS.map((s) => [s.id, s.build().reduce((a, st) => a + t.POINTS[st.type], 0)]));
  return v.summaryText(v.buildRecord(window.__ppas.state(), t.STATIONS, MAX), t.STATIONS, MAX).text;
});
const v = await ctx.newPage();
await v.goto(URL + 'verificar.html');
await v.fill('#in', text);
await v.click('#go');
if (!(await v.textContent('#out')).includes('Código válido')) fail('el verificador no aceptó un resultado legítimo');
await v.fill('#in', text.replace(/"t":\d+/, '"t":999'));
await v.fill('#in', text.replace(/Datos: (\S+)/, (m, d) => 'Datos: ' + Buffer.from(Buffer.from(d, 'base64').toString('utf8').replace(/"t":\d+/, '"t":999')).toString('base64')));
await v.click('#go');
if (!(await v.textContent('#out')).includes('fue modificado')) fail('el verificador aceptó un resultado modificado');
console.log(errs.length ? 'errores en la página:\n' + errs.join('\n') : 'sin errores en la página');
if (errs.length) process.exitCode = 1;
await b.close();
