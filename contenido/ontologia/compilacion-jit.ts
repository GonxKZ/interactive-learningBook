import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilacion-jit',
  nombre: 'compilación sobre la marcha',
  ingles: 'just-in-time compilation (JIT)',
  variantes: [
    'JIT',
    'compilar sobre la marcha',
    'compilar en caliente',
    'compilación en marcha',
    'compilación justo a tiempo',
    'just-in-time',
  ],
  necesidad:
    'Compilar antes obliga a decidir sin saber qué datos llegarán ni en qué ordenador. Interpretar permite saberlo, y es lento.',
  definicion:
    'Cualquier traducción que se hace cuando el programa ya ha empezado. Lo habitual es pasar a código máquina las partes que más se ejecutan.',
  frontera:
    'No siempre gana. Compilar gasta tiempo y memoria del propio programa, y en uno que acaba enseguida no se recuperan. Con el mismo código, dos ejecuciones pueden compilar cosas distintas.',
  falsosAmigos: [
    {
      palabra: 'compilación justo a tiempo',
      idioma: 'es',
      aclaracion:
        'Es la traducción literal. El nombre viene de las fábricas que reciben las piezas cuando las van a usar, sin almacén.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No es lo habitual. `lli`, de LLVM, y `clang-repl` compilan en marcha.',
    },
    cpp: {
      como: 'Lo mismo que C.',
    },
    java: {
      como: 'HotSpot tiene dos compiladores, uno rápido y otro que optimiza más.',
    },
    python: {
      como: 'PyPy lleva uno. CPython trae otro desde la versión 3.13, apagado si no se pide.',
    },
    rust: {
      noExiste: 'No en el compilador corriente.',
    },
    cuda: {
      como: 'El controlador traduce el PTX al código de la tarjeta la primera vez.',
    },
  },
  vecinos: [
    {
      termino: 'compilacion-aot',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la que se hace antes de que el programa empiece.',
    },
    {
      termino: 'interprete',
      vinculo: 'presupone',
      explicacion: 'Muchos empiezan interpretando, y así saben qué merece la pena compilar.',
    },
    {
      termino: 'optimizacion-especulativa',
      vinculo: 'se-implementa-con',
      explicacion: 'Con lo que se ha visto en marcha se pueden suponer cosas del resto.',
    },
  ],
  citas: [
    {
      recurso: '05-2003-aycock-brief-history-of-jit',
      lugar: 'pp. 97 y 98',
    },
  ],
});
