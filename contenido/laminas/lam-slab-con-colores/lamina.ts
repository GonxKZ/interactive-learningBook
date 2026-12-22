import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const BONWICK = '04-paper-1994-bonwick-slab-1994';
const COLORES: Cita = { recurso: BONWICK, lugar: '§4.3' };
const PEQUENOS: Cita = { recurso: BONWICK, lugar: '§3.2.2' };
const ZEN4: Cita = { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.2' };

/** Lo que tienen los dos tipos de slab, que solo se distinguen en dónde empiezan sus objetos. */
function dentroDe(padre: 'slab-recto' | 'slab-corrido', primerByte: number): readonly Pieza[] {
  return [
    {
      id: `${padre}/primero`,
      padre,
      nombre: 'El primer objeto',
      categoria: 'ilustracion',
      queEs: `Un objeto de 200 bytes que empieza en el byte ${primerByte} de su página.`,
      porQue:
        'Es uno más, y está aparte porque su primera línea es la que se pelea por un sitio en la caché. En un inodo o en un proceso, los campos que más se usan suelen ir al principio.',
      cifras: [
        { nombre: 'Primera línea', valor: `la ${primerByte / 64} de la página`, categoria: 'ilustracion' },
        { nombre: 'Tamaño', valor: '200 bytes', categoria: 'ilustracion', cita: COLORES },
      ],
    },
    {
      id: `${padre}/objetos`,
      padre,
      nombre: 'Los demás objetos',
      categoria: 'ilustracion',
      queEs: 'Otros diecinueve objetos iguales, pegados uno al otro.',
      porQue:
        'Con todos del mismo tamaño, cualquier hueco sirve para cualquier petición y no hacen falta cabeceras.',
      familia: { cuantas: 19, seDistinguenPor: 'el byte en el que empiezan, de 200 en 200' },
      cita: COLORES,
    },
    {
      id: `${padre}/ficha`,
      padre,
      nombre: 'La ficha del slab',
      ingles: 'slab data',
      categoria: 'ilustracion',
      queEs: 'Los últimos 32 bytes de la página, con la lista de huecos y la cuenta de objetos en uso.',
      porQue:
        'Al estar en un sitio fijo se encuentra sin buscar. Se borran los doce bits de abajo de la dirección de un objeto y se le suma siempre lo mismo.',
      sinElla:
        'Al liberar un objeto no se sabría en qué lista ponerlo, ni si su página ha quedado vacía y se puede devolver.',
      cifras: [{ nombre: 'Tamaño', valor: '32 bytes', categoria: 'ilustracion', cita: COLORES }],
      cita: PEQUENOS,
    },
  ];
}

const piezas: readonly Pieza[] = [
  {
    id: 'cache-de-objetos',
    padre: null,
    nombre: 'La caché de objetos',
    ingles: 'object cache',
    categoria: 'implementacion',
    queEs: 'La lista de los slabs que guardan un mismo tipo de objeto, con el color que le toca al próximo.',
    porQue: 'Cada tipo tiene su tamaño y su manera de construirse, así que cada uno lleva sus propios slabs.',
    termino: 'slab',
    cita: { recurso: BONWICK, lugar: '§3' },
  },
  {
    id: 'slab-recto',
    padre: null,
    nombre: 'Un slab que empieza en el byte 0',
    categoria: 'ilustracion',
    queEs: 'Una página de 4096 bytes con sus veinte objetos al principio.',
    porQue: 'Es como quedan los slabs si nadie se preocupa de moverlos.',
    familia: { cuantas: 2, seDistinguenPor: 'la página que ocupan' },
    termino: 'slab',
    cita: COLORES,
  },
  ...dentroDe('slab-recto', 0),
  {
    id: 'slab-recto/sobra',
    padre: 'slab-recto',
    nombre: 'Lo que sobra',
    categoria: 'ilustracion',
    queEs: 'Los 64 bytes que quedan sin usar entre el último objeto y la ficha.',
    porQue: 'Veinte objetos de 200 bytes y una ficha de 32 ocupan 4032, y la página tiene 4096.',
    cita: COLORES,
  },
  {
    id: 'slab-corrido',
    padre: null,
    nombre: 'Un slab corrido una línea',
    categoria: 'ilustracion',
    queEs: 'Otra página igual, con los objetos 64 bytes más adelante.',
    porQue:
      'Sus objetos van a parar a otros conjuntos de la caché y dejan de pelearse con los del slab de al lado.',
    familia: { cuantas: 2, seDistinguenPor: 'la página que ocupan' },
    termino: 'slab',
    cita: COLORES,
  },
  {
    id: 'slab-corrido/desplazamiento',
    padre: 'slab-corrido',
    nombre: 'El color',
    ingles: 'color',
    categoria: 'implementacion',
    queEs: 'Los bytes que se dejan delante del primer objeto. Aquí son 64, una línea entera.',
    porQue:
      'Son los mismos que en el otro slab sobraban detrás. Moverlos al principio no gasta memoria y cambia de conjunto a todos los objetos.',
    detalle: [
      'En el ejemplo de Bonwick el color crece de 8 en 8 bytes, así que hay nueve colores, de 0 a 64. En una caché con líneas de 64 bytes, mover un objeto 8 casi nunca lo cambia de línea. Por eso aquí se mueve una línea entera, y solo hay dos colores.',
    ],
    sinElla: 'Los primeros objetos de todos los slabs irían al conjunto 0.',
    cita: COLORES,
  },
  ...dentroDe('slab-corrido', 64),
  {
    id: 'indice',
    padre: null,
    nombre: 'Los bits 6 a 11 de la dirección',
    ingles: 'index',
    categoria: 'implementacion',
    queEs: 'El número de línea dentro de la página, de 0 a 63. La caché lo usa para elegir el conjunto.',
    porQue:
      'Mirar en un solo conjunto es mucho más rápido que mirar en la caché entera, y estos bits se leen de la dirección sin hacer ninguna cuenta.',
    sinElla: 'La caché no sabría en qué conjunto mirar.',
    cita: ZEN4,
  },
  {
    id: 'l1',
    padre: null,
    nombre: 'La caché de datos L1',
    categoria: 'implementacion',
    queEs: 'Los 32 KiB más cercanos al núcleo, en 64 conjuntos de ocho líneas.',
    porQue: 'Lo que está aquí llega en unos pocos ciclos.',
    termino: 'cache',
    cifras: [
      { nombre: 'Tamaño', valor: '32 KiB', categoria: 'implementacion', matiz: 'en Zen 4', cita: ZEN4 },
      { nombre: 'Vías', valor: '8', categoria: 'implementacion', matiz: 'en Zen 4', cita: ZEN4 },
    ],
    cita: ZEN4,
  },
  {
    id: 'l1/conjunto-0',
    padre: 'l1',
    nombre: 'El conjunto 0',
    categoria: 'implementacion',
    queEs: 'Las ocho plazas a las que puede ir una línea que empieza donde empieza una página.',
    porQue: 'Sin colores, aquí caen los primeros objetos de todos los slabs. El noveno echa a alguno.',
    cita: ZEN4,
  },
  {
    id: 'l1/conjunto-1',
    padre: 'l1',
    nombre: 'El conjunto 1',
    categoria: 'implementacion',
    queEs: 'Las ocho plazas de la línea siguiente de cada página.',
    porQue: 'Con dos colores, la mitad de los primeros objetos vienen aquí, y caben el doble de slabs.',
    cita: ZEN4,
  },
  {
    id: 'l1/los-demas',
    padre: 'l1',
    nombre: 'Los otros 62 conjuntos',
    categoria: 'implementacion',
    queEs: 'El resto de la caché, que no puede guardar la primera línea de ninguno de estos slabs.',
    porQue:
      'Ninguna línea se guarda fuera de su conjunto, aunque los demás estén vacíos. Por eso la caché se queda corta con 1 KiB de datos.',
    familia: { cuantas: 62, seDistinguenPor: 'los bits 6 a 11 de las direcciones que guardan' },
    cita: ZEN4,
  },
];

const lamina: Lamina = {
  id: 'lam-slab-con-colores',
  titulo: 'Dos colores para los mismos slabs',
  pregunta:
    '¿Por qué cuatro slabs que empiezan igual se estorban en la caché, y cómo se arregla sin gastar memoria?',
  metros: 0.7,
  piezas,
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'cache-de-objetos',
      hacia: 'slab-recto',
      explicacion: 'Están en su lista, el primero y el tercero.',
    },
    {
      tipo: 'apunta',
      desde: 'cache-de-objetos',
      hacia: 'slab-corrido',
      explicacion: 'Están en su lista, el segundo y el cuarto.',
    },
    {
      tipo: 'controla',
      desde: 'cache-de-objetos',
      hacia: 'slab-corrido/desplazamiento',
      explicacion: 'Decide el color de cada slab al crearlo, por turnos.',
      cita: COLORES,
    },
    {
      tipo: 'describe',
      desde: 'slab-recto/ficha',
      hacia: 'slab-recto/objetos',
      explicacion: 'Dice cuáles están libres.',
    },
    {
      tipo: 'describe',
      desde: 'slab-corrido/ficha',
      hacia: 'slab-corrido/objetos',
      explicacion: 'Dice cuáles están libres.',
    },
    {
      tipo: 'necesita',
      desde: 'cache-de-objetos',
      hacia: 'slab-recto/ficha',
      explicacion: 'Por ella sabe si el slab tiene huecos o se puede devolver.',
    },
    {
      tipo: 'necesita',
      desde: 'l1',
      hacia: 'indice',
      explicacion: 'Con él elige el conjunto en el que mirar.',
    },
    {
      tipo: 'controla',
      desde: 'indice',
      hacia: 'l1/conjunto-0',
      explicacion: 'Las líneas con el número 0 van aquí.',
    },
    {
      tipo: 'controla',
      desde: 'indice',
      hacia: 'l1/conjunto-1',
      explicacion: 'Las líneas con el número 1 van aquí.',
    },
    {
      tipo: 'controla',
      desde: 'indice',
      hacia: 'l1/los-demas',
      explicacion: 'Las líneas de la 2 a la 63 se reparten entre ellos.',
    },
    {
      tipo: 'alimenta',
      desde: 'slab-recto/primero',
      hacia: 'l1/conjunto-0',
      explicacion: 'Su primera línea se guarda en una de estas ocho plazas.',
    },
    {
      tipo: 'alimenta',
      desde: 'slab-corrido/primero',
      hacia: 'l1/conjunto-1',
      explicacion: 'Corrida 64 bytes, su primera línea se guarda aquí.',
    },
    {
      tipo: 'transforma',
      desde: 'slab-recto/sobra',
      hacia: 'slab-corrido/desplazamiento',
      explicacion: 'Son los mismos 64 bytes, puestos delante en vez de detrás.',
    },
    {
      tipo: 'necesita',
      desde: 'l1/conjunto-1',
      hacia: 'slab-corrido/desplazamiento',
      explicacion: 'Si no se corren los objetos, aquí no llega ninguno de los primeros.',
    },
  ],
  recorridos: [
    {
      id: 'dos-primeros-objetos',
      titulo: 'Adónde va el primer objeto de cada slab',
      pasos: [
        { pieza: 'slab-recto/primero', texto: 'El primer objeto empieza en el byte 0 de su página.' },
        {
          pieza: 'indice',
          texto: 'Los bits 6 a 11 de su dirección valen 0, y con ellos la caché elige el conjunto.',
        },
        { pieza: 'l1/conjunto-0', texto: 'La línea se queda en una de las ocho plazas del conjunto 0.' },
        {
          pieza: 'slab-corrido/desplazamiento',
          texto: 'En el slab siguiente se dejan 64 bytes delante, que son los que sobraban al final.',
        },
        {
          pieza: 'slab-corrido/primero',
          texto: 'Su primer objeto empieza en el byte 64, y los bits 6 a 11 valen 1.',
        },
        { pieza: 'l1/conjunto-1', texto: 'Va al conjunto 1 y no le quita el sitio a nadie del 0.' },
      ],
    },
    {
      id: 'liberar-sin-buscar',
      titulo: 'Liberar un objeto sin buscarlo',
      pasos: [
        {
          pieza: 'slab-corrido/objetos',
          texto: 'Llega la dirección de un objeto. Podría ser cualquiera de los veinte.',
        },
        {
          pieza: 'slab-corrido',
          texto: 'Se le borran los doce bits de abajo y queda la dirección en la que empieza la página.',
        },
        {
          pieza: 'slab-corrido/ficha',
          texto:
            'La ficha está 4064 bytes más allá. El objeto vuelve a la lista de huecos y la cuenta baja uno.',
        },
        {
          pieza: 'cache-de-objetos',
          texto: 'Si el slab estaba lleno, vuelve a la lista de los que tienen huecos.',
        },
      ],
    },
  ],
  omite: [
    'Hay cuatro slabs para que quepan en la página. Con tan pocos nadie se queda sin plaza, porque en cada conjunto entran ocho.',
    'Se siguen las direcciones de la memoria virtual. En la L1 da lo mismo, porque los bits 6 a 11 no cambian al traducir.',
    'El tamaño de los objetos y el de la ficha son los del ejemplo de Bonwick, y la caché es la de un Zen 4, treinta años más joven.',
  ],
  fuentes: [COLORES, PEQUENOS, ZEN4],
};

export default lamina;
