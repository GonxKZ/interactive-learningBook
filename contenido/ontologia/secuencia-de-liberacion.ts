import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'secuencia-de-liberacion',
  nombre: 'secuencia de liberación',
  ingles: 'release sequence',
  variantes: ['secuencias de liberación', 'release sequence'],
  necesidad:
    'Cuatro hilos suman uno al terminar, y otro espera a leer un 4. Ese 4 lo ha escrito el último, y hay que poder contar también con lo que hicieron los tres primeros.',
  definicion:
    'Una escritura con `release` y todas las operaciones que leen y escriben a la vez y que van justo detrás en el [[orden-de-modificacion|orden de modificación]] de su variable. Leer cualquiera de ellas con `acquire` sincroniza con la primera.',
  frontera:
    'Un `store` corriente la corta, aunque sea del mismo hilo. Con las reglas de 2011, los del mismo hilo la seguían.',
  falsosAmigos: [
    {
      palabra: 'liberación',
      idioma: 'es',
      aclaracion: 'Es la de soltar un cerrojo, y no tiene que ver con liberar memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'release-y-acquire', vinculo: 'presupone', explicacion: 'Empieza siempre en un `release`.' },
    {
      termino: 'lectura-modificacion-escritura',
      vinculo: 'presupone',
      explicacion: 'Es lo único que la continúa.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 5' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«More Formally»' },
  ],
});
