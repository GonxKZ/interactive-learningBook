import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase',
  nombre: 'clase',
  ingles: 'class',
  variantes: ['clases'],
  necesidad:
    'Un programa trata con mil coches, cada uno con su velocidad y su sitio, y todos se manejan igual. Hay que escribir una vez lo que tienen en común y poder hacer tantos como hagan falta.',
  definicion:
    'Descripción de una familia de objetos. Dice qué datos guarda cada uno y qué [[metodo|métodos]] atienden lo que se le pide, y con ella se fabrican los que se quieran.',
  frontera:
    'No es lo mismo que un tipo. El tipo dice qué se puede hacer con algo, y la clase dice además cómo se hace. En Java una interfaz es un tipo y no una clase, y en Self hay objetos y no hay ninguna clase.',
  falsosAmigos: [
    {
      palabra: 'clase de equivalencia',
      idioma: 'es',
      aclaracion:
        'En matemáticas es el conjunto de todos los elementos que una relación considera iguales. De ahí viene la palabra en «clase de tipos», que tampoco tiene que ver con esta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'objeto', vinculo: 'presupone', explicacion: 'Es lo que se fabrica con ella.' },
    {
      termino: 'encapsulacion',
      vinculo: 'alternativa-a',
      explicacion: 'Una clase puede no esconder nada. Las de Simula 67, al principio, no podían.',
    },
  ],
  citas: [
    { recurso: '05-1978-nygaard-dahl-hopl1-development-of-simula', lugar: '§3.2, p. 259' },
    { recurso: '05-1983-goldberg-robson-smalltalk80-blue-book', lugar: 'p. 8' },
  ],
});
