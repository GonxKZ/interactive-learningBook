import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'definicion',
  nombre: 'definición',
  ingles: 'definition',
  variantes: ['definiciones'],
  necesidad:
    'Un archivo dice que existe una función `sumar` y otro la escribe. Las dos líneas se parecen, y solo una de ellas crea algo.',
  definicion:
    'Una [[declaracion|declaración]] que además crea aquello que nombra. La de una función lleva su cuerpo, y la de una variable reserva su sitio.',
  frontera:
    'Se puede declarar algo muchas veces y se define una. `extern int vidas;` declara sin definir, y `int vidas;` hace las dos cosas aunque no lleve ningún valor.',
  falsosAmigos: [
    {
      palabra: 'definición',
      idioma: 'es',
      aclaracion:
        'En un libro de texto es explicar qué significa una palabra. Aquí es la línea que crea la cosa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Como en C++. Varias líneas `int vidas;` en el mismo archivo cuentan como una sola.',
      codigo: 'extern int vidas;  // declara\nint vidas = 3;     // define',
    },
    cpp: {
      como: 'En un programa hay una sola de cada cosa, salvo lo que es `inline`, las clases y las plantillas.',
      codigo: 'int sumar(int a, int b);  // declara',
    },
    java: { noExiste: 'Una clase o un método se escriben enteros en un solo sitio.' },
    python: { como: '`def` es una orden que se ejecuta y crea la función en ese momento.' },
    rust: { noExiste: 'Cada cosa se escribe una vez, con todo su contenido.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'es-un',
      explicacion: 'Es una declaración que además crea lo que nombra.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.2, párrs. 1 y 2' }],
});
