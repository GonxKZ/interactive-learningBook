import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sentencia',
  nombre: 'sentencia',
  ingles: 'statement',
  variantes: ['sentencias', 'statement'],
  necesidad:
    'Un programa es una lista de cosas que hay que hacer en orden. Para hablar de por dónde va la ejecución hace falta un nombre para cada una de ellas.',
  definicion:
    'Orden completa de un programa. Se ejecuta entera antes de pasar a la siguiente, y las de C acaban en punto y coma o en la llave que cierra su bloque.',
  frontera:
    'Una sentencia puede contener otras, como un `for` con su bloque, así que «una línea, una sentencia» no vale. Y el compilador puede mezclar el trabajo de varias mientras desde fuera no se note.',
  falsosAmigos: [
    {
      palabra: 'declaración',
      idioma: 'es',
      aclaracion:
        'En inglés, *statement* es la sentencia y *declaration* la declaración. En la gramática de C son cosas distintas, aunque las dos puedan ir seguidas dentro de un bloque.',
    },
    {
      palabra: 'sentencia',
      idioma: 'es',
      aclaracion:
        'Quien viene de los tribunales espera un veredicto. Es una traducción de *statement* que se ha quedado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Las hay de expresión, como `i++;`, de selección, de iteración, de salto y compuestas, que son los bloques.',
    },
    cpp: {
      como: 'Las de C, más el `for` que recorre un contenedor, el bloque `try` y las de las corutinas. Una declaración local cuenta también como sentencia.',
    },
    java: {
      como: 'Como en C. Una expresión suelta solo vale como sentencia si hace algo, como una llamada o una asignación.',
    },
    python: {
      como: 'Acaban al final de la línea, sin punto y coma, y los bloques los marca la sangría. Ahí sí le importa al intérprete.',
    },
    rust: {
      como: 'Son pocas. Casi todo es una expresión que da un valor, incluidos `if` y los bloques, y el punto y coma tira ese valor.',
    },
    cuda: {
      como: 'Las de C++. En un kernel, muchos hilos ejecutan la misma sentencia a la vez, cada uno con sus datos.',
    },
  },
  vecinos: [
    {
      termino: 'expresion',
      vinculo: 'se-distingue-de',
      explicacion: 'Una expresión da un valor. Una sentencia hace algo y no vale nada.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.8',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§8',
    },
  ],
});
