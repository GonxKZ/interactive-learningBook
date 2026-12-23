import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const X86: Cita = { recurso: 'intel-2026-sdm-vol3a', lugar: 'tabla 5-20' };
const RISCV: Cita = { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.3.1 y figura 4.21' };

type Bits = Omit<Pieza, 'padre' | 'categoria' | 'cita'>;
const de =
  (padre: 'x86' | 'sv39', cita: Cita) =>
  ({ id, ...resto }: Bits): Pieza => ({
    id: `${padre}/${id}`,
    padre,
    categoria: padre === 'x86' ? 'implementacion' : 'norma',
    cita,
    ...resto,
  });

const enX86 = de('x86', X86);
const enSv39 = de('sv39', RISCV);

const piezas: readonly Pieza[] = [
  {
    id: 'x86',
    padre: null,
    nombre: 'Una entrada de x86-64',
    ingles: 'PTE',
    categoria: 'observacion',
    queEs:
      'Los 64 bits de la línea 344 de la PT, después de leer y escribir en `x`. Valen `0x800000000009a067`.',
    porQue:
      'En lo que el procesador lee de una vez tiene que caber dónde está la página y todo lo que se puede hacer con ella.',
    termino: 'entrada-de-tabla-de-paginas',
    cita: X86,
  },
  enX86({
    id: 'no-ejecutar',
    nombre: 'Bit 63, no ejecutar',
    ingles: 'execute-disable, XD',
    queEs: 'Aquí, un 1. Lo que hay en la página no se puede ejecutar.',
    porQue:
      'Va del revés que los demás. Así, una entrada que lo tiene a cero, como las de los sistemas que no lo usan, se puede ejecutar como siempre.',
  }),
  enX86({
    id: 'clave',
    nombre: 'Bits 59 a 62, la clave',
    ingles: 'protection key',
    queEs: 'Un número de 0 a 15 que mete la página en un grupo. Aquí, 0.',
    porQue: 'Un programa puede cerrar un grupo entero cambiando un registro, sin tocar ninguna tabla.',
    detalle: ['Si el sistema operativo no lo activa, el procesador no mira estos bits.'],
  }),
  enX86({
    id: 'libres-altos',
    nombre: 'Bits 52 a 58',
    queEs: 'El procesador no los mira.',
    porQue: 'Se los queda el sistema operativo para sus cuentas.',
  }),
  enX86({
    id: 'marco',
    nombre: 'Bits 12 a 51, el marco',
    ingles: 'physical address',
    queEs:
      'La dirección física de la página, sin los 12 ceros del final. Aquí, el marco `0x9a`, que empieza en `0x9a000`.',
    porQue:
      'Es la traducción. Como están en su sitio, para tener la dirección basta con borrar los bits de alrededor.',
    sinElla: 'La entrada tendría permisos y no llevaría a ninguna parte.',
    termino: 'marco-de-pagina',
  }),
  enX86({
    id: 'libres',
    nombre: 'Bits 9 a 11',
    queEs: 'El procesador no los mira con la paginación corriente.',
    porQue: 'Se los queda el sistema operativo.',
  }),
  enX86({
    id: 'global',
    nombre: 'Bit 8, global',
    ingles: 'G',
    queEs:
      'La traducción es la misma en todos los procesos y no hay que olvidarla al cambiar de uno a otro. Aquí, un 0.',
    porQue:
      'Sin él, el procesador tendría que volver a buscar las páginas del sistema operativo en cada cambio.',
    capitulo: 'tlb',
  }),
  enX86({
    id: 'clase',
    nombre: 'Bits 3, 4 y 7, la caché',
    ingles: 'PWT, PCD y PAT',
    queEs: 'Entre los tres dicen cómo puede guardar la caché esta página.',
    porQue:
      'No todo lo que tiene dirección es RAM. En los registros de un dispositivo, una copia vieja no sirve.',
  }),
  enX86({
    id: 'modificada',
    nombre: 'Bit 6, modificada',
    ingles: 'dirty, D',
    queEs: 'Aquí, un 1. Lo encendió el procesador cuando el programa escribió en `x`.',
    porQue: 'Dice si la copia que hay en el disco, cuando la hay, se ha quedado vieja.',
  }),
  enX86({
    id: 'accedida',
    nombre: 'Bit 5, accedida',
    ingles: 'accessed, A',
    queEs: 'Aquí, un 1. Lo encendió el procesador la primera vez que pasó.',
    porQue:
      'Le dice al sistema operativo qué páginas se usan. Él lo apaga de vez en cuando y mira cuáles vuelven a encenderse.',
    capitulo: 'reemplazo-de-paginas',
  }),
  enX86({
    id: 'usuario',
    nombre: 'Bit 2, usuario',
    ingles: 'U/S',
    queEs: 'Aquí, un 1. Se puede usar en modo usuario.',
    porQue: 'A cero, solo la puede tocar el sistema operativo, aunque esté en la tabla del proceso.',
  }),
  enX86({
    id: 'escritura',
    nombre: 'Bit 1, escritura',
    ingles: 'R/W',
    queEs: 'Aquí, un 1. Se puede escribir.',
    porQue: 'Con un cero, la página se puede compartir sin miedo a que alguien la cambie.',
    detalle: [
      'No hay un bit para leer. Si la página está y el modo es el que toca, se puede leer, salvo que el programa haya cerrado la clave de los bits 59 a 62.',
    ],
  }),
  enX86({
    id: 'presente',
    nombre: 'Bit 0, presente',
    ingles: 'P',
    queEs: 'Aquí, un 1. La entrada vale.',
    porQue:
      'A cero, los otros 63 bits son del sistema operativo, y cualquier acceso lanza un fallo de página.',
    sinElla: 'No se podría decir que una página no está.',
  }),
  {
    id: 'sv39',
    padre: null,
    nombre: 'Una entrada de Sv39',
    ingles: 'PTE',
    categoria: 'observacion',
    queEs:
      'La primera que enseña el laboratorio de tablas de páginas del MIT, `0x21fcf45b`. Es de una página de código.',
    porQue: 'RISC-V resolvió el mismo problema mucho después que x86, y pudo elegir otro orden.',
    termino: 'entrada-de-tabla-de-paginas',
    cita: { recurso: '03-guia_curso-2024-mit-6.1810-pgtbl', lugar: '«Inspect a user-process page table»' },
  },
  enSv39({
    id: 'reservados',
    nombre: 'Bits 54 a 63',
    queEs:
      'El 63, el 62 y el 61 son de dos ampliaciones de la norma. Los otros siete están reservados. Aquí, ceros.',
    porQue:
      'Una de las ampliaciones marca páginas seguidas que se pueden recordar juntas y la otra elige la clase de memoria. Si el procesador no las tiene, un uno en estos bits lanza un fallo de página.',
  }),
  enSv39({
    id: 'marco',
    nombre: 'Bits 10 a 53, el marco',
    ingles: 'physical page number, PPN',
    queEs: 'El número de marco. Aquí, `0x87f3d`, que empieza en la dirección `0x87f3d000`.',
    porQue:
      'Está dos bits más abajo que en x86-64. Para tener la dirección hay que tirar 10 bits y poner 12 ceros.',
    sinElla: 'La entrada no llevaría a ninguna parte.',
    termino: 'marco-de-pagina',
  }),
  enSv39({
    id: 'software',
    nombre: 'Bits 8 y 9',
    ingles: 'RSW',
    queEs: 'El procesador no los mira.',
    porQue: 'Son para el sistema operativo.',
  }),
  enSv39({
    id: 'modificada',
    nombre: 'Bit 7, modificada',
    ingles: 'dirty, D',
    queEs: 'Aquí, un 0. Nadie ha escrito en la página.',
    porQue: 'Lo mismo que en x86-64.',
    detalle: [
      'La norma deja elegir. O lo enciende el procesador, o lanza un fallo de página para que lo haga el sistema operativo.',
    ],
  }),
  enSv39({
    id: 'accedida',
    nombre: 'Bit 6, accedida',
    ingles: 'accessed, A',
    queEs: 'Aquí, un 1.',
    porQue: 'Lo mismo que en x86-64, y con la misma elección que el de modificada.',
  }),
  enSv39({
    id: 'global',
    nombre: 'Bit 5, global',
    ingles: 'G',
    queEs: 'La traducción es la misma en todos los espacios. Aquí, un 0.',
    porQue: 'Lo mismo que en x86-64.',
  }),
  enSv39({
    id: 'usuario',
    nombre: 'Bit 4, usuario',
    ingles: 'U',
    queEs: 'Aquí, un 1. Es una página del programa.',
    porQue: 'Separa lo del programa de lo del sistema operativo.',
  }),
  enSv39({
    id: 'ejecutar',
    nombre: 'Bit 3, ejecutar',
    ingles: 'X',
    queEs: 'Aquí, un 1. Se puede ejecutar.',
    porQue: 'Permite a uno, como los demás. En x86-64 es al revés.',
  }),
  enSv39({
    id: 'escritura',
    nombre: 'Bit 2, escribir',
    ingles: 'W',
    queEs: 'Aquí, un 0. El código no se puede cambiar.',
    porQue: 'Una página en la que se pudiera escribir y ejecutar sería un regalo para quien ataca.',
    detalle: ['Escribir sin poder leer está reservado. No se puede pedir.'],
  }),
  enSv39({
    id: 'leer',
    nombre: 'Bit 1, leer',
    ingles: 'R',
    queEs: 'Aquí, un 1. Se puede leer.',
    porQue: 'Con un bit propio puede haber páginas que se ejecuten y no se puedan leer.',
    detalle: [
      'Con los bits 1, 2 y 3 a cero, la entrada no prohíbe todo. Lleva a otra tabla, y hay que seguir bajando.',
    ],
  }),
  enSv39({
    id: 'valida',
    nombre: 'Bit 0, vale',
    ingles: 'valid, V',
    queEs: 'Aquí, un 1.',
    porQue: 'Lo mismo que el de presente en x86-64.',
    sinElla: 'No se podría decir que una página no está.',
  }),
];

const PAREJAS: readonly (readonly [string, string, string])[] = [
  ['marco', 'marco', 'Los dos llevan al marco. Empiezan en un bit distinto, el 12 y el 10.'],
  ['modificada', 'modificada', 'Significan lo mismo. En x86-64 siempre lo enciende el procesador.'],
  ['accedida', 'accedida', 'Significan lo mismo.'],
  ['global', 'global', 'Significan lo mismo.'],
  ['usuario', 'usuario', 'Los dos dejan pasar al programa.'],
  [
    'escritura',
    'escritura',
    'Los dos dejan escribir. En x86-64 cuentan los de las cuatro tablas, y en Sv39, el de la última.',
  ],
  ['presente', 'valida', 'Si está a cero, no se mira nada más.'],
  ['no-ejecutar', 'ejecutar', 'Son contrarios. Uno prohíbe y el otro permite.'],
  ['libres', 'software', 'Los dos se dejan para el sistema operativo.'],
];

const relaciones: readonly Relacion[] = [
  ...PAREJAS.map(([izquierda, derecha, explicacion]): Relacion => ({
    tipo: 'equivale',
    desde: `x86/${izquierda}`,
    hacia: `sv39/${derecha}`,
    explicacion,
  })),
  {
    tipo: 'protege',
    desde: 'x86/clave',
    hacia: 'x86/marco',
    explicacion: 'Si el grupo está cerrado, no se pasa, digan lo que digan los demás permisos.',
  },
  {
    tipo: 'describe',
    desde: 'x86/clase',
    hacia: 'x86/marco',
    explicacion: 'Dice cómo tratar lo que hay en el marco, y no quién puede tocarlo.',
  },
  {
    tipo: 'acuerda',
    desde: 'x86/libres-altos',
    hacia: 'x86/libres',
    explicacion: 'Son diez bits que el sistema operativo puede usar como quiera.',
  },
  {
    tipo: 'controla',
    desde: 'sv39/leer',
    hacia: 'sv39/marco',
    explicacion: 'Junto con los bits 2 y 3 decide si el marco es una página o la tabla siguiente.',
  },
  {
    tipo: 'necesita',
    desde: 'sv39/marco',
    hacia: 'sv39/valida',
    explicacion: 'El marco no significa nada si la entrada no vale.',
  },
  {
    tipo: 'necesita',
    desde: 'x86/marco',
    hacia: 'x86/presente',
    explicacion: 'El marco no significa nada si la entrada no vale.',
  },
  {
    tipo: 'describe',
    desde: 'sv39/reservados',
    hacia: 'sv39',
    explicacion: 'Completan los 64 bits.',
  },
];

const lamina: Lamina = {
  id: 'lam-entrada-de-tabla-de-paginas',
  titulo: 'Una entrada de x86-64 y una de RISC-V, bit a bit',
  pregunta: '¿Qué dice cada uno de los 64 bits de una entrada?',
  omite: [
    'Son entradas de la última tabla. En las de encima cambian los bits 6, 7 y 8 de x86-64, y en Sv39 los de leer, escribir y ejecutar están a cero.',
    'Los bits que hay que dejar a cero cuando el procesador usa menos de 52 bits de dirección física no se distinguen de los del marco.',
  ],
  fuentes: [X86, RISCV],
  piezas,
  relaciones,
  recorridos: [
    {
      id: 'leer-067',
      titulo: 'Leer `067` de derecha a izquierda',
      pasos: [
        { pieza: 'x86/presente', texto: 'El 7 es 111. El primer 1, la entrada vale.' },
        { pieza: 'x86/escritura', texto: 'El segundo, se puede escribir.' },
        { pieza: 'x86/usuario', texto: 'El tercero, la puede usar el programa.' },
        { pieza: 'x86/accedida', texto: 'El 6 es 0110. Saltando un cero, alguien ha pasado por aquí.' },
        { pieza: 'x86/modificada', texto: 'Y alguien ha escrito.' },
      ],
    },
    {
      id: 'sacar-el-marco-de-sv39',
      titulo: 'Sacar el marco de `0x21fcf45b`',
      pasos: [
        { pieza: 'sv39/valida', texto: 'Acaba en 1, así que vale.' },
        {
          pieza: 'sv39/leer',
          texto: 'Hay algún uno entre los bits 1, 2 y 3. Es una página y no otra tabla.',
        },
        {
          pieza: 'sv39/marco',
          texto: 'Sin los 10 bits de abajo queda `0x87f3d`. Con 12 ceros detrás, `0x87f3d000`.',
        },
      ],
    },
  ],
};

export default lamina;
