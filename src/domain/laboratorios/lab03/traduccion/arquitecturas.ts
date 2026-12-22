/**
 * Cómo parte una dirección y qué significa cada bit de una línea de las tablas en x86-64 (con cuatro y con
 * cinco niveles), en RISC-V con Sv39 y en AArch64 con páginas de 4 KiB.
 *
 * Fuentes: Intel SDM, volumen 3A, §5.5 y §5.6; RISC-V Privileged, §4.3.2 y §4.4; Armv8-A Address
 * Translation, §3, §4.1, §7 y §8.
 */

export const IDS_DE_ARQUITECTURA = ['x86-64', 'x86-64-5', 'sv39', 'aarch64'] as const;
export type IdDeArquitectura = (typeof IDS_DE_ARQUITECTURA)[number];

/** Bits del desplazamiento dentro de una página de 4 KiB, 2 MiB o 1 GiB. */
export type BitsDePagina = 12 | 21 | 30;

export interface Nivel {
  readonly nombre: string;
  /** Bit de la dirección donde empieza el índice de esta tabla. Todos miden nueve bits. */
  readonly bit: number;
  /** Si una línea de esta tabla puede llevar a una página, cuántos bits mide su desplazamiento. */
  readonly pagina: BitsDePagina | null;
}

export interface Arquitectura {
  readonly id: IdDeArquitectura;
  readonly nombre: string;
  readonly bitsVirtuales: 39 | 48 | 57;
  readonly niveles: readonly Nivel[];
  /** El registro que dice dónde está la primera tabla. */
  readonly registro: string;
  /** Cómo llama el fabricante al número que distingue en la TLB las entradas de cada proceso. */
  readonly identificador: 'PCID' | 'ASID';
  /** La instrucción que borra de la TLB una página. */
  readonly invalidar: string;
}

export type Clase = 'leer' | 'escribir' | 'ejecutar';
export type Modo = 'usuario' | 'supervisor';
export interface Acceso {
  readonly clase: Clase;
  readonly modo: Modo;
}

export interface Permisos {
  /** Los programas pueden entrar. */
  readonly usuario: boolean;
  readonly leer: boolean;
  readonly escribir: boolean;
  readonly ejecutarEnUsuario: boolean;
  readonly ejecutarEnSupervisor: boolean;
}

/** Protecciones que el sistema operativo activa al arrancar. */
export interface Reglas {
  /** El supervisor también respeta el «solo lectura» (en x86-64, CR0.WP). */
  readonly wp: boolean;
  /** Existe el bit de no ejecutar (en x86-64, EFER.NXE). */
  readonly nx: boolean;
  /** El supervisor no ejecuta páginas de usuario (en x86-64, CR4.SMEP). */
  readonly smep: boolean;
  /** El supervisor no lee ni escribe páginas de usuario (en x86-64, CR4.SMAP; en Sv39, SUM apagado). */
  readonly smap: boolean;
}

export const REGLAS_HABITUALES: Reglas = { wp: true, nx: true, smep: true, smap: true };

/** Las protecciones que se pueden apagar en cada arquitectura; las demás son como manda la suya. */
export function reglasEn(id: IdDeArquitectura, reglas: Reglas): Reglas {
  if (id === 'sv39') return { wp: true, nx: true, smep: true, smap: reglas.smap };
  return id === 'aarch64' ? { wp: true, nx: true, smep: false, smap: false } : reglas;
}

/** Lo que dice una línea de una tabla. */
export type Lectura =
  | { readonly clase: 'ausente' }
  /** Tiene puesto un bit que debe estar a cero. */
  | { readonly clase: 'reservada' }
  | { readonly clase: 'tabla'; readonly marco: number; readonly permisos: Permisos }
  | {
      readonly clase: 'pagina';
      readonly marco: number;
      readonly permisos: Permisos;
      readonly global: boolean;
      readonly usada: boolean;
      readonly modificada: boolean;
    };

export type Motivo = 'no-canonica' | 'ausente' | 'reservada' | 'permiso' | 'sin-usar';
export interface Fallo {
  readonly motivo: Motivo;
  /** La tabla donde se ha parado el recorrido, o `null` si no ha empezado. */
  readonly nivel: number | null;
}

const nivel = (nombre: string, bit: number, pagina: BitsDePagina | null = null): Nivel => ({
  nombre,
  bit,
  pagina,
});

const NIVELES_DE_X86 = [
  nivel('PML4', 39),
  nivel('PDPT', 30, 30),
  nivel('PD', 21, 21),
  nivel('PT', 12, 12),
] as const;

export const ARQUITECTURAS: Readonly<Record<IdDeArquitectura, Arquitectura>> = {
  'x86-64': {
    id: 'x86-64',
    nombre: 'x86-64',
    bitsVirtuales: 48,
    niveles: NIVELES_DE_X86,
    registro: 'CR3',
    identificador: 'PCID',
    invalidar: 'INVLPG',
  },
  'x86-64-5': {
    id: 'x86-64-5',
    nombre: 'x86-64 con cinco niveles',
    bitsVirtuales: 57,
    niveles: [nivel('PML5', 48), ...NIVELES_DE_X86],
    registro: 'CR3',
    identificador: 'PCID',
    invalidar: 'INVLPG',
  },
  sv39: {
    id: 'sv39',
    nombre: 'RISC-V con Sv39',
    bitsVirtuales: 39,
    niveles: [nivel('Nivel 2', 30, 30), nivel('Nivel 1', 21, 21), nivel('Nivel 0', 12, 12)],
    registro: 'satp',
    identificador: 'ASID',
    invalidar: 'SFENCE.VMA',
  },
  aarch64: {
    id: 'aarch64',
    nombre: 'AArch64',
    bitsVirtuales: 48,
    niveles: [
      nivel('Nivel 0', 39),
      nivel('Nivel 1', 30, 30),
      nivel('Nivel 2', 21, 21),
      nivel('Nivel 3', 12, 12),
    ],
    registro: 'TTBR0',
    identificador: 'ASID',
    invalidar: 'TLBI',
  },
};

export const LINEAS_POR_TABLA = 512;

/** Qué línea de la tabla mira esta dirección, si el índice empieza en `bit`. */
export const indiceEn = (direccion: bigint, bit: number): number =>
  Number(BigInt.asUintN(9, direccion >> BigInt(bit)));

/** ¿Está el bit `n` encendido? */
export const tieneBit = (linea: bigint, n: number): boolean => ((linea >> BigInt(n)) & 1n) === 1n;

/**
 * En x86-64 y en Sv39, los bits que sobran por arriba repiten el último que se usa. En AArch64 son todos
 * ceros o todos unos, y dicen qué registro se usa, así que el bit 47 forma parte del índice.
 */
export function esCanonica({ id, bitsVirtuales }: Arquitectura, direccion: bigint): boolean {
  const sobran = BigInt.asIntN(64, direccion) >> BigInt(id === 'aarch64' ? bitsVirtuales : bitsVirtuales - 1);
  return sobran === 0n || sobran === -1n;
}

const TODO: Permisos = {
  usuario: true,
  leer: true,
  escribir: true,
  ejecutarEnUsuario: true,
  ejecutarEnSupervisor: true,
};
export const SIN_LIMITES = TODO;

/** Lo que permiten dos líneas de un mismo recorrido: basta con que una lo prohíba. */
export const ambos = (unos: Permisos, otros: Permisos): Permisos => ({
  usuario: unos.usuario && otros.usuario,
  leer: unos.leer && otros.leer,
  escribir: unos.escribir && otros.escribir,
  ejecutarEnUsuario: unos.ejecutarEnUsuario && otros.ejecutarEnUsuario,
  ejecutarEnSupervisor: unos.ejecutarEnSupervisor && otros.ejecutarEnSupervisor,
});

/** Trozo de una línea: `ancho` bits a partir de `desde`. */
const trozo = (linea: bigint, desde: number, ancho: number): number =>
  Number(BigInt.asUintN(ancho, linea >> BigInt(desde)));

const marcoAlineado = (marco: number, pagina: BitsDePagina): number => marco - (marco % 2 ** (pagina - 12));

const RESERVADA: Lectura = { clase: 'reservada' };
const AUSENTE: Lectura = { clase: 'ausente' };

/** Bits físicos del procesador con el que se ha comparado el modelo, un Zen 4. */
const BITS_FISICOS = 48;

function mirarEnX86(linea: bigint, { pagina }: Nivel, { nx }: Reglas): Lectura {
  if (!tieneBit(linea, 0)) return AUSENTE;
  const sinEjecutar = tieneBit(linea, 63);
  if (trozo(linea, BITS_FISICOS, 52 - BITS_FISICOS) !== 0 || (sinEjecutar && !nx)) return RESERVADA;
  const usuario = tieneBit(linea, 2);
  const permisos: Permisos = {
    usuario,
    leer: true,
    escribir: tieneBit(linea, 1),
    ejecutarEnUsuario: usuario && !sinEjecutar,
    ejecutarEnSupervisor: !sinEjecutar,
  };
  const marco = trozo(linea, 12, BITS_FISICOS - 12);
  // El bit 8 de una línea de la PML4 lo ignora Intel, pero un Zen 4 da la línea por mala.
  if (pagina === null && (tieneBit(linea, 7) || tieneBit(linea, 8))) return RESERVADA;
  if (pagina === null || (pagina !== 12 && !tieneBit(linea, 7))) return { clase: 'tabla', marco, permisos };
  if (pagina !== 12 && trozo(linea, 13, pagina - 13) !== 0) return RESERVADA;
  return {
    clase: 'pagina',
    marco: marcoAlineado(marco, pagina),
    permisos,
    global: tieneBit(linea, 8),
    usada: tieneBit(linea, 5),
    modificada: tieneBit(linea, 6),
  };
}

function mirarEnSv39(linea: bigint, { pagina }: Nivel): Lectura {
  if (!tieneBit(linea, 0)) return AUSENTE;
  const [leer, escribir, ejecutar, usuario] = [1, 2, 3, 4].map((bit) => tieneBit(linea, bit));
  if (trozo(linea, 54, 10) !== 0 || (escribir === true && leer !== true)) return RESERVADA;
  const marco = trozo(linea, 10, 44);
  if (leer !== true && ejecutar !== true) {
    // En el último nivel no puede haber un puntero: el recorrido termina sin haber encontrado la página.
    if (pagina === 12) return AUSENTE;
    return usuario === true || tieneBit(linea, 6) || tieneBit(linea, 7)
      ? RESERVADA
      : { clase: 'tabla', marco, permisos: TODO };
  }
  if (pagina === null || marco !== marcoAlineado(marco, pagina)) return RESERVADA;
  return {
    clase: 'pagina',
    marco,
    permisos: {
      usuario: usuario === true,
      leer: leer === true,
      escribir: escribir === true,
      ejecutarEnUsuario: ejecutar === true && usuario === true,
      ejecutarEnSupervisor: ejecutar === true && usuario !== true,
    },
    global: tieneBit(linea, 5),
    usada: tieneBit(linea, 6),
    modificada: tieneBit(linea, 7),
  };
}

function mirarEnAArch64(linea: bigint, { pagina }: Nivel): Lectura {
  if (!tieneBit(linea, 0)) return AUSENTE;
  const marco = trozo(linea, 12, 36);
  const acabaEnUno = tieneBit(linea, 1);
  if (pagina !== 12 && acabaEnUno) return { clase: 'tabla', marco, permisos: TODO };
  if (pagina === null || (pagina === 12) !== acabaEnUno) return AUSENTE;
  return {
    clase: 'pagina',
    marco: marcoAlineado(marco, pagina),
    permisos: {
      usuario: tieneBit(linea, 6),
      leer: true,
      escribir: !tieneBit(linea, 7),
      ejecutarEnUsuario: !tieneBit(linea, 54),
      ejecutarEnSupervisor: !tieneBit(linea, 53),
    },
    global: !tieneBit(linea, 11),
    usada: tieneBit(linea, 10),
    modificada: false,
  };
}

const NINGUNO: Nivel = { nombre: '', bit: 0, pagina: null };

/** Lee una línea como la lee el procesador en ese nivel. */
export function mirarLinea(
  { id, niveles }: Arquitectura,
  linea: bigint,
  enNivel: number,
  reglas: Reglas,
): Lectura {
  const donde = niveles[enNivel] ?? NINGUNO;
  if (id === 'sv39') return mirarEnSv39(linea, donde);
  return id === 'aarch64' ? mirarEnAArch64(linea, donde) : mirarEnX86(linea, donde, reglas);
}

/** ¿Dejan estos permisos hacer este acceso? */
export function permite(permisos: Permisos, { clase, modo }: Acceso, { wp, smep, smap }: Reglas): boolean {
  if (modo === 'usuario') {
    if (clase === 'ejecutar') return permisos.ejecutarEnUsuario;
    return permisos.usuario && (clase === 'leer' ? permisos.leer : permisos.escribir);
  }
  if (clase === 'ejecutar') return permisos.ejecutarEnSupervisor && !(permisos.usuario && smep);
  if (permisos.usuario && smap) return false;
  return clase === 'leer' ? permisos.leer : permisos.escribir || !wp;
}

const CAUSAS_DE_SV39: Readonly<Record<Clase, number>> = { ejecutar: 12, leer: 13, escribir: 15 };

const NOMBRES_EN_AARCH64: Readonly<Record<Motivo, string>> = {
  'no-canonica': 'traducción',
  ausente: 'traducción',
  reservada: 'traducción',
  permiso: 'permiso',
  'sin-usar': 'l bit de acceso',
};

/** Lo que el procesador le cuenta al sistema operativo cuando no puede terminar un acceso. */
export function queRecibeElSistema(
  id: IdDeArquitectura,
  { clase, modo }: Acceso,
  { motivo, nivel: enNivel }: Fallo,
  { nx, smep }: Reglas,
): string {
  if (id === 'sv39') return `scause ${CAUSAS_DE_SV39[clase]}`;
  if (id === 'aarch64') {
    const que = NOMBRES_EN_AARCH64[motivo];
    return `un fallo de${que.startsWith('l ') ? que : ` ${que}`} de nivel ${enNivel ?? 0}`;
  }
  if (motivo === 'no-canonica') return '#GP';
  const codigo =
    (motivo === 'ausente' ? 0 : 1) +
    (clase === 'escribir' ? 2 : 0) +
    (modo === 'usuario' ? 4 : 0) +
    (motivo === 'reservada' ? 8 : 0) +
    (clase === 'ejecutar' && (nx || smep) ? 16 : 0);
  return `#PF con el código 0x${codigo.toString(16)}`;
}

/** Los bits de acceso y de modificada que enciende el procesador al usar una línea. */
export function marcar(
  { id }: Arquitectura,
  linea: bigint,
  { esPagina, escribe }: { readonly esPagina: boolean; readonly escribe: boolean },
): bigint {
  if (id === 'aarch64' || (id === 'sv39' && !esPagina)) return linea;
  const acceso = id === 'sv39' ? 6n : 5n;
  return linea | (1n << acceso) | (esPagina && escribe ? 1n << (acceso + 1n) : 0n);
}

/** Una línea que lleva a la tabla siguiente, sin más límites que los de la última. */
export function lineaDeTabla({ id }: Arquitectura, marco: number): bigint {
  if (id === 'sv39') return (BigInt(marco) << 10n) | 1n;
  return (BigInt(marco) << 12n) | (id === 'aarch64' ? 0b11n : 0b111n);
}

export interface PaginaPedida {
  readonly marco: number;
  readonly usuario: boolean;
  readonly escribir: boolean;
  readonly ejecutar: boolean;
  readonly global: boolean;
}

const bits = (puestos: Readonly<Record<number, boolean>>): bigint =>
  Object.entries(puestos).reduce((suma, [bit, puesto]) => suma | (puesto ? 1n << BigInt(bit) : 0n), 0n);

/** Una línea que lleva a una página, recién escrita por el sistema operativo. */
export function lineaDePagina(
  { id, niveles }: Arquitectura,
  enNivel: number,
  { marco, usuario, escribir, ejecutar, global }: PaginaPedida,
): bigint {
  const esLaUltima = niveles[enNivel]?.pagina === 12;
  if (id === 'sv39') {
    return (
      (BigInt(marco) << 10n) | bits({ 0: true, 1: true, 2: escribir, 3: ejecutar, 4: usuario, 5: global })
    );
  }
  const base = BigInt(marco) << 12n;
  if (id === 'aarch64') {
    // Con el bit de acceso ya encendido: si no, el primer uso sería un fallo.
    return (
      base |
      bits({
        0: true,
        1: esLaUltima,
        6: usuario,
        7: !escribir,
        10: true,
        11: !global,
        53: !ejecutar || usuario,
        54: !ejecutar || !usuario,
      })
    );
  }
  return base | bits({ 0: true, 1: escribir, 2: usuario, 7: !esLaUltima, 8: global, 63: !ejecutar });
}
