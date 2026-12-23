import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comprobacion-de-tipos',
  nombre: 'comprobación de tipos',
  ingles: 'type checking',
  variantes: ['comprobador de tipos', 'type checker', 'comprobar tipos'],
  necesidad:
    'Sumar un texto y un número no quiere decir nada, y el árbol del programa no lo sabe. Alguien tiene que mirar que cada operación reciba lo que admite.',
  definicion:
    'Averiguar el [[tipo]] de cada expresión a partir de los de sus partes y ver si encaja donde está. Se hace al compilar, al ejecutar o una parte en cada momento.',
  frontera:
    'La que se hace antes de ejecutar no conoce los valores. Ve que se dividen dos enteros y no que el segundo es cero. Y rechaza programas que irían bien, porque no sabe por dónde pasará la ejecución.',
  falsosAmigos: [
    {
      palabra: 'inferencia de tipos',
      idioma: 'es',
      aclaracion:
        'Inferir es averiguar los tipos que no están escritos. En L casi no hace falta, porque los parámetros lo llevan siempre, y el de una variable es el de su valor.',
    },
    {
      palabra: 'type cast',
      idioma: 'en',
      aclaracion:
        'Una conversión pide tratar un valor como de otro tipo. A menudo sirve para que no se compruebe.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Al compilar, y con muchas conversiones que se añaden solas. Con una conversión escrita se puede saltar casi todo.',
    },
    cpp: { como: 'Al compilar. `dynamic_cast` y `std::any` comprueban al ejecutar.' },
    java: {
      como: 'Casi toda al compilar. Las conversiones hacia una subclase y lo que se guarda en un array se comprueban al ejecutar.',
    },
    python: {
      como: 'Al ejecutar, operación a operación. Las anotaciones de tipo las miran otras herramientas, y el intérprete no les hace caso.',
      codigo: '"tres" * 2     # \'trestres\'\n"tres" + 2     # TypeError al llegar aquí',
    },
    rust: { como: 'Al compilar, y sin convertir números por su cuenta. `i32` y `i64` no se suman.' },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-estatica',
      vinculo: 'parte-de',
      explicacion: 'Cuando se hace al compilar, es la parte más grande de ella.',
    },
    {
      termino: 'resolucion-de-nombres',
      vinculo: 'presupone',
      explicacion: 'Antes de saber el tipo de una variable hay que saber de qué variable se habla.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-18-semantic-analysis', lugar: 'pág. 4' },
    { recurso: '06-2014-cmu-15411-pfenning-12-static-semantics', lugar: '§9 y §10' },
  ],
});
