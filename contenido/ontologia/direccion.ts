import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion',
  nombre: 'dirección de memoria',
  ingles: 'memory address',
  variantes: ['dirección', 'direcciones', 'direcciones de memoria', 'memory address'],
  necesidad:
    'Para pedir un número que está en la memoria hay que decir cuál, y la memoria no sabe nada de nombres de variables.',
  definicion:
    'Número que señala una celda de la [[memoria]]. Dice dónde está el dato, y no dice nada de cuánto vale.',
  frontera:
    'La dirección que maneja un programa no suele ser la que llega a los chips. Entre una y otra hay una traducción que hacen el procesador y el sistema operativo, y dos programas pueden usar el mismo número para celdas distintas.',
  falsosAmigos: [
    {
      palabra: 'address',
      idioma: 'en',
      aclaracion:
        'También es la dirección postal, y la comparación sirve: saber dónde vive alguien no es saber quién vive allí.',
    },
  ],
  lenguajes: {
    c: { como: 'Se pide con `&` y se guarda en un puntero.', codigo: 'int *p = &x;' },
    cpp: { como: 'Igual que en C. Una referencia también lleva a un objeto, sin que se vea su dirección.' },
    java: { noExiste: 'El lenguaje no enseña direcciones, porque la máquina virtual mueve los objetos.' },
    python: {
      como: '`id(x)` devuelve un número que en CPython es la dirección del objeto, pero no hay manera normal de volver de él al objeto.',
    },
    rust: { como: 'Se convierte una referencia en puntero.', codigo: 'let p = &x as *const i32;' },
    cuda: {
      como: 'Las de la CPU y las de la GPU salen del mismo espacio de números, pero no todas se pueden usar desde los dos lados.',
    },
  },
  vecinos: [
    { termino: 'memoria', vinculo: 'presupone', explicacion: 'Numera sus celdas.' },
    {
      termino: 'contador-de-programa',
      vinculo: 'se-distingue-de',
      explicacion: 'El contador guarda una dirección, la de la próxima instrucción.',
    },
  ],
  citas: [
    { recurso: 'bartlett-2004-programming-ground-up', lugar: 'cap. 2, p. 7 a 12' },
    { recurso: 'von-neumann-1945-edvac', lugar: '§14.5, p. 38 y 39' },
  ],
});
