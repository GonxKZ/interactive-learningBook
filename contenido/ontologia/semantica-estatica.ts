import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-estatica',
  nombre: 'semántica estática',
  ingles: 'static semantics',
  variantes: ['reglas de semántica estática', 'análisis semántico', 'semantic analysis'],
  necesidad:
    'La [[gramatica|gramática]] acepta programas que no tienen sentido, como uno que usa una variable que no se ha declarado. Hace falta otra lista de reglas para decir cuáles se rechazan.',
  definicion:
    'Las reglas de un lenguaje que un programa tiene que cumplir además de la gramática y que se pueden comprobar sin ejecutarlo. Las de los nombres, las de los tipos y otras sueltas, como que una función devuelva algo por todos sus caminos.',
  frontera:
    'No dice qué hace el programa, solo cuáles tienen derecho a hacer algo. Un programa que la cumple puede desbordar un entero o dividir por cero.',
  falsosAmigos: [
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'La palabra `static` de C y de Java habla de dónde vive una variable o de quién la ve. Aquí *estático* quiere decir antes de ejecutar.',
    },
    {
      palabra: 'análisis estático',
      idioma: 'es',
      aclaracion:
        'Se suele llamar así a herramientas aparte que buscan errores probables. Avisan de cosas que el lenguaje permite, y las reglas de la semántica estática son del lenguaje.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Son los párrafos *Constraints* de la norma. El compilador tiene que avisar si se incumplen, y puede compilar de todas formas.',
    },
    cpp: { como: 'Un programa que la incumple está *mal formado* (*ill-formed*).' },
    java: {
      como: 'Además de los nombres y los tipos, que una variable local tenga valor antes de leerla y que se pueda llegar a cada sentencia.',
    },
    python: {
      como: 'Muy poca. Se comprueba, por ejemplo, que un `return` esté dentro de una función. Los tipos y los nombres se miran al ejecutar.',
    },
    rust: { como: 'Además de nombres y tipos, los préstamos y las vidas.' },
    cuda: { como: 'La de C++, y que no se llame desde la GPU a una función que solo existe en la CPU.' },
  },
  vecinos: [
    {
      termino: 'gramatica',
      vinculo: 'se-distingue-de',
      explicacion:
        'La gramática mira la forma de cada trozo. Estas reglas relacionan trozos que están lejos.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-12-static-semantics', lugar: '§1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.11 y §5.1.1.3, ¶1' },
  ],
});
