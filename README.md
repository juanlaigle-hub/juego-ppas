# Juego PPAS · Planta Piloto de Alimentos Sociales (UNRN)

Juego educativo en 3D, en primera persona, ambientado en la **Planta Piloto de Alimentos Sociales** de la Universidad Nacional de Río Negro (Villa Regina). Los y las estudiantes recorren la planta y completan tareas de **Ingeniería en Alimentos** e **Ingeniería en Biotecnología** que suman puntos.

**Jugar:** https://juanlaigle-hub.github.io/juego-ppas/

Funciona en el navegador (computadora, tablet o celular), sin instalar nada.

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

Los valores numéricos se generan al azar cada vez que se abre una tarea, así cada estudiante recibe datos distintos. Cada paso suma puntos completos si se acierta al primer intento y la mitad al segundo. Una tarea se puede repetir para mejorar el puntaje. Al terminar se puede descargar un certificado con el nombre y el puntaje.

El progreso se guarda en el navegador del dispositivo.

## Editar las preguntas

Todo el contenido didáctico está en [`js/tasks.js`](js/tasks.js). Cada estación tiene un `build()` que devuelve una lista de pasos de tipo `choice`, `multi`, `number` u `order`. La posición de cada estación (`pos: [x, z]`) corresponde a la planta 3D definida en [`js/world.js`](js/world.js).

## Notas

- La disposición de los equipos es una recreación libre inspirada en información pública de la planta (mezcladoras, tornillos elevadores, pulmones, tanques dosificadores de aceite y envasadoras de la línea de secos; planta de sidra; laboratorio). Las fórmulas y especificaciones son ejemplos didácticos.
- Hecho con [Three.js](https://threejs.org) (licencia MIT, incluido en `lib/`). Sin dependencias de compilación: son archivos estáticos servidos por GitHub Pages.
