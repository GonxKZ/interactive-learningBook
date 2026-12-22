import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const primer = (lugar: string) => ({ recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol3a', lugar });
const zen4 = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

const DE_CADA_UNO = [
  { suya: 'x', ajena: 'y', registro: 'r1', otro: 1 },
  { suya: 'y', ajena: 'x', registro: 'r2', otro: 0 },
] as const;

/** Los dos núcleos son iguales. Cambia la bandera que levanta cada uno y la que mira. */
function nucleo(numero: 0 | 1): readonly Pieza[] {
  const este = `nucleo-${numero}`;
  const { suya, ajena, registro, otro } = DE_CADA_UNO[numero];
  return [
    {
      id: este,
      padre: null,
      nombre: `Núcleo ${numero}`,
      ingles: 'core',
      categoria: 'ilustracion',
      termino: 'nucleo-de-procesador',
      queEs: `Ejecuta \`${suya} = 1\` y después \`${registro} = ${ajena}\`.`,
      porQue: `Hacen falta dos. Con uno solo, el búfer no se nota, porque el que escribe y el que lee son el mismo.`,
      sinElla: `Nadie mira la bandera del núcleo ${otro}, y no hay resultado que explicar.`,
    },
    {
      id: `${este}/escritura`,
      padre: este,
      nombre: `La escritura \`${suya} = 1\``,
      ingles: 'store',
      categoria: 'ilustracion',
      queEs: `La primera instrucción de este hilo. Levanta la bandera \`${suya}\`.`,
      porQue: 'Es el aviso para el otro hilo. Tiene que verlo antes de decidir.',
      sinElla: 'La bandera se queda bajada y el otro hilo entra siempre.',
      detalle: [
        'Cuando el núcleo la ejecuta no toca la caché. Deja en el búfer la dirección y el valor, y a partir de ahí es cosa del búfer.',
      ],
    },
    {
      id: `${este}/lectura`,
      padre: este,
      nombre: `La lectura \`${registro} = ${ajena}\``,
      ingles: 'load',
      categoria: 'ilustracion',
      queEs: `La segunda instrucción de este hilo. Mira la bandera \`${ajena}\`, que es la del otro.`,
      porQue: 'De lo que encuentre depende que este hilo entre o no.',
      sinElla: 'El hilo no sabría si el otro ha levantado la bandera.',
      detalle: [
        'Va detrás de la escritura en el programa y puede acabar antes que ella, porque no necesita nada de lo que está esperando en el búfer.',
      ],
    },
    {
      id: `${este}/bufer`,
      padre: este,
      nombre: 'Búfer de almacenamiento',
      ingles: 'store buffer',
      categoria: 'implementacion',
      termino: 'bufer-de-almacenamiento',
      queEs: 'La cola en la que esperan las escrituras hasta que la caché puede hacerlas.',
      porQue:
        'Escribir en una línea que tiene otro núcleo cuesta decenas de nanosegundos, y el núcleo no necesita ese dato para seguir.',
      sinElla: 'Cada escritura en una línea que no se tiene pararía el núcleo hasta conseguirla.',
      detalle: [
        'En x86 se vacía por orden. La escritura que entró primero es la primera que sale, aunque la segunda ya tenga su línea.',
      ],
      cifras: [
        {
          nombre: 'Sitios',
          valor: '64',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: zen4('§2.12, p. 39'),
        },
      ],
      cita: primer('§4.1, p. 39'),
    },
    {
      id: `${este}/bufer/pendiente`,
      padre: `${este}/bufer`,
      nombre: `\`${suya} = 1\`, pendiente`,
      categoria: 'ilustracion',
      queEs: `La dirección de \`${suya}\` y el valor 1. El núcleo ${numero} ya cuenta con él y el núcleo ${otro} no puede verlo.`,
      porQue:
        'Aquí está el hueco del que salen los dos ceros: una escritura que existe para uno y todavía no para el otro.',
      sinElla: 'Con el búfer vacío, lo que ha escrito este núcleo lo ven ya todos.',
      cita: intel('§11.2.3.5'),
    },
    {
      id: `${este}/reenvio`,
      padre: este,
      nombre: 'Reenvío',
      ingles: 'store-to-load forwarding',
      categoria: 'implementacion',
      queEs: 'El camino corto por el que una lectura toma su valor del búfer de su propio núcleo.',
      porQue:
        'Si una lectura no mirase el búfer, un programa de un solo hilo no encontraría lo que acaba de escribir.',
      sinElla:
        'Las lecturas tendrían que esperar a que el búfer se vaciase, y se perdería lo que se ganó con él.',
      detalle: [
        `En esta prueba no se usa, porque el núcleo ${numero} escribe \`${suya}\` y lee \`${ajena}\`. Se usa en cuanto un hilo vuelve a leer su propia bandera.`,
      ],
      cita: intel('§11.2.3.5, ejemplo 11-5'),
    },
    {
      id: `${este}/cache`,
      padre: este,
      nombre: 'Caché L1 de datos',
      ingles: 'L1 data cache',
      categoria: 'implementacion',
      termino: 'cache',
      queEs: `Las copias que tiene el núcleo ${numero} de las líneas de \`x\` y de \`y\`.`,
      porQue:
        'Es donde se hacen de verdad las escrituras y donde miran las lecturas que no encuentran nada en el búfer.',
      sinElla: 'Cada lectura tendría que ir a la caché común.',
      detalle: [
        'Cumple la coherencia en todo momento. Lo que hay en el búfer no le ha llegado, así que no puede tenerlo en cuenta.',
      ],
    },
  ];
}

const deCadaNucleo = (numero: 0 | 1): readonly Relacion[] => {
  const este = `nucleo-${numero}`;
  const { suya, ajena, otro } = DE_CADA_UNO[numero];
  return [
    {
      tipo: 'precede',
      desde: `${este}/escritura`,
      hacia: `${este}/lectura`,
      explicacion:
        'En el programa. Es el único orden que ha escrito quien programa, y x86 no lo respeta para esta pareja.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/escritura`,
      hacia: `${este}/bufer/pendiente`,
      explicacion: 'La dirección y el valor, en cuanto la instrucción se ejecuta.',
    },
    {
      tipo: 'espera',
      desde: `${este}/bufer/pendiente`,
      hacia: `${este}/cache`,
      explicacion: `Hasta que la línea de \`${suya}\` esté aquí con permiso para escribir.`,
    },
    {
      tipo: 'alimenta',
      desde: `${este}/bufer`,
      hacia: `${este}/cache`,
      explicacion: 'Las escrituras, de una en una y por orden. Al llegar aquí las pueden ver todos.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/cache`,
      hacia: `${este}/lectura`,
      explicacion: `El valor de \`${ajena}\`, si en el búfer propio no hay ninguna escritura a esa dirección.`,
    },
    {
      tipo: 'alimenta',
      desde: `${este}/bufer`,
      hacia: `${este}/reenvio`,
      explicacion: 'La última escritura pendiente a la dirección que se busca.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/reenvio`,
      hacia: `${este}/lectura`,
      explicacion: 'El valor que este mismo hilo acaba de escribir, si lee la misma dirección.',
    },
    {
      tipo: 'copia',
      desde: `${este}/cache`,
      hacia: 'comun/lineas',
      explicacion: 'Las mismas líneas, con los permisos que reparte el protocolo de coherencia.',
    },
    {
      tipo: 'invalida',
      desde: `${este}/cache`,
      hacia: `nucleo-${otro}/cache`,
      explicacion: `Para escribir en \`${suya}\` hay que quitarle su copia al otro. Es lo que tarda.`,
    },
    {
      tipo: 'controla',
      desde: 'barrera',
      hacia: `${este}/bufer`,
      explicacion: 'Obliga a que se vacíe antes de que empiece la lectura.',
    },
    {
      tipo: 'espera',
      desde: `${este}/lectura`,
      hacia: 'barrera',
      explicacion: 'Si hay una entre las dos instrucciones. Sin ella, la lectura no espera a nada.',
    },
  ];
};

const lamina: Lamina = {
  id: 'lam-bufer-de-almacenamiento',
  titulo: 'Dos núcleos, dos búferes y una memoria',
  pregunta: '¿Dónde está la escritura de un núcleo mientras el otro lee todavía un 0?',
  omite: [
    'Pone una sola escritura en cada búfer. En Zen 4 caben 64, y con el resto del programa suele haber más.',
    'Salta la L2 de cada núcleo y no dibuja los mensajes del protocolo de coherencia, que tienen su propia lámina.',
    'No enseña que las lecturas también se ejecutan en desorden dentro del núcleo. En x86 no se nota desde fuera.',
    'La barrera es una instrucción del programa. Se dibuja como una pieza para poder señalarla.',
  ],
  fuentes: [
    primer('§4.1 y §4.2, tabla 4.1, pp. 39-42'),
    intel('§11.2.3.4 y §11.2.3.5'),
    zen4('§2.12, p. 39'),
  ],
  piezas: [
    ...nucleo(0),
    ...nucleo(1),
    {
      id: 'barrera',
      padre: null,
      nombre: 'La barrera',
      ingles: 'memory fence',
      categoria: 'ilustracion',
      termino: 'barrera-de-memoria',
      queEs: 'La instrucción que se pone entre la escritura y la lectura para que no se crucen.',
      porQue: 'La máquina no sabe que en este sitio el orden importa. Hay que decírselo.',
      sinElla: 'La lectura puede acabar con la escritura todavía en el búfer, y salen los dos ceros.',
      detalle: [
        'En x86, GCC pone `lock orq $0x0,(%rsp)`. En Arm sale `dmb ish` y en RISC-V, `fence rw, rw`.',
      ],
      cifras: [
        {
          nombre: 'Escribir y leer, con ella por medio',
          valor: 'casi el doble',
          categoria: 'observacion',
          matiz:
            'de lo que se tarda sin ella, con GCC 15.2 en un Ryzen 9 8945HS y sin que nadie más use las líneas',
        },
      ],
      cita: intel('§11.2.5'),
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'Lo que ven todos',
      ingles: 'shared memory',
      categoria: 'ilustracion',
      queEs: 'La caché común y la memoria principal, unidas a las cachés de cada núcleo por la coherencia.',
      porQue: 'Es el sitio en el que una escritura deja de ser de un núcleo y pasa a ser de todos.',
      sinElla: 'Los dos núcleos no compartirían nada y ninguno vería la bandera del otro.',
    },
    {
      id: 'comun/lineas',
      padre: 'comun',
      nombre: 'Las líneas de `x` y de `y`',
      ingles: 'cache lines',
      categoria: 'ilustracion',
      termino: 'linea-de-cache',
      queEs: 'Los 64 bytes que rodean a cada bandera. Al empezar la ronda, las dos valen 0.',
      porQue: 'La coherencia lleva los permisos por líneas, así que cada bandera viaja con la suya.',
      sinElla: 'No habría de dónde leer las banderas.',
      detalle: [
        'Si las dos banderas caen en la misma línea, los dos ceros siguen saliendo. El problema está antes de llegar aquí.',
      ],
    },
  ],
  relaciones: [
    ...deCadaNucleo(0),
    ...deCadaNucleo(1),
    {
      tipo: 'compite',
      desde: 'nucleo-0/lectura',
      hacia: 'nucleo-1/bufer/pendiente',
      explicacion: 'Si la lectura llega antes de que `y = 1` salga del búfer, lee 0.',
    },
    {
      tipo: 'compite',
      desde: 'nucleo-1/lectura',
      hacia: 'nucleo-0/bufer/pendiente',
      explicacion: 'Si la lectura llega antes de que `x = 1` salga del búfer, lee 0.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo-0/cache',
      hacia: 'comun',
      explicacion: 'De aquí vienen las líneas que no tiene.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo-1/cache',
      hacia: 'comun',
      explicacion: 'De aquí vienen las líneas que no tiene.',
    },
  ],
  recorridos: [
    {
      id: 'los-dos-leen-cero',
      titulo: 'Los dos leen un 0',
      pasos: [
        {
          pieza: 'nucleo-0/escritura',
          texto: 'El núcleo 0 levanta su bandera. La escritura no llega a la caché.',
        },
        { pieza: 'nucleo-0/bufer/pendiente', texto: 'Se queda en el búfer, a la espera de la línea de `x`.' },
        { pieza: 'nucleo-1/bufer/pendiente', texto: 'El núcleo 1 ha hecho lo mismo con `y`, casi a la vez.' },
        {
          pieza: 'nucleo-0/lectura',
          texto: 'El núcleo 0 lee `y`. En su búfer solo está `x`, así que mira en las cachés.',
        },
        {
          pieza: 'comun/lineas',
          texto: 'Ahí `y` vale 0, y es el valor correcto: a las cachés no ha llegado ninguna escritura.',
        },
        { pieza: 'nucleo-1/lectura', texto: 'El núcleo 1 lee `x` y encuentra otro 0.' },
        {
          pieza: 'nucleo-0/bufer',
          texto:
            'Los búferes se vacían ahora. Las dos banderas quedan levantadas y los dos hilos ya han entrado.',
        },
      ],
    },
    {
      id: 'uno-detras-de-otro',
      titulo: 'Cuando sí se ven',
      pasos: [
        { pieza: 'nucleo-0/escritura', texto: 'El núcleo 0 va por delante esta vez y levanta su bandera.' },
        {
          pieza: 'nucleo-0/cache',
          texto: 'Le da tiempo a conseguir la línea de `x`, y el 1 sale del búfer y entra en la caché.',
        },
        { pieza: 'nucleo-0/lectura', texto: 'Lee `y`, que sigue a 0, y entra.' },
        { pieza: 'nucleo-1/escritura', texto: 'El núcleo 1 llega más tarde y levanta la suya.' },
        {
          pieza: 'nucleo-1/lectura',
          texto: 'Al leer `x`, la coherencia le trae la línea con el 1. Ve la bandera y no entra.',
        },
      ],
    },
    {
      id: 'con-barrera',
      titulo: 'Con una barrera en cada hilo',
      pasos: [
        {
          pieza: 'nucleo-0/escritura',
          texto: 'Los dos levantan su bandera a la vez, como en el primer recorrido.',
        },
        { pieza: 'nucleo-0/bufer/pendiente', texto: 'Las dos escrituras se quedan en su búfer.' },
        {
          pieza: 'barrera',
          texto: 'La barrera no deja empezar la lectura. El núcleo espera a que el búfer se vacíe.',
        },
        { pieza: 'nucleo-0/cache', texto: 'La línea llega y el 1 entra en la caché. Ya lo ven todos.' },
        {
          pieza: 'nucleo-0/lectura',
          texto:
            'Ahora lee `y`. Si el otro ya ha vaciado su búfer, lee 1. Si no, es que el otro tampoco ha leído todavía, y será él quien vea el 1.',
        },
      ],
    },
    {
      id: 'leer-lo-propio',
      titulo: 'Leer lo que uno acaba de escribir',
      pasos: [
        { pieza: 'nucleo-0/escritura', texto: 'El núcleo 0 escribe `x = 1`, que se queda en el búfer.' },
        { pieza: 'nucleo-0/lectura', texto: 'Ahora supón que la instrucción siguiente lee `x` y no `y`.' },
        {
          pieza: 'nucleo-0/reenvio',
          texto: 'La lectura mira antes en su búfer, encuentra el 1 y se lo lleva sin pasar por la caché.',
        },
        {
          pieza: 'nucleo-1/lectura',
          texto:
            'Si en ese mismo momento el núcleo 1 lee `x`, encuentra un 0. Cada uno ve una cosa y ninguno se equivoca.',
        },
      ],
    },
  ],
};

export default lamina;
