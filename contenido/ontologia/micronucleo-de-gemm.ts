import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'micronucleo-de-gemm',
  nombre: 'micronúcleo',
  ingles: 'micro-kernel',
  variantes: ['micronúcleo de GEMM', 'micro-kernel', 'microkernel', 'inner kernel', 'register blocking'],
  necesidad:
    'Con los datos ya en la caché, el bucle de dentro sigue leyendo y guardando los mismos números del resultado en cada vuelta.',
  definicion:
    'El bucle de dentro de una multiplicación de matrices, escrito para que un trozo pequeño del resultado se quede en los registros durante todas las vueltas.',
  frontera:
    'El tamaño del trozo depende de cuántos registros hay y de lo anchos que son, así que hay uno para cada procesador. Necesita que las matrices estén ya empaquetadas.',
  falsosAmigos: [
    {
      palabra: 'micronúcleo',
      idioma: 'es',
      aclaracion:
        'En sistemas operativos es un núcleo muy pequeño que deja casi todo a otros procesos. No tiene nada que ver con este.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teselado',
      vinculo: 'presupone',
      explicacion: 'Es una tesela del resultado que cabe en los registros.',
    },
    {
      termino: 'empaquetado-de-matrices',
      vinculo: 'presupone',
      explicacion: 'Lee las dos matrices avanzando siempre hacia delante, y eso se lo prepara la copia.',
    },
  ],
  citas: [{ recurso: 'goto-vandegeijn-2008-gemm', lugar: 'p. 14' }],
});
