import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-reactiva',
  nombre: 'programación reactiva',
  ingles: 'reactive programming',
  variantes: ['programa reactivo', 'programas reactivos', 'reactive programming'],
  necesidad:
    'Al cambiar una celda de una hoja de cálculo hay que rehacer las que dependen de ella, y las que dependen de esas. Escribir a mano quién avisa a quién es fácil de olvidar en cuanto hay más de diez.',
  definicion:
    'Manera de programar en la que se dice de qué depende cada valor, y el sistema lo vuelve a calcular cuando cambia aquello de lo que depende.',
  frontera:
    'Que se rehaga solo no quiere decir que se rehaga bien. Si cada celda avisa en cuanto cambia, alguien puede ver un valor a medias que no corresponde a ningún dato de entrada. Hay que rehacer cada una después de todas aquellas de las que depende.',
  falsosAmigos: [
    {
      palabra: 'sistema reactivo',
      idioma: 'es',
      aclaracion:
        'Se dice de cualquier programa que está siempre atendiendo a lo que pasa fuera, como el control de un ascensor, esté escrito como esté.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-de-flujo-de-datos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una de estas variables recibe un valor y se queda con él. Un valor reactivo cambia las veces que haga falta.',
    },
    {
      termino: 'actor',
      vinculo: 'alternativa-a',
      explicacion:
        'También reacciona a lo que le llega, pero cada actor decide qué hace con ello y a quién avisa.',
    },
  ],
  citas: [
    { recurso: '09-1997-elliott-hudak-functional-reactive-animation', lugar: 'pp. 1 y 2' },
    { recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: 'p. 35' },
  ],
});
