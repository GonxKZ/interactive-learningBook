import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'doble-liberacion',
  nombre: 'doble liberación',
  ingles: 'double free',
  variantes: ['double free', 'dobles liberaciones', 'liberar dos veces'],
  necesidad:
    'Con dos partes del programa convencidas de que les toca liberar el mismo bloque, la segunda llamada a `free` puede quitárselo a un tercero que lo acaba de recibir.',
  definicion: 'Llamada a la función que libera memoria con la dirección de un bloque que ya estaba liberado.',
  frontera:
    'Llamar a `free` con un puntero nulo no hace nada y se puede repetir. Y si entre las dos llamadas el bloque se ha entregado a otro, para el asignador la segunda es una liberación normal, así que no tiene forma de detectarla.',
  falsosAmigos: [
    {
      palabra: 'double free or corruption',
      idioma: 'en',
      aclaracion:
        'Es un mensaje de glibc que sale también cuando nadie ha liberado dos veces. Basta con que un desbordamiento haya estropeado la cabecera del bloque.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es comportamiento indefinido. glibc detecta algunos casos y aborta.',
      codigo: 'free(p);\nfree(p); /* si alguien pidió memoria en medio, esto libera la suya */',
    },
    cpp: {
      como: 'Lo mismo con dos `delete`. Aparece al copiar un objeto que guarda un puntero y cuyo destructor lo libera, porque las dos copias creen ser dueñas.',
    },
    java: { noExiste: 'No hay ninguna operación que libere un objeto concreto.' },
    python: { noExiste: 'Tampoco la hay. `del` quita un nombre, no libera el objeto.' },
    rust: {
      noExiste:
        'Cada valor tiene un solo dueño, y al pasarlo a otra variable la primera deja de poder usarse, así que solo se libera una vez.',
    },
    cuda: {
      como: 'Un segundo `cudaFree` de la misma dirección devuelve un código de error, que hay que mirar para enterarse.',
    },
  },
  vecinos: [
    {
      termino: 'uso-tras-liberar',
      vinculo: 'es-un',
      explicacion:
        'Szekeres y otros la tratan como un uso tras liberar en el que lo que se hace con el puntero colgante es llamar otra vez a `free`.',
    },
    {
      termino: 'propiedad',
      vinculo: 'presupone',
      explicacion: 'Ocurre cuando no está claro quién es el dueño del bloque.',
    },
  ],
  citas: [
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 4' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.24.3.3, párr. 2' },
    { recurso: '03-libro-2023-ostep-14-vm-api', lugar: 'pág. 7' },
  ],
});
