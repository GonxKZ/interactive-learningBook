/**
 * Dos objetos del mismo tipo, byte a byte. `memcmp` los recorre pareja a pareja hasta que encuentra una
 * distinta, y `==` los compara por lo que valen. El lector cambia bits, o el tipo con el que se leen.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  comoTexto,
  escribir,
  igualesSegunElTipo,
  leer,
  papelDelBit,
  representacionesIguales,
  TIPOS,
} from './representacion.ts';
import type { IdTipo, PapelDeUnBit } from './representacion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

type Objeto = 'a' | 'b';
const OBJETOS: readonly Objeto[] = ['a', 'b'];

export interface Configuracion {
  readonly tipo: IdTipo;
  /** Los ocho bytes del sitio de cada uno. El tipo dice cuántos forman el objeto. */
  readonly a: readonly number[];
  readonly b: readonly number[];
}

export interface Estado extends Configuracion {
  /** Cuántas parejas de bytes ha mirado ya `memcmp`. */
  readonly mirados: number;
}

export type Accion =
  | { readonly tipo: 'comparar' }
  | { readonly tipo: 'cambiar-bit'; readonly objeto: Objeto; readonly byte: number; readonly bit: number }
  | { readonly tipo: 'leer-como'; readonly como: IdTipo };

export type Suceso =
  | {
      readonly tipo: 'pareja';
      readonly byte: number;
      readonly a: number;
      readonly b: number;
      readonly quedan: number;
    }
  | { readonly tipo: 'ya-ha-terminado' }
  | {
      readonly tipo: 'bit';
      readonly objeto: Objeto;
      readonly byte: number;
      readonly bit: number;
      readonly papel: PapelDeUnBit;
      readonly vale: number;
      readonly antes: string;
      readonly ahora: string;
    }
  | { readonly tipo: 'fuera'; readonly mide: number }
  | { readonly tipo: 'no-es-un-bit' }
  | { readonly tipo: 'otro-tipo'; readonly como: IdTipo; readonly a: string; readonly b: string }
  | { readonly tipo: 'mismo-tipo'; readonly como: IdTipo };

export const NOMBRE_DE_TIPO: Readonly<Record<IdTipo, string>> = {
  bool: '`bool`',
  'unsigned-char': '`unsigned char`',
  int: '`int`',
  float: '`float`',
  double: '`double`',
  particula: '`struct particula`',
};

const ORDINALES = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo'] as const;
/** «tercer»: los bytes se cuentan desde el primero, que es el 0. */
export const ordinal = (byte: number): string => ORDINALES[byte] ?? String(byte + 1);
const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const PAPELES: Readonly<Record<PapelDeUnBit, string>> = {
  signo: 'el bit del signo',
  exponente: 'un bit del exponente',
  fraccion: 'un bit de la fracción',
  valor: 'un bit del valor',
  relleno: 'un bit de relleno',
};

export const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');
const byteDe = (sitio: readonly number[], lugar: number): number => sitio[lugar] ?? 0;
const mideEl = ({ tipo }: Configuracion): number => TIPOS[tipo].mide;
const valorDe = (estado: Configuracion, objeto: Objeto): string => comoTexto(estado.tipo, estado[objeto]);

/** El signo de lo que devuelve `memcmp`, o `null` si le quedan parejas por mirar. */
export function resultadoDeMemcmp(estado: Estado): number | null {
  const { a, b, mirados } = estado;
  const ultimo = mirados - 1;
  const diferencia = mirados === 0 ? 0 : byteDe(a, ultimo) - byteDe(b, ultimo);
  if (diferencia !== 0) return Math.sign(diferencia);
  return mirados >= mideEl(estado) ? 0 : null;
}

const COMO_SE_LEE = { '-1': 'menor que 0', '0': '0', '1': 'mayor que 0' } as const;
const leerSigno = (signo: number): string =>
  signo < 0 ? COMO_SE_LEE['-1'] : signo > 0 ? COMO_SE_LEE['1'] : COMO_SE_LEE['0'];

function cambiarBit(
  estado: Estado,
  { objeto, byte, bit }: Extract<Accion, { tipo: 'cambiar-bit' }>,
): { readonly estado: Estado; readonly suceso: Suceso } {
  const mide = mideEl(estado);
  if (!Number.isInteger(byte) || byte < 0 || byte >= mide) return { estado, suceso: { tipo: 'fuera', mide } };
  if (!Number.isInteger(bit) || bit < 0 || bit > 7) return { estado, suceso: { tipo: 'no-es-un-bit' } };
  const sitio = estado[objeto].map((valor, lugar) => (lugar === byte ? valor ^ (1 << bit) : valor));
  const nuevo: Estado = { ...estado, [objeto]: sitio, mirados: 0 };
  return {
    estado: nuevo,
    suceso: {
      tipo: 'bit',
      objeto,
      byte,
      bit,
      papel: papelDelBit(estado.tipo, byte, bit),
      vale: (byteDe(sitio, byte) >> bit) & 1,
      antes: valorDe(estado, objeto),
      ahora: valorDe(nuevo, objeto),
    },
  };
}

function examinarObjeto(estado: Estado, objeto: Objeto): PiezaViva {
  const { tipo } = estado;
  const mide = mideEl(estado);
  const sitio = estado[objeto];
  const maneras = representacionesIguales(tipo, sitio);
  return {
    id: objeto,
    padre: null,
    nombre: `El objeto \`${objeto}\``,
    termino: 'objeto',
    valor: valorDe(estado, objeto),
    explicacion: `Ocupa ${mide === 1 ? 'un byte' : `${mide} bytes seguidos`}, que se leen con el tipo ${NOMBRE_DE_TIPO[tipo]}.`,
    cifras: [
      {
        nombre: 'Tamaño',
        valor: mide === 1 ? '1 byte' : `${mide} bytes`,
        categoria: 'abi',
        matiz: 'en x86-64 con Linux',
      },
      {
        nombre: 'Combinaciones de bytes que `==` da por iguales a esta',
        valor: maneras.toLocaleString('es').replaceAll('.', '\u202f'),
        categoria: 'implementacion',
      },
    ],
    partes: Array.from({ length: mide }, (_, byte) => `${objeto}/${byte}`),
    relaciones: [],
  };
}

function explicarByte(tipo: IdTipo, objeto: Objeto, byte: number): string {
  const papeles = new Set(Array.from({ length: 8 }, (_, bit) => papelDelBit(tipo, byte, bit)));
  if (papeles.size === 1 && papeles.has('relleno')) return `Es relleno. No cambia lo que vale \`${objeto}\`.`;
  if (papeles.has('relleno')) return 'Solo cuenta el último bit. Los otros siete tienen que estar a 0.';
  if (papeles.has('signo')) return 'Su primer bit es el signo.';
  return `Sus ocho bits cuentan para el valor de \`${objeto}\`.`;
}

function examinarByte(estado: Estado, objeto: Objeto, byte: number): PiezaViva {
  return {
    id: `${objeto}/${byte}`,
    padre: objeto,
    nombre: `${conMayuscula(ordinal(byte))} byte de \`${objeto}\``,
    valor: enHexadecimal(byteDe(estado[objeto], byte)),
    explicacion: explicarByte(estado.tipo, objeto, byte),
    partes: Array.from({ length: 8 }, (_, bit) => `${objeto}/${byte}/${7 - bit}`),
    relaciones: [],
  };
}

function examinarBit(estado: Estado, objeto: Objeto, byte: number, bit: number): PiezaViva {
  return {
    id: `${objeto}/${byte}/${bit}`,
    padre: `${objeto}/${byte}`,
    nombre: conMayuscula(PAPELES[papelDelBit(estado.tipo, byte, bit)].replace(/^(?:el|un) /u, '')),
    valor: String((byteDe(estado[objeto], byte) >> bit) & 1),
    explicacion: `En su byte pesa ${2 ** bit}.`,
    partes: [],
    relaciones: [],
  };
}

function examinarMemcmp(estado: Estado): PiezaViva {
  const resultado = resultadoDeMemcmp(estado);
  const mide = mideEl(estado);
  const byte = resultado === null ? estado.mirados : estado.mirados - 1;
  const explicacion =
    resultado === null ? 'Es la pareja que va a mirar ahora.' : 'Es la última pareja que ha mirado.';
  return {
    id: 'memcmp',
    padre: null,
    nombre: '`memcmp(&a, &b, sizeof a)`',
    valor: resultado === null ? `ha mirado ${estado.mirados} de ${mide}` : leerSigno(resultado),
    explicacion:
      'Compara los bytes como números sin signo, por orden, hasta que dos no coinciden. No sabe de qué tipo son los objetos.',
    cita: { recurso: C23, lugar: '§7.26.4, párr. 1' },
    partes: [],
    relaciones: OBJETOS.map((objeto): RelacionViva => ({
      tipo: 'apunta',
      hacia: `${objeto}/${byte}`,
      explicacion,
    })),
  };
}

function examinarIgual(estado: Estado): PiezaViva {
  const iguales = igualesSegunElTipo(estado.tipo, estado.a, estado.b);
  const struct = estado.tipo === 'particula';
  return {
    id: 'igual',
    padre: null,
    nombre: struct ? '`a.color == b.color && a.x == b.x`' : '`a == b`',
    valor: iguales === null ? 'sin respuesta' : iguales ? '1' : '0',
    explicacion:
      iguales === null
        ? 'Alguno de los dos no tiene un valor de su tipo, y leerlo es comportamiento indefinido.'
        : struct
          ? 'En C no se puede escribir `a == b` con dos `struct`. Se comparan sus miembros.'
          : 'Compara los valores con las reglas de su tipo.',
    cita: { recurso: C23, lugar: iguales === null ? '§6.2.6.1, párr. 5' : '§6.5.10, párr. 5' },
    partes: [],
    relaciones: OBJETOS.map((objeto): RelacionViva => ({
      tipo: 'necesita',
      hacia: objeto,
      explicacion: `Lee el valor de \`${objeto}\`, y para eso necesita su tipo.`,
    })),
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'memcmp') return examinarMemcmp(estado);
  if (id === 'igual') return examinarIgual(estado);
  const partes = /^([ab])(?:\/([0-7])(?:\/([0-7]))?)?$/u.exec(id);
  if (partes === null) return null;
  const objeto: Objeto = partes[1] === 'a' ? 'a' : 'b';
  if (partes[2] === undefined) return examinarObjeto(estado, objeto);
  const byte = Number(partes[2]);
  if (byte >= mideEl(estado)) return null;
  return partes[3] === undefined
    ? examinarByte(estado, objeto, byte)
    : examinarBit(estado, objeto, byte, Number(partes[3]));
}

function narrarPareja({ byte, a, b, quedan }: Extract<Suceso, { tipo: 'pareja' }>): string {
  const cual = `El ${ordinal(byte)} byte vale \`${enHexadecimal(a)}\``;
  if (a !== b) {
    return `${cual} en \`a\` y \`${enHexadecimal(b)}\` en \`b\`. \`memcmp\` ha terminado, y devuelve un número ${leerSigno(a - b)}.`;
  }
  return `${cual} en los dos. ${quedan === 0 ? 'No quedan más, y `memcmp` devuelve 0.' : 'Hay que seguir.'}`;
}

function narrar(suceso: Suceso): { readonly texto: string; readonly piezas?: readonly string[] } {
  switch (suceso.tipo) {
    case 'pareja':
      return { texto: narrarPareja(suceso), piezas: [`a/${suceso.byte}`, `b/${suceso.byte}`, 'memcmp'] };
    case 'ya-ha-terminado':
      return {
        texto: '`memcmp` ya ha terminado. Cambia un bit para que vuelva a empezar.',
        piezas: ['memcmp'],
      };
    case 'bit': {
      const { objeto, byte, bit, papel, vale, antes, ahora } = suceso;
      const efecto =
        antes === ahora
          ? `\`${objeto}\` sigue valiendo ${ahora}.`
          : `\`${objeto}\` valía ${antes} y ahora vale ${ahora}.`;
      return {
        texto: `${conMayuscula(PAPELES[papel])} de \`${objeto}\` pasa a ${vale}. ${efecto}`,
        piezas: [`${objeto}/${byte}/${bit}`, `${objeto}/${byte}`, ...(antes === ahora ? [] : [objeto])],
      };
    }
    case 'fuera':
      return { texto: `El objeto solo tiene ${suceso.mide === 1 ? '1 byte' : `${suceso.mide} bytes`}.` };
    case 'no-es-un-bit':
      return { texto: 'Los bits de un byte van del 0 al 7.' };
    case 'otro-tipo':
      return {
        texto: `Los bytes son los mismos y ahora se leen como ${NOMBRE_DE_TIPO[suceso.como]}. \`a\` vale ${suceso.a} y \`b\`, ${suceso.b}.`,
        piezas: ['a', 'b'],
      };
    case 'mismo-tipo':
      return { texto: `Ya se estaban leyendo como ${NOMBRE_DE_TIPO[suceso.como]}.` };
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-bytes-de-un-valor',
  iniciar: ({ tipo, a, b }) => ({ tipo, a, b, mirados: 0 }),
  reducir: (estado, accion) => {
    if (accion.tipo === 'cambiar-bit') {
      const { estado: nuevo, suceso } = cambiarBit(estado, accion);
      return { estado: nuevo, sucesos: [suceso] };
    }
    if (accion.tipo === 'leer-como') {
      const { como } = accion;
      if (como === estado.tipo) return { estado, sucesos: [{ tipo: 'mismo-tipo', como }] };
      const nuevo: Estado = { ...estado, tipo: como, mirados: 0 };
      return {
        estado: nuevo,
        sucesos: [{ tipo: 'otro-tipo', como, a: valorDe(nuevo, 'a'), b: valorDe(nuevo, 'b') }],
      };
    }
    if (resultadoDeMemcmp(estado) !== null) return { estado, sucesos: [{ tipo: 'ya-ha-terminado' }] };
    const byte = estado.mirados;
    return {
      estado: { ...estado, mirados: byte + 1 },
      sucesos: [
        {
          tipo: 'pareja',
          byte,
          a: byteDe(estado.a, byte),
          b: byteDe(estado.b, byte),
          quedan: mideEl(estado) - byte - 1,
        },
      ],
    };
  },
  siguiente: (estado) => (resultadoDeMemcmp(estado) === null ? { tipo: 'comparar' } : null),
  describir: (accion, estado) => {
    if (accion.tipo === 'comparar') return '`memcmp` mira la pareja siguiente';
    if (accion.tipo === 'leer-como') return `Leer los mismos bytes como ${NOMBRE_DE_TIPO[accion.como]}`;
    return `Cambiar ${PAPELES[papelDelBit(estado.tipo, accion.byte, accion.bit)]} de \`${accion.objeto}\``;
  },
  narrar,
  piezas: () => ['a', 'b', 'igual', 'memcmp'],
  examinar,
  invariantes: [
    {
      nombre: 'dos objetos con los mismos bytes se comparan iguales, salvo que haya un `NaN`',
      seCumple: ({ tipo, a, b }) =>
        a.slice(0, TIPOS[tipo].mide).some((byte, lugar) => byte !== b[lugar]) ||
        igualesSegunElTipo(tipo, a, b) !== false ||
        leer(tipo, a).some(Number.isNaN),
    },
    {
      nombre: '`memcmp` no pasa de la primera pareja distinta ni del final del objeto',
      seCumple: (estado) => {
        const { a, b, mirados } = estado;
        return (
          mirados <= mideEl(estado) &&
          a.slice(0, Math.max(0, mirados - 1)).every((byte, lugar) => byte === b[lugar])
        );
      },
    },
  ],
};

const LAS_DOS_DICEN = [
  'Iguales las dos veces',
  'Iguales para `==` y distintos para `memcmp`',
  'Distintos para `==` e iguales para `memcmp`',
  'Distintos las dos veces',
] as const;

const lugarDe = (estado: Estado): number =>
  (igualesSegunElTipo(estado.tipo, estado.a, estado.b) === true ? 0 : 2) +
  (resultadoDeMemcmp(estado) === 0 ? 0 : 1);

const loQueDice = (estado: Estado): string => {
  const signo = resultadoDeMemcmp(estado) ?? 0;
  return signo === 0 ? 'un 0' : `un número ${leerSigno(signo)}`;
};

/** Los ocho bytes de un sitio, en hexadecimal. */
const sitio = (texto: string): readonly number[] => texto.split(' ').map((byte) => Number.parseInt(byte, 16));

export const mesaDeLosBytes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-bytes-de-un-valor',
    titulo: 'Los bytes de un valor',
    resumen: 'Dos objetos, byte a byte, y las dos maneras de preguntar si son iguales.',
    representa: [
      'Los bytes que ocupa cada tipo en C con x86-64 y Linux, con su orden y su relleno.',
      'Lo que contestan `==` y `memcmp`, y en qué pareja de bytes se decide.',
    ],
    omite: [
      'El `memcmp` de la biblioteca compara muchos bytes a la vez, y contesta lo mismo.',
      'Los bytes de relleno se quedan como los dejas. En un programa pueden cambiar al escribir un miembro.',
      'Leer un `bool` que guarda otra cosa es comportamiento indefinido. Aquí se dice que no tiene valor, y un programa de verdad puede hacer cualquier cosa.',
    ],
    fuentes: [
      { recurso: C23, lugar: '§6.2.6.1, §6.5.10 y §7.26.4' },
      { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-ceros',
      titulo: 'El 0 y el −0',
      invitacion: 'Son dos `double`. Avanza y mira en qué pareja de bytes se decide.',
      configuracion: { tipo: 'double', a: escribir('double', [0]), b: escribir('double', [-0]) },
      horizonte: 8,
      fotogramas: [0, 8],
      prediccion: {
        pregunta: '¿Qué contestan las dos comparaciones?',
        opciones: LAS_DOS_DICEN,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => lugarDe(estado),
        explicacion: ([{ estado }]) =>
          `La norma dice que los dos ceros se comparan iguales. \`memcmp\` no sabe nada de números, y ha dado ${loQueDice(estado)} por el bit del signo.`,
      },
    },
    {
      id: 'nan-y-su-copia',
      titulo: 'Un `NaN` y su copia',
      invitacion: 'No se diferencian en un solo bit. Mira qué dice `==`.',
      configuracion: {
        tipo: 'double',
        a: escribir('double', [Number.NaN]),
        b: escribir('double', [Number.NaN]),
      },
      horizonte: 8,
      fotogramas: [0, 8],
      prediccion: {
        pregunta: '¿Qué contestan las dos comparaciones?',
        opciones: LAS_DOS_DICEN,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => lugarDe(estado),
        explicacion: ([{ estado }]) =>
          `Un \`NaN\` no es igual a ningún número ni a otro \`NaN\`, y a \`memcmp\` eso le da igual. Ha mirado los ${estado.mirados} bytes y ha dado ${loQueDice(estado)}.`,
      },
    },
    {
      id: 'relleno',
      titulo: 'La misma partícula con otro relleno',
      invitacion:
        'Las dos son rojas y están en la casilla 7. Cambia un bit del segundo byte y mira qué pasa con el valor.',
      configuracion: {
        tipo: 'particula',
        a: sitio('72 00 00 00 07 00 00 00'),
        b: sitio('72 aa aa aa 07 00 00 00'),
      },
      horizonte: 8,
      fotogramas: [0, 2],
      prediccion: {
        pregunta: '¿Qué contestan las dos comparaciones?',
        opciones: LAS_DOS_DICEN,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => lugarDe(estado),
        explicacion: ([{ estado }]) =>
          `Los tres bytes que van detrás del color no son de ningún miembro, y \`memcmp\` los mira igual que los demás. Se ha parado en el ${ordinal(estado.mirados - 1)} byte, con ${loQueDice(estado)}.`,
      },
    },
    {
      id: 'cual-es-mayor',
      titulo: 'El 1 y el 256',
      invitacion: '`memcmp` dice también cuál de los dos es mayor. Fíjate en qué byte mira primero.',
      configuracion: { tipo: 'int', a: escribir('int', [1]), b: escribir('int', [256]) },
      horizonte: 4,
      fotogramas: [0, 1],
      prediccion: {
        pregunta: '¿Qué va a decir `memcmp`?',
        opciones: ['Que es mayor `b`, el 256', 'Que son iguales', 'Que es mayor `a`, el 1'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => Math.sign(resultadoDeMemcmp(estado) ?? 0) + 1,
        explicacion: ([{ estado }]) =>
          `En esta máquina, el byte que menos pesa va delante. El del 1 vale \`01\` y el del 256, \`00\`, y con esa pareja \`memcmp\` ya ha dado ${loQueDice(estado)}.`,
      },
    },
    {
      id: 'otro-tipo',
      titulo: 'Los mismos bytes con otro tipo',
      invitacion: 'Los bytes de `a` son las letras de «caja». Cambia de tipo sin tocarlos.',
      configuracion: {
        tipo: 'int',
        a: sitio('63 61 6a 61 00 00 00 00'),
        b: sitio('64 61 6a 61 00 00 00 00'),
      },
      horizonte: 4,
      fotogramas: [0, 1],
    },
    {
      id: 'un-bool-raro',
      titulo: 'Un `bool` que guarda un 2',
      invitacion: 'Un `bool` vale 0 o 1. Mira qué se puede decir del que guarda un 2.',
      configuracion: { tipo: 'bool', a: escribir('bool', [1]), b: escribir('bool', [2]) },
      horizonte: 1,
      fotogramas: [0, 1],
    },
  ],
};

export default registrar(mesaDeLosBytes);
