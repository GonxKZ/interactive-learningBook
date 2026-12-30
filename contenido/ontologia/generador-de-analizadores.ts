import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'generador-de-analizadores',
  nombre: 'generador de analizadores',
  ingles: 'parser generator',
  variantes: ['generadores de analizadores', 'compilador de compiladores', 'parser generator'],
  necesidad:
    'La gramática ya dice cómo se escribe un lenguaje. Si además se escriben a mano las funciones que lo leen, todo está dos veces y las dos copias se pueden separar.',
  definicion:
    'Un programa que recibe una [[gramatica|gramática]], con lo que hay que hacer en cada regla, y escribe un [[analizador-sintactico|analizador sintáctico]]. Si no puede decidir con ella en algún sitio, avisa.',
  frontera:
    'No compila el lenguaje. Lo que entrega lee el texto y ejecuta las acciones que alguien ha escrito en las reglas. Tampoco asegura que la gramática sea la que se quería, solo que se puede leer con ella.',
  falsosAmigos: [
    {
      palabra: 'compiler-compiler',
      idioma: 'en',
      aclaracion:
        'Así se llamó a Yacc, y es la idea que tuvo mucha gente entonces. De un compilador solo escribe el analizador, y el resto va en las acciones o en otros programas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gramatica',
      vinculo: 'presupone',
      explicacion: 'Es lo que se le da. En su formato lleva además el código de cada regla.',
    },
    {
      termino: 'conflicto-desplazar-reducir',
      vinculo: 'se-distingue-de',
      explicacion: 'Es de lo que avisa cuando en un sitio caben dos cosas.',
    },
  ],
  citas: [
    { recurso: '06-1975-johnson-yacc-yet-another-compiler-compiler', lugar: 'introducción y §1' },
    { recurso: '06-2012-stanford-cs143-10-bottom-up-parsing', lugar: 'pág. 1 y 4' },
  ],
});
