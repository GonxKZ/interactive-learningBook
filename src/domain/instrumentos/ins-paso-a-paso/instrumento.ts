import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { enBytes } from './ensamblar.ts';
import { numeroDe } from './ensamblar-operandos.ts';
import { ejecutar, encender, valorDe } from './maquina.ts';
import type { Maquina, Zona } from './maquina.ts';
import { aHex, comoDireccion, deHex } from './numeros.ts';
import { examinarComun, PRIMERAS, piezasDistintas } from './piezas.ts';
import type { Vista } from './piezas.ts';
import {
  idDeLinea,
  lineaEn,
  prepararPrograma,
  registrosEnJuego,
  renglonesDe,
  zonaDeCodigo,
} from './programa.ts';
import type { Programa, Renglon } from './programa.ts';
import { legible, relatar } from './relato.ts';

/** Un registro y el número con el que empieza, escrito como lo escribiría una persona: «-1», «0x10». */
interface Inicial {
  readonly registro: string;
  readonly valor: string;
}
export interface Configuracion {
  /** En ensamblador de x86-64, con la sintaxis de AT&T. */
  readonly programa: string;
  readonly registros: readonly Inicial[];
  /** Un array de números de 8 bytes. Un registro cuyo valor es `v` empieza con su dirección. */
  readonly v: readonly number[];
}

export interface Estado extends Vista {
  readonly maquina: Maquina;
  readonly programa: Programa;
  /** El número de la última línea que se ha ejecutado. */
  readonly ultima: number | null;
}

export type Accion =
  | { readonly tipo: 'ejecutar' }
  | { readonly tipo: 'poner'; readonly registro: string; readonly valor: string };

export type Suceso =
  | {
      readonly tipo: 'ejecuta';
      readonly texto: string;
      readonly relato: string;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'pone'; readonly registro: string; readonly valor: string }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

const BASE_DE_V = 0x404000;
const BASE_DE_LA_PILA = 0x7fff_ffff_e000;
const LARGO_DE_LA_PILA = 64;
/** A donde vuelve la función al terminar. Fuera de todas las zonas: ahí se acaba la simulación. */
const QUIEN_LLAMA = 0x400100;

const zonasDe = (programa: Programa, v: readonly number[]): readonly Zona[] => [
  zonaDeCodigo(programa),
  {
    id: 'v',
    nombre: 'El array `v`',
    base: BASE_DE_V,
    bytes: v.flatMap((uno) => enBytes(BigInt(Math.trunc(uno)), 8)),
    escribir: true,
    ejecutar: false,
  },
  {
    id: 'pila',
    nombre: 'La pila',
    base: BASE_DE_LA_PILA,
    bytes: Array.from({ length: LARGO_DE_LA_PILA }, (_, lugar) =>
      lugar < LARGO_DE_LA_PILA - 8 ? 0 : (enBytes(BigInt(QUIEN_LLAMA), 8)[lugar % 8] ?? 0),
    ),
    escribir: true,
    ejecutar: false,
  },
];

/** Lo que escribe el lector: un número, quizá con el signo menos del libro, o `v`. */
const leerValor = (escrito: string): bigint | null =>
  escrito === 'v' ? BigInt(BASE_DE_V) : numeroDe(escrito.replace('−', '-'));
/** Entre el menor con signo y el mayor sin él. */
const cabeEnUnRegistro = (valor: bigint): boolean => valor >= -(1n << 63n) && valor < 1n << 64n;

const haVuelto = ({ maquina }: Estado): boolean => deHex(maquina.pc) === BigInt(QUIEN_LLAMA);
const seHaAcabado = (estado: Estado): boolean =>
  estado.maquina.final !== null || haVuelto(estado) || estado.programa.errores.length > 0;

const porQueNoSigue = ({ programa, maquina }: Estado): string => {
  const [error] = programa.errores;
  if (error !== undefined) return `El programa no se puede ensamblar. Línea ${error.numero}: ${error.motivo}`;
  return maquina.final === null
    ? 'La función ya ha vuelto a quien la llamó.'
    : 'El programa se ha acabado y ya no ejecuta nada.';
};

/**
 * Los renglones que caben en la página de un teléfono, debajo del nombre de la historia y encima de la tira: los del
 * programa y los registros, de dos en dos. El array se queda con el sitio de uno, porque nunca va con dos historias.
 */
const RENGLONES = 8;
/** Una etiqueta y cuatro instrucciones. Con más, las dos historias y su tira ya no caben en una página. */
const DEL_PROGRAMA = 5;
/** Con los dieciséis registros en juego, al programa todavía le quedan estos. */
const POR_LO_MENOS = 3;
/**
 * Lo que se ve del programa. Si no cabe entero, se pasa de página en las etiquetas, para que un bucle se vea sin saltos.
 * Cuando la función ha vuelto, se queda en la página de su `ret`.
 */
export function aLaVista({ programa, maquina, enJuego, ultima }: Estado): readonly Renglon[] {
  const renglones = renglonesDe(programa);
  const delArray = maquina.zonas.some(({ id, bytes }) => id === 'v' && bytes.length > 0) ? 1 : 0;
  const libres = RENGLONES - Math.ceil(enJuego.length / 2) - delArray;
  const caben = Math.max(POR_LO_MENOS, Math.min(DEL_PROGRAMA, libres));
  const numero = lineaEn(programa, deHex(maquina.pc))?.numero ?? ultima;
  const toca = Math.max(
    0,
    renglones.findIndex((renglon) => renglon.tipo === 'linea' && renglon.linea.numero === numero),
  );
  const etiqueta = Math.max(
    0,
    renglones.findLastIndex(({ tipo }, cual) => tipo === 'etiqueta' && cual <= toca),
  );
  const pagina = toca - ((toca - etiqueta) % caben);
  const desde = Math.max(0, Math.min(pagina, renglones.length - caben));
  return renglones.slice(desde, desde + caben);
}

/** El array, elemento a elemento. */
function examinarDatos({ maquina, enJuego }: Estado, id: string): PiezaViva | null {
  const zona = maquina.zonas.find((una) => una.id === 'v');
  if (zona === undefined || zona.bytes.length === 0) return null;
  const cuantos = zona.bytes.length / 8;
  if (id === 'v') {
    return {
      id,
      padre: null,
      nombre: 'El array `v`',
      valor: `${cuantos} números de 8 bytes`,
      explicacion: 'Está en la memoria, con sus elementos seguidos.',
      termino: 'array',
      partes: Array.from({ length: cuantos }, (_, lugar) => `v-${lugar}`),
      relaciones: [],
    };
  }
  const lugar = Number(/^v-(\d+)$/u.exec(id)?.[1] ?? Number.NaN);
  if (!(lugar < cuantos)) return null;
  const direccion = zona.base + 8 * lugar;
  const suyos = zona.bytes.slice(8 * lugar, 8 * lugar + 8);
  const valor = suyos.reduce((suma, byte, cual) => suma + (BigInt(byte) << BigInt(8 * cual)), 0n);
  const quien = enJuego.filter((numero) => valorDe(maquina, numero) === BigInt(direccion)).map(registro64);
  return {
    id,
    padre: 'v',
    nombre: `\`v[${lugar}]\``,
    valor: legible(valor),
    explicacion: `Ocupa los 8 bytes que empiezan en ${comoDireccion(direccion)}${
      quien.length === 0 ? '' : `, la dirección que hay ahora en ${quien.join(' y en ')}`
    }.`,
    partes: [],
    relaciones: [],
  };
}

const piezas = (estado: Estado): readonly string[] => [
  ...PRIMERAS,
  ...(examinarDatos(estado, 'v') === null ? [] : ['v']),
];
function examinar(estado: Estado, id: string): PiezaViva | null {
  const comun = examinarComun(estado, id);
  if (comun === null) return examinarDatos(estado, id);
  if (id !== 'programa') return comun;
  const lineas = aLaVista(estado).flatMap((renglon) => (renglon.tipo === 'linea' ? [renglon.linea] : []));
  return {
    ...comun,
    explicacion:
      lineas.length === estado.programa.lineas.length
        ? comun.explicacion
        : `${comun.explicacion} Se ven las ${lineas.length} que rodean a la que toca.`,
    partes: lineas.map(idDeLinea),
  };
}

function darPaso(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  if (seHaAcabado(estado)) {
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: porQueNoSigue(estado) }] };
  }
  const linea = lineaEn(estado.programa, deHex(estado.maquina.pc));
  const paso = ejecutar(estado.maquina);
  const nuevo = { ...estado, maquina: paso.maquina, ultima: linea?.numero ?? estado.ultima };
  const siguiente = linea === null ? 0n : BigInt(linea.direccion + linea.bytes.length);
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'ejecuta',
        texto: linea?.texto ?? '',
        relato: `${relatar(paso, estado.programa, siguiente)}${haVuelto(nuevo) ? ' La función ha terminado.' : ''}`,
        piezas: piezasDistintas(estado, nuevo, piezas, examinar, (_antes, _ahora, id) => id === 'programa'),
      },
    ],
  };
}

function poner(estado: Estado, registro: string, escrito: string): ReturnType<typeof darPaso> {
  const numero = Array.from({ length: 16 }, (_, cual) => cual).find((cual) => registro64(cual) === registro);
  const valor = leerValor(escrito);
  const motivo = seHaAcabado(estado)
    ? porQueNoSigue(estado)
    : numero === undefined || !estado.enJuego.includes(numero)
      ? `El registro «${registro}» no lo usa este programa.`
      : valor === null
        ? `El valor «${escrito}» no es un número.`
        : cabeEnUnRegistro(valor)
          ? null
          : `El número ${escrito} no cabe en 64 bits.`;
  if (motivo !== null || numero === undefined || valor === null) {
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: motivo ?? '' }] };
  }
  const registros = estado.maquina.registros.with(numero, aHex(valor));
  return {
    estado: { ...estado, maquina: { ...estado.maquina, registros } },
    sucesos: [{ tipo: 'pone', registro, valor: legible(valor) }],
  };
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-paso-a-paso',
  iniciar: ({ programa: texto, registros, v }) => {
    const programa = prepararPrograma(texto);
    const valores = new Map(registros.map(({ registro, valor }) => [registro, leerValor(valor) ?? 0n]));
    valores.set('rsp', BigInt(BASE_DE_LA_PILA + LARGO_DE_LA_PILA - 8));
    const [primera] = programa.lineas;
    return {
      maquina: encender(zonasDe(programa, v), primera?.direccion ?? 0, valores),
      programa,
      enJuego: registrosEnJuego(
        programa,
        registros.map(({ registro }) => registro),
      ),
      ultima: null,
    };
  },
  reducir: (estado, accion) =>
    accion.tipo === 'ejecutar' ? darPaso(estado) : poner(estado, accion.registro, accion.valor),
  siguiente: (estado) => (seHaAcabado(estado) ? null : { tipo: 'ejecutar' }),
  describir: (accion, { maquina, programa }) => {
    if (accion.tipo === 'poner') return `Pone ${accion.valor} en \`${accion.registro}\``;
    const linea = lineaEn(programa, deHex(maquina.pc));
    return linea === null ? 'Busca la instrucción siguiente' : `Ejecuta \`${linea.texto}\``;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'ejecuta':
        return {
          texto: `${suceso.texto === '' ? '' : `\`${suceso.texto}\`. `}${suceso.relato}`,
          piezas: suceso.piezas,
        };
      case 'pone':
        return { texto: `Has puesto ${suceso.valor} en \`${suceso.registro}\`.`, piezas: [suceso.registro] };
      case 'no-procede':
        return { texto: suceso.motivo };
    }
  },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el programa no cambia mientras se ejecuta',
      seCumple: ({ maquina, programa }) =>
        JSON.stringify(maquina.zonas.find(({ id }) => id === 'programa')?.bytes) ===
        JSON.stringify(programa.lineas.flatMap(({ bytes }) => bytes)),
    },
  ],
};

const MOVER = `    movq  $5, %rax
    movq  $3, %rcx
    addq  %rcx, %rax
    leaq  (%rax,%rax,4), %rdx
    movq  $-1, %rsi
    movl  $7, %esi
    movq  $-1, %rdi
    movb  $7, %dil
    ret`;

const SUMA = `suma:
    testq %rsi, %rsi
    jle   vacio
    leaq  (%rdi,%rsi,8), %rdx
    xorl  %eax, %eax
otra:
    addq  (%rdi), %rax
    addq  $8, %rdi
    cmpq  %rdx, %rdi
    jne   otra
    ret
vacio:
    xorl  %eax, %eax
    ret`;

const conSalto = (condicion: string): string => `    xorl  %eax, %eax
    cmpq  %rsi, %rdi
    j${condicion}    mayor
    ret
mayor:
    movl  $1, %eax
    ret`;

const TABLA = `cuenta:
    cmpl  $3, %edi
    ja    ninguno
    movl  %edi, %edi
    jmp   *tabla(,%rdi,8)
suma:
    leaq  (%rsi,%rdx), %rax
    ret
resta:
    movq  %rsi, %rax
    subq  %rdx, %rax
    ret
producto:
    movq  %rsi, %rax
    imulq %rdx, %rax
    ret
ninguno:
    xorl  %eax, %eax
    ret
tabla:
    .quad suma, resta
    .quad producto, ninguno`;

const LIBRE = `    cmpq  %rsi, %rdi
    seta  %al
    setg  %cl
    ret`;

const enRegistro = ({ estado }: { readonly estado: Estado }, numero: number): bigint =>
  valorDe(estado.maquina, numero);

export const mesaDePasoAPaso: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-paso-a-paso',
    titulo: 'Un procesador, paso a paso',
    resumen: 'Ejecuta programas pequeños de x86-64, una instrucción cada vez, y enseña lo que cambia.',
    representa: [
      'Los bytes del programa están en la memoria, y son los mismos que daría el ensamblador de GNU.',
      'Cada instrucción deja los registros, las banderas y la memoria como lo hace un procesador de verdad. Se ha comprobado ejecutando en uno miles de instrucciones al azar.',
    ],
    omite: [
      'Aquí una instrucción acaba antes de que empiece la siguiente. Un procesador de hoy lleva muchas a medias a la vez, y por eso contar pasos no sirve para saber cuánto tarda un programa.',
      'Solo conoce las cuentas con enteros, los saltos y la memoria. No tiene registros vectoriales ni números con coma.',
      'De las banderas enseña cuatro. PF la lleva por dentro, y AF no.',
      'No se ve a quien llama a la función: cuando esta termina, la simulación se para.',
    ],
    fuentes: [
      { recurso: 'intel-2025-sdm-vol2a', lugar: 'cap. 3' },
      { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.3.1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'mover-y-sumar',
      titulo: 'Mover y sumar',
      invitacion:
        'Antes de cada paso, di qué registro va a cambiar y cuánto va a valer. Fíjate en las cuatro últimas líneas antes de `ret`.',
      configuracion: { programa: MOVER, registros: [], v: [] },
      horizonte: 12,
      fotogramas: [0, 3, 6, 9],
      prediccion: {
        pregunta:
          '¿En cuál de los dos registros que empiezan con sus 64 bits a 1, `rsi` y `rdi`, queda un 7 al terminar?',
        opciones: ['Solo en `rsi`', 'Solo en `rdi`', 'En los dos', 'En ninguno'],
        segun: 'esta-historia',
        correcta: ([final]) => {
          const [enRsi, enRdi] = [enRegistro(final, 6) === 7n, enRegistro(final, 7) === 7n];
          if (enRsi && enRdi) return 2;
          if (enRsi) return 0;
          return enRdi ? 1 : 3;
        },
        explicacion: ([final]) =>
          `\`rsi\` acaba con ${comoDireccion(enRegistro(final, 6))} y \`rdi\` con ${comoDireccion(enRegistro(final, 7))}. Escribir 32 bits borra la mitad de arriba del registro. Escribir 8 deja lo demás como estaba.`,
      },
    },
    {
      id: 'un-bucle',
      titulo: 'Un bucle',
      invitacion:
        'Suma los números de un array. Mira cómo el contador de programa vuelve atrás en cada vuelta.',
      configuracion: {
        programa: SUMA,
        registros: [
          { registro: 'rdi', valor: 'v' },
          { registro: 'rsi', valor: '4' },
        ],
        v: [10, 20, 30, 40],
      },
      horizonte: 60,
      fotogramas: [0, 5, 8, 21],
      prediccion: {
        pregunta: '¿Con qué dirección acaba `rdi`, que empieza con la de `v[0]`?',
        opciones: [
          'Con la de `v[0]`',
          'Con la de `v[3]`, el último',
          'Con la del sitio que hay después del último',
        ],
        segun: 'esta-historia',
        correcta: ([final]) => {
          const lugar = enRegistro(final, 7) - BigInt(BASE_DE_V);
          return lugar === 0n ? 0 : lugar === 24n ? 1 : 2;
        },
        explicacion: ([final]) =>
          `Acaba en ${comoDireccion(enRegistro(final, 7))}, ${enRegistro(final, 7) - BigInt(BASE_DE_V)} bytes más allá del principio. El puntero avanza antes de comparar, así que en la última vuelta se sale del array. Como ya no se lee nada, no pasa nada malo.`,
      },
    },
    {
      id: 'jg-o-ja',
      titulo: 'La misma comparación, con jg y con ja',
      invitacion: 'En `rdi` hay un −1 y en `rsi` un 1. Los dos programas solo se diferencian en una letra.',
      configuracion: {
        programa: conSalto('g '),
        registros: [
          { registro: 'rdi', valor: '-1' },
          { registro: 'rsi', valor: '1' },
        ],
        v: [],
      },
      comparar: {
        rotulos: ['Con `jg`', 'Con `ja`'],
        configuracion: {
          programa: conSalto('a '),
          registros: [
            { registro: 'rdi', valor: '-1' },
            { registro: 'rsi', valor: '1' },
          ],
          v: [],
        },
      },
      horizonte: 8,
      fotogramas: [0, 2, 3],
      prediccion: {
        pregunta: '¿En cuál de los dos programas se da el salto?',
        opciones: ['En ninguno', 'Solo en el de `jg`', 'Solo en el de `ja`', 'En los dos'],
        segun: 'las-dos-historias',
        correcta: ([jg, ja]) => Number(enRegistro(jg, 0)) + 2 * Number(enRegistro(ja, 0)),
        explicacion: ([jg, ja]) =>
          `Con \`jg\` el resultado es ${enRegistro(jg, 0)}, y con \`ja\`, ${enRegistro(ja, 0)}. Las banderas son las mismas en los dos. \`jg\` compara los números con signo, y \`ja\`, sin él: 64 unos seguidos son −1 para uno y el número más grande que hay para el otro.`,
      },
    },
    {
      id: 'saltar-por-una-tabla',
      titulo: 'Saltar por una tabla',
      invitacion:
        'La función recibe un 2. En `tabla` están, por este orden, las direcciones de `suma`, `resta`, `producto` y `ninguno`. Piensa a dónde lleva el salto antes de ejecutarlo.',
      configuracion: {
        programa: TABLA,
        registros: [
          { registro: 'rdi', valor: '2' },
          { registro: 'rsi', valor: '12' },
          { registro: 'rdx', valor: '5' },
        ],
        v: [],
      },
      comparar: {
        rotulos: ['Con un 2', 'Con un −3'],
        configuracion: {
          programa: TABLA,
          registros: [
            { registro: 'rdi', valor: '-3' },
            { registro: 'rsi', valor: '12' },
            { registro: 'rdx', valor: '5' },
          ],
          v: [],
        },
      },
      horizonte: 10,
      fotogramas: [0, 2, 4, 6],
      prediccion: {
        pregunta: '¿Qué devuelve la función con un 2 y qué devuelve con un −3?',
        opciones: ['60 y 0', '60 y 60', '7 y 0', 'Con el −3 muere, porque lee fuera de la tabla'],
        segun: 'las-dos-historias',
        correcta: ([con, sin]) => {
          if (sin.estado.maquina.final !== null) return 3;
          if (enRegistro(con, 0) !== 60n) return 2;
          return enRegistro(sin, 0) === 0n ? 0 : 1;
        },
        explicacion: ([con, sin]) =>
          `Con el 2 devuelve ${legible(enRegistro(con, 0))}, y con el −3, ${legible(enRegistro(sin, 0))}. \`ja\` lee el −3 sin signo, y así es un número enorme que se sale por arriba. Una sola comparación vigila las dos puntas.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Escribe lo que quieras',
      invitacion:
        'Cambia los valores de `rdi` y de `rsi`, o el programa entero. `al` dirá si `rdi` es mayor leído sin signo, y `cl`, si lo es con él.',
      configuracion: {
        programa: LIBRE,
        registros: [
          { registro: 'rdi', valor: '5' },
          { registro: 'rsi', valor: '3' },
        ],
        v: [],
      },
      horizonte: 200,
      fotogramas: [0, 1, 4],
    },
  ],
};

export default registrar(mesaDePasoAPaso);
