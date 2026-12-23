import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'doble-despacho',
  nombre: 'doble despacho',
  ingles: 'double dispatch',
  variantes: ['despacho doble'],
  necesidad:
    'Lo que hay que hacer depende de la clase de dos objetos, y una función virtual solo mira la de uno.',
  definicion:
    'Elegir la función según el tipo que tienen dos objetos con el programa en marcha. Donde el lenguaje no lo trae, se hace con dos llamadas virtuales seguidas, y cada una elige por uno.',
  frontera:
    'Dos funciones con el mismo nombre y parámetros distintos no bastan, porque entre ellas se elige al compilar y con el tipo que se ve escrito.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'visitor',
      vinculo: 'se-distingue-de',
      explicacion:
        'Visitor lo usa para elegir por la clase del nodo y por la operación. También sirve para otras cosas, como el choque de dos objetos de un juego.',
    },
    {
      termino: 'despacho-dinamico',
      vinculo: 'presupone',
      explicacion: 'Son dos despachos dinámicos, uno detrás de otro.',
    },
  ],
  citas: [{ recurso: '07-guide-2026-stroustrup-glossary', lugar: '«double dispatch»' }],
});
