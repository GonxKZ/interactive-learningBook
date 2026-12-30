import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'construccion-reproducible',
  nombre: 'construcción reproducible',
  ingles: 'reproducible build',
  variantes: ['construcciones reproducibles', 'reproducible builds', 'compilación reproducible'],
  necesidad:
    'Te dan un ejecutable y su código fuente. Para saber si uno sale del otro habría que compilar la fuente y que saliera lo mismo.',
  definicion:
    'La que da el mismo archivo, byte a byte, cada vez que se repite con la misma fuente y las mismas herramientas, la haga quien la haga y cuando la haga.',
  frontera:
    'Que el compilador sea determinista no basta. La fecha, la carpeta o el orden en que se leen los archivos también llegan al resultado.',
  falsosAmigos: [
    {
      palabra: 'reproducible',
      idioma: 'es',
      aclaracion:
        'En un experimento se pide que salga lo mismo dentro de un margen. Aquí no hay margen, y un byte distinto es otro archivo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se quitan `__DATE__` y `__TIME__` o se les da una fecha fija, y se cambian las rutas con `-ffile-prefix-map`.',
      codigo: 'SOURCE_DATE_EPOCH=0 gcc fecha.c -o fecha',
    },
    cpp: { como: 'Como en C.' },
    java: {
      como: 'Los `.class` no llevan fecha. El `.jar` que los junta sí la guarda, una por cada archivo.',
    },
    python: {
      como: 'El `.pyc` guarda la fecha del `.py` para saber si ha cambiado. Se le puede pedir que guarde un resumen del contenido en su lugar.',
      codigo: 'python3 -m compileall --invalidation-mode checked-hash .',
    },
    rust: {
      como: '`--remap-path-prefix` cambia las rutas, y `Cargo.lock` fija la versión de cada biblioteca.',
    },
    cuda: { como: 'Como en C, para lo que compila cada uno de los compiladores que llama `nvcc`.' },
  },
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'presupone',
      explicacion: 'Con la misma entrada tiene que escribir siempre lo mismo.',
    },
  ],
  citas: [
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: 'pp. 43, 312 y 565' },
    { recurso: '05-2026-bootstrappable-builds-best-practices', lugar: '«For distros»' },
  ],
});
