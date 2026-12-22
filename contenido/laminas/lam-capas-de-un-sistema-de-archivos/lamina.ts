import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const vfs = (lugar: string): Cita => ({ recurso: '03-especificacion-2025-kdoc-vfs', lugar });
const PILA: Cita = { recurso: '03-libro-2023-ostep-36-file-devices', lugar: 'fig. 36.4' };
const ABIERTOS: Cita = { recurso: '03-libro-2023-ostep-39-file-intro', lugar: '§39.5, p. 7' };

const lamina: Lamina = {
  id: 'lam-capas-de-un-sistema-de-archivos',
  titulo: 'Las capas entre `read` y los bytes',
  pregunta:
    '¿Cómo puede la misma llamada leer un archivo de un disco, uno que está en la memoria y uno que no está en ningún sitio?',
  omite: [
    'Linux trae varias decenas de sistemas de archivos. Aquí hay tres, uno de cada clase.',
    'La capa de bloques ordena y junta los pedidos antes de mandarlos, y aquí se ve de una pieza.',
    'Las comprobaciones de permisos y los candados que evitan que dos procesos se estorben no salen.',
  ],
  fuentes: [vfs('Overview of the Linux Virtual File System'), PILA, ABIERTOS],
  piezas: [
    {
      id: 'proceso',
      padre: null,
      nombre: 'Un proceso',
      categoria: 'implementacion',
      queEs: 'El programa que pide bytes. Solo conoce un número y la llamada `read`.',
      porQue: 'Se escribió sin saber dónde estarían los archivos que iba a leer.',
      capitulo: 'procesos',
    },
    {
      id: 'proceso/descriptor',
      padre: 'proceso',
      nombre: 'El descriptor 3',
      ingles: 'file descriptor',
      categoria: 'implementacion',
      queEs: 'El número que devolvió `open`, que es una casilla de la tabla del proceso.',
      porQue:
        'El proceso no puede tener la dirección de algo que vive en el núcleo, y con un número le basta.',
      sinElla: '`read` no sabría de qué archivo se le habla.',
      termino: 'descriptor-de-archivo',
      cita: ABIERTOS,
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'La capa común',
      ingles: 'virtual file system, VFS',
      categoria: 'implementacion',
      queEs: 'La parte del núcleo que atiende `open`, `read` y las demás para cualquier sistema de archivos.',
      porQue:
        'Sin un sitio común, cada programa tendría que saber leer ext4, FAT y lo que se inventara el año siguiente.',
      cita: vfs('Introduction'),
    },
    {
      id: 'comun/abierto',
      padre: 'comun',
      nombre: 'El archivo abierto',
      ingles: 'file object',
      categoria: 'implementacion',
      queEs: 'Lo que el núcleo recuerda de cada `open`, con la posición por la que se va leyendo.',
      porQue: 'Dos programas pueden leer el mismo archivo, cada uno por su sitio.',
      sinElla: 'El descriptor no llevaría a nada, y cada `read` tendría que decir desde qué byte.',
      detalle: [
        'Mientras existe, el inodo sigue en uso. Por eso un archivo borrado se puede seguir leyendo si alguien lo tenía abierto.',
      ],
      cita: vfs('The File Object'),
    },
    {
      id: 'comun/entrada',
      padre: 'comun',
      nombre: 'La entrada de directorio',
      ingles: 'dentry',
      categoria: 'implementacion',
      queEs: 'Un nombre ya buscado, con el inodo al que lleva.',
      porQue: 'Buscar un nombre en el disco cuesta varias lecturas, y los mismos nombres se piden sin parar.',
      sinElla: 'Cada `open` recorrería la ruta entera desde la raíz.',
      detalle: ['Vive solo en la memoria y nunca se escribe en el disco.'],
      cita: vfs('Directory Entry Cache (dcache)'),
    },
    {
      id: 'comun/inodo',
      padre: 'comun',
      nombre: 'El inodo en la memoria',
      ingles: 'inode object',
      categoria: 'implementacion',
      queEs: 'La ficha de un archivo que se está usando.',
      porQue:
        'Todos los que usan el archivo tienen que ver el mismo tamaño y los mismos permisos, se llame como se llame cada nombre.',
      sinElla: 'El archivo abierto no sabría qué archivo es ni qué funciones le tocan.',
      detalle: [
        'Los de ext4 son una copia de los del disco, y sus cambios se escriben después. Los de `/proc` existen solo aquí.',
      ],
      termino: 'inodo',
      cita: vfs('The Inode Object'),
    },
    {
      id: 'comun/tabla',
      padre: 'comun',
      nombre: 'La tabla de funciones',
      ingles: 'struct file_operations',
      categoria: 'implementacion',
      queEs: 'Una lista con la dirección de la función que lee, la que escribe y una por cada operación más.',
      porQue:
        'La capa común tiene que llamar a código que no conoce, y que quizá se escribió diez años después que ella.',
      sinElla: 'Habría que añadir un caso a cada llamada del núcleo por cada sistema de archivos nuevo.',
      detalle: ['Cada sistema de archivos trae la suya. El archivo abierto la toma de su inodo.'],
      capitulo: 'datos-y-operaciones',
      cita: vfs('struct file_operations'),
    },
    {
      id: 'concretos',
      padre: null,
      nombre: 'Los sistemas de archivos',
      categoria: 'implementacion',
      queEs: 'El código que sabe dónde están de verdad los bytes de cada clase de archivo.',
      porQue: 'Un disco, la memoria y el propio núcleo guardan las cosas de maneras que no se parecen.',
      termino: 'sistema-de-archivos',
    },
    {
      id: 'concretos/ext4',
      padre: 'concretos',
      nombre: 'ext4',
      categoria: 'implementacion',
      queEs: 'El de los discos de casi cualquier Linux, nieto del ext2 de este capítulo.',
      porQue: 'Hay que repartir los bloques de un disco y volver a encontrarlos.',
      sinElla: 'Los bloques del disco seguirían llenos, y nadie sabría de qué archivo es cada uno.',
    },
    {
      id: 'concretos/proc',
      padre: 'concretos',
      nombre: 'proc',
      categoria: 'implementacion',
      queEs: 'Archivos que el núcleo redacta en el momento en que alguien los lee.',
      porQue:
        'Las herramientas que miran el sistema, como `ps`, pueden leerlo con `open` y `read` sin una llamada nueva para cada dato.',
      detalle: ['Sus inodos anuncian un tamaño de cero, porque el texto aún no existe.'],
    },
    {
      id: 'concretos/tmpfs',
      padre: 'concretos',
      nombre: 'tmpfs',
      categoria: 'implementacion',
      queEs: 'Archivos que viven en la memoria y desaparecen al apagar, como los de `/dev/shm`.',
      porQue: 'Mucho de lo que se guarda en un archivo solo hace falta un rato.',
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'La caché de páginas',
      ingles: 'page cache',
      categoria: 'implementacion',
      queEs: 'Páginas de la memoria con trozos de archivos.',
      porQue: 'El disco es miles de veces más lento, y lo que se ha leído una vez se suele volver a leer.',
      sinElla:
        'Cada `read` de un archivo de disco esperaría al disco, y tmpfs no tendría dónde guardar nada.',
      termino: 'cache-de-paginas',
      capitulo: 'archivos-en-memoria',
    },
    {
      id: 'bloques',
      padre: null,
      nombre: 'La capa de bloques',
      ingles: 'generic block layer',
      categoria: 'implementacion',
      queEs: 'Recibe «lee el bloque 12» y se lo pasa al controlador del aparato que toque.',
      porQue: 'ext4 funciona igual en un disco que gira, en un SSD y en un lápiz USB sin saber cuál es.',
      sinElla: 'ext4 tendría que hablar el idioma de cada aparato.',
      cita: PILA,
    },
    {
      id: 'aparato',
      padre: null,
      nombre: 'El disco',
      categoria: 'implementacion',
      queEs: 'Una fila de bloques con número. No sabe qué es un archivo.',
      porQue: 'La memoria principal se borra al quitarle la corriente.',
      sinElla: 'ext4 no tendría dónde guardar. A `proc` y a tmpfs no les pasaría nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'proceso/descriptor',
      hacia: 'comun/abierto',
      explicacion:
        'La casilla 3 de la tabla del proceso lleva a esta ficha, y otra casilla puede llevar a la misma.',
    },
    {
      tipo: 'necesita',
      desde: 'comun/abierto',
      hacia: 'comun/inodo',
      explicacion: 'De él salen el tamaño, los permisos y las funciones que se van a usar.',
    },
    {
      tipo: 'apunta',
      desde: 'comun/entrada',
      hacia: 'comun/inodo',
      explicacion: 'Dos nombres del mismo archivo son dos entradas que llevan al mismo inodo.',
    },
    {
      tipo: 'describe',
      desde: 'comun/tabla',
      hacia: 'comun/inodo',
      explicacion:
        'Dice con qué funciones se trabaja con él. La pone el sistema de archivos al crear el inodo.',
    },
    {
      tipo: 'controla',
      desde: 'comun/tabla',
      hacia: 'concretos/ext4',
      explicacion:
        'Si el archivo es de ext4, la dirección que hay en la casilla de leer es de una función suya.',
    },
    {
      tipo: 'controla',
      desde: 'comun/tabla',
      hacia: 'concretos/proc',
      explicacion: 'Si es de `/proc`, en la misma casilla hay otra función, que compone el texto.',
    },
    {
      tipo: 'controla',
      desde: 'comun/tabla',
      hacia: 'concretos/tmpfs',
      explicacion: 'Si es de `/dev/shm`, la función busca la página en la memoria y no conoce ningún disco.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache',
      hacia: 'concretos/ext4',
      explicacion: 'Si la página ya estaba en la memoria, la lectura termina aquí.',
    },
    {
      tipo: 'necesita',
      desde: 'concretos/tmpfs',
      hacia: 'cache',
      explicacion:
        'Sus páginas son el archivo, y no hay otra copia. Si falta memoria, el núcleo puede llevarlas al espacio de intercambio.',
    },
    {
      tipo: 'traduce',
      desde: 'concretos/ext4',
      hacia: 'bloques',
      explicacion:
        'Convierte «el trozo 3 de este archivo» en un número de bloque, mirando los tramos del inodo.',
    },
    {
      tipo: 'necesita',
      desde: 'concretos/ext4',
      hacia: 'bloques',
      explicacion: 'Pide bloques por su número y no sabe hablar con ningún aparato.',
    },
    {
      tipo: 'necesita',
      desde: 'bloques',
      hacia: 'aparato',
      explicacion: 'Le manda los pedidos y espera su aviso.',
    },
    {
      tipo: 'alimenta',
      desde: 'aparato',
      hacia: 'cache',
      explicacion: 'Deja el bloque leído en una página de la memoria, y de ahí se copia al programa.',
    },
  ],
  recorridos: [
    {
      id: 'del-disco',
      titulo: 'Leer por primera vez un archivo del disco',
      pasos: [
        { pieza: 'proceso/descriptor', texto: 'El programa llama a `read` con el número 3 y un búfer.' },
        {
          pieza: 'comun/abierto',
          texto: 'La casilla 3 lleva al archivo abierto, que dice por qué byte se iba.',
        },
        {
          pieza: 'comun/tabla',
          texto: 'La capa común mira la casilla de leer y llama a la función que hay.',
        },
        { pieza: 'concretos/ext4', texto: 'Es de ext4, que calcula qué trozo del archivo se ha pedido.' },
        { pieza: 'cache', texto: 'Ese trozo no está en la memoria todavía.' },
        { pieza: 'bloques', texto: 'ext4 mira en qué bloque está y lo pide por su número.' },
        { pieza: 'aparato', texto: 'El disco lo entrega. El proceso lleva todo este rato dormido.' },
        { pieza: 'cache', texto: 'El bloque queda en una página, y de ahí se copian los bytes al búfer.' },
        {
          pieza: 'proceso/descriptor',
          texto: '`read` vuelve y dice cuántos bytes ha dejado en el búfer. El programa sigue.',
        },
      ],
    },
    {
      id: 'otra-vez',
      titulo: 'Volver a leer el mismo trozo',
      pasos: [
        { pieza: 'proceso/descriptor', texto: 'Es la misma llamada, quizá desde otro programa.' },
        { pieza: 'comun/abierto', texto: 'El archivo abierto lleva a la misma tabla.' },
        { pieza: 'concretos/ext4', texto: 'ext4 busca el trozo en la memoria antes que en el disco.' },
        { pieza: 'cache', texto: 'Está. Se copia al búfer, sin tocar las dos capas de abajo.' },
        {
          pieza: 'proceso/descriptor',
          texto: '`read` vuelve con lo mismo que la primera vez, y mucho antes.',
        },
      ],
    },
    {
      id: 'de-proc',
      titulo: 'Leer `/proc/version`',
      pasos: [
        { pieza: 'proceso/descriptor', texto: 'Para el programa no hay ninguna diferencia.' },
        { pieza: 'comun/abierto', texto: 'La capa común hace lo mismo que antes, hasta llegar a la tabla.' },
        { pieza: 'comun/tabla', texto: 'En la casilla de leer hay otra dirección.' },
        {
          pieza: 'concretos/proc',
          texto: 'La función escribe la versión del núcleo en el búfer. No ha habido ni caché ni disco.',
        },
        { pieza: 'proceso/descriptor', texto: '`read` vuelve, y el programa no sabe de dónde ha salido.' },
      ],
    },
  ],
};

export default lamina;
