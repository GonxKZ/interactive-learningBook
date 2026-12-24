import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'resolucion-de-nombres',
  nombre: 'resolución de nombres',
  ingles: 'name resolution',
  variantes: ['resolver nombres', 'resolutor', 'resolutor de nombres', 'name lookup'],
  necesidad:
    'En un programa puede haber tres variables que se llamen igual. Cuando aparece ese nombre hay que saber a cuál de las tres se refiere, y todos los que lean el programa tienen que contestar lo mismo.',
  definicion:
    'Averiguar, para cada uso de un nombre, qué [[declaracion|declaración]] le corresponde. Con [[ambito-lexico|ámbito léxico]] se puede hacer leyendo el programa, sin ejecutarlo.',
  frontera:
    'Dice de qué variable se habla y no cuánto vale. Tampoco dice si lo que se hace con ella tiene sentido, que es cosa de los tipos. En lenguajes con [[ambito-dinamico|ámbito dinámico]] la misma línea puede referirse a una variable distinta cada vez que se ejecuta.',
  falsosAmigos: [
    {
      palabra: 'resolución de nombres',
      idioma: 'es',
      aclaracion:
        'En una red, es pasar del nombre de una máquina a su dirección, lo que hace el DNS. También es buscar por un nombre, pero en otro sitio y mientras el programa corre.',
    },
    {
      palabra: 'symbol resolution',
      idioma: 'en',
      aclaracion:
        'Es lo que hace el enlazador al emparejar los nombres que un archivo objeto usa con los que otro define.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Al compilar. El ámbito de una variable empieza al acabar su declarador, antes del valor inicial, así que `int x = x + 1;` lee la que se está declarando.',
    },
    cpp: {
      como: 'Al compilar, con muchas más reglas. Mira también en las clases base, en los espacios de nombres y en los de los tipos de los argumentos.',
    },
    java: {
      como: 'Al compilar. Una variable local no puede llamarse como otra que todavía está en ámbito.',
    },
    python: {
      como: 'A medias. Al compilar una función se decide qué nombres son suyos, que son todos los que se asignan en ella. Los globales se buscan en un diccionario al ejecutar.',
      codigo: 'def f():\n    print(x)   # la de f, aunque se asigne después\n    x = 1',
    },
    rust: {
      como: 'Al compilar. Un `let` puede repetir un nombre en el mismo bloque, y desde ahí vale el nuevo.',
      codigo: 'let x = 5;\nlet x = x + 1;   // lee la primera',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'ambito-lexico',
      vinculo: 'presupone',
      explicacion: 'Es la regla que se aplica. Resolver es aplicarla a cada uso.',
    },
    {
      termino: 'tabla-de-simbolos',
      vinculo: 'se-implementa-con',
      explicacion: 'Ahí se apuntan las declaraciones, y ahí se busca cada nombre.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-11-resolving-and-binding', lugar: '§11.1 y §11.2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.1, ¶4 y ¶7' },
  ],
});
