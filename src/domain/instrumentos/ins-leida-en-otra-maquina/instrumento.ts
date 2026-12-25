/**
 * Instrumento «Leída en otra máquina»: una `struct` se escribe tal cual en un archivo y la lee el mismo programa,
 * compilado para otra máquina.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Final,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
  RelacionViva,
} from '../../laboratorios/nucleo/motor.ts';
import {
  bytesDe,
  decir,
  disposicionDe,
  enElFormato,
  leerDe,
  MAQUINAS,
  MIEMBROS,
  ORDEN_DEL_FORMATO,
  PUNTO,
  valeLoMismo,
} from './maquinas.ts';
import type { Disposicion, IdMaquina, Miembro, Orden, Tramo, Valor } from './maquinas.ts';

const ID = 'ins-leida-en-otra-maquina';

export interface Configuracion {
  readonly escribe: IdMaquina;
  readonly lee: IdMaquina;
  /** La `struct` entera con `fwrite`, o cada campo por separado en un formato acordado. */
  readonly manera: 'volcada' | 'campo-a-campo';
}

export interface Lectura {
  readonly miembro: Miembro;
  /** `null` si el archivo se acaba antes. */
  readonly valor: Valor | null;
  readonly bien: boolean;
}

export interface Estado extends Configuracion {
  /** Los bytes escritos hasta ahora. */
  readonly archivo: readonly number[];
  readonly lecturas: readonly Lectura[];
}

export type Accion =
  { readonly tipo: 'avanzar' } | { readonly tipo: 'leer-con'; readonly maquina: IdMaquina };

export type Suceso =
  | { readonly tipo: 'escribe'; readonly tramo: Tramo; readonly bytes: readonly number[] }
  | {
      readonly tipo: 'lee';
      readonly tramo: Tramo;
      readonly lectura: Lectura;
      /** De quién eran esos bytes para quien los escribió. */
      readonly eran: readonly string[];
      readonly orden: Orden;
    }
  | { readonly tipo: 'cambia' | 'ya-es-esa'; readonly maquina: IdMaquina }
  | { readonly tipo: 'completo' };

/** Dónde pone cada campo esa máquina, si vuelca la `struct`, o dónde los pone el formato, que es igual para todas. */
export const dispuesta = ({ manera }: Configuracion, maquina: IdMaquina): Disposicion =>
  manera === 'volcada' ? disposicionDe(MAQUINAS[maquina]) : enElFormato;
export const ordenDe = ({ manera }: Configuracion, maquina: IdMaquina): Orden =>
  manera === 'volcada' ? MAQUINAS[maquina].orden : ORDEN_DEL_FORMATO;

const tipoDe = (miembro: Miembro) => PUNTO[miembro].tipo;
const seSuperponen = (uno: Tramo, otro: Tramo): boolean =>
  uno.desde < otro.desde + otro.bytes && otro.desde < uno.desde + uno.bytes;

const iniciar = (configuracion: Configuracion): Estado => ({ ...configuracion, archivo: [], lecturas: [] });

const porEscribir = (estado: Estado): Tramo | undefined =>
  dispuesta(estado, estado.escribe).tramos.find(({ desde }) => desde >= estado.archivo.length);

const porLeer = (estado: Estado): (Tramo & { readonly miembro: Miembro }) | undefined => {
  const siguiente = MIEMBROS[estado.lecturas.length]?.nombre;
  const tramo = dispuesta(estado, estado.lee).tramos.find(({ miembro }) => miembro === siguiente);
  return tramo === undefined || siguiente === undefined ? undefined : { ...tramo, miembro: siguiente };
};

const nombreDeTramo = ({ miembro }: Tramo): string => (miembro === null ? 'relleno' : `\`${miembro}\``);

/** Lo que eran esos bytes para quien los escribió, sin repetir. */
const eran = (estado: Estado, tramo: Tramo): readonly string[] => [
  ...new Set(
    dispuesta(estado, estado.escribe)
      .tramos.filter((suyo) => seSuperponen(suyo, tramo))
      .map(nombreDeTramo),
  ),
];

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function escribir(estado: Estado, tramo: Tramo): Hecho {
  const { miembro } = tramo;
  // El relleno de verdad puede llevar cualquier cosa. Aquí lleva ceros, como en una variable global.
  const bytes =
    miembro === null
      ? Array.from({ length: tramo.bytes }, () => 0)
      : bytesDe(PUNTO[miembro], tramo.bytes, ordenDe(estado, estado.escribe));
  return {
    estado: { ...estado, archivo: [...estado.archivo, ...bytes] },
    sucesos: [{ tipo: 'escribe', tramo, bytes }],
  };
}

function leer(estado: Estado, tramo: Tramo & { readonly miembro: Miembro }): Hecho {
  const { miembro, desde, bytes } = tramo;
  const orden = ordenDe(estado, estado.lee);
  const cabe = desde + bytes <= estado.archivo.length;
  const valor = cabe ? leerDe(estado.archivo.slice(desde, desde + bytes), tipoDe(miembro), orden) : null;
  const lectura = { miembro, valor, bien: valor !== null && valeLoMismo(valor, PUNTO[miembro]) };
  return {
    estado: { ...estado, lecturas: [...estado.lecturas, lectura] },
    sucesos: [{ tipo: 'lee', tramo, lectura, eran: eran(estado, tramo), orden }],
  };
}

function reducir(estado: Estado, accion: Accion): Hecho {
  if (accion.tipo === 'leer-con') {
    const { maquina } = accion;
    return maquina === estado.lee
      ? { estado, sucesos: [{ tipo: 'ya-es-esa', maquina }] }
      : { estado: { ...estado, lee: maquina, lecturas: [] }, sucesos: [{ tipo: 'cambia', maquina }] };
  }
  const tramo = porEscribir(estado);
  if (tramo !== undefined) return escribir(estado, tramo);
  const campo = porLeer(estado);
  return campo === undefined ? { estado, sucesos: [{ tipo: 'completo' }] } : leer(estado, campo);
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'leer-con') return `Leer el archivo en ${MAQUINAS[accion.maquina].nombre}`;
  const tramo = porEscribir(estado);
  if (tramo !== undefined)
    return tramo.miembro === null ? 'Escribir el relleno' : `Escribir \`${tramo.miembro}\``;
  const campo = porLeer(estado);
  return campo === undefined ? 'Nada, ya se ha leído todo' : `Leer \`${campo.miembro}\``;
}

const enBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);
const donde = ({ desde, bytes }: Tramo): string =>
  bytes === 1 ? `el byte ${desde}` : `los bytes ${desde} a ${desde + bytes - 1}`;
const enHexadecimal = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');
const yPorFin = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

function contarEscritura({ tramo, bytes }: Extract<Suceso, { tipo: 'escribe' }>): string {
  return tramo.miembro === null
    ? `Van al archivo ${enBytes(tramo.bytes)} de relleno, que no son de nadie.`
    : `\`${tramo.miembro}\` va a ${donde(tramo)} del archivo: \`${enHexadecimal(bytes)}\`.`;
}

function contarLectura({ tramo, lectura, eran: deQuien, orden }: Extract<Suceso, { tipo: 'lee' }>): string {
  const { miembro, valor, bien } = lectura;
  const busca = `Busca \`${miembro}\` en ${donde(tramo)}`;
  if (valor === null) return `${busca}, y el archivo se acaba antes. No hay bytes que leer.`;
  if (bien) return `${busca} y encuentra ${decir(valor)}, lo que se había escrito.`;
  const eranSuyos = deQuien.length === 1 && deQuien[0] === `\`${miembro}\``;
  const motivo = eranSuyos
    ? `Son los suyos, pero los toma empezando por el de ${orden === 'grande' ? 'más' : 'menos'} peso.`
    : `Quien escribió guardaba ahí ${yPorFin(deQuien)}.`;
  return `${busca}. ${motivo} Para él vale ${decir(valor)}, y se había escrito ${decir(PUNTO[miembro])}.`;
}

export const idDeTramo = (quien: 'escribe' | 'lee', { miembro, desde }: Tramo): IdPieza =>
  `${quien}/${miembro ?? `relleno-${desde}`}`;

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'escribe':
      return {
        texto: contarEscritura(suceso),
        piezas: ['archivo', ...suceso.bytes.map((_, i) => `archivo/byte-${suceso.tramo.desde + i}`)],
      };
    case 'lee':
      return { texto: contarLectura(suceso), piezas: [idDeTramo('lee', suceso.tramo)] };
    case 'cambia':
      return {
        texto: `El archivo es el mismo. Ahora lo lee el programa compilado para ${MAQUINAS[suceso.maquina].nombre}.`,
        piezas: ['lee'],
      };
    case 'ya-es-esa':
      return { texto: `El programa compilado para ${MAQUINAS[suceso.maquina].nombre} ya la está leyendo.` };
    case 'completo':
      return { texto: 'No queda nada que leer.' };
  }
}

const COMO_VAN: Readonly<Record<Orden, string>> = {
  pequeño: 'el byte de menos peso delante',
  grande: 'el byte de más peso delante',
};

function examinarPrograma(estado: Estado, quien: 'escribe' | 'lee'): PiezaViva {
  const maquina = estado[quien];
  const { tramos, bytes } = dispuesta(estado, maquina);
  return {
    id: quien,
    padre: null,
    nombre: quien === 'escribe' ? 'El programa que escribe' : 'El programa que lee',
    valor: `${MAQUINAS[maquina].nombre}, ${enBytes(bytes)}`,
    explicacion:
      estado.manera === 'volcada'
        ? `Compilado para ${MAQUINAS[maquina].nombre}, que pone ${COMO_VAN[MAQUINAS[maquina].orden]}. El código fuente es el mismo en los dos.`
        : 'Usa el formato del archivo, que no depende de la máquina: los tres campos seguidos y el byte de menos peso delante.',
    partes: tramos.map((tramo) => idDeTramo(quien, tramo)),
    relaciones: [
      {
        tipo: quien === 'escribe' ? 'alimenta' : 'necesita',
        hacia: 'archivo',
        explicacion: quien === 'escribe' ? 'Escribe sus bytes en él.' : 'Saca de él sus campos.',
      },
    ],
  };
}

function valorDeTramo(estado: Estado, quien: 'escribe' | 'lee', { miembro, bytes }: Tramo): string {
  if (miembro === null) return enBytes(bytes);
  if (quien === 'escribe') return decir(PUNTO[miembro]);
  const lectura = estado.lecturas.find((hecha) => hecha.miembro === miembro);
  if (lectura === undefined) return 'sin leer';
  return lectura.valor === null ? 'no hay bytes' : decir(lectura.valor);
}

function examinarTramo(estado: Estado, quien: 'escribe' | 'lee', tramo: Tramo): PiezaViva {
  const { miembro } = tramo;
  return {
    id: idDeTramo(quien, tramo),
    padre: quien,
    nombre: miembro === null ? 'Relleno' : `\`${miembro}\``,
    valor: valorDeTramo(estado, quien, tramo),
    explicacion:
      miembro === null
        ? `Ocupa ${donde(tramo)}. Está ahí para que lo siguiente caiga en un múltiplo de su alineación.`
        : `Un \`${tipoDe(miembro)}\` en ${donde(tramo)}.`,
    partes: [],
    relaciones: [],
    ...(miembro === null ? { termino: 'relleno' } : {}),
  };
}

function examinarByte(estado: Estado, lugar: number): PiezaViva | null {
  const byte = estado.archivo[lugar];
  if (byte === undefined) return null;
  const suyo = { miembro: null, desde: lugar, bytes: 1 };
  const enCada = (['escribe', 'lee'] as const).map((quien) => ({
    quien,
    tramo: dispuesta(estado, estado[quien]).tramos.find((tramo) => seSuperponen(tramo, suyo)),
  }));
  const [deQuien, paraQuien] = enCada.map(({ tramo }) => (tramo === undefined ? null : nombreDeTramo(tramo)));
  const relaciones = enCada.flatMap(({ quien, tramo }): readonly RelacionViva[] =>
    tramo === undefined
      ? []
      : [
          {
            tipo: quien === 'escribe' ? 'copia' : 'alimenta',
            hacia: idDeTramo(quien, tramo),
            explicacion:
              quien === 'escribe' ? 'De aquí ha salido.' : 'Quien lee lo toma por parte de este tramo.',
          },
        ],
  );
  return {
    id: `archivo/byte-${lugar}`,
    padre: 'archivo',
    nombre: `Byte ${lugar}`,
    valor: `\`${enHexadecimal([byte])}\``,
    explicacion: `Para quien lo escribió es de ${deQuien ?? 'nadie'}. ${
      paraQuien === null || paraQuien === undefined
        ? 'Quien lee no lo lee, porque para él la `struct` ya se ha acabado.'
        : `Quien lee lo toma por ${paraQuien}.`
    }`,
    partes: [],
    relaciones,
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'escribe' || id === 'lee') return examinarPrograma(estado, id);
  if (id === 'archivo')
    return {
      id,
      padre: null,
      nombre: 'El archivo',
      valor: enBytes(estado.archivo.length),
      explicacion: 'Una fila de bytes. En ningún sitio pone qué campo es cada uno.',
      partes: estado.archivo.map((_, lugar) => `archivo/byte-${lugar}`),
      relaciones: [],
    };
  const [, lugar] = /^archivo\/byte-(\d+)$/u.exec(id) ?? [];
  if (lugar !== undefined) return examinarByte(estado, Number(lugar));
  for (const quien of ['escribe', 'lee'] as const) {
    const tramo = dispuesta(estado, estado[quien]).tramos.find((suyo) => idDeTramo(quien, suyo) === id);
    if (tramo !== undefined) return examinarTramo(estado, quien, tramo);
  }
  return null;
}

/** Si las dos máquinas ponen lo mismo en los mismos sitios, o el formato no depende de ellas. */
function seEntienden(estado: Estado): boolean {
  const deUna = (quien: IdMaquina): string =>
    JSON.stringify([dispuesta(estado, quien), ordenDe(estado, quien)]);
  return deUna(estado.escribe) === deUna(estado.lee);
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'se lee lo mismo que se escribió',
    seCumple: ({ lecturas }) => lecturas.every(({ bien }) => bien),
    exigible: seEntienden,
  },
  {
    nombre: 'el archivo nunca mide más que lo que ocupa la struct para quien escribe',
    seCumple: (estado) => estado.archivo.length <= dispuesta(estado, estado.escribe).bytes,
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar,
  reducir,
  siguiente: (estado) =>
    porEscribir(estado) === undefined && porLeer(estado) === undefined ? null : { tipo: 'avanzar' },
  describir,
  narrar,
  piezas: () => ['escribe', 'archivo', 'lee'],
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Leída en otra máquina',
  resumen:
    'Un programa escribe una `struct` en un archivo. El mismo programa, compilado para otra máquina, la lee y busca cada campo donde él lo tendría.',
  representa: [
    'Los tamaños, las alineaciones y el orden de los bytes de cuatro ABI. Los archivos de tres de ellas son iguales, byte a byte, a los que compila Clang.',
    'Qué bytes le tocan a cada campo y cuánto valen leídos así, con las reglas de los números en binario64 y en complemento a dos.',
    'Un formato propio de 17 bytes, el mismo para todas.',
  ],
  omite: [
    'Lo que lleva el relleno. Aquí son ceros; en un programa puede ser lo que hubiera antes en esa memoria.',
    'Las comprobaciones de quien lee. Un programa cuidadoso miraría antes cuántos bytes ha devuelto `fread`.',
    'Los tipos de tamaño fijo, como `int64_t`. Con ellos `long` dejaría de cambiar, pero el relleno y el orden de los bytes seguirían siendo de cada máquina.',
  ],
  fuentes: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, fig. 3.1 y «Aggregates and Unions»' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.3.2, párr. 16 a 19' },
  ],
};

const bienLeidos = ({ estado }: Final<Estado>): number => estado.lecturas.filter(({ bien }) => bien).length;
const loQueLlega = ({ estado }: Final<Estado>): string =>
  yPorFin(
    estado.lecturas.map(
      ({ miembro, valor }) => `\`${miembro}\` ${valor === null ? 'no llega' : `vale ${decir(valor)}`}`,
    ),
  );

const VOLCADA: Configuracion = { escribe: 'x86-64', lee: 'i386', manera: 'volcada' };

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'de-64-a-32',
    titulo: 'De 64 bits a 32',
    invitacion:
      'El mismo programa, en el mismo ordenador, compilado de dos maneras: escribe el de 64 bits y lee el de 32. Avanza hasta que haya escrito y fíjate en dónde busca cada campo el que lee.',
    configuracion: VOLCADA,
    horizonte: 7,
    fotogramas: [4, 6, 7],
    prediccion: {
      pregunta: '¿Cuántos de los tres campos entiende bien el programa de 32 bits?',
      opciones: ['Ninguno', 'Uno', 'Dos', 'Los tres'],
      segun: 'esta-historia',
      correcta: ([final]) => bienLeidos(final),
      explicacion: ([final]) =>
        `Al acabar, ${loQueLlega(final)}. Con 32 bits, un \`double\` puede empezar en un múltiplo de 4, así que el programa que lee lo busca donde el otro había dejado relleno. A partir de ahí va todo corrido.`,
    },
  },
  {
    id: 'al-reves',
    titulo: 'Con los bytes al revés',
    invitacion:
      's390x es la arquitectura de los grandes ordenadores de IBM. Mide y alinea los tres tipos igual que x86-64, pero guarda delante el byte de más peso.',
    configuracion: { ...VOLCADA, lee: 's390x' },
    horizonte: 7,
    fotogramas: [4, 7],
    prediccion: {
      pregunta: '¿Qué campos llegan bien, si en las dos máquinas están en el mismo sitio?',
      opciones: ['Ninguno', 'Solo `color`', '`color` e `id`, que son enteros', 'Los tres'],
      segun: 'esta-historia',
      correcta: ([final]) => bienLeidos(final),
      explicacion: ([final]) =>
        `Al acabar, ${loQueLlega(final)}. \`color\` mide un byte, y uno solo no se puede leer al revés.`,
    },
  },
  {
    id: 'por-casualidad',
    titulo: 'Cuando sale bien',
    invitacion: 'Escribe un ordenador con x86-64 y lee un teléfono con AArch64. Mira si algo se mueve.',
    configuracion: { ...VOLCADA, lee: 'aarch64' },
    horizonte: 7,
    fotogramas: [7],
    prediccion: {
      pregunta:
        '¿Cuántos campos llegan bien entre dos procesadores que no entienden ni una instrucción del otro?',
      opciones: ['Ninguno', 'Uno', 'Dos', 'Los tres'],
      segun: 'esta-historia',
      correcta: ([final]) => bienLeidos(final),
      explicacion: ([final]) =>
        `Al acabar, ${loQueLlega(final)}. Las dos ABI han elegido los mismos tamaños, las mismas alineaciones y el mismo orden de bytes. Por eso un programa que vuelca sus \`struct\` puede funcionar durante años, hasta que alguien lo compila para una tercera.`,
    },
  },
  {
    id: 'campo-a-campo',
    titulo: 'Campo a campo',
    invitacion:
      'A la derecha, el programa escribe los tres campos por separado, en un orden de bytes que se ha acordado antes.',
    configuracion: { ...VOLCADA, lee: 's390x' },
    comparar: {
      rotulos: ['La `struct` entera', 'Campo a campo'],
      configuracion: { escribe: 'x86-64', lee: 's390x', manera: 'campo-a-campo' },
    },
    horizonte: 7,
    fotogramas: [4, 7],
    prediccion: {
      pregunta: '¿Qué se consigue escribiendo los campos uno a uno?',
      opciones: [
        'Que se entienda, a cambio de un archivo más grande',
        'Que se entienda, y con un archivo más pequeño',
        'Un archivo más pequeño, que se entiende igual de mal',
      ],
      segun: 'las-dos-historias',
      correcta: ([entera, aparte]) => {
        if (bienLeidos(aparte) < MIEMBROS.length) return 2;
        return aparte.estado.archivo.length > entera.estado.archivo.length ? 0 : 1;
      },
      explicacion: ([entera, aparte]) =>
        `La \`struct\` entera gasta ${enBytes(entera.estado.archivo.length)} y campo a campo son ${aparte.estado.archivo.length}, porque el relleno se queda en casa. Cada máquina sabe convertir entre su disposición y la del archivo, y no le hace falta saber quién lo escribió.`,
    },
  },
  {
    id: 'libre',
    titulo: 'La máquina que quieras',
    invitacion:
      'Escribe el programa de 32 bits. Cambia de máquina a quien lee, todas las veces que quieras, sin tocar el archivo.',
    configuracion: { escribe: 'i386', lee: 'x86-64', manera: 'volcada' },
    horizonte: 40,
    fotogramas: [4, 7],
  },
];

export const leidaEnOtraMaquina: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(leidaEnOtraMaquina);
