import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const OSTEP = '03-libro-2023-ostep-40-file-implementation';

const tramo = (columna: number, columnaFinal: number) =>
  [{ linea: 1, columna, lineaFinal: 1, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-entrada-de-directorio',
  titulo: 'Los dieciséis bytes que llaman nota.txt al inodo 13',
  pregunta: '¿Qué dice cada byte de una entrada de directorio?',
  gramatica: 'txt',
  texto: '0d 00 00 00 10 00 08 01 6e 6f 74 61 2e 74 78 74\n',
  seLee:
    'Inodo 13. La entrada siguiente está 16 bytes más allá. El nombre tiene 8 letras. Es un archivo corriente. Se llama nota.txt.',
  tramos: {
    entrada: tramo(1, 48),
    'entrada/inodo': tramo(1, 12),
    'entrada/largo': tramo(13, 18),
    'entrada/letras': tramo(19, 21),
    'entrada/tipo': tramo(22, 24),
    'entrada/nombre': tramo(25, 48),
    'entrada/nombre/punto': tramo(37, 39),
  },
  piezas: [
    {
      id: 'entrada',
      padre: null,
      nombre: 'La entrada entera',
      categoria: 'implementacion',
      queEs: 'Una pareja de nombre y número de inodo, con lo justo para saltar a la siguiente.',
      porQue:
        'El inodo no sabe cómo se llama, y quien busca un archivo solo sabe su nombre. Hace falta apuntar en algún sitio que lo uno corresponde a lo otro.',
      cita: { recurso: OSTEP, lugar: '§40.4, p. 8' },
    },
    {
      id: 'entrada/inodo',
      padre: 'entrada',
      nombre: 'El número de inodo',
      categoria: 'implementacion',
      queEs: 'Cuatro bytes con el de menor peso delante: `0d 00 00 00` es 13.',
      porQue: 'Con él y con lo que dice el superbloque se calcula en qué byte del disco empieza el inodo.',
      sinElla:
        'Habría un nombre que no lleva a ninguna parte. Un cero aquí significa eso mismo, que la entrada está vacía.',
      termino: 'inodo',
    },
    {
      id: 'entrada/largo',
      padre: 'entrada',
      nombre: 'Cuánto ocupa la entrada',
      categoria: 'implementacion',
      queEs: 'Dos bytes: `10 00` es 16. Sumados a la posición de esta entrada dan la de la siguiente.',
      porQue: 'Los nombres no miden todos lo mismo, así que hay que decir dónde acaba cada entrada.',
      detalle: [
        'Es un múltiplo de cuatro. Los ocho bytes del principio y los ocho del nombre suman 16 justos, y con un nombre de nueve letras serían 20.',
        'La última entrada del bloque dice aquí un número mucho mayor, para llegar hasta el final. Al borrar un archivo se suma lo que ocupaba al de la entrada anterior. Si era la primera del bloque no hay ninguna delante, y entonces se le pone un cero en el número de inodo.',
      ],
    },
    {
      id: 'entrada/letras',
      padre: 'entrada',
      nombre: 'Cuántos bytes mide el nombre',
      categoria: 'implementacion',
      queEs: 'Un byte: 8.',
      porQue: 'El nombre no termina en un cero, así que hay que decir hasta dónde llega.',
      sinElla: 'No se sabría dónde acaba el nombre y dónde empieza el relleno.',
      detalle: [
        'En un solo byte cabe como mucho el 255, y ese es el tope de lo que puede medir un nombre en ext2 y en ext4. Una `ñ` o una vocal con tilde ocupan dos.',
      ],
    },
    {
      id: 'entrada/tipo',
      padre: 'entrada',
      nombre: 'Qué clase de archivo es',
      categoria: 'implementacion',
      queEs: 'Un byte: 1 es un archivo corriente, 2 un directorio y 7 un enlace simbólico.',
      porQue:
        'Es una copia de algo que ya está en el inodo. Ahorra ir a leerlo cuando solo se quiere saber qué hay en un directorio.',
    },
    {
      id: 'entrada/nombre',
      padre: 'entrada',
      nombre: 'El nombre',
      categoria: 'implementacion',
      queEs:
        'Las ocho letras de `nota.txt`. Estas caben en un byte cada una, y las que llevan tilde necesitan dos.',
      porQue: 'Es lo único de todo el disco que escribió una persona para acordarse de su archivo.',
      sinElla: 'El archivo seguiría entero, pero nadie sabría pedirlo.',
      detalle: [
        'El sistema de archivos admite cualquier byte menos el de la barra y el cero. Qué letra es cada byte lo decide quien lo lee.',
      ],
    },
    {
      id: 'entrada/nombre/punto',
      padre: 'entrada/nombre',
      nombre: 'El punto',
      categoria: 'implementacion',
      queEs: 'Una letra más del nombre, la `2e`.',
      porQue:
        'Para el sistema de archivos no separa nada. La extensión es una costumbre entre programas y personas.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'entrada/letras',
      hacia: 'entrada/nombre',
      explicacion: 'Dice cuántos de los bytes que siguen son del nombre.',
    },
    {
      tipo: 'necesita',
      desde: 'entrada/nombre',
      hacia: 'entrada/letras',
      explicacion: 'Sin ella no se sabe dónde termina.',
    },
    {
      tipo: 'necesita',
      desde: 'entrada/nombre',
      hacia: 'entrada/inodo',
      explicacion: 'Un nombre sirve para algo mientras haya un inodo al que lleve.',
    },
    {
      tipo: 'describe',
      desde: 'entrada/largo',
      hacia: 'entrada',
      explicacion: 'Cuenta los bytes de la entrada entera, con el relleno.',
    },
    {
      tipo: 'describe',
      desde: 'entrada/tipo',
      hacia: 'entrada/inodo',
      explicacion: 'Adelanta lo que se encontrará quien vaya a leer ese inodo.',
    },
    {
      tipo: 'alimenta',
      desde: 'entrada/nombre/punto',
      hacia: 'entrada/letras',
      explicacion: 'Cuenta como uno más de los ocho bytes.',
    },
  ],
  recorridos: [
    {
      id: 'buscar-un-nombre',
      titulo: 'Lo que mira el núcleo al buscar nota.txt',
      pasos: [
        { pieza: 'entrada/inodo', texto: 'No es cero, así que la entrada está en uso.' },
        {
          pieza: 'entrada/letras',
          texto: 'Son ocho bytes, los mismos que mide lo que busca. Merece la pena comparar.',
        },
        { pieza: 'entrada/nombre', texto: 'Las compara una a una. Coinciden, y se queda con el 13.' },
        {
          pieza: 'entrada/largo',
          texto: 'Si no hubieran coincidido, saltaría 16 bytes y volvería a empezar.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: OSTEP, lugar: '§40.4, p. 8' }],
};

export default diseccion;
