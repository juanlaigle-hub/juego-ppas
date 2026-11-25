// Contenido didáctico de las estaciones de la Planta Piloto.
// Cada estación genera sus pasos con valores aleatorios cada vez que se abre,
// así el juego se puede repetir y los números cambian.
//
// Tipos de paso:
//   choice: opción múltiple, una correcta      -> { type, q, options:[{t, ok}], explain }
//   multi : varias correctas (checkboxes)       -> { type, q, options:[{t, ok}], explain }
//   number: respuesta numérica con tolerancia   -> { type, q, answer, tol, unit, explain }
//   order : ordenar una secuencia               -> { type, q, items:[en orden correcto], explain }

const rnd = (a, b, dec = 0) => {
  const f = 10 ** dec;
  return Math.round((a + Math.random() * (b - a)) * f) / f;
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmt = (n, dec = 2) =>
  Number(n).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: dec });

export const POINTS = { choice: 10, multi: 15, order: 15, number: 20 };

export const ALIM = 'Ing. en Alimentos';
export const BIO = 'Ing. en Biotecnología';

export const STATIONS = [
  // ───────────────────────────────── VESTUARIO ─────────────────────────────────
  {
    id: 'bpm',
    name: 'Ingreso con BPM',
    zone: 'Vestuario',
    careers: [ALIM, BIO],
    pos: [-16, 11],
    first: true,
    intro:
      'Antes de entrar a la zona de elaboración hay que cumplir las Buenas Prácticas de Manufactura (BPM). ' +
      'Sin este paso no podés operar ningún equipo de la planta.',
    build: () => [
      {
        type: 'multi',
        q: '¿Qué tenés que hacer antes de ingresar a la zona de elaboración? Marcá todas las correctas.',
        options: [
          { t: 'Colocarme la cofia cubriendo todo el pelo', ok: true },
          { t: 'Sacarme anillos, reloj, pulseras y aros', ok: true },
          { t: 'Ponerme ropa de trabajo limpia y calzado de seguridad', ok: true },
          { t: 'Lavarme y desinfectarme las manos', ok: true },
          { t: 'Entrar con el celular para sacar fotos del proceso', ok: false },
          { t: 'Terminar el mate y el sándwich en la línea', ok: false },
        ],
        explain:
          'Las BPM buscan evitar la contaminación física, química y biológica del alimento. Celular, comida y bebida quedan fuera de la zona de elaboración.',
      },
      {
        type: 'order',
        q: 'Ordená los pasos del lavado de manos.',
        items: [
          'Mojar manos y antebrazos con agua',
          'Aplicar jabón',
          'Frotar al menos 20 segundos (uñas y entre dedos)',
          'Enjuagar con abundante agua',
          'Secar con toalla de papel descartable',
          'Desinfectar con alcohol al 70 %',
        ],
        explain: 'El secado con toalla descartable evita recontaminar. El alcohol se aplica sobre manos limpias y secas.',
      },
      {
        type: 'choice',
        q: 'Hoy te levantaste con fiebre y diarrea. ¿Qué hacés?',
        options: [
          { t: 'Aviso al responsable y no manipulo alimentos', ok: true },
          { t: 'Trabajo igual, pero con doble guante', ok: false },
          { t: 'Trabajo solo en el envasado, que es más limpio', ok: false },
          { t: 'Tomo un antidiarreico y entro normalmente', ok: false },
        ],
        explain:
          'Una persona con síntomas gastrointestinales puede transmitir patógenos (Salmonella, norovirus, etc.) al alimento. Debe quedar fuera de la manipulación.',
      },
    ],
  },

  // ───────────────────────────────── RECEPCIÓN ─────────────────────────────────
  {
    id: 'recepcion',
    name: 'Control de materia prima',
    zone: 'Recepción',
    careers: [ALIM],
    pos: [14, 4.6],
    intro:
      'Llegó un camión con manzanas del Alto Valle para la sidra y los snacks, y bolsas de lentejas para el guiso. ' +
      'Antes de aceptar la mercadería hay que controlarla.',
    build: () => {
      // Plan de muestreo por atributos acordado con el proveedor: n = 32, Ac = 3, Re = 4
      const n = rnd(0, 2) === 0 ? rnd(4, 6) : rnd(0, 3);
      const def = (n / 32) * 100;
      const brix = rnd(10.2, 13.8, 1);
      const accept = n <= 3 && brix >= 11;
      return [
        {
          type: 'choice',
          q: 'El camión trae 30 bins de manzana. ¿Cómo tomás la muestra para el control?',
          options: [
            { t: 'Al azar, de distintos bins y de distintas alturas de cada bin, según el plan de muestreo', ok: true },
            { t: 'Las 5 manzanas de arriba del primer bin, que son las más fáciles de alcanzar', ok: false },
            { t: 'Las que se ven más lindas, porque representan la calidad del productor', ok: false },
            { t: 'No hace falta muestrear si el productor es conocido', ok: false },
          ],
          explain:
            'Una muestra sirve solo si es aleatoria y representa todo el lote. El tamaño de muestra y el número de aceptación salen de un plan de muestreo por atributos (por ejemplo, ISO 2859-1), no de una cantidad elegida a ojo.',
        },
        {
          type: 'number',
          q: `El plan acordado con el proveedor indica inspeccionar 32 manzanas. Encontrás ${n} con golpes o podredumbre. ¿Qué porcentaje de la muestra es defectuoso?`,
          answer: def,
          tol: 0.01,
          unit: '%',
          explain: `${n} / 32 × 100 = ${fmt(def)} %.`,
        },
        {
          type: 'choice',
          q: `El plan acepta el lote con 3 defectuosas o menos (y lo rechaza con 4 o más). Además se pide ≥ 11 °Brix y medís ${fmt(brix, 1)} °Brix. Encontraste ${n} defectuosas. ¿Qué hacés con el lote?`,
          options: [
            { t: 'Lo acepto', ok: accept },
            { t: 'Lo rechazo', ok: !accept },
          ],
          explain: accept
            ? `Cumple: ${n} defectuosas ≤ 3 y ${fmt(brix, 1)} °Brix ≥ 11.`
            : `No cumple: ${n > 3 ? `${n} defectuosas ≥ 4 (número de rechazo)` : ''}${n > 3 && brix < 11 ? ' y ' : ''}${brix < 11 ? `${fmt(brix, 1)} °Brix < 11` : ''}. La decisión se toma con el número de aceptación del plan, no con el porcentaje.`,
        },
        {
          type: 'choice',
          q: 'Al abrir una bolsa de lentejas encontrás gorgojos vivos. ¿Qué corresponde?',
          options: [
            { t: 'Segregar el lote, registrar la no conformidad y avisar al proveedor', ok: true },
            { t: 'Tamizar las lentejas y usarlas igual', ok: false },
            { t: 'Mezclarlas con un lote bueno para diluir el problema', ok: false },
            { t: 'Guardarlas en la cámara para usarlas después', ok: false },
          ],
          explain: 'Una infestación es un peligro y un defecto de calidad: el lote se identifica, se separa y se documenta.',
        },
        {
          type: 'choice',
          q: '¿Qué sistema permite saber de qué lote de materia prima salió cada paquete de guiso?',
          options: [
            { t: 'Trazabilidad', ok: true },
            { t: 'Método FIFO', ok: false },
            { t: 'Análisis sensorial', ok: false },
            { t: 'Calibración de balanzas', ok: false },
          ],
          explain: 'La trazabilidad vincula lotes de materias primas, proceso y producto terminado. Es clave para un retiro del mercado.',
        },
      ];
    },
  },

  // ─────────────────────────────── LABORATORIO FQ ───────────────────────────────
  {
    id: 'lab-fq',
    name: 'Acidez y pH de la sidra',
    zone: 'Laboratorio',
    careers: [ALIM],
    pos: [-17, -11.6],
    intro:
      'Llegó una muestra de sidra de la planta. En el laboratorio de análisis fisicoquímicos tenés que medir pH y acidez titulable.',
    build: () => {
      const v = rnd(4.8, 8.2, 1);
      const ac = v * 0.1 * 67 / 10;
      return [
        {
          type: 'choice',
          q: 'Antes de medir el pH, ¿con qué calibrás el pHmetro?',
          options: [
            { t: 'Con soluciones buffer de pH 4 y 7', ok: true },
            { t: 'Con agua destilada solamente', ok: false },
            { t: 'Con la misma sidra de la muestra', ok: false },
            { t: 'Con NaOH 0,1 N', ok: false },
          ],
          explain: 'Se calibra con al menos dos buffers que encierren el pH esperado (la sidra anda entre 3,3 y 4).',
        },
        {
          type: 'number',
          q: `Titulás 10 mL de sidra con NaOH 0,1 N hasta pH 8,2 y gastás ${fmt(v, 1)} mL. ¿Cuál es la acidez titulable en g/L de ácido málico? (peso equivalente del ácido málico: 67 g/eq)`,
          answer: ac,
          tol: 0.03,
          unit: 'g/L',
          explain: `Acidez = V × N × 67 / Vmuestra = ${fmt(v, 1)} × 0,1 × 67 / 10 = ${fmt(ac)} g/L.`,
        },
        {
          type: 'choice',
          q: 'La sidra tiene pH 3,6. Respecto de Clostridium botulinum, es un alimento:',
          options: [
            { t: 'Ácido: con pH < 4,6 no permite su desarrollo', ok: true },
            { t: 'De baja acidez: hay que esterilizarlo a 121 °C', ok: false },
            { t: 'Neutro: no influye en la seguridad', ok: false },
            { t: 'Alcalino: favorece el crecimiento de esporas', ok: false },
          ],
          explain: 'pH 4,6 es el límite clásico: por debajo, C. botulinum no germina ni produce toxina.',
        },
      ];
    },
  },

  // ───────────────────────────── LABORATORIO MICRO ─────────────────────────────
  {
    id: 'lab-micro',
    name: 'Recuento microbiológico',
    zone: 'Laboratorio',
    careers: [BIO, ALIM],
    pos: [-12.6, -11.6],
    intro:
      'Hay que controlar las levaduras del mosto en fermentación. Trabajás en la cabina de flujo laminar con siembra en placa.',
    build: () => {
      const c = rnd(40, 260);
      const res = c / 100; // c / (0,1 mL × 10^-3) = c × 10^4 UFC/mL -> en millones
      return [
        {
          type: 'choice',
          q: '¿Por qué sembrás dentro de la cabina de flujo laminar?',
          options: [
            { t: 'Para trabajar en condiciones asépticas y no contaminar las placas', ok: true },
            { t: 'Para que las levaduras crezcan más rápido', ok: false },
            { t: 'Para esterilizar la muestra', ok: false },
            { t: 'Para que no se evapore el agar', ok: false },
          ],
          explain: 'El flujo de aire filtrado (HEPA) mantiene un área estéril de trabajo.',
        },
        {
          type: 'choice',
          q: '¿Qué medio de cultivo usás para recuento de hongos y levaduras?',
          options: [
            { t: 'Agar YGC (extracto de levadura, glucosa y cloranfenicol)', ok: true },
            { t: 'Agar VRBA (bilis rojo violeta) para coliformes', ok: false },
            { t: 'Agar PCA para aerobios mesófilos totales', ok: false },
            { t: 'Agar Baird-Parker para estafilococos', ok: false },
          ],
          explain: 'El cloranfenicol inhibe las bacterias y deja crecer hongos y levaduras.',
        },
        {
          type: 'number',
          q: `Sembraste 0,1 mL de la dilución 10⁻³ y contaste ${c} colonias. ¿Cuántas UFC/mL hay en el mosto? Respondé en millones (× 10⁶ UFC/mL).`,
          answer: res,
          tol: 0.02,
          unit: '× 10⁶ UFC/mL',
          explain: `UFC/mL = ${c} / (0,1 mL × 10⁻³) = ${fmt(c * 1e4, 0)} UFC/mL = ${fmt(res)} × 10⁶.`,
        },
        {
          type: 'choice',
          q: '¿Qué rango de colonias por placa se considera contable?',
          options: [
            { t: 'Entre 30 y 300 colonias (15–150 para hongos y levaduras)', ok: true },
            { t: 'Entre 1 y 10 colonias', ok: false },
            { t: 'Más de 1000 colonias', ok: false },
            { t: 'Cualquier cantidad sirve', ok: false },
          ],
          explain: 'Con pocas colonias el error estadístico es grande; con muchas, se superponen y se subestima el recuento.',
        },
      ];
    },
  },

  // ───────────────────────────────── SIDRA ─────────────────────────────────
  {
    id: 'sidra',
    name: 'Fermentación de la sidra',
    zone: 'Planta de sidra',
    careers: [BIO, ALIM],
    pos: [-3, -9.3],
    intro:
      'En los fermentadores de acero inoxidable el mosto de manzana se transforma en sidra. Te toca inocular y seguir la fermentación.',
    build: () => {
      const og = rnd(1.046, 1.062, 3);
      const fg = rnd(0.998, 1.004, 3);
      const abv = (og - fg) * 131.25;
      return [
        {
          type: 'choice',
          q: '¿Qué microorganismo inoculás para la fermentación alcohólica del mosto?',
          options: [
            { t: 'Saccharomyces cerevisiae (levadura seleccionada)', ok: true },
            { t: 'Acetobacter aceti', ok: false },
            { t: 'Lactobacillus plantarum', ok: false },
            { t: 'Aspergillus niger', ok: false },
          ],
          explain: 'Saccharomyces convierte los azúcares en etanol y CO₂ en anaerobiosis.',
        },
        {
          type: 'number',
          q: 'C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂. ¿Cuál es el rendimiento teórico de etanol, en gramos de etanol por gramo de glucosa? (M glucosa = 180,16 g/mol; M etanol = 46,07 g/mol)',
          answer: (2 * 46.07) / 180.16,
          tol: 0.02,
          unit: 'g/g',
          explain: 'Y = 2 × 46,07 / 180,16 = 0,511 g/g (rendimiento de Gay-Lussac). En la práctica se obtiene ~90 % de ese valor.',
        },
        {
          type: 'number',
          q: `La densidad inicial del mosto fue ${fmt(og, 3)} y al final de la fermentación es ${fmt(fg, 3)}. Estimá el % de alcohol (v/v) con ABV ≈ (DI − DF) × 131,25.`,
          answer: abv,
          tol: 0.04,
          unit: '% v/v',
          explain: `ABV ≈ (${fmt(og, 3)} − ${fmt(fg, 3)}) × 131,25 = ${fmt(abv)} % v/v.`,
        },
        {
          type: 'choice',
          q: '¿Qué temperatura conviene para una fermentación lenta y aromática de la sidra?',
          options: [
            { t: 'Entre 12 y 18 °C', ok: true },
            { t: 'Entre 35 y 40 °C', ok: false },
            { t: 'Alrededor de 60 °C', ok: false },
            { t: 'Entre 0 y 2 °C', ok: false },
          ],
          explain: 'A baja temperatura la fermentación es más lenta y se conservan mejor los aromas frutados.',
        },
        {
          type: 'choice',
          q: 'Un tanque quedó mal cerrado y con aire. Aparecen bacterias acéticas. ¿Qué le pasa a la sidra?',
          options: [
            { t: 'El etanol se oxida a ácido acético: se avinagra', ok: true },
            { t: 'Aumenta el grado alcohólico', ok: false },
            { t: 'Se vuelve más dulce', ok: false },
            { t: 'No pasa nada, son inofensivas', ok: false },
          ],
          explain: 'Acetobacter es aerobia: con oxígeno oxida el etanol a ácido acético. Por eso los tanques se mantienen llenos y cerrados.',
        },
      ];
    },
  },

  // ───────────────────────────────── CIP ─────────────────────────────────
  {
    id: 'cip',
    name: 'Limpieza CIP de tanques',
    zone: 'Planta de sidra',
    careers: [ALIM, BIO],
    pos: [3.2, -8.6],
    intro:
      'Terminó una tanda de sidra y hay que limpiar el fermentador sin desarmarlo: limpieza en el lugar (CIP, Clean In Place).',
    build: () => {
      const vol = pick([100, 150, 200, 250, 300, 400]);
      const c = pick([1, 1.5, 2]);
      const kg = (vol * c * 10) / 1000;
      return [
        {
          type: 'order',
          q: 'Ordená la secuencia de limpieza CIP.',
          items: [
            'Pre-enjuague con agua',
            'Lavado alcalino (soda cáustica caliente)',
            'Enjuague intermedio',
            'Lavado ácido (ácido nítrico o fosfórico)',
            'Enjuague final',
            'Sanitización (ácido peracético)',
          ],
          explain: 'Primero se saca la suciedad gruesa, después la orgánica (alcalino), luego las incrustaciones minerales (ácido) y al final se sanitiza.',
        },
        {
          type: 'number',
          q: `Tenés que preparar ${vol} L de solución de NaOH al ${fmt(c, 1)} % p/v. ¿Cuántos kg de NaOH pesás?`,
          answer: kg,
          tol: 0.01,
          unit: 'kg',
          explain: `${fmt(c, 1)} % p/v = ${fmt(c * 10, 0)} g/L → ${vol} L × ${fmt(c * 10, 0)} g/L = ${fmt(kg * 1000, 0)} g = ${fmt(kg)} kg.`,
        },
        {
          type: 'choice',
          q: '¿Para qué sirve el lavado ácido?',
          options: [
            { t: 'Para remover incrustaciones minerales (sarro, tartratos)', ok: true },
            { t: 'Para remover grasas y proteínas', ok: false },
            { t: 'Para darle sabor a la próxima tanda', ok: false },
            { t: 'Para esterilizar el tanque', ok: false },
          ],
          explain: 'El alcalino saca materia orgánica; el ácido, depósitos minerales. Ninguno de los dos esteriliza.',
        },
      ];
    },
  },

  // ──────────────────────────── LÍNEA DE SECOS: MEZCLA ────────────────────────────
  {
    id: 'mezcla',
    name: 'Formulación del guiso de lentejas',
    zone: 'Línea de secos',
    careers: [ALIM],
    pos: [10, -8.6],
    intro:
      'Las mezcladoras de la línea de secos preparan el guiso de lentejas deshidratado para comedores. ' +
      'Fórmula didáctica: lentejas 45 %, arroz 25 %, proteína de soja texturizada 15 %, vegetales deshidratados 10 %, sal y especias 5 %.',
    build: () => {
      const batch = pick([150, 200, 240, 300, 360, 420]);
      const kgLent = batch * 0.45;
      const rac = Math.floor((batch * 1000) / 60);
      const paq = Math.floor((batch * 1000) / 500);
      return [
        {
          type: 'number',
          q: `Hoy se prepara un batch de ${batch} kg. ¿Cuántos kg de lentejas cargás en la mezcladora?`,
          answer: kgLent,
          tol: 0.01,
          unit: 'kg',
          explain: `${batch} kg × 0,45 = ${fmt(kgLent)} kg de lentejas.`,
        },
        {
          type: 'number',
          q: `Cada ración seca es de 60 g. ¿Cuántas raciones completas salen del batch de ${batch} kg?`,
          answer: rac,
          tol: 0.005,
          unit: 'raciones',
          explain: `${batch} kg = ${fmt(batch * 1000, 0)} g → ${fmt(batch * 1000, 0)} / 60 = ${fmt(rac, 0)} raciones.`,
        },
        {
          type: 'number',
          q: `El guiso se envasa en paquetes de 500 g (8 raciones). ¿Cuántos paquetes completos llena el batch de ${batch} kg?`,
          answer: paq,
          tol: 0.001,
          unit: 'paquetes',
          explain: `${fmt(batch * 1000, 0)} g / 500 g = ${fmt(paq, 0)} paquetes. Cada uno lleva 8 × 60 = 480 g de raciones más un excedente que cubre la tolerancia de llenado.`,
        },
        {
          type: 'choice',
          q: 'Hay que agregar una premezcla de vitaminas y minerales que es el 0,2 % del batch. ¿Cómo la incorporás?',
          options: [
            { t: 'La premezclo primero con una porción de otro ingrediente y después la agrego', ok: true },
            { t: 'La tiro toda junta al final, sin mezclar más', ok: false },
            { t: 'La disuelvo en agua y la rocío', ok: false },
            { t: 'La agrego directo al envase de cada ración', ok: false },
          ],
          explain: 'Los microingredientes se diluyen por etapas para asegurar una distribución homogénea en todo el batch.',
        },
        {
          type: 'choice',
          q: '¿Cómo se verifica que la mezcla quedó homogénea?',
          options: [
            { t: 'Tomando muestras de distintos puntos y analizando un trazador (p. ej. sal o hierro)', ok: true },
            { t: 'Mirando el color desde arriba de la mezcladora', ok: false },
            { t: 'Mezclando siempre el doble de tiempo', ok: false },
            { t: 'Pesando el batch completo', ok: false },
          ],
          explain: 'El coeficiente de variación del trazador entre muestras indica la calidad de la mezcla (típicamente CV < 5–10 %).',
        },
      ];
    },
  },

  // ──────────────────────── LÍNEA DE SECOS: TRANSPORTE ────────────────────────
  {
    id: 'transporte',
    name: 'Tornillo, pulmón y dosificación de aceite',
    zone: 'Línea de secos',
    careers: [ALIM],
    pos: [15.6, -9.2],
    intro:
      'De la mezcladora, el producto sube por el tornillo elevador al pulmón, que alimenta a la envasadora. ' +
      'Los tanques dosificadores presurizados agregan el aceite de la receta.',
    build: () => {
      const batch = pick([200, 250, 300, 360, 400]);
      const q = pick([600, 750, 800, 900, 1000, 1200]);
      const min = (batch / q) * 60;
      const pct = pick([2, 2.5, 3, 4]);
      const lt = (batch * pct) / 100 / 0.92;
      return [
        {
          type: 'number',
          q: `El tornillo elevador transporta ${q} kg/h. ¿Cuántos minutos tarda en llevar un batch de ${batch} kg al pulmón?`,
          answer: min,
          tol: 0.02,
          unit: 'min',
          explain: `${batch} / ${q} h × 60 = ${fmt(min, 1)} min.`,
        },
        {
          type: 'choice',
          q: '¿Para qué sirve el pulmón (tolva intermedia) entre la mezcladora y la envasadora?',
          options: [
            { t: 'Acumula producto y desacopla el ritmo de la mezcladora del de la envasadora', ok: true },
            { t: 'Seca el producto', ok: false },
            { t: 'Esteriliza la mezcla', ok: false },
            { t: 'Separa los granos por tamaño', ok: false },
          ],
          explain: 'La mezcladora trabaja por batch y la envasadora en continuo: el pulmón amortigua esa diferencia.',
        },
        {
          type: 'number',
          q: `La receta lleva ${fmt(pct, 1)} % de aceite sobre el batch de ${batch} kg. Con densidad 0,92 kg/L, ¿cuántos litros dosificás?`,
          answer: lt,
          tol: 0.02,
          unit: 'L',
          explain: `${batch} × ${fmt(pct / 100, 3)} = ${fmt((batch * pct) / 100)} kg → / 0,92 = ${fmt(lt)} L.`,
        },
      ];
    },
  },

  // ───────────────────────────── ENVASADORA ─────────────────────────────
  {
    id: 'envasado',
    name: 'Envasado y rotulado',
    zone: 'Línea de secos',
    careers: [ALIM],
    pos: [14.4, -4.6],
    intro:
      'La envasadora forma, llena y sella los paquetes de 500 g de guiso (8 raciones de 60 g cada uno, con un pequeño excedente). Hay que controlar el peso y que el rótulo cumpla el Código Alimentario Argentino.',
    build: () => {
      // Muestra de 8 paquetes de 500 g. Tolerancia T = 15 g (tabla del reglamento metrológico para 500 g).
      const scen = pick(['ok', 'ok', 'media', 'unidad']);
      let w;
      do {
        w = Array.from({ length: 8 }, () => rnd(497, 512));
        if (scen === 'media') w = w.map((x) => x - rnd(8, 12));
        if (scen === 'unidad') w[rnd(0, 7)] = rnd(470, 483);
        w = w.map((x) => Math.max(470, x));
      } while (
        (scen === 'ok' && (w.reduce((a, b) => a + b, 0) / 8 < 500 || w.some((x) => x < 485))) ||
        (scen === 'media' && (w.reduce((a, b) => a + b, 0) / 8 >= 500 || w.some((x) => x < 485))) ||
        (scen === 'unidad' && w.reduce((a, b) => a + b, 0) / 8 < 500)
      );
      const avg = w.reduce((a, b) => a + b, 0) / 8;
      const below = w.filter((x) => x < 485).length;
      const cumple = avg >= 500 && below === 0;
      return [
        {
          type: 'number',
          q: `Pesás 8 paquetes de contenido nominal 500 g: ${w.join(' g, ')} g. ¿Cuál es el peso promedio?`,
          answer: avg,
          tol: 0.002,
          unit: 'g',
          explain: `Suma / 8 = ${fmt(avg, 1)} g.`,
        },
        {
          type: 'choice',
          q: `Criterio del control de contenido neto (simplificado): la media debe ser ≥ 500 g y ningún paquete puede pesar menos de 500 − 15 = 485 g (15 g es la tolerancia para 500 g). Con esta muestra, ¿el lote cumple?`,
          options: [
            { t: 'Cumple', ok: cumple },
            { t: 'No cumple', ok: !cumple },
          ],
          explain:
            (cumple
              ? `Cumple: media ${fmt(avg, 1)} g ≥ 500 g y ningún paquete < 485 g.`
              : `No cumple: ${avg < 500 ? `la media (${fmt(avg, 1)} g) es menor a 500 g` : `${below} paquete(s) pesan menos de 485 g aunque la media dé ${fmt(avg, 1)} g`}.`) +
            ' El promedio solo no alcanza. En el reglamento real de productos premedidos, el tamaño de la muestra y la cantidad de envases fuera de tolerancia que se admiten dependen del tamaño del lote.',
        },
        {
          type: 'choice',
          q: '¿Qué dato NO es obligatorio en el rótulo según el Código Alimentario Argentino?',
          options: [
            { t: 'El nombre de la persona que operó la envasadora', ok: true },
            { t: 'La lista de ingredientes', ok: false },
            { t: 'El contenido neto', ok: false },
            { t: 'El lote y la fecha de vencimiento', ok: false },
          ],
          explain: 'Son obligatorios: denominación de venta, ingredientes, contenido neto, origen, elaborador (RNE/RNPA), lote, fecha de duración, preparación si corresponde e información nutricional.',
        },
        {
          type: 'choice',
          q: '¿Qué envase protege mejor un producto deshidratado de la humedad y el oxígeno?',
          options: [
            { t: 'Laminado con barrera (p. ej. PET/aluminio/PE) termosellado', ok: true },
            { t: 'Bolsa de papel kraft simple', ok: false },
            { t: 'Bolsa fina de polietileno de baja densidad', ok: false },
            { t: 'Caja de cartón sin bolsa interna', ok: false },
          ],
          explain: 'El aluminio y el PET dan barrera al vapor de agua y al O₂; el PE aporta la capa sellante.',
        },
      ];
    },
  },

  // ───────────────────────────── DESHIDRATADO ─────────────────────────────
  {
    id: 'secado',
    name: 'Snacks de manzana deshidratada',
    zone: 'Deshidratado',
    careers: [ALIM],
    pos: [-5, 2.3],
    intro:
      'En el secadero de bandejas se elaboran snacks de manzana y pera del Alto Valle. Calculá el balance de masa y controlá el producto.',
    build: () => {
      const m = pick([40, 50, 60, 80, 100, 120]);
      const xi = pick([84, 85, 86, 87]);
      const xf = pick([3, 4, 5]);
      const prod = (m * (1 - xi / 100)) / (1 - xf / 100);
      const evap = m - prod;
      const mi = rnd(4.8, 5.2, 3);
      const loss = rnd(0.16, 0.3, 3);
      const hum = (loss / mi) * 100;
      return [
        {
          type: 'choice',
          q: 'Antes de secar, ¿en qué sumergís las rodajas para evitar que se pongan marrones (pardeamiento enzimático)?',
          options: [
            { t: 'En una solución de ácido ascórbico o cítrico', ok: true },
            { t: 'En agua con azúcar a 80 °C durante 1 hora', ok: false },
            { t: 'En aceite', ok: false },
            { t: 'En agua con sal de mesa al 20 %', ok: false },
          ],
          explain: 'El ácido baja el pH e inhibe la polifenoloxidasa; el ascórbico además reduce las quinonas.',
        },
        {
          type: 'number',
          q: `Cargás ${m} kg de manzana fresca con ${xi} % de humedad (base húmeda) y la secás hasta ${xf} % para que quede crocante. ¿Cuántos kg de snack obtenés?`,
          answer: prod,
          tol: 0.02,
          unit: 'kg',
          explain: `Sólidos = ${m} × ${fmt(1 - xi / 100)} = ${fmt(m * (1 - xi / 100))} kg. Producto = sólidos / (1 − ${fmt(xf / 100)}) = ${fmt(prod)} kg.`,
        },
        {
          type: 'number',
          q: '¿Cuántos kg de agua evaporó el secadero?',
          answer: evap,
          tol: 0.02,
          unit: 'kg',
          explain: `${m} − ${fmt(prod)} = ${fmt(evap)} kg de agua.`,
        },
        {
          type: 'number',
          q: `Para verificar, ponés ${fmt(mi, 3)} g de snack en estufa a 70 °C al vacío hasta peso constante y pierde ${fmt(loss, 3)} g. ¿Qué humedad (%) tiene?`,
          answer: hum,
          tol: 0.02,
          unit: '%',
          explain: `${fmt(loss, 3)} / ${fmt(mi, 3)} × 100 = ${fmt(hum)} %.`,
        },
        {
          type: 'choice',
          q: '¿Qué parámetro predice mejor la estabilidad microbiológica del snack?',
          options: [
            { t: 'La actividad de agua (aw)', ok: true },
            { t: 'El color', ok: false },
            { t: 'El contenido de proteínas', ok: false },
            { t: 'El tamaño de las rodajas', ok: false },
          ],
          explain: 'Con aw < 0,6 no crece prácticamente ningún microorganismo. La aw mide el agua disponible, no la total.',
        },
      ];
    },
  },

  // ───────────────────────────── ORUJO / BIORREACTOR ─────────────────────────────
  {
    id: 'orujo',
    name: 'Valorización del orujo',
    zone: 'Biotecnología',
    careers: [BIO],
    pos: [3, 2.3],
    intro:
      'El orujo que queda al prensar las manzanas no es un residuo: se puede usar en barritas o como sustrato para cultivar microorganismos en el biorreactor.',
    build: () => {
      const s0 = pick([30, 35, 40, 45, 50]);
      const sf = rnd(2, 6);
      const x0 = rnd(0.4, 0.8, 1);
      const y = rnd(0.42, 0.5, 2);
      const xf = Math.round((x0 + y * (s0 - sf)) * 10) / 10;
      const yxs = (xf - x0) / (s0 - sf);
      const mu = pick([0.2, 0.25, 0.3, 0.35, 0.4, 0.45]);
      const td = Math.log(2) / mu;
      return [
        {
          type: 'choice',
          q: '¿En qué es rico el orujo de manzana?',
          options: [
            { t: 'Fibra dietaria, pectina y polifenoles', ok: true },
            { t: 'Proteínas de alto valor biológico', ok: false },
            { t: 'Grasas saturadas', ok: false },
            { t: 'Vitamina B12', ok: false },
          ],
          explain: 'Por eso sirve para barritas con fibra o para extraer pectina y antioxidantes.',
        },
        {
          type: 'number',
          q: `Cultivás levaduras en un hidrolizado de orujo. Azúcar inicial ${s0} g/L, final ${sf} g/L. Biomasa inicial ${fmt(x0, 1)} g/L, final ${fmt(xf, 1)} g/L. ¿Cuál es el rendimiento Yx/s (g biomasa / g sustrato)?`,
          answer: yxs,
          tol: 0.03,
          unit: 'g/g',
          explain: `Yx/s = (${fmt(xf, 1)} − ${fmt(x0, 1)}) / (${s0} − ${sf}) = ${fmt(yxs, 3)} g/g.`,
        },
        {
          type: 'number',
          q: `En fase exponencial la velocidad específica de crecimiento es μ = ${fmt(mu)} h⁻¹. ¿Cuál es el tiempo de duplicación?`,
          answer: td,
          tol: 0.03,
          unit: 'h',
          explain: `td = ln 2 / μ = 0,693 / ${fmt(mu)} = ${fmt(td)} h.`,
        },
        {
          type: 'choice',
          q: 'Para producir biomasa (y no etanol), ¿qué variable controlás especialmente en el biorreactor?',
          options: [
            { t: 'El oxígeno disuelto, con aireación y agitación', ok: true },
            { t: 'La luz', ok: false },
            { t: 'La presión atmosférica de la sala', ok: false },
            { t: 'El color del medio', ok: false },
          ],
          explain: 'En aerobiosis y con poca glucosa la levadura respira y crece; con exceso de azúcar o poco O₂, fermenta (efecto Crabtree).',
        },
      ];
    },
  },

  // ───────────────────────────── PANEL SENSORIAL ─────────────────────────────
  {
    id: 'sensorial',
    name: 'Evaluación sensorial',
    zone: 'Panel sensorial',
    careers: [ALIM, BIO],
    pos: [16.5, 11.6],
    intro:
      'En las cabinas del panel sensorial se evalúan las sidras y las barritas de orujo. Organizá la prueba.',
    build: () => {
      const n = pick([12, 15, 18, 24, 30]);
      const kMin = minTriangular(n);
      return [
        {
          type: 'choice',
          q: 'En una prueba triangular (3 muestras, 2 iguales y 1 distinta), ¿cuál es la probabilidad de acertar la distinta por azar?',
          options: [
            { t: '1/3', ok: true },
            { t: '1/2', ok: false },
            { t: '2/3', ok: false },
            { t: '1/6', ok: false },
          ],
          explain: 'Hay 3 muestras y una sola es la distinta: p = 1/3. Con esa p se calcula cuántos aciertos hacen falta para que la diferencia sea significativa.',
        },
        {
          type: 'number',
          q: `Participan ${n} evaluadores. Si todos respondieran al azar, ¿cuántos aciertos esperarías?`,
          answer: n / 3,
          tol: 0.01,
          unit: 'aciertos',
          explain: `${n} × 1/3 = ${fmt(n / 3)} aciertos.`,
        },
        {
          type: 'number',
          q: `Con esos ${n} evaluadores, ¿cuántos aciertos como mínimo necesitás para concluir que las sidras son distintas con un nivel de significancia del 5 %?`,
          answer: kMin,
          tol: 0,
          unit: 'aciertos',
          explain: `Es el menor k tal que P(X ≥ k) ≤ 0,05 con X ~ Binomial(n = ${n}, p = 1/3): k = ${kMin}. Es el valor de las tablas de la prueba triangular (ISO 4120). Esperar ${fmt(n / 3)} por azar no alcanza: hay que superar claramente el azar.`,
        },
        {
          type: 'choice',
          q: '¿Cómo se codifican las muestras que reciben los evaluadores?',
          options: [
            { t: 'Con números aleatorios de 3 dígitos', ok: true },
            { t: 'Con las letras A, B y C', ok: false },
            { t: 'Con el nombre del producto', ok: false },
            { t: 'Con números 1, 2 y 3 en orden', ok: false },
          ],
          explain: 'Los códigos aleatorios de 3 dígitos evitan sesgos (la "A" o el "1" suelen preferirse).',
        },
        {
          type: 'choice',
          q: 'Para medir cuánto gustan las barritas de orujo a los consumidores, usás:',
          options: [
            { t: 'Una escala hedónica de 9 puntos', ok: true },
            { t: 'Una prueba triangular', ok: false },
            { t: 'Un refractómetro', ok: false },
            { t: 'Un recuento en placa', ok: false },
          ],
          explain: 'La escala hedónica (de "me disgusta extremadamente" a "me gusta extremadamente") mide aceptabilidad.',
        },
      ];
    },
  },
];

// Mínimo de aciertos en una prueba triangular para α = 0,05 (cola superior binomial, p = 1/3)
export function minTriangular(n, alpha = 0.05) {
  const p = 1 / 3;
  const comb = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i; return r; };
  for (let k = 0; k <= n; k++) {
    let tail = 0;
    for (let j = k; j <= n; j++) tail += comb(n, j) * p ** j * (1 - p) ** (n - j);
    if (tail <= alpha) return k;
  }
  return n + 1;
}

export function maxPointsFor(station) {
  return station.build().reduce((s, st) => s + POINTS[st.type], 0);
}
