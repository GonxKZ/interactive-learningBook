import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'colision',
  nombre: 'colisión',
  ingles: 'collision',
  variantes: ['colisiones', 'colisionan', 'choque de claves'],
  necesidad:
    'Una [[funcion-hash|función hash]] mete muchas claves posibles en pocas casillas, y tarde o temprano dos de las que hay que guardar quieren la misma.',
  definicion: 'Dos claves distintas a las que la función hash da el mismo número.',
  frontera:
    'No es un fallo de la función. Si hay más claves posibles que casillas, no hay función que lo evite. Lo que se puede conseguir es que sean pocas y tener previsto qué hacer con ellas.',
  falsosAmigos: [
    {
      palabra: 'clave repetida',
      idioma: 'es',
      aclaracion:
        'Meter dos veces la misma clave no es una colisión. La tabla tiene que comparar las claves para distinguir un caso del otro.',
    },
    {
      palabra: 'fallo de conflicto',
      idioma: 'es',
      aclaracion:
        'Es lo mismo en una caché. Dos líneas quieren el mismo conjunto y una [[fallo-de-conflicto|echa a la otra]].',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'encadenamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las dos maneras de vivir con ellas, con una lista por casilla.',
    },
    {
      termino: 'direccionamiento-abierto',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la otra, buscar sitio en otra casilla del mismo array.',
    },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec04', lugar: 'p. 3' }],
});
