import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-simbolos',
  nombre: 'tabla de símbolos',
  ingles: 'symbol table',
  variantes: ['tablas de símbolos', 'symbol table'],
  necesidad:
    'Cuando el compilador llega a un nombre necesita lo que se dijo al declararlo, de qué tipo es, si se puede cambiar, dónde va. Está en otra parte del árbol, y no puede volver a buscarlo entero cada vez.',
  definicion:
    'Lo que guarda un compilador de cada [[declaracion|declaración]], con una manera de encontrarlo por el nombre desde un punto del programa. Sabe qué [[ambito|ámbitos]] están abiertos.',
  frontera:
    'Es del compilador y desaparece con él. Un intérprete que busca los nombres al ejecutar tiene algo parecido, que guarda valores y se llama entorno.',
  falsosAmigos: [
    {
      palabra: 'tabla de símbolos',
      idioma: 'es',
      aclaracion:
        'La de un archivo objeto, `.symtab`, es la lista de nombres que se dejan escritos para el enlazador. No lleva variables locales ni tipos.',
    },
    {
      palabra: 'símbolo',
      idioma: 'es',
      aclaracion:
        'En una gramática, un símbolo es una ficha o el nombre de una regla. Aquí es lo que se guarda de una declaración.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ambito',
      vinculo: 'presupone',
      explicacion: 'Al cerrarse uno, lo que se declaró en él deja de encontrarse.',
    },
    {
      termino: 'resolucion-de-nombres',
      vinculo: 'se-distingue-de',
      explicacion: 'Resolver es el trabajo, y la tabla, donde se mira para hacerlo.',
    },
  ],
  citas: [
    { recurso: '06-2010-mogensen-basics-of-compiler-design', lugar: '§4.2, pág. 114 a 118' },
    { recurso: '06-2012-stanford-cs143-18-semantic-analysis', lugar: 'pág. 12 y 13' },
  ],
});
