import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-de-array-a-puntero',
  nombre: 'conversión de array a puntero',
  ingles: 'array-to-pointer conversion',
  variantes: ['array decay', 'array-to-pointer decay'],
  necesidad:
    'Un array mide 40 bytes en una función y 8 en la siguiente, a la que se lo acaban de pasar. Sin un nombre para lo que ocurre entre las dos, se acaba creyendo que un array y un puntero son la misma cosa.',
  definicion:
    'Regla por la que, al evaluar una expresión, un array se sustituye por un puntero a su primer elemento. En C no se aplica cuando el array es el operando de `sizeof`, de `typeof` o de `&`, ni cuando es un literal de texto que da valor a otro array.',
  frontera:
    'La conversión no cambia el array ni guarda ninguna dirección en la memoria. Los parámetros escritos con corchetes siguen otra regla, que convierte su declaración en la de un puntero antes de que haya ningún array que evaluar.',
  falsosAmigos: [
    {
      palabra: 'decay',
      idioma: 'en',
      aclaracion:
        'Se suele decir que el array *decae*, como si se estropeara. El [[objeto]] sigue igual, y lo que se pierde es el número de elementos, que no está en el tipo del puntero.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es la regla de siempre, y se aplica una sola vez por array. Una matriz se convierte en un puntero a su primera fila, no en un puntero a puntero.',
      codigo:
        'int a[10];\nint *p = a;          /* a se convierte en &a[0] */\nint (*q)[10] = &a;   /* aquí no se convierte */',
    },
    cpp: {
      como: 'Existe igual, pero se puede evitar. Una referencia `int (&a)[10]` recibe el array entero, y `std::array` y `std::span` llevan el tamaño consigo.',
    },
    java: {
      noExiste:
        'Un array de Java es un objeto que se maneja por referencia y que sabe cuántos elementos tiene, `a.length`. Al pasarlo a un método viaja la referencia y el tamaño no se pierde.',
    },
    python: {
      noExiste:
        'Una lista es un objeto que conoce su longitud, `len(a)`, y pasarla a una función solo le da otro nombre al mismo objeto.',
    },
    rust: {
      como: 'Un `&[i32; 10]` se puede convertir en un `&[i32]`, que guarda la dirección y además cuántos elementos hay. Ocupa el doble que un puntero corriente.',
    },
    cuda: {
      como: 'La misma que en C++. Los punteros que recibe una función que corre en la GPU tampoco llevan el tamaño, así que se pasa en otro parámetro.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion:
        'El array es un objeto con todos sus elementos dentro. El puntero que sale de la conversión es solo un valor, sin sitio propio.',
    },
    {
      termino: 'aritmetica-de-punteros',
      vinculo: 'se-distingue-de',
      explicacion:
        'La conversión da la dirección del primer elemento, y la aritmética de punteros lleva de ahí a los demás. En `a[3]` ocurren las dos, una detrás de otra.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.1, párr. 3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.3, párr. 1' },
  ],
});
