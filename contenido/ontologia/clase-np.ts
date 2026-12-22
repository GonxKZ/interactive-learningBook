import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-np',
  nombre: 'NP',
  ingles: 'NP',
  variantes: ['clase NP', 'complexity class NP'],
  necesidad:
    'Hay problemas en los que nadie sabe encontrar una solución deprisa y, en cambio, cualquiera puede comprobar en un momento si la que le enseñan es buena. Son muchos y se parecen entre sí, y sin un nombre no se puede hablar de todos a la vez.',
  definicion:
    'Conjunto de los problemas en los que una solución propuesta se comprueba en un número de pasos que no pasa de una potencia fija del tamaño de la entrada.',
  frontera:
    'Estar en NP no es ser difícil. Ordenar una lista también está. Los que se cree que no tienen un algoritmo rápido son los NP-completos, y ni siquiera eso está demostrado.',
  falsosAmigos: [
    {
      palabra: 'no polinómico',
      idioma: 'es',
      aclaracion:
        'Las siglas son de *nondeterministic polynomial time*. Nadie ha demostrado que haya un problema de NP que no se pueda resolver en tiempo polinómico.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'clase-p',
      vinculo: 'se-distingue-de',
      explicacion: 'En P la solución se encuentra deprisa. En NP basta con que se compruebe deprisa.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch08',
      lugar: 'p. 249, 258 y 259',
    },
    {
      recurso: 'erickson-algorithms-2019',
      lugar: '§12.2',
    },
  ],
});
