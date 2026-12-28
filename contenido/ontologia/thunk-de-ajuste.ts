import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'thunk-de-ajuste',
  nombre: 'thunk de ajuste',
  ingles: 'adjustor thunk',
  variantes: ['thunk', 'thunks', 'adjustor thunk'],
  necesidad:
    'La misma función se llama por dos bases que están en sitios distintos, y su código solo sirve para una dirección.',
  definicion:
    'Trozo de código que corrige la dirección del objeto y sigue en la función de verdad. Su dirección es la que está en la tabla de la segunda base.',
  frontera:
    'El compilador puede ahorrarse el salto y copiar el cuerpo de la función con las distancias ya corregidas. Entonces no se ve ninguna resta.',
  falsosAmigos: [
    {
      palabra: 'thunk',
      idioma: 'en',
      aclaracion:
        'En otros lenguajes es una expresión que se guarda para calcularla más tarde. El nombre es el mismo y el uso no.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'ajuste-de-this', vinculo: 'presupone', explicacion: 'Es lo que hace.' },
    {
      termino: 'vtable',
      vinculo: 'parte-de',
      explicacion: 'Su dirección ocupa el lugar de la función en las tablas secundarias.',
    },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§1.1 y §5.1.4.2' },
    { recurso: '07-spec-2006-iso-tr18015', lugar: '§5.3.5, p. 28' },
  ],
});
