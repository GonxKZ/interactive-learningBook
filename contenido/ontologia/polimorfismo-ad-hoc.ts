import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo-ad-hoc',
  nombre: 'polimorfismo ad hoc',
  ingles: 'ad hoc polymorphism',
  variantes: ['ad hoc polymorphism', 'ad-hoc polymorphism'],
  necesidad:
    'Sumar enteros y sumar reales son dos operaciones distintas en el procesador, y en matemáticas se escriben con el mismo signo. Al leer `a + b` hay que saber cuál de las dos es.',
  definicion:
    'Que un mismo nombre sirva para varios [[tipo|tipos]] porque hay una definición para cada uno, o porque los datos se convierten antes. Vale para una lista de tipos, y no para cualquiera.',
  frontera:
    'A veces no se puede decir si algo es sobrecarga o conversión. En `3 + 4.0` el lenguaje puede tener una suma de entero con real, o convertir el 3 y usar la de reales. El resultado es el mismo.',
  falsosAmigos: [
    {
      palabra: 'ad hoc',
      idioma: 'es',
      aclaracion:
        'En una conversación suele querer decir «apañado para salir del paso». Aquí es literal, «para esto», y no es ningún reproche.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Los operadores de la aritmética. Una función no puede repetir nombre, pero `_Generic` elige una según el tipo.',
      codigo:
        '1 + 2      // suma de enteros\n1.0 + 2    // el 2 se convierte\n_Generic(x, int: abs, double: fabs)(x)',
    },
    cpp: {
      como: 'Varias funciones con el mismo nombre, y operadores con definición propia.',
      codigo: 'int suma(int, int);\ndouble suma(double, double);',
    },
    java: { como: 'Varios métodos con el mismo nombre. Los operadores no se pueden definir.' },
    python: {
      como: 'El operador llama a un método del objeto, y cada clase tiene el suyo.',
      codigo: '1 + 2         # int.__add__\n"a" + "b"     # str.__add__',
    },
    rust: {
      como: 'Los traits. Cada tipo escribe su versión, y el nombre es el mismo.',
      codigo: 'impl Add for Punto { /* … */ }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'clase-de-tipos',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de tenerlo sin perder la comprobación en las funciones que lo usan.',
    },
  ],
  citas: [
    { recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages', lugar: '§3.6.4, p. 37' },
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, p. 5' },
  ],
});
