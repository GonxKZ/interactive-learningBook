import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estructura-persistente',
  nombre: 'estructura persistente',
  ingles: 'persistent data structure',
  variantes: ['estructuras persistentes', 'persistent data structure', 'persistent', 'estructura efímera'],
  necesidad:
    'Hay que deshacer una jugada, comparar dos momentos o dejar que otro hilo siga leyendo mientras se escribe. Si cada cambio borra lo que había, no se puede.',
  definicion:
    'Estructura de datos en la que cambiar algo da una versión nueva y la vieja se puede seguir usando.',
  frontera:
    'No dice cuánto cuesta. Copiarla entera en cada cambio ya la hace persistente. Lo interesante es no tener que copiarla. La que solo tiene una versión se llama efímera.',
  falsosAmigos: [
    {
      palabra: 'persistencia',
      idioma: 'es',
      aclaracion:
        'Guardar los datos en un disco para que sigan ahí al apagar. Una estructura persistente puede vivir entera en la memoria y perderse con el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comparticion-estructural',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que evita copiarlo todo en cada versión.',
    },
  ],
  citas: [{ recurso: '09-1996-okasaki-purely-functional-data-structures-thesis', lugar: 'p. 2' }],
});
