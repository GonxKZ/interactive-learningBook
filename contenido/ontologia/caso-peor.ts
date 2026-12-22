import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caso-peor',
  nombre: 'peor caso',
  ingles: 'worst case',
  variantes: ['caso peor', 'worst case'],
  necesidad:
    'El mismo algoritmo, con dos entradas del mismo tamaño, puede dar un paso o un millón. Si alguien pregunta cuánto cuesta, hay que decir con cuál de las dos se contesta.',
  definicion:
    'Entrada que más cuesta entre todas las de un mismo tamaño, y también ese coste. Es lo que se da cuando no se dice otra cosa, porque ninguna otra entrada de ese tamaño lo supera.',
  frontera:
    'El peor caso no siempre es el más raro. En una búsqueda de principio a fin es que el dato no esté, y en muchos programas eso es lo normal.',
  falsosAmigos: [
    {
      palabra: 'caso límite',
      idioma: 'es',
      aclaracion:
        'Un caso límite es una entrada en el borde de lo permitido, como una lista vacía. Suele ser de las más baratas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caso-medio',
      vinculo: 'se-distingue-de',
      explicacion: 'El medio es un promedio y depende de cómo se repartan las entradas. El peor, no.',
    },
    {
      termino: 'notacion-asintotica',
      vinculo: 'se-distingue-de',
      explicacion: 'El peor caso elige la entrada. La notación describe cómo crece su coste.',
    },
  ],
  citas: [
    {
      recurso: 'shaffer-2013-dsa-cpp-3ed',
      lugar: '§3.2',
    },
  ],
});
