import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desbordamiento-de-bufer',
  nombre: 'desbordamiento de búfer',
  ingles: 'buffer overflow',
  variantes: ['buffer overflow', 'desbordamientos de búfer', 'buffer over-read', 'desbordamiento de buffer'],
  necesidad:
    'Copiar datos sin comprobar cuántos caben estropea lo que haya detrás, y el fallo se nota más tarde y en otra parte. Hace falta nombrar la causa para no perseguir el efecto.',
  definicion:
    'Acceso que empieza dentro de una zona reservada para unos datos y sigue más allá de su final. Si escribe, estropea a los vecinos. Si lee, enseña lo que contienen.',
  frontera:
    'El asignador suele dar unos bytes más de los que se piden, y un desbordamiento corto puede caer en ellos sin estropear nada. Sigue siendo un error, porque otra versión, otro sistema u otro tamaño puede no darlos.',
  falsosAmigos: [
    {
      palabra: 'overflow',
      idioma: 'en',
      aclaracion:
        'A secas suele referirse al desbordamiento aritmético, un número que no cabe en su tipo. Uno puede llevar al otro, si el número era el tamaño de un búfer.',
    },
    {
      palabra: 'stack overflow',
      idioma: 'en',
      aclaracion:
        'Es quedarse sin pila, por ejemplo con una recursión que no acaba. Un desbordamiento de búfer que ocurre en la pila es otra cosa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo provocan sobre todo las funciones que copian hasta encontrar un cero, como `strcpy`, porque no reciben el tamaño del destino.',
      codigo: 'char t[8];\nstrcpy(t, "8 letras"); /* con el cero final son 9 bytes */',
    },
    cpp: {
      como: '`std::string` crece sola y no se desborda al copiar. Los arrays, los punteros y `std::copy` hacia un destino corto se desbordan igual que en C.',
    },
    java: { noExiste: 'Los accesos a arrays se comprueban al ejecutar.' },
    python: {
      noExiste: 'Las listas y las cadenas comprueban sus índices. Una extensión en C puede desbordarse.',
    },
    rust: {
      noExiste:
        'En código seguro, indexar comprueba el límite y copiar entre slices exige que midan lo mismo. Con `unsafe` se puede desbordar.',
    },
    cuda: {
      como: 'Como en C++. Un kernel lanzado con más hilos que elementos se sale del array si cada hilo no comprueba antes su índice.',
    },
  },
  vecinos: [
    {
      termino: 'error-espacial',
      vinculo: 'es-un',
      explicacion: 'Es la forma en que más se sale un puntero de su objeto, avanzando elemento a elemento.',
    },
    {
      termino: 'asignador',
      vinculo: 'presupone',
      explicacion:
        'En el montón, lo primero que se pisa son los datos que el asignador guarda entre un bloque y el siguiente.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.26.1, párr. 1' },
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'págs. 2 y 3' },
    { recurso: '03-libro-2023-ostep-14-vm-api', lugar: 'pág. 5' },
  ],
});
