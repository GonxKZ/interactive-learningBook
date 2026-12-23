import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reloj-monotono',
  nombre: 'reloj monótono',
  ingles: 'monotonic clock',
  variantes: ['monótono', 'CLOCK_MONOTONIC'],
  necesidad:
    'El reloj que da la hora puede saltar hacia atrás cuando alguien lo corrige, y una duración medida con él puede salir negativa.',
  definicion:
    'Reloj del sistema que cuenta desde un momento cualquiera, casi siempre el arranque, y que nunca retrocede. Sirve para medir cuánto ha tardado algo.',
  frontera:
    'Una lectura suelta no dice nada, y las de dos máquinas no se pueden comparar. En Linux tampoco cuenta el tiempo que el ordenador ha estado suspendido.',
  falsosAmigos: [
    {
      palabra: 'monotónico',
      idioma: 'es',
      aclaracion:
        'En matemáticas, una función monótona puede bajar siempre. Aquí solo sube o se queda igual.',
    },
  ],
  lenguajes: {
    c: { como: '`clock_gettime` con `CLOCK_MONOTONIC`.', codigo: 'clock_gettime(CLOCK_MONOTONIC, &t);' },
    cpp: { como: '`std::chrono::steady_clock`.' },
    java: { como: '`System.nanoTime()`. La hora la da `System.currentTimeMillis()`.' },
    python: { como: '`time.monotonic()` y `time.perf_counter()`. La hora la da `time.time()`.' },
    rust: { como: '`std::time::Instant`. La hora la da `SystemTime`.' },
    cuda: {
      como: '`clock64()` cuenta los ciclos del multiprocesador en que se ejecuta la función. No da la hora, y no se comparan los de dos multiprocesadores.',
    },
  },
  vecinos: [
    {
      termino: 'deriva-del-reloj',
      vinculo: 'se-distingue-de',
      explicacion: 'No saltar no le quita ir un poco deprisa o despacio.',
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§3.2, pp. 31-32' }],
});
