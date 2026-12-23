import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programa-almacenado',
  nombre: 'programa almacenado',
  ingles: 'stored program',
  variantes: ['programas almacenados', 'stored program', 'stored-program'],
  necesidad:
    'Si la lista de lo que hay que hacer está en unas clavijas, cambiar de tarea es volver a cablear la máquina. Si está en tarjetas, la máquina no puede ir más deprisa que quien se las pasa.',
  definicion:
    'Programa cuyas [[instruccion|instrucciones]] están escritas como números en la misma [[memoria]] que los datos. La máquina las lee de ahí una a una, y para cambiar de tarea basta con escribir otros números.',
  frontera:
    'Que compartan memoria no quiere decir que hoy se puedan mezclar sin más. El sistema operativo suele prohibir que se escriba donde hay instrucciones y que se ejecute donde hay datos, y las cachés más cercanas al procesador guardan unas y otros por separado.',
  falsosAmigos: [
    {
      palabra: 'procedimiento almacenado',
      idioma: 'es',
      aclaracion:
        'Es una función que se guarda dentro de una base de datos y se ejecuta allí. No tiene que ver con cómo guarda sus instrucciones un procesador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El programa compilado se carga en la memoria antes de empezar, y el puntero a una función es la dirección de su primera instrucción.',
      codigo: 'int (*f)(int) = doble;',
    },
    cpp: { como: 'Igual que en C.' },
    java: {
      como: 'Lo que se guarda son instrucciones de la máquina virtual. El compilador que lleva dentro escribe otras, del procesador, mientras el programa está en marcha.',
    },
    python: {
      como: 'El texto se traduce a instrucciones del intérprete, que son un objeto que se puede mirar.',
      codigo: '(lambda x: x + 1).__code__.co_code',
    },
    rust: { como: 'Igual que en C, con punteros de función como `fn(i32) -> i32`.' },
    cuda: { como: 'El programa de la GPU se copia a la memoria de la GPU antes de lanzarlo.' },
  },
  vecinos: [
    {
      termino: 'memoria',
      vinculo: 'presupone',
      explicacion: 'Las instrucciones ocupan celdas, igual que los datos.',
    },
    {
      termino: 'instruccion',
      vinculo: 'presupone',
      explicacion: 'Lo que se guarda es una lista de instrucciones.',
    },
    {
      termino: 'arquitectura-harvard',
      vinculo: 'se-distingue-de',
      explicacion: 'Una máquina Harvard también puede tener el programa en una memoria, pero en otra aparte.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§2.3 a §2.5, p. 2 y 3; §14.1, p. 37' },
    { recurso: 'bartlett-2004-programming-ground-up', lugar: 'cap. 2, p. 9' },
  ],
});
