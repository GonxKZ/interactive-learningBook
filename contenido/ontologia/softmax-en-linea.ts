import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'softmax-en-linea',
  nombre: 'softmax en línea',
  ingles: 'online softmax',
  variantes: ['softmax por partes'],
  necesidad:
    'La softmax de una fila necesita su mayor número y la suma de todos. Eso obliga a tener la fila entera delante, y hay filas que no caben.',
  definicion:
    'Manera de calcularla por trozos. Se lleva el mayor visto hasta ahora y la suma en la escala de ese mayor, y cuando aparece uno más grande se multiplica lo acumulado por la exponencial de la diferencia.',
  frontera: 'No es una aproximación. El resultado es el mismo, salvo por el redondeo.',
  falsosAmigos: [
    {
      palabra: 'en línea',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con internet. Quiere decir que los datos se tratan según llegan, sin volver a los de antes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'atencion', vinculo: 'parte-de', explicacion: 'Es su paso del medio.' },
    {
      termino: 'reduccion-paralela',
      vinculo: 'es-un',
      explicacion: 'Junta una fila en unos pocos números, y se puede partir por donde se quiera.',
    },
  ],
  citas: [
    { recurso: '17-2022-dao-flashattention', lugar: 'págs. 4 y 5' },
    { recurso: '17-2023-dao-flashattention2', lugar: '§2.3.1' },
  ],
});
