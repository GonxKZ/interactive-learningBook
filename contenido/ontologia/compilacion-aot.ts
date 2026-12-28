import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilacion-aot',
  nombre: 'compilación anticipada',
  ingles: 'ahead-of-time compilation (AOT)',
  variantes: ['AOT', 'compilar antes', 'compilada por adelantado', 'ahead-of-time'],
  necesidad: 'Quien ejecuta un programa no siempre tiene un compilador, ni ganas de esperarlo.',
  definicion:
    'Traducir un programa a código máquina antes de ejecutarlo, y normalmente en otro ordenador. Lo que se reparte es el resultado.',
  frontera:
    'No impide que haya cosas en marcha al ejecutar. Un programa compilado así puede llevar un recolector dentro o cargar bibliotecas a mitad de camino.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Es lo normal.',
    },
    cpp: {
      como: 'Es lo normal. Las plantillas también se resuelven antes.',
    },
    java: {
      como: '`native-image`, de GraalVM, hace un ejecutable con todo dentro.',
    },
    python: {
      como: 'No es lo habitual. Lo que hace CPython antes de ejecutar es bytecode.',
    },
    rust: {
      como: 'Es lo normal.',
    },
    cuda: {
      como: '`nvcc` puede dejar hecho el código para unas tarjetas concretas.',
    },
  },
  vecinos: [
    {
      termino: 'compilacion-jit',
      vinculo: 'se-distingue-de',
      explicacion:
        'La diferencia es el momento. Una se hace antes de que el programa empiece y la otra después.',
    },
    {
      termino: 'codigo-maquina',
      vinculo: 'presupone',
      explicacion: 'Es lo que queda escrito en el disco.',
    },
  ],
  citas: [
    {
      recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
      lugar: '§2.1.6',
    },
    {
      recurso: '06-2020-cornell-cs6120-lesson-11-dynamic-compilers-jit',
      lugar: '«Dynamic Compilers»',
    },
  ],
});
