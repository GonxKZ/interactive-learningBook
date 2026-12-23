import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reconvergencia',
  nombre: 'reconvergencia',
  ingles: 'reconvergence',
  variantes: ['reconvergence', 'volver a juntarse'],
  necesidad:
    'Si los hilos que se separan en un `if` no volvieran a juntarse, el resto del kernel se haría por trozos.',
  definicion:
    'Momento en que los hilos de un [[warp]] que iban por caminos distintos vuelven a ejecutar juntos la misma instrucción.',
  frontera:
    'El compilador la prepara para ir más deprisa y no para que el programa sea correcto. Quien necesite que los hilos se hayan esperado tiene que pedirlo con `__syncwarp()` o con una primitiva `_sync`.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'divergencia-de-warp',
      vinculo: 'presupone',
      explicacion: 'Solo se junta lo que se ha separado.',
    },
    {
      termino: 'planificacion-independiente-de-hilos',
      vinculo: 'se-distingue-de',
      explicacion: 'Desde que cada hilo tiene su contador, no hay obligación de juntarse al acabar la rama.',
    },
  ],
  citas: [
    { recurso: '17-2017-nvidia-volta-v100-whitepaper', lugar: 'págs. 26 a 28' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1.1' },
  ],
});
