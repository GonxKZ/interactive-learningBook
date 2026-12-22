import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'representacion-de-objeto',
  nombre: 'representación de objeto',
  ingles: 'object representation',
  variantes: ['representaciones de objeto', 'object representation'],
  necesidad:
    'Al copiar un objeto con `memcpy`, compararlo con `memcmp` o guardarlo en un archivo se trabaja con sus bytes, todos, sin mirar lo que significan. Hace falta nombrar ese conjunto de bytes para no confundirlo con el valor.',
  definicion:
    'Los bytes que ocupa un [[objeto|objeto]], tantos como diga `sizeof`, vistos como una fila de `unsigned char`. Incluye los bits que no participan en el [[valor|valor]], si los hay.',
  frontera:
    'La norma dice que existe y cómo mirarla, y deja casi todo lo demás a la implementación, por ejemplo en qué orden van los bytes de un `int` o qué queda en el relleno de una `struct`. Lo que ves en una máquina puede ser distinto en otra.',
  falsosAmigos: [
    {
      palabra: 'representación de valor',
      idioma: 'es',
      aclaracion:
        'Es la parte de estos bits que participa en el valor. En una `struct` con huecos es más pequeña que la representación de objeto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La que se obtiene al copiar el objeto en un `unsigned char [n]`, con `n` igual a su tamaño. Una combinación de bytes que no representa ningún valor del tipo no se puede leer con él.',
      codigo: 'unsigned char bytes[sizeof x];\nmemcpy(bytes, &x, sizeof x);',
    },
    cpp: {
      como: 'La sucesión de `sizeof(T)` objetos `unsigned char` que ocupa un objeto de tipo `T`. Copiar esos bytes copia el valor si el tipo es trivialmente copiable.',
    },
    java: {
      noExiste:
        'El lenguaje no deja ver los bytes de un objeto ni dice cómo se colocan sus campos. Eso lo decide cada máquina virtual.',
    },
    python: {
      noExiste:
        'Un programa de Python no ve los bytes con los que se guarda un objeto. `struct.pack` fabrica unos bytes nuevos a partir de un valor, que es otra cosa.',
    },
    rust: {
      como: 'También se habla de los bytes de un valor, y hay tipos con combinaciones no válidas, como un `bool` que no sea 0 ni 1. El orden de los campos de una `struct` no está fijado si no se pide.',
    },
    cuda: { como: 'La de C++, con los mismos tamaños y el mismo orden de bytes en la CPU y en la GPU.' },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Son los bytes de un objeto. Un resultado que no se guarda en ninguno no la tiene.',
    },
    {
      termino: 'almacenamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'El almacenamiento es el sitio, y la representación, lo que hay escrito en él en un momento dado.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.1, párr. 4 y 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1, párr. 4' },
  ],
});
