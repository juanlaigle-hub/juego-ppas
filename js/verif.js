// Resumen de partida para entregar al docente, con un código de verificación.
// El código dificulta editar el resumen a mano, pero no es infalible: todo corre en el navegador.

const SALT = 'PPAS-UNRN-VillaRegina';

function fnv1a(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function sign(json) {
  const a = fnv1a(SALT + json, 2166136261).toString(16).padStart(8, '0');
  const b = fnv1a(json + SALT, 0x9747b28c).toString(16).padStart(8, '0');
  return `${a.slice(0, 4)}-${b.slice(0, 4)}`.toUpperCase();
}

const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

// log por paso: 1 = acertó al primer intento, 2 = al segundo, 0 = no acertó
export function buildRecord(state, stations, max) {
  const r = {};
  for (const st of stations) {
    const res = state.results[st.id];
    if (res) r[st.id] = [res.pts, res.log || []];
  }
  const total = Object.values(r).reduce((a, x) => a + x[0], 0);
  const maxTotal = Object.values(max).reduce((a, b) => a + b, 0);
  return { v: 1, n: state.name || 'Estudiante', d: new Date().toISOString(), t: total, m: maxTotal, r };
}

export function summaryText(rec, stations, max) {
  const json = JSON.stringify(rec);
  const code = sign(json);
  const lines = [
    'PPAS · Juego de la Planta Piloto · Resultado',
    `Nombre: ${rec.n}`,
    `Fecha: ${new Date(rec.d).toLocaleString('es-AR')}`,
    `Puntaje: ${rec.t} de ${rec.m} (${Math.round((rec.t / rec.m) * 100)} %)`,
    `Tareas completas: ${Object.keys(rec.r).length} de ${stations.length}`,
    '',
    'Tarea · puntos · pasos (✓ = primer intento, ½ = segundo, ✗ = no acertó)',
  ];
  for (const st of stations) {
    const x = rec.r[st.id];
    if (!x) { lines.push(`- ${st.name}: sin hacer`); continue; }
    const marks = x[1].map((k) => (k === 1 ? '✓' : k === 2 ? '½' : '✗')).join(' ');
    lines.push(`- ${st.name}: ${x[0]}/${max[st.id]}  ${marks}`);
  }
  lines.push('', `Código de verificación: ${code}`, `Datos: ${b64e(json)}`);
  return { text: lines.join('\n'), code };
}

// Devuelve { ok, rec, code } a partir del texto pegado por el docente
export function verify(text) {
  const dm = text.match(/Datos:\s*([A-Za-z0-9+/=]+)/);
  const cm = text.match(/Código de verificación:\s*([0-9A-F]{4}-[0-9A-F]{4})/i);
  if (!dm || !cm) return { ok: false, error: 'No encontré las líneas "Código de verificación" y "Datos". Pegá el resultado completo.' };
  let json;
  let rec;
  try {
    json = b64d(dm[1]);
    rec = JSON.parse(json);
  } catch {
    return { ok: false, error: 'La línea "Datos" está dañada o incompleta.' };
  }
  const code = sign(json);
  return { ok: code === cm[1].toUpperCase(), rec, code, given: cm[1].toUpperCase() };
}
