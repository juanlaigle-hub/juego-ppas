# Juego PPAS · Planta Piloto de Alimentos Sociales (UNRN)

Juego educativo en 3D, en primera persona, ambientado en la **Planta Piloto de Alimentos Sociales** de la Universidad Nacional de Río Negro (Villa Regina). Los y las estudiantes recorren la planta y completan tareas de **Ingeniería en Alimentos** e **Ingeniería en Biotecnología** que suman puntos.

Funciona en el navegador (computadora, tablet o celular), sin instalar nada.

## Cómo jugar

Son archivos estáticos, así que alcanza con servir la carpeta y abrir `index.html`:

```bash
python3 -m http.server 8765
# abrir http://localhost:8765/
```

## Controles

| Acción | Computadora | Celular / tablet |
|---|---|---|
| Moverse | `W` `A` `S` `D` o flechas (`Shift` para correr) | Joystick izquierdo |
| Mirar | Mouse | Arrastrar el dedo sobre la pantalla |
| Usar un equipo | `E` o click | Botón **Usar** |
| Cambiar cámara | `C` (ojos → tercera persona → vista aérea) | Botón 🎥 |
| Lista de tareas | `T` | Botón de la lista |
| Pausa | `Esc` | Botón ☰ |

## Sectores y tareas

| Sector | Tarea | Carrera |
|---|---|---|
| Vestuario | Ingreso con BPM (obligatoria para habilitar el resto) | Ambas |
| Recepción | Control de materia prima (manzanas y lentejas) | Alimentos |
| Laboratorio | Acidez titulable y pH de la sidra | Alimentos |
| Laboratorio | Recuento microbiológico de levaduras | Biotecnología / Alimentos |
| Planta de sidra | Fermentación alcohólica (rendimiento, % alcohol) | Biotecnología / Alimentos |
| Planta de sidra | Limpieza CIP de tanques | Ambas |
| Línea de secos | Formulación del guiso de lentejas en las mezcladoras | Alimentos |
| Línea de secos | Tornillo elevador, pulmón y dosificación de aceite | Alimentos |
| Línea de secos | Envasado y rotulado (CAA) | Alimentos |
| Deshidratado | Snacks de manzana: balance de masa, humedad, aw | Alimentos |
| Biotecnología | Valorización del orujo en biorreactor (Yx/s, μ, td) | Biotecnología |
| Panel sensorial | Prueba triangular y escala hedónica | Ambas |

Los valores numéricos se generan al azar cada vez que se abre una tarea, así cada estudiante recibe datos distintos. Una tarea se puede repetir para mejorar el puntaje. Al terminar se puede descargar un certificado con el nombre y el puntaje.

El progreso se guarda en el navegador del dispositivo.

Reintentos: las preguntas de dos opciones tienen un solo intento. En las de cuatro opciones o más, el segundo intento vale 30 %; en cálculos, ordenamientos y selección múltiple, 50 %.

## Para docentes: juntar los resultados

1. Al terminar (o desde la pausa), cada estudiante toca **Resultado para el docente**. Se copia y se descarga un texto con su puntaje, el detalle de cada paso y un **código de verificación**.
2. El estudiante lo entrega por el aula virtual o un formulario.
3. El docente pega uno o varios resultados en **[`verificar.html`](verificar.html)** (servido igual que el juego). La página indica si cada código es válido, muestra qué tareas le cuestan más al grupo y descarga una planilla CSV.

El código dificulta modificar el resultado a mano, pero no es infalible: todo corre en el navegador del estudiante. Sirve para evaluación formativa, no para un examen con nota.

## Editar las preguntas

Todo el contenido didáctico está en [`js/tasks.js`](js/tasks.js). Cada estación tiene un `build()` que devuelve una lista de pasos de tipo `choice`, `multi`, `number` u `order`. La posición de cada estación (`pos: [x, z]`) corresponde a la planta 3D definida en [`js/world.js`](js/world.js).

## Prueba automática

`tests/partida.mjs` juega una partida completa en un navegador sin pantalla y comprueba el puntaje, la regla de reintentos, la pantalla final y el verificador:

```bash
python3 -m http.server 8765 &
node tests/partida.mjs
```

## Notas

- La disposición de los equipos es una recreación libre inspirada en información pública de la planta (mezcladoras, tornillos elevadores, pulmones, tanques dosificadores de aceite y envasadoras de la línea de secos; planta de sidra; laboratorio). Las fórmulas y especificaciones son ejemplos didácticos.
- Hecho con [Three.js](https://threejs.org) (licencia MIT, incluido en `lib/`). Sin dependencias de compilación: son archivos estáticos que se pueden publicar en cualquier hosting.
