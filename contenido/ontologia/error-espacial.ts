import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'error-espacial',
  nombre: 'error espacial de memoria',
  ingles: 'spatial memory error',
  variantes: ['error espacial', 'errores espaciales', 'spatial error', 'seguridad espacial'],
  necesidad:
    'Escribir en la casilla 10 de un array de diez y leer la clave del bloque vecino parecen fallos sin relación. Los dos vienen de usar un puntero fuera de los bytes de su objeto, y las herramientas que buscan uno encuentran el otro.',
  definicion:
    'Acceso a la memoria a través de un puntero que se ha salido de los límites del [[objeto]] del que procede.',
  frontera:
    'Calcular la dirección que hay justo después del último elemento de un array no es un error, y usarla para leer o escribir sí. Además, el objeto cuenta entero o por partes según a quién se pregunte: pasar de un miembro de una `struct` al siguiente es un error en C, y muchos detectores no lo ven porque sigue dentro del mismo bloque.',
  falsosAmigos: [
    {
      palabra: 'espacial',
      idioma: 'es',
      aclaracion:
        'Se refiere al sitio que ocupa el objeto en la memoria. Con la localidad espacial de las cachés solo comparte el adjetivo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma lo deja como comportamiento indefinido y nadie comprueba los límites al ejecutar.',
      codigo: 'int v[4];\nv[4] = 0; /* los índices válidos van de 0 a 3 */',
    },
    cpp: {
      como: 'Igual que en C con arrays y punteros. En los contenedores, `v.at(i)` comprueba el índice y lanza una excepción, y `v[i]` no está obligado a comprobarlo.',
    },
    java: {
      como: 'No llega a ocurrir. Todo acceso a un array se comprueba al ejecutar, y un índice fuera de rango lanza `ArrayIndexOutOfBoundsException`.',
    },
    python: {
      como: 'No llega a ocurrir en las listas y demás secuencias, que lanzan `IndexError`. Sí puede ocurrir dentro de una extensión escrita en C.',
    },
    rust: {
      como: 'Indexar un array o un slice comprueba el índice, y el programa entra en pánico si no vale. Dentro de `unsafe`, con punteros crudos, vuelve a ser comportamiento indefinido.',
    },
    cuda: {
      como: 'Como en C++. Nadie comprueba los límites de un array mientras corre el kernel.',
    },
  },
  vecinos: [
    {
      termino: 'error-temporal',
      vinculo: 'se-distingue-de',
      explicacion:
        'Uno falla por la dirección y el otro por el momento. Un mismo acceso puede tener los dos errores.',
    },
    {
      termino: 'desbordamiento-de-bufer',
      vinculo: 'se-distingue-de',
      explicacion:
        'El desbordamiento de búfer es el error espacial más corriente. También lo es usar un índice negativo o caer mucho más lejos, sin pasar por el vecino.',
    },
  ],
  citas: [
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 9' },
    { recurso: '09-2026-jls27', lugar: '§10.4' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Array and slice indexing expressions»' },
  ],
});
