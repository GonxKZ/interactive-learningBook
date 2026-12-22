import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'procedencia',
  nombre: 'procedencia',
  ingles: 'provenance',
  variantes: ['procedencia de un puntero', 'pointer provenance', 'provenance'],
  necesidad:
    'Dos punteros pueden guardar la misma dirección y haber salido de objetos distintos. Si solo contara la dirección, el compilador tendría que suponer que cualquier escritura por un puntero puede cambiar cualquier variable, y volver a leerlo todo.',
  definicion:
    'Memoria de la que ha salido un puntero, que es también la única a la que tiene permiso para acceder. Junto con la dirección, forma el valor del puntero.',
  frontera:
    'No es la dirección: `&x + 1` y `&y` pueden tener los mismos bytes y distinta procedencia. Tampoco es el tipo, que dice cómo se lee lo que hay al otro lado. En un x86-64 no ocupa sitio ni existe cuando el programa corre. C23 no la define; lo hace la especificación técnica TS 6010, que no forma parte de esa norma.',
  falsosAmigos: [
    {
      palabra: 'provenance',
      idioma: 'en',
      aclaracion:
        'En el mundo del arte y en el de los datos es el historial completo de una cosa, con sus dueños y sus cambios. La de un puntero no guarda historia. Dice de qué memoria es y nada más.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La describe la TS 6010. Convertir un puntero en `uintptr_t` expone su memoria, y el entero no lleva procedencia.',
      codigo:
        'int y = 2, x = 1;\nint *p = &x + 1;   /* de x, aunque caiga donde empieza y */\nint *q = &y;       /* de y */',
    },
    cpp: {
      como: 'La norma no la nombra. Un puntero que está al final de un objeto y otro que está al principio del siguiente pueden compararse como iguales o como distintos: el resultado no está especificado.',
    },
    java: {
      noExiste:
        'Las referencias no se suman ni se convierten en números, así que una referencia solo puede haber salido de su objeto.',
    },
    python: {
      noExiste:
        'No hay punteros. `id(x)` da un número que identifica al objeto y no hay manera de volver de él.',
    },
    rust: {
      como: 'La RFC 3559 dice que todo puntero la tiene. `addr` da la dirección sin exponer nada y `with_addr` hace un puntero con otra dirección y la misma procedencia.',
      codigo: 'let marcado = p.map_addr(|direccion| direccion | 1); // sigue siendo de p',
    },
    cuda: {
      como: 'El código del dispositivo es C++ y la norma de C++ no la nombra. `nvcc` 13.4 la tiene en cuenta: después de escribir en `x[i]` no vuelve a leer `y`.',
    },
  },
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'se-distingue-de',
      explicacion:
        'El aliasing es que dos punteros lleven al mismo sitio. La procedencia es uno de los motivos por los que el compilador descarta que lo hagan.',
    },
    {
      termino: 'tipo-efectivo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El tipo efectivo es del objeto y dice con qué tipos se puede mirar. La procedencia es del puntero y dice a qué memoria puede ir.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un puntero colgante tiene la procedencia de una memoria que ya no existe. Que haya otro objeto en la misma dirección no lo arregla.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-ts6010-n3231', lugar: '§3.17 y §6.2.5, párr. 20' },
    { recurso: '10-2023-rfc-3559-rust-has-provenance', lugar: 'Summary' },
  ],
});
