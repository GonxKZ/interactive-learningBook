import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ambiguedad',
  nombre: 'ambigüedad',
  ingles: 'ambiguity',
  variantes: ['ambigua', 'ambiguas', 'ambiguo', 'ambiguity', 'gramática ambigua', 'gramáticas ambiguas'],
  necesidad:
    'Con una regla como «una expresión son dos expresiones con un operador en medio», `10 - 2 * 5` se puede leer de dos maneras, y una vale 0 y la otra 40.',
  definicion:
    'Lo que tiene una [[gramatica|gramática]] si alguna frase sale de ella con más de un árbol. El [[compilador]] tendría que elegir uno, y la gramática no dice cuál.',
  frontera:
    'Que una frase tenga varias derivaciones no basta, porque pueden dar el mismo árbol. Se comprueba enseñando una frase con dos árboles. No hay ningún programa que conteste si una gramática cualquiera es ambigua.',
  falsosAmigos: [
    {
      palabra: 'ambigüedad',
      idioma: 'es',
      aclaracion:
        'En C++, el error «llamada ambigua» es otra cosa. El árbol es uno solo, y hay varias funciones con el mismo nombre que encajan igual de bien.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gramatica',
      vinculo: 'presupone',
      explicacion: 'Lo que es ambiguo es la gramática. El mismo lenguaje suele tener otra que no lo es.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-08-formal-grammars', lugar: 'pág. 6' },
    { recurso: '06-1990-grune-jacobs-parsing-techniques-1ed', lugar: '§3.1' },
  ],
});
