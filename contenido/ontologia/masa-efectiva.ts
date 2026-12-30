import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'masa-efectiva',
  nombre: 'masa efectiva',
  ingles: 'effective mass',
  variantes: ['masas efectivas'],
  necesidad:
    'Para parar la esquina de una caja hace falta menos golpe que para parar la caja entera, porque parte del golpe la hace girar.',
  definicion:
    'Lo que parece pesar uno o varios cuerpos cuando se los empuja en un punto y en una dirección. El golpe que cumple una restricción es la masa efectiva por la velocidad que hay que quitar.',
  frontera:
    'No es una propiedad del cuerpo. La misma caja tiene una distinta en cada punto y en cada dirección, y nunca es mayor que su masa.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'restriccion-fisica',
      vinculo: 'presupone',
      explicacion:
        'Se calcula para cada restricción, y dos restricciones del mismo cuerpo pueden tener masas efectivas distintas.',
    },
  ],
  citas: [
    { recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'p. 17' },
    { recurso: '15_pap_2011_catto_soft_constraints_gdc', lugar: 'p. 37' },
  ],
});
