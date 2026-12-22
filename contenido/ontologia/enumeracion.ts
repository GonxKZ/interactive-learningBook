import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enumeracion',
  nombre: 'enumeración',
  ingles: 'enumeration',
  variantes: ['enumeraciones', 'enumeration'],
  necesidad:
    'Un suceso puede ser que entra un coche, que sale o que no pasa nada. Con los números 1, 2 y 0 el programa funciona, y dentro de un mes nadie se acuerda de cuál era cuál.',
  definicion:
    'Tipo que se define haciendo la lista de sus valores, cada uno con un nombre. En C, cada nombre es una constante entera.',
  frontera:
    'En C el compilador no comprueba que una variable de ese tipo tenga uno de los valores de la lista. Se le puede guardar un 7 aunque solo haya cuatro.',
  falsosAmigos: [
    {
      palabra: 'enumerar',
      idioma: 'es',
      aclaracion:
        'No numera cosas que ya existen. Crea los nombres, y los números los pone el compilador si no se dan.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El primero vale 0 y los demás van de uno en uno, salvo que se diga otro número.',
      codigo: 'enum suceso { NADA, ENTRA, SALE, ENTRA_Y_SALE };',
    },
    cpp: {
      como: 'Tiene las de C y además `enum class`, que no se convierte en entero sin pedirlo y guarda sus nombres dentro del tipo.',
    },
    java: {
      como: 'Cada valor es un objeto único, que puede tener campos y métodos.',
    },
    python: {
      como: 'No está en el propio lenguaje. La da el módulo `enum` de la biblioteca estándar.',
    },
    rust: {
      como: 'Cada valor puede llevar datos distintos, y `match` obliga a tratarlos todos.',
    },
    cuda: {
      como: 'Las de C++.',
    },
  },
  vecinos: [
    {
      termino: 'literal',
      vinculo: 'alternativa-a',
      explicacion: 'Un 2 suelto y `SALE` valen lo mismo en C, y solo el segundo dice qué significa.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.7.3.3',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§9.7.1',
    },
  ],
});
