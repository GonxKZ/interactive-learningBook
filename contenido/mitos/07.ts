import { definirMito } from '#dominio/mitos/mito.ts';

const MALLOPT = '04-especificacion-2025-man3-mallopt';

export default definirMito({
  id: 7,
  creencia: 'Al llamar a `free`, la memoria vuelve al sistema operativo.',
  porQueConvence:
    'Es lo que uno espera que signifique liberar. Además, quien lo comprueba con un bloque grande ve bajar la memoria del proceso en el acto.',
  reto: {
    situacion:
      'El programa ha pedido cuatrocientos mil bloques de 240 bytes y ha escrito en todos. Ocupa 107 MB. Ahora los libera uno a uno, en el orden en que los pidió, y no queda ninguno.',
    pregunta: '¿Cuánta memoria ocupa el proceso después del último `free`?',
    opciones: [
      {
        texto: 'Casi nada, unos 5 MB',
        razonamiento:
          'Se han liberado todos los bloques. Si cada `free` devolviera lo suyo, quedaría lo que ocupaba el programa antes de empezar.',
        ocurriria: { clase: 'exito', salida: { patron: 'después de free +\\d MB$' } },
      },
      {
        texto: 'Más o menos la mitad',
        razonamiento:
          'Unos bloques comparten página con otros que aún están vivos, y esas páginas tardarían en poder soltarse.',
        ocurriria: { clase: 'exito', salida: { patron: 'después de free +[2-8]\\d MB$' } },
      },
      {
        texto: 'Lo mismo, 107 MB',
        razonamiento:
          'Los bloques vuelven a `malloc`, que los guarda para las siguientes peticiones, y el sistema no se entera.',
        ocurriria: { clase: 'exito', salida: { patron: 'después de free +107 MB$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'asignador-por-dentro/cien-megas', paso: 'en-trozos' },
  queHaPasado:
    'Los bloques han vuelto al [[asignador]], que los ha juntado en un hueco enorme. El montón solo puede encoger por arriba, y encima de ese hueco se han quedado las tablas que glibc crea para su caché. Con una línea más al principio del programa, esas tablas nacen en el fondo, y la misma serie de `free` devuelve cien megas.',
  verdad:
    '`free` devuelve el bloque al asignador. Que la memoria llegue al sistema depende de cómo se pidió y de lo que siga ocupado por encima.',
  dondeSeRompe:
    'Acierta con los bloques que glibc pide con `mmap`, los que al empezar pasan de 128 KiB. Cada uno tiene su zona y vuelve entero en cuanto se libera. También baja la memoria si lo liberado llega hasta la cima del montón y la cima pasa del umbral de recorte. Los dos umbrales cambian mientras el programa corre, así que ni con el mismo tamaño se puede dar por seguro.',
  citas: [
    { recurso: MALLOPT, lugar: '«M_MMAP_THRESHOLD» y «M_TRIM_THRESHOLD»' },
    { recurso: '04-especificacion-2025-man3-malloc_trim', lugar: '«NOTES»' },
    { recurso: '04-especificacion-2026-gnu-glibc-memory-manual', lugar: '«The GNU Allocator»' },
  ],
});
