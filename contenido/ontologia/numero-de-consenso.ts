import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'numero-de-consenso',
  nombre: 'número de consenso',
  ingles: 'consensus number',
  variantes: ['consensus number'],
  necesidad:
    'Unas instrucciones atómicas sirven para construir cosas que con otras no salen. Hacía falta una manera de compararlas.',
  definicion:
    'El mayor número de hilos que, con objetos de una clase y variables que se leen y se escriben, pueden ponerse de acuerdo sin esperas en una de las propuestas que traen.',
  frontera:
    'Dice lo que se puede hacer y lo que no, y no lo que cuesta. Con un objeto de número menor no se puede construir sin esperas uno de número mayor para más hilos de los que él alcanza.',
  falsosAmigos: [
    {
      palabra: 'consenso',
      idioma: 'es',
      aclaracion:
        'En los sistemas distribuidos se ponen de acuerdo ordenadores que se mandan mensajes. Aquí son hilos que comparten memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sin-esperas',
      vinculo: 'presupone',
      explicacion: 'El acuerdo tiene que llegar aunque los demás se paren.',
    },
    {
      termino: 'comparar-e-intercambiar',
      vinculo: 'presupone',
      explicacion: 'Es la operación corriente que no tiene límite de hilos.',
    },
  ],
  citas: [{ recurso: 'herlihy-1991-wait-free', lugar: 'pp. 3 y 7, definición 1' }],
});
