import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transaccion-pivote',
  nombre: 'transacción pivote',
  ingles: 'pivot transaction',
  variantes: ['pivote', 'paso pivote'],
  necesidad:
    'Hay un momento a partir del cual cancelar ya no es posible o sale demasiado caro. Conviene saber cuál es antes de escribir los pasos.',
  definicion:
    'Paso de una saga a partir del cual ya no se vuelve atrás. Lo de antes se puede compensar, y lo de después se repite hasta que sale.',
  frontera:
    'Lo elige quien diseña la saga. Puede ser el último que se puede compensar o el primero que se repite.',
  falsosAmigos: [
    {
      palabra: 'pivote',
      idioma: 'es',
      aclaracion:
        'El pivote de la ordenación rápida es el elemento con el que se comparan los demás. Aquí es un paso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'saga', vinculo: 'parte-de', explicacion: 'Separa los demás pasos en dos grupos.' },
    {
      termino: 'operacion-idempotente',
      vinculo: 'presupone',
      explicacion: 'Los pasos de después se pueden repetir sin que se note.',
    },
  ],
  citas: [
    { recurso: '16_gui_2026_microsoft_cloud_pattern_saga', lugar: '«Key concepts in the Saga pattern»' },
  ],
});
