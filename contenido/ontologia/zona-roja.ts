import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'zona-roja',
  nombre: 'zona roja',
  ingles: 'redzone',
  variantes: ['zonas rojas', 'redzone', 'redzones'],
  necesidad:
    'Los bloques de memoria suelen ir pegados. Quien se sale de uno por un byte cae en otro que también es memoria válida, y desde ahí no se distingue un acceso bueno de uno malo.',
  definicion:
    'Bytes que una herramienta reserva alrededor de cada bloque, de cada variable local o de cada global y que nadie puede tocar, para que quien se salga por poco caiga en ellos y se le vea.',
  frontera:
    'Solo sirve para salidas cortas. Un índice que se pase más que la anchura de la zona llega al bloque siguiente, que es memoria válida. Entre los campos de una misma `struct` tampoco hay ninguna.',
  falsosAmigos: [
    {
      palabra: 'red zone',
      idioma: 'en',
      aclaracion:
        'En la ABI de x86-64 es otra cosa, los 128 bytes que hay más allá de la cima de la pila y que una función puede usar sin reservarlos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'AddressSanitizer de GCC 15.2 pone 16 bytes delante de los bloques pequeños de `malloc` y más delante de los grandes. También las pone alrededor de las variables locales y de las globales.',
    },
    cpp: { como: 'Igual que en C, también para lo que se crea con `new`.' },
    java: { noExiste: 'Cada índice se compara con la longitud del array antes de usarlo.' },
    python: { noExiste: 'Cada índice se compara con la longitud de la lista antes de usarlo.' },
    rust: {
      como: 'Al indexar se comprueba la longitud, así que no hacen falta. Con `-Zsanitizer=address` aparecen y vigilan los accesos por punteros crudos.',
    },
    cuda: {
      noExiste:
        'La memoria que da `cudaMalloc` no lleva ninguna. `compute-sanitizer` comprueba los límites a su manera.',
    },
  },
  vecinos: [
    {
      termino: 'memoria-sombra',
      vinculo: 'presupone',
      explicacion:
        'Que un byte sea de una zona roja está apuntado en la sombra. En el propio byte no se nota.',
    },
    {
      termino: 'desbordamiento-de-bufer',
      vinculo: 'se-distingue-de',
      explicacion: 'El desbordamiento es el error, y la zona roja, lo que se pone para que tropiece.',
    },
  ],
  citas: [
    { recurso: '04-paper-2012-serebryany-asan-2012', lugar: '§3.3 y §3.4, pág. 4' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2' },
  ],
});
