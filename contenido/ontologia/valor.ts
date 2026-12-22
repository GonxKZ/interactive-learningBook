import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valor',
  nombre: 'valor',
  ingles: 'value',
  variantes: ['value'],
  necesidad:
    'La memoria guarda bytes, y unos mismos bytes pueden querer decir cosas distintas. Hace falta una palabra para lo que quieren decir, sea el 3, el −0,5 o la dirección de algo, sin confundirlo con los bytes que lo guardan ni con el sitio donde están.',
  definicion:
    'Lo que significa el contenido de un [[objeto]] cuando se lee con un [[tipo]] concreto. También es un valor lo que da una expresión al calcularse, aunque no se guarde en ningún sitio.',
  frontera:
    'Que dos valores sean iguales no quiere decir que sus bytes lo sean. En C, `0.0 == -0.0` es cierto y sus bytes son distintos. Y hay bytes que para un tipo no significan nada: leerlos con ese tipo deja el comportamiento sin definir.',
  falsosAmigos: [
    {
      palabra: 'value',
      idioma: 'en',
      aclaracion:
        'En C++, las *value categories* (*lvalue*, *xvalue*, *prvalue*) no clasifican valores, sino expresiones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma lo define como el significado preciso del contenido de un objeto al interpretarlo con un tipo. Ese tipo lo pone la expresión con la que se lee.',
      codigo:
        'double x = 0.0, y = -0.0;\nx == y;                   /* 1: el mismo valor */\nmemcmp(&x, &y, sizeof x); /* distinto de 0: otros bytes */',
    },
    cpp: {
      como: 'Como en C. Además, un objeto de una clase puede tener por valor lo que su autor decida: dos `std::vector` son iguales si lo son sus elementos, estén donde estén en la memoria.',
    },
    java: {
      como: 'Hay valores primitivos (`int`, `boolean`…) y valores que son referencias. Un objeto nunca es el valor de una variable; lo es la referencia que lleva a él.',
    },
    python: {
      como: 'Es una de las tres cosas que tiene todo objeto, junto con la identidad y el tipo. `==` compara valores e `is`, identidades.',
      codigo: 'a, b = [1, 2], [1, 2]\na == b   # True: el mismo valor\na is b   # False: dos objetos',
    },
    rust: {
      como: 'Una expresión de valor representa un valor y una de lugar, un sitio de la memoria. Asignar o pasar un valor lo mueve, salvo que su tipo sea `Copy`.',
    },
    cuda: {
      como: 'El de C++: el código que corre en la GPU se escribe en ese lenguaje, con algunos añadidos.',
    },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Sin un tipo con el que leerlos, unos bytes no significan nada en concreto.',
    },
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El objeto es el sitio y el valor, lo que hay dentro. El sitio dura y su valor cambia; un mismo valor puede estar en muchos sitios a la vez, o en ninguno.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.22' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.1, párr. 4 y 5' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' },
  ],
});
