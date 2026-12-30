import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion-fisica',
  nombre: 'restricción',
  ingles: 'constraint',
  variantes: ['restricciones', 'constraints'],
  necesidad:
    'Una bisagra, una barra y el suelo se comportan de maneras distintas, y habría que escribir una física para cada uno.',
  definicion:
    'Condición sobre la posición de uno o varios cuerpos escrita como una función que tiene que valer cero, o no bajar de cero. De su derivada sale qué velocidades están permitidas, y de ahí, el golpe que hace falta.',
  frontera:
    'Un muelle no es una restricción. Hace fuerza según lo que se ha estirado, y deja que se estire. Una restricción hace la fuerza que haga falta para que la condición se cumpla.',
  falsosAmigos: [
    {
      palabra: 'constraint',
      idioma: 'en',
      aclaracion:
        'En una plantilla de C++ es una condición sobre los tipos, y en una base de datos, sobre las filas. Solo tienen en común que algo no puede pasar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'restriccion-blanda',
      vinculo: 'se-distingue-de',
      explicacion:
        'La restricción blanda deja que la condición falle un poco, tanto más cuanta más fuerza hace falta.',
    },
  ],
  citas: [
    { recurso: '15_pap_2009_catto_modeling_and_solving_constraints_gdc', lugar: 'pp. 8–11' },
    { recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'pp. 8–12' },
  ],
});
