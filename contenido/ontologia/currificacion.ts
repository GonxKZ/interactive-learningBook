import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'currificacion',
  nombre: 'currificación',
  ingles: 'currying',
  variantes: ['currificar', 'currificada', 'currying', 'curried'],
  necesidad:
    'Una función necesita tres datos y los dos primeros son siempre los mismos. Repetirlos en cada llamada cansa, y hay sitios que solo admiten funciones de un argumento.',
  definicion:
    'Convertir una función de varios argumentos en una que recibe el primero y devuelve otra, que recibe el siguiente, y así hasta que están todos.',
  frontera:
    'La aplicación parcial es otra cosa y se confunden mucho. Consiste en dar unos cuantos argumentos y quedarse con una función que espera los demás. Con una función currificada sale gratis para los primeros, y sin currificar se puede hacer con cualquiera de ellos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-orden-superior',
      vinculo: 'presupone',
      explicacion: 'La función currificada devuelve funciones.',
    },
  ],
  citas: [{ recurso: '09-1989-hughes-why-functional-programming-matters', lugar: 'p. 5' }],
});
