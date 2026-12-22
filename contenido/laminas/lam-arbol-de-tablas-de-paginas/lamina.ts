import type { Cifra, Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const intel = (lugar: string): Cita => ({ recurso: 'intel-2026-sdm-vol3a', lugar });

/** Lo que leyó un procesador de verdad en `pruebas/arbol-de-tablas/maquina.c`, con las tablas puestas a mano. */
const leido = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'en una máquina virtual vacía, con las tablas escritas por nosotros',
});

interface Piso {
  readonly id: 'pml4' | 'pdpt' | 'pd' | 'pt';
  readonly siglas: string;
  readonly nombre: string;
  readonly ingles: string;
  /** Bits de la dirección que eligen la línea. */
  readonly bits: string;
  readonly indice: number;
  readonly tabla: string;
  readonly donde: string;
  readonly entrada: string;
  /** La misma entrada después de una lectura y de una escritura. */
  readonly despues: string;
  readonly cubre: string;
  readonly siguiente: string;
  readonly lleva: string;
  readonly cita: string;
}

/** De aquí salen también los números del montaje. */
export const PISOS: readonly [Piso, Piso, Piso, Piso] = [
  {
    id: 'pml4',
    siglas: 'PML4',
    nombre: 'la primera tabla',
    ingles: 'page map level 4',
    bits: '39 a 47',
    indice: 170,
    tabla: '0x1000',
    donde: '0x1550',
    entrada: '0x0000000000004007',
    despues: '0x0000000000004027',
    cubre: '512 GiB',
    siguiente: '0x4000',
    lleva: 'pdpt',
    cita: 'tabla 5-15',
  },
  {
    id: 'pdpt',
    siglas: 'PDPT',
    nombre: 'la segunda tabla',
    ingles: 'page-directory-pointer table',
    bits: '30 a 38',
    indice: 341,
    tabla: '0x4000',
    donde: '0x4aa8',
    entrada: '0x0000000000002007',
    despues: '0x0000000000002027',
    cubre: '1 GiB',
    siguiente: '0x2000',
    lleva: 'pd',
    cita: 'tabla 5-17',
  },
  {
    id: 'pd',
    siglas: 'PD',
    nombre: 'la tercera tabla',
    ingles: 'page directory',
    bits: '21 a 29',
    indice: 170,
    tabla: '0x2000',
    donde: '0x2550',
    entrada: '0x0000000000007007',
    despues: '0x0000000000007027',
    cubre: '2 MiB',
    siguiente: '0x7000',
    lleva: 'pt',
    cita: 'tabla 5-19',
  },
  {
    id: 'pt',
    siglas: 'PT',
    nombre: 'la última tabla',
    ingles: 'page table',
    bits: '12 a 20',
    indice: 344,
    tabla: '0x7000',
    donde: '0x7ac0',
    entrada: '0x800000000009a007',
    despues: '0x800000000009a067',
    cubre: '4 KiB',
    siguiente: '0x9a000',
    lleva: 'marco',
    cita: 'tabla 5-20',
  },
];

const bitsDe = (piso: Piso): readonly Pieza[] => {
  const linea = `${piso.id}/linea`;
  const ultima = piso.id === 'pt';
  const cita = intel(piso.cita);
  const trozo = ultima ? 'la página' : `los ${piso.cubre} que cuelgan de esta línea`;
  const bit = (id: string, resto: Omit<Pieza, 'id' | 'padre' | 'categoria' | 'cita'>): Pieza => ({
    id: `${linea}/${id}`,
    padre: linea,
    categoria: 'implementacion',
    cita,
    ...resto,
  });
  return [
    bit('no-ejecutar', {
      nombre: 'Bit 63, no ejecutar',
      ingles: 'execute-disable, XD',
      queEs: `A uno, no se pueden ejecutar las instrucciones que haya en ${trozo}. Aquí vale ${ultima ? '1' : '0'}.`,
      porQue:
        'Un atacante que consigue meter bytes en un dato no debe poder ejecutarlos. Con este bit, la página de datos se puede leer y escribir, y nada más.',
      sinElla: 'Todo lo que se pudiera leer se podría ejecutar.',
      detalle: [
        'Es el único permiso que prohíbe a uno en vez de permitir. Basta con que esté encendido en una de las cuatro líneas.',
      ],
    }),
    bit(
      'altos',
      ultima
        ? {
            nombre: 'Bits 52 a 62',
            queEs:
              'Los bits 59 a 62 son la clave de protección, un número de 0 a 15. Los otros siete, el procesador no los mira.',
            porQue:
              'Con la clave, un programa puede cerrar y abrir grupos de páginas cambiando un registro, sin tocar las tablas ni pedírselo al sistema operativo.',
          }
        : {
            nombre: 'Bits 52 a 62',
            queEs: 'El procesador no los mira en esta tabla. Se los puede quedar el sistema operativo.',
            porQue:
              'Una entrada mide 8 bytes para que quepan 512 justas en una página, y no hacen falta los 64 bits.',
          },
    ),
    bit('direccion', {
      nombre: 'Bits 12 a 51, la dirección',
      ingles: 'physical address',
      queEs: `Dónde empieza ${ultima ? 'el marco con los datos' : 'la tabla siguiente'}. Aquí, en ${piso.siguiente}.`,
      porQue:
        'Un marco empieza siempre en un múltiplo de 4096, así que los 12 bits de abajo de su dirección son ceros. No se guardan, y su sitio se aprovecha para los permisos.',
      sinElla: ultima ? 'No se sabría en qué marco está la página.' : 'La bajada se acabaría aquí.',
      detalle: [
        'Es una dirección física. Si fuera virtual habría que traducirla, y para eso haría falta esta misma tabla.',
        'Caben direcciones de 52 bits. Los que el procesador no llega a usar tienen que ser ceros.',
      ],
      cifras: [leido('Lleva a', piso.siguiente)],
    }),
    bit('libres', {
      nombre: ultima ? 'Bits 9 a 11' : 'Bits 8 a 11',
      queEs: 'Con la paginación corriente, el procesador no los mira.',
      porQue:
        'Le sirven al sistema operativo para apuntar cosas suyas de cada página sin tener que guardar otra lista.',
    }),
    ...(ultima
      ? [
          bit('global', {
            nombre: 'Bit 8, global',
            ingles: 'global, G',
            queEs: 'Dice que esta traducción es la misma en todos los procesos.',
            porQue:
              'Al cambiar de proceso, el procesador olvida las traducciones que tenía guardadas. Las que llevan este bit las conserva, y así no hay que volver a buscar las del sistema operativo.',
            capitulo: 'tlb',
          }),
        ]
      : []),
    bit(
      'tamano',
      ultima
        ? {
            nombre: 'Bit 7, clase de memoria',
            ingles: 'page attribute table, PAT',
            queEs: 'Junto con los bits 3 y 4, dice cómo puede guardar la caché esta página.',
            porQue: 'La memoria de una tarjeta gráfica no se puede tratar como la RAM corriente.',
          }
        : {
            nombre: 'Bit 7, página grande',
            ingles: 'page size, PS',
            queEs:
              piso.id === 'pml4'
                ? 'En esta tabla tiene que ser cero.'
                : `A uno, la bajada acaba aquí y la línea lleva directamente a una página de ${piso.cubre}.`,
            porQue:
              'Si un trozo grande de memoria va entero y seguido, sobran las tablas que quedan por debajo, y se ahorran sus lecturas.',
            capitulo: 'paginas-enormes',
          },
    ),
    bit(
      'bit-6',
      ultima
        ? {
            nombre: 'Bit 6, modificada',
            ingles: 'dirty, D',
            queEs: 'Lo enciende el procesador la primera vez que alguien escribe en la página.',
            porQue:
              'Si la página no ha cambiado, la copia que hay en el disco sigue sirviendo y se puede quitar de la RAM sin guardarla.',
            sinElla: 'Habría que guardar en el disco todas las páginas que se quitan, hayan cambiado o no.',
            cifras: [leido('Después de escribir en x', 'La línea pasa de acabar en 27 a acabar en 67')],
          }
        : {
            nombre: 'Bit 6',
            queEs: 'En esta tabla el procesador no lo mira. Solo significa algo en la última.',
            porQue:
              'Se escribe en páginas y no en tablas, así que basta con apuntarlo en la entrada de la página.',
          },
    ),
    bit('accedida', {
      nombre: 'Bit 5, accedida',
      ingles: 'accessed, A',
      queEs: 'Lo enciende el procesador cuando usa esta línea en una bajada.',
      porQue:
        'El sistema operativo lo apaga y vuelve al cabo de un rato. Si sigue apagado, nadie ha pasado por aquí, y lo que cuelga es buen candidato para salir de la RAM.',
      sinElla: 'El sistema operativo no sabría qué páginas se usan sin provocar un fallo en cada una.',
      cifras: [leido('Después de leer x', `La línea pasa a valer ${piso.entrada.replace(/07$/u, '27')}`)],
      capitulo: 'reemplazo-de-paginas',
    }),
    bit('cache', {
      nombre: 'Bits 3 y 4, la caché',
      ingles: 'PWT y PCD',
      queEs: `Dicen cómo puede guardar la caché ${ultima ? 'esta página' : 'la tabla siguiente'}.`,
      porQue:
        'Los registros de un dispositivo se leen y escriben como si fueran memoria, y una copia vieja en la caché daría una respuesta equivocada.',
    }),
    bit('usuario', {
      nombre: 'Bit 2, usuario',
      ingles: 'user/supervisor, U/S',
      queEs: `A cero, ${trozo} solo se puede${ultima ? '' : 'n'} tocar en modo núcleo. Aquí vale 1.`,
      porQue:
        'La mitad de arriba del espacio está en la tabla de todos los procesos y ningún programa debe poder leerla.',
      sinElla: 'Cualquier programa podría leer y cambiar los datos del sistema operativo.',
      detalle: ['Cuentan los de las cuatro líneas. Si uno está a cero, el modo usuario no pasa.'],
    }),
    bit('escritura', {
      nombre: 'Bit 1, escritura',
      ingles: 'read/write, R/W',
      queEs: `A cero, ${trozo} ${ultima ? 'es' : 'son'} de solo lectura. Aquí vale 1.`,
      porQue:
        'Permite compartir una página sin que nadie estropee lo que leen los demás, y descubrir al que lo intenta.',
      sinElla: 'No se podría compartir código ni constantes sin fiarse de todos los que los usan.',
      detalle: ['También cuentan los de las cuatro líneas. No basta con mirar la última.'],
    }),
    bit('presente', {
      nombre: 'Bit 0, presente',
      ingles: 'present, P',
      queEs:
        'A uno, la línea vale. A cero, el procesador no mira ninguno de los otros 63 bits y lanza un fallo de página.',
      porQue:
        'En casi todas las líneas de casi todas las tablas no hay nada, y hay que poder decirlo. También sirve para decir que la página existe pero ahora está en otra parte.',
      sinElla: 'Una línea vacía llevaría a la dirección física 0.',
      capitulo: 'fallos-de-pagina',
    }),
  ];
};

const tabla = (piso: Piso, puesto: number): readonly Pieza[] => [
  {
    id: piso.id,
    padre: null,
    nombre: `${piso.siglas}, ${piso.nombre}`,
    ingles: piso.ingles,
    categoria: 'implementacion',
    queEs: `Una página con 512 líneas de 8 bytes. Cada línea se encarga de ${piso.cubre} de direcciones.`,
    porQue:
      puesto === 0
        ? 'Es la única que tienen todos los procesos. Sus 512 líneas cubren los 256 TiB, y casi todas están vacías.'
        : 'Existe porque alguna de las direcciones que cubre se está usando. Si no hubiera ninguna, bastaría con dejar vacía la línea que lleva a ella.',
    sinElla: 'No se podría llegar a nada de lo que cuelga de ella.',
    cifras: [
      leido('Está en la dirección física', piso.tabla),
      { nombre: 'Ocupa', valor: '4096 bytes', categoria: 'implementacion', cita: intel('§5.2') },
    ],
    termino: 'tabla-de-paginas',
    cita: intel('§5.5.4 y tabla 5-1'),
  },
  {
    id: `${piso.id}/linea`,
    padre: piso.id,
    nombre: `La línea ${piso.indice}`,
    ingles: 'entry',
    categoria: 'observacion',
    queEs: `La que toca para nuestra dirección. Está ${piso.indice} × 8 bytes después del principio de la tabla, en ${piso.donde}.`,
    porQue: `La eligen los bits ${piso.bits} de la dirección. Son nueve bits porque hay 512 líneas.`,
    sinElla: 'La bajada terminaría aquí con un fallo de página.',
    cifras: [leido('Vale', piso.entrada), leido('Después de leer y escribir en x', piso.despues)],
    termino: 'entrada-de-tabla-de-paginas',
    cita: intel(piso.cita),
  },
  ...bitsDe(piso),
  {
    id: `${piso.id}/otras`,
    padre: piso.id,
    nombre: 'Las otras 511 líneas',
    categoria: 'observacion',
    queEs: 'Aquí están vacías. En un proceso de verdad, algunas llevarían a otras partes del programa.',
    porQue: `Una línea vacía dice de una vez que no hay nada en ${piso.cubre} de direcciones. Por eso el árbol cabe en la memoria.`,
    familia: { cuantas: 511, seDistinguenPor: `los bits ${piso.bits} de la dirección` },
  },
];

const direccion: readonly Pieza[] = [
  {
    id: 'direccion',
    padre: null,
    nombre: 'La dirección virtual de `x`',
    ingles: 'virtual address',
    categoria: 'observacion',
    queEs: 'El número que lleva la instrucción, `0x555555558010`. Cortado, son cuatro líneas y un byte.',
    porQue:
      'Es lo único que sabe el programa. Todo lo que hace falta para bajar, menos el sitio donde se empieza, está escrito en ella.',
    sinElla: 'No habría nada que traducir.',
    termino: 'direccion-virtual',
  },
  {
    id: 'direccion/altos',
    padre: 'direccion',
    nombre: 'Bits 48 a 63',
    categoria: 'implementacion',
    queEs: 'No eligen nada, y tienen que ser todos iguales al bit 47. Aquí, ceros.',
    porQue: 'Si se dejaran libres, los programas guardarían cosas en ellos y no se podrían usar para crecer.',
    detalle: ['Si no lo cumplen, el procesador lanza la excepción 13 sin llegar a leer ninguna tabla.'],
    cita: intel('§4.5'),
  },
  ...PISOS.map((piso): Pieza => ({
    id: `direccion/${piso.id}`,
    padre: 'direccion',
    nombre: `Bits ${piso.bits}`,
    categoria: 'implementacion',
    queEs: `Un número de 0 a 511 que elige la línea de la ${piso.siglas}. Aquí, ${piso.indice}.`,
    porQue: 'En una tabla hay 512 líneas, y 512 es 2 elevado a 9.',
    sinElla: `No se sabría qué línea leer en la ${piso.siglas}.`,
    cifras: [
      { nombre: 'En binario', valor: piso.indice.toString(2).padStart(9, '0'), categoria: 'observacion' },
    ],
    cita: intel('§5.5.4'),
  })),
  {
    id: 'direccion/byte',
    padre: 'direccion',
    nombre: 'Bits 0 a 11, el desplazamiento',
    ingles: 'page offset',
    categoria: 'implementacion',
    queEs: 'La posición dentro de la página, de 0 a 4095. Aquí, 16.',
    porQue: 'La página entera está en el marco y en el mismo orden, así que estos bits no se traducen.',
    sinElla: 'Se llegaría al marco sin saber qué byte coger.',
    cita: intel('§5.5.4'),
  },
];

const extremos: readonly Pieza[] = [
  {
    id: 'cr3',
    padre: null,
    nombre: 'CR3',
    categoria: 'implementacion',
    queEs: 'El registro del procesador que guarda la dirección física de la primera tabla.',
    porQue:
      'A cada tabla se llega por la anterior, y la primera no tiene anterior. El sistema operativo cambia este número para pasar de un proceso a otro.',
    sinElla: 'No habría por dónde empezar.',
    cifras: [leido('Vale', '0x1000')],
    cita: intel('§5.5.2'),
  },
  {
    id: 'marco',
    padre: null,
    nombre: 'El marco con los datos',
    ingles: 'page frame',
    categoria: 'observacion',
    queEs: 'La página de `x`, en la RAM. Empieza en 0x9a000.',
    porQue: 'Es a donde se quería llegar. De todo lo que se ha leído, es lo único que pidió el programa.',
    sinElla: 'No habría dato que leer.',
    termino: 'marco-de-pagina',
    capitulo: 'dram',
  },
  {
    id: 'marco/x',
    padre: 'marco',
    nombre: 'El byte 16',
    categoria: 'observacion',
    queEs: 'Donde está `x`. Su dirección física es 0x9a000 + 16 = 0x9a010.',
    porQue: 'El 16 son los 12 bits de abajo de la dirección virtual, que han llegado hasta aquí sin cambiar.',
    cifras: [leido('Dirección física', '0x9a010')],
    termino: 'direccion-fisica',
  },
];

const quienes: readonly Pieza[] = [
  {
    id: 'mmu',
    padre: null,
    nombre: 'La MMU',
    ingles: 'memory management unit',
    categoria: 'implementacion',
    queEs:
      'El circuito que hace las cuatro lecturas, comprueba los permisos y enciende los bits de accedida y modificada.',
    porQue:
      'Hay que traducir en cada acceso. Si lo hiciera un programa, habría que ejecutar decenas de instrucciones por cada una.',
    sinElla: 'Las tablas serían un dato más en la RAM y nadie las usaría.',
    termino: 'mmu',
    cita: intel('§5.8'),
  },
  {
    id: 'sistema',
    padre: null,
    nombre: 'El sistema operativo',
    ingles: 'operating system',
    categoria: 'implementacion',
    queEs: 'Quien reparte los marcos y escribe todo lo demás que hay en las tablas.',
    porQue:
      'Alguien tiene que decidir qué página va a qué marco y con qué permisos, y no puede ser el propio programa.',
    sinElla: 'Las tablas estarían vacías.',
    termino: 'nucleo-del-sistema-operativo',
  },
];

const ORDINAL = ['la primera', 'la segunda', 'la tercera', 'la cuarta'] as const;

const relaciones: readonly Relacion[] = [
  { tipo: 'apunta', desde: 'cr3', hacia: 'pml4', explicacion: 'Con una dirección física, 0x1000.' },
  ...PISOS.flatMap((piso, puesto): readonly Relacion[] => {
    const linea = `${piso.id}/linea`;
    return [
      {
        tipo: 'controla',
        desde: `direccion/${piso.id}`,
        hacia: linea,
        explicacion: `Estos nueve bits eligen la línea ${piso.indice} entre las 512.`,
      },
      {
        tipo: 'apunta',
        desde: `${linea}/direccion`,
        hacia: piso.lleva,
        explicacion: `Es ${ORDINAL[puesto] ?? 'otra'} lectura de memoria, y hasta que no acaba no se sabe dónde hacer la siguiente.`,
      },
      {
        tipo: 'necesita',
        desde: piso.lleva,
        hacia: linea,
        explicacion: 'Es el único camino que lleva hasta aquí.',
      },
      {
        tipo: 'protege',
        desde: `${linea}/presente`,
        hacia: `${linea}/direccion`,
        explicacion: 'Si está a cero, la dirección no se usa.',
      },
      {
        tipo: 'controla',
        desde: 'mmu',
        hacia: `${linea}/accedida`,
        explicacion: 'Lo enciende al pasar. No lo apaga nunca.',
      },
      {
        tipo: 'describe',
        desde: `${linea}/tamano`,
        hacia: `${linea}/direccion`,
        explicacion:
          piso.id === 'pt'
            ? 'Dice qué clase de memoria es el marco.'
            : 'Dice si ahí hay otra tabla o una página grande.',
      },
      {
        tipo: 'describe',
        desde: `${linea}/cache`,
        hacia: `${linea}/direccion`,
        explicacion: 'Dice cómo puede guardar la caché lo que hay ahí.',
      },
      {
        tipo: 'controla',
        desde: 'sistema',
        hacia: `${linea}/libres`,
        explicacion: 'Son suyos. El procesador no los mira.',
      },
      {
        tipo: 'controla',
        desde: 'sistema',
        hacia: `${linea}/altos`,
        explicacion:
          piso.id === 'pt' ? 'Elige la clave de la página y usa los otros siete como quiera.' : 'Son suyos.',
      },
      {
        tipo: 'controla',
        desde: 'sistema',
        hacia: `${piso.id}/otras`,
        explicacion: 'Las llenará cuando el programa use alguna de las direcciones que cubren.',
      },
      piso.id === 'pt'
        ? {
            tipo: 'controla',
            desde: 'mmu',
            hacia: `${linea}/bit-6`,
            explicacion: 'Lo enciende con la primera escritura.',
          }
        : {
            tipo: 'controla',
            desde: 'sistema',
            hacia: `${linea}/bit-6`,
            explicacion: 'En esta tabla el procesador no lo mira, así que también es suyo.',
          },
      ...(['no-ejecutar', 'usuario', 'escritura'] as const).map((permiso): Relacion => ({
        tipo: 'protege',
        desde: `${linea}/${permiso}`,
        hacia: 'marco',
        explicacion: 'Tiene que dejar pasar. Se combina con el mismo bit de las otras tres líneas.',
      })),
    ];
  }),
  {
    tipo: 'acuerda',
    desde: 'direccion/altos',
    hacia: 'direccion/pml4',
    explicacion: 'Tienen que ser iguales al más alto de estos nueve, el bit 47.',
  },
  {
    tipo: 'describe',
    desde: 'pt/linea/global',
    hacia: 'marco',
    explicacion: 'Dice si todos los procesos lo tienen en la misma dirección.',
  },
  {
    tipo: 'controla',
    desde: 'sistema',
    hacia: 'cr3',
    explicacion: 'Lo cambia al pasar de un proceso a otro.',
  },
  {
    tipo: 'controla',
    desde: 'direccion/byte',
    hacia: 'marco/x',
    explicacion: 'Elige el byte dentro del marco. No ha pasado por ninguna tabla.',
  },
];

const lamina: Lamina = {
  id: 'lam-arbol-de-tablas-de-paginas',
  titulo: 'De una dirección virtual a un byte de la RAM',
  pregunta: '¿Por dónde pasa el procesador para encontrar el byte que hay en `0x555555558010`?',
  omite: [
    'Solo se dibuja una rama. En un proceso de verdad, de cada tabla cuelgan varias.',
    'No está la TLB, que recuerda las últimas traducciones y evita casi todas estas bajadas.',
    'No se dibujan las páginas grandes, que acaban la bajada en la PDPT o en la PD.',
    'Las tablas las hemos escrito nosotros en una máquina virtual vacía, porque Linux no enseña las suyas. Quien las recorrió fue el procesador.',
  ],
  fuentes: [intel('§5.5.4, figura 5-8 y tablas 5-15 a 5-20')],
  piezas: [...direccion, ...extremos.slice(0, 1), ...PISOS.flatMap(tabla), ...extremos.slice(1), ...quienes],
  relaciones,
  recorridos: [
    {
      id: 'la-bajada',
      titulo: 'Las cuatro lecturas de tablas y la del dato',
      pasos: [
        {
          pieza: 'direccion',
          texto: 'La instrucción quiere leer `0x555555558010`. Cortada: 170, 341, 170, 344 y 16.',
        },
        {
          pieza: 'cr3',
          texto: 'La primera tabla está en `0x1000`. Esto no cuesta una lectura, porque es un registro.',
        },
        {
          pieza: 'pml4/linea',
          texto: 'Primera lectura, en `0x1000` + 170 × 8. Pone que la siguiente está en `0x4000`.',
        },
        { pieza: 'pdpt/linea', texto: 'Segunda, en `0x4000` + 341 × 8. La siguiente está en `0x2000`.' },
        { pieza: 'pd/linea', texto: 'Tercera, en `0x2000` + 170 × 8. La siguiente está en `0x7000`.' },
        { pieza: 'pt/linea', texto: 'Cuarta, en `0x7000` + 344 × 8. El marco es `0x9a000`.' },
        { pieza: 'marco/x', texto: 'Quinta lectura, la única que pidió el programa, en `0x9a010`.' },
      ],
    },
    {
      id: 'los-permisos',
      titulo: 'Quién tiene que decir que sí para escribir en `x`',
      pasos: [
        {
          pieza: 'pml4/linea/escritura',
          texto: 'Un 1. Se puede escribir en estos 512 GiB, si nadie dice lo contrario más abajo.',
        },
        { pieza: 'pdpt/linea/escritura', texto: 'Otro 1.' },
        {
          pieza: 'pd/linea/escritura',
          texto: 'Otro. Si este fuera un 0, daría igual lo que pusiera la última.',
        },
        { pieza: 'pt/linea/escritura', texto: 'Y otro. Se puede escribir.' },
        {
          pieza: 'pt/linea/bit-6',
          texto: 'Al escribir, el procesador enciende este bit, y solo en esta línea.',
        },
      ],
    },
  ],
};

export default lamina;
