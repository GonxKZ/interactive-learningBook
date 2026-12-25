import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const HELLERSTEIN = '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system';
const SQLITE = 'sqlite-2024-documentacion-3-46-1';
const VIDA: Cita = { recurso: HELLERSTEIN, lugar: '§1.1, pp. 4-7' };
const MARCOS: Cita = { recurso: HELLERSTEIN, lugar: '§5.3, pp. 74-75' };
const FIJAR: Cita = { recurso: HELLERSTEIN, lugar: '§5.3, p. 75' };
const ARBOL: Cita = { recurso: SQLITE, lugar: '`fileformat2.html`, §1.6' };
const PAGINA: Cita = { recurso: SQLITE, lugar: '`fileformat2.html`, §1.6, «B-tree Page Header Format»' };
const FILA: Cita = { recurso: SQLITE, lugar: '`fileformat2.html`, §2.1' };

const piezas: readonly Pieza[] = [
  {
    id: 'consulta',
    padre: null,
    nombre: 'La consulta',
    categoria: 'implementacion',
    queEs: 'Pide la reserva 738 214.',
    porQue: 'Alguien quiere saber quién va en ese asiento. No dice en qué página está ni cómo encontrarla.',
    cita: VIDA,
  },
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla de páginas en memoria',
    ingles: 'page table',
    categoria: 'implementacion',
    queEs: 'Dice en qué marco está cada página que hay en la memoria.',
    porQue: 'Se mira antes de cada lectura. Si la página está, no se toca el disco.',
    sinElla: 'Habría que mirar los marcos uno a uno.',
    detalle: [
      'Se parece a la tabla de páginas del procesador en el nombre y en para qué sirve. Esta la lleva la base de datos, y es una tabla hash.',
    ],
    cita: MARCOS,
  },
  {
    id: 'marcos',
    padre: null,
    nombre: 'Los marcos',
    ingles: 'buffer pool',
    categoria: 'implementacion',
    queEs: 'Trozos de memoria de 4096 bytes. Cada uno tiene dentro una página, igual que está en el disco.',
    porQue: 'Solo se puede leer lo que está en la memoria, y no caben todas las páginas.',
    termino: 'buffer-pool',
    cita: MARCOS,
  },
  {
    id: 'marcos/raiz',
    padre: 'marcos',
    nombre: 'La página 2',
    categoria: 'implementacion',
    cifras: [{ nombre: 'Claves', valor: '21', categoria: 'observacion' }],
    queEs: 'La raíz. Tiene 21 claves y 22 hijos, y todas las búsquedas pasan por ella.',
    porQue: 'Dice en cuál de sus hijos seguir. Como se usa siempre, no sale nunca de la memoria.',
    cita: ARBOL,
  },
  {
    id: 'marcos/nodo',
    padre: 'marcos',
    nombre: 'La página 6572',
    categoria: 'implementacion',
    cifras: [{ nombre: 'Claves', valor: '397', categoria: 'observacion' }],
    queEs: 'Un nodo con 397 claves, de la 737 750 a la 783 467.',
    porQue: 'Reduce la búsqueda a una sola hoja de las 398 que cuelgan de él.',
    cita: ARBOL,
  },
  {
    id: 'marcos/hoja',
    padre: 'marcos',
    nombre: 'La página 6408',
    categoria: 'implementacion',
    queEs: 'Una hoja con 113 filas, de la 738 211 a la 738 323.',
    porQue: 'Aquí está la fila, y no hay más páginas que leer.',
    termino: 'pagina-con-ranuras',
    cita: ARBOL,
  },
  {
    id: 'marcos/hoja/ranuras',
    padre: 'marcos/hoja',
    nombre: 'Las ranuras',
    ingles: 'slot array',
    categoria: 'implementacion',
    queEs: '113 números de dos bytes, detrás de una cabecera de 8. La ranura 3 dice 3969.',
    porQue:
      'Están en el orden de las claves y miden todas lo mismo, así que se puede buscar saltando a la de en medio.',
    sinElla: 'Las filas no miden lo mismo, y no se sabría dónde empieza la siguiente sin leer las de antes.',
    cita: PAGINA,
  },
  {
    id: 'marcos/hoja/hueco',
    padre: 'marcos/hoja',
    nombre: 'Lo que queda libre',
    categoria: 'implementacion',
    queEs: '37 bytes, del 234 al 270.',
    porQue:
      'Las ranuras crecen hacia aquí por un lado y las filas por el otro. Cuando se encuentran, la página está llena.',
    cita: PAGINA,
  },
  {
    id: 'marcos/hoja/fila',
    padre: 'marcos/hoja',
    nombre: 'La fila',
    categoria: 'implementacion',
    queEs: '28 bytes, del 3969 al 3996. Pablo Gil, en el 23E del EX3520.',
    porQue: 'Es lo único que se había pedido. Para llegar a ella se han leído 12 288 bytes.',
    cita: FILA,
  },
  {
    id: 'marcos/fijada',
    padre: 'marcos',
    nombre: 'Cuántos la están usando',
    ingles: 'pin count',
    categoria: 'implementacion',
    queEs: 'Un contador por marco. El de la hoja vale 1 mientras se lee la fila.',
    porQue: 'Una página con alguien dentro no se puede echar de su marco.',
    sinElla: 'Otra página podría meterse en el marco a media lectura, y se leería una fila de otro vuelo.',
    termino: 'pagina-fijada',
    cita: FIJAR,
  },
  {
    id: 'disco',
    padre: null,
    nombre: 'El archivo',
    ingles: 'database file',
    categoria: 'implementacion',
    queEs: '12 352 páginas seguidas en `reservas.db`. La 6408 empieza en el byte 26 243 072.',
    porQue: 'Aquí están todas, también cuando se va la luz.',
    detalle: ['Donde empieza una página se sabe multiplicando. 6407 por 4096 son 26 243 072.'],
    cita: PAGINA,
  },
];

const lamina: Lamina = {
  id: 'lam-de-la-consulta-al-byte',
  titulo: 'De una consulta a los 28 bytes de una fila',
  pregunta:
    '¿Por dónde pasa una consulta hasta llegar a los bytes de una fila, y cuáles de esos sitios son el disco?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'consulta',
      hacia: 'tabla',
      explicacion: 'Lo primero que se pide es la página de la raíz.',
    },
    {
      tipo: 'apunta',
      desde: 'tabla',
      hacia: 'marcos/raiz',
      explicacion: 'Está en la memoria, como casi siempre.',
    },
    { tipo: 'apunta', desde: 'tabla', hacia: 'marcos/nodo', explicacion: 'Si no estaba, se acaba de leer.' },
    { tipo: 'apunta', desde: 'tabla', hacia: 'marcos/hoja', explicacion: 'La última que hace falta.' },
    {
      tipo: 'apunta',
      desde: 'marcos/raiz',
      hacia: 'marcos/nodo',
      explicacion: 'Con el número 6572, que no es una dirección. Hay que volver a preguntar a la tabla.',
    },
    {
      tipo: 'apunta',
      desde: 'marcos/nodo',
      hacia: 'marcos/hoja',
      explicacion: 'Con el número 6408, y otra vez por la tabla.',
    },
    {
      tipo: 'apunta',
      desde: 'marcos/hoja/ranuras',
      hacia: 'marcos/hoja/fila',
      explicacion: 'La ranura 3 dice que empieza en el byte 3969.',
    },
    {
      tipo: 'compite',
      desde: 'marcos/hoja/ranuras',
      hacia: 'marcos/hoja/hueco',
      explicacion: 'Cada fila nueva se lleva dos bytes para su ranura.',
    },
    {
      tipo: 'protege',
      desde: 'marcos/fijada',
      hacia: 'marcos/hoja',
      explicacion: 'Mientras no sea cero, la página no se mueve de ahí.',
    },
    { tipo: 'copia', desde: 'disco', hacia: 'marcos/hoja', explicacion: 'Los 4096 bytes, tal como están.' },
    { tipo: 'copia', desde: 'disco', hacia: 'marcos/nodo', explicacion: 'También sin cambiarle nada.' },
    { tipo: 'copia', desde: 'disco', hacia: 'marcos/raiz', explicacion: 'Se leyó una vez, al principio.' },
  ],
  recorridos: [
    {
      id: 'la-primera-vez',
      titulo: 'Con la memoria vacía',
      pasos: [
        { pieza: 'consulta', texto: 'Hace falta la fila 738 214.' },
        {
          pieza: 'tabla',
          texto: 'La página 2 no está. Se lee del disco y se apunta en qué marco ha quedado.',
        },
        { pieza: 'marcos/raiz', texto: 'La clave cae entre dos de las suyas, y ese hijo es la 6572.' },
        {
          pieza: 'marcos/nodo',
          texto: 'Tampoco estaba. Entre sus 397 claves se encuentra que toca la 6408.',
        },
        { pieza: 'marcos/hoja', texto: 'La tercera lectura, y la última.' },
        { pieza: 'marcos/hoja/ranuras', texto: 'La ranura 3.' },
        { pieza: 'marcos/hoja/fila', texto: 'Pablo Gil.' },
      ],
    },
    {
      id: 'la-segunda',
      titulo: 'Otra vez, un momento después',
      pasos: [
        { pieza: 'consulta', texto: 'La fila 738 220, que está en la misma hoja.' },
        { pieza: 'tabla', texto: 'Las tres páginas están en la memoria. No hay que leer nada del disco.' },
        { pieza: 'marcos/hoja/ranuras', texto: 'Solo cambia la ranura.' },
      ],
    },
    {
      id: 'echarla',
      titulo: 'Hace falta un marco',
      pasos: [
        { pieza: 'tabla', texto: 'Piden una página que no está, y todos los marcos están ocupados.' },
        { pieza: 'marcos/fijada', texto: 'Con las que están en uso no se cuenta.' },
        {
          pieza: 'marcos/hoja',
          texto: 'Esta hace rato que nadie la usa. No se ha cambiado, así que se puede tirar.',
        },
        { pieza: 'disco', texto: 'Sigue estando aquí, igual que antes.' },
      ],
    },
  ],
  omite: [
    'Lo que pasa antes, desde que llega el texto en SQL hasta que se decide buscar por el número.',
    'La caché de archivos del sistema, que está entre los marcos y el disco y puede tener otra copia de la página.',
    'Las 12 352 fichas del archivo. En el cajón hay una por cada 64 páginas, y los marcos de una base de datos son miles.',
  ],
  fuentes: [VIDA, MARCOS, FIJAR, ARBOL, PAGINA, FILA],
};

export default lamina;
