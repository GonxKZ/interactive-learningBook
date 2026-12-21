/**
 * Dónde cae cada componente de una struct, una unión o una clase en x86-64.
 *
 * Es el algoritmo del ABI de Itanium para C++ (§2.4, sin funciones ni bases virtuales). Para los tipos
 * que también existen en C coincide con el del ABI de System V: cada componente va al primer byte libre
 * que respete su alineación; un campo de bits, al primer bit libre si cabe entero en una unidad de su
 * tipo; la struct se alinea como su componente más exigente y su tamaño se redondea a esa alineación.
 * C++ añade las clases vacías, que pueden no ocupar nada, y el relleno final de las clases que no son
 * POD, que puede aprovechar lo que venga detrás.
 *
 * Se puede colocar componente a componente (`empezar`, `colocarBase`, `colocarMiembro`, `cerrar`), que
 * es como lo enseña la mesa, o de golpe (`disponer`). Las funciones suponen una declaración que
 * `problemasDe` acepta.
 */
import type { Agregado, Lenguaje, Miembro } from './declaracion.ts';
import { escalar } from './tipos.ts';

/** Un subobjeto de una clase vacía y el byte en que empieza. Dos del mismo tipo no comparten dirección. */
export interface Vacio {
  readonly tipo: string;
  readonly desde: number;
}

/** Lo que hace falta saber de un tipo para ponerlo dentro de otro. */
export interface Forma {
  readonly bytes: number;
  readonly alineacion: number;
  /**
   * Bytes de los que es dueño cuando es base o miembro solapable (el `nvsize` del ABI de Itanium): sin
   * su relleno final si no es POD, porque ese relleno lo puede aprovechar lo que venga detrás.
   */
  readonly propios: number;
  /** Clase vacía de C++: sin datos, con solo bases vacías y miembros vacíos solapables. */
  readonly vacia: boolean;
  /** POD en el sentido de C++03: sin bases y con miembros POD. Su relleno final no se presta nunca. */
  readonly pod: boolean;
  /** Los subobjetos de clases vacías que lleva dentro, ella incluida si es vacía. */
  readonly vacios: readonly Vacio[];
  /** Tiene algún miembro `[[no_unique_address]]`, suyo o de los tipos de sus miembros. */
  readonly conSolapables: boolean;
  /**
   * Es POD, tiene relleno al final y miembros solapables. El §2.4 del ABI de Itanium dice que ese relleno
   * no se presta, y Clang lo respeta; GCC lo presta. Como base o como miembro solapable, lo que venga
   * detrás cae en sitios distintos con cada compilador.
   */
  readonly discutida: boolean;
}

/** Por qué un componente ha caído donde ha caído. */
export type Motivo =
  /** Justo en el primer bit libre. */
  | 'seguido'
  /** Más allá, en el primer múltiplo de su alineación: lo de en medio es relleno. */
  | 'alineado'
  /** Más allá todavía, porque donde le tocaba ya había otro vacío de su mismo tipo. */
  | 'choque'
  /** Campo de bits que no cabía en lo que quedaba de su unidad: empieza la siguiente. */
  | 'otra-unidad'
  /** Campo de bits de ancho cero: no ocupa nada y lleva al principio de la siguiente unidad. */
  | 'ancho-cero'
  /** Vacío que se pone en el byte 0, debajo de lo que haya. */
  | 'en-cero'
  /** Miembro de una unión: todos empiezan en el byte 0. */
  | 'union';

export interface Colocacion {
  /** El nombre del miembro, o el del tipo si es una base. */
  readonly componente: string;
  readonly clase: 'base' | 'miembro';
  /** Bit en el que empieza, contando desde el principio del agregado. */
  readonly desde: number;
  /** Bits que ocupa con datos: el ancho de un campo de bits, nada si es un vacío que no ocupa sitio. */
  readonly bits: number;
  /** Primer bit libre antes de colocarlo. Lo que hay entre `antes` y `desde` es relleno. */
  readonly antes: number;
  readonly motivo: Motivo;
  /** Posiciones descartadas porque allí ya había otro vacío del mismo tipo. */
  readonly choques: number;
  /** Alineación con la que se ha colocado, en bytes. */
  readonly alineacion: number;
  /** La que pide su tipo sin empaquetar, en bytes. */
  readonly natural: number;
  /** En un campo de bits, los bits de su unidad, que son los de su tipo; 0 en lo demás. */
  readonly unidad: number;
}

/** Un agregado a medio colocar. */
export interface Parcial {
  /** Primer bit libre detrás del último dato. */
  readonly bits: number;
  /** Tamaño hasta ahora, en bytes, sin el redondeo final. */
  readonly bytes: number;
  readonly alineacion: number;
  readonly vacios: readonly Vacio[];
  readonly colocados: readonly Colocacion[];
}

export interface Disposicion extends Forma {
  readonly nombre: string;
  readonly clase: 'struct' | 'union';
  readonly colocados: readonly Colocacion[];
}

export interface Contexto {
  readonly lenguaje: Lenguaje;
  /** Los agregados definidos antes, ya dispuestos. */
  readonly entorno: readonly Disposicion[];
}

export const redondear = (valor: number, multiplo: number): number => Math.ceil(valor / multiplo) * multiplo;
export const bytesDe = (bits: number): number => Math.ceil(bits / 8);

/** La forma de un tipo por su nombre: un escalar o un agregado del entorno; `null` si no existe. */
export function formaDeTipo(tipo: string, { entorno }: Contexto): Forma | null {
  const uno = escalar(tipo);
  if (uno !== null) {
    return {
      bytes: uno.bytes,
      alineacion: uno.alineacion,
      propios: uno.bytes,
      vacia: false,
      pod: true,
      vacios: [],
      conSolapables: false,
      discutida: false,
    };
  }
  return entorno.find(({ nombre }) => nombre === tipo) ?? null;
}

/** La forma de un miembro: la de su tipo o la de un array de su tipo. */
export function formaDeMiembro(miembro: Miembro, contexto: Contexto): Forma | null {
  const suya = formaDeTipo(miembro.tipo, contexto);
  const { cuantos } = miembro;
  if (suya === null || cuantos === undefined) return suya;
  const bytes = suya.bytes * cuantos;
  return {
    bytes,
    alineacion: suya.alineacion,
    propios: bytes,
    vacia: false,
    pod: suya.pod,
    vacios: Array.from({ length: cuantos }, (_, elemento) =>
      suya.vacios.map(({ tipo, desde }) => ({ tipo, desde: desde + elemento * suya.bytes })),
    ).flat(),
    conSolapables: suya.conSolapables,
    discutida: false,
  };
}

function exigir(forma: Forma | null, tipo: string): Forma {
  if (forma === null) throw new Error(`No existe el tipo «${tipo}»`);
  return forma;
}

const choca = (puestos: readonly Vacio[], suyos: readonly Vacio[], desde: number): boolean =>
  suyos.some((suyo) => puestos.some((otro) => otro.tipo === suyo.tipo && otro.desde === suyo.desde + desde));

/** Primer byte válido para un componente que no es un campo de bits, y cuántas posiciones ha descartado. */
function buscarSitio(
  parcial: Parcial,
  forma: Forma,
  alineacion: number,
  probarCero: boolean,
): { readonly desde: number; readonly choques: number; readonly enCero: boolean } {
  if (probarCero && !choca(parcial.vacios, forma.vacios, 0)) return { desde: 0, choques: 0, enCero: true };
  const primero = redondear(bytesDe(parcial.bits), alineacion);
  let desde = primero;
  let choques = probarCero && primero !== 0 ? 1 : 0;
  while (choca(parcial.vacios, forma.vacios, desde)) {
    desde += alineacion;
    choques += 1;
  }
  return { desde, choques, enCero: false };
}

function motivoDe(antes: number, desde: number, choques: number, enCero: boolean): Motivo {
  if (enCero) return 'en-cero';
  if (choques > 0) return 'choque';
  return desde > antes ? 'alineado' : 'seguido';
}

const desplazar = (vacios: readonly Vacio[], desde: number): readonly Vacio[] =>
  vacios.map(({ tipo, desde: suyo }) => ({ tipo, desde: suyo + desde }));

export function empezar(agregado: Agregado): Parcial {
  return { bits: 0, bytes: 0, alineacion: agregado.alinear ?? 1, vacios: [], colocados: [] };
}

/** Coloca la siguiente base. Una base vacía prueba primero el byte 0 y no ocupa nada. */
export function colocarBase(
  parcial: Parcial,
  tipo: string,
  _agregado: Agregado,
  contexto: Contexto,
): Parcial {
  const forma = exigir(formaDeTipo(tipo, contexto), tipo);
  const { desde, choques, enCero } = buscarSitio(parcial, forma, forma.alineacion, forma.vacia);
  const ocupa = forma.vacia ? 0 : forma.propios;
  return {
    bits: forma.vacia ? parcial.bits : 8 * (desde + ocupa),
    bytes: Math.max(parcial.bytes, desde + (forma.vacia ? forma.bytes : forma.propios)),
    alineacion: Math.max(parcial.alineacion, forma.alineacion),
    vacios: [...parcial.vacios, ...desplazar(forma.vacios, desde)],
    colocados: [
      ...parcial.colocados,
      {
        componente: tipo,
        clase: 'base',
        desde: 8 * desde,
        bits: 8 * ocupa,
        antes: parcial.bits,
        motivo: motivoDe(parcial.bits, 8 * desde, choques, enCero),
        choques,
        alineacion: forma.alineacion,
        natural: forma.alineacion,
        unidad: 0,
      },
    ],
  };
}

function colocarCampoDeBits(parcial: Parcial, miembro: Miembro, ancho: number, agregado: Agregado): Parcial {
  const tipo = escalar(miembro.tipo);
  if (tipo === null) throw new Error(`«${miembro.tipo}» no puede ser el tipo de un campo de bits`);
  const unidad = 8 * tipo.bytes;
  const empaquetado = agregado.empaquetado === true;
  const alineacion = empaquetado ? 1 : tipo.alineacion;
  let desde = parcial.bits;
  let motivo: Motivo = 'seguido';
  if (agregado.clase === 'union') {
    desde = 0;
    motivo = 'union';
  } else if (ancho === 0) {
    desde = redondear(parcial.bits, 8 * tipo.alineacion);
    motivo = 'ancho-cero';
  } else if (!empaquetado && Math.floor(desde / unidad) !== Math.floor((desde + ancho - 1) / unidad)) {
    desde = redondear(desde, 8 * tipo.alineacion);
    motivo = 'otra-unidad';
  }
  const fin = desde + ancho;
  return {
    bits: Math.max(agregado.clase === 'union' ? parcial.bits : 0, fin),
    bytes: Math.max(parcial.bytes, bytesDe(fin)),
    alineacion: miembro.anonimo === true ? parcial.alineacion : Math.max(parcial.alineacion, alineacion),
    vacios: parcial.vacios,
    colocados: [
      ...parcial.colocados,
      {
        componente: miembro.nombre,
        clase: 'miembro',
        desde,
        bits: ancho,
        antes: agregado.clase === 'union' ? 0 : parcial.bits,
        motivo,
        choques: 0,
        alineacion,
        natural: tipo.alineacion,
        unidad,
      },
    ],
  };
}

/** Coloca el siguiente miembro. */
export function colocarMiembro(
  parcial: Parcial,
  miembro: Miembro,
  agregado: Agregado,
  contexto: Contexto,
): Parcial {
  if (miembro.bits !== undefined) return colocarCampoDeBits(parcial, miembro, miembro.bits, agregado);
  const forma = exigir(formaDeMiembro(miembro, contexto), miembro.tipo);
  const natural = Math.max(forma.alineacion, miembro.alinear ?? 1);
  const alineacion = agregado.empaquetado === true ? (miembro.alinear ?? 1) : natural;
  const comun = { componente: miembro.nombre, clase: 'miembro', alineacion, natural, unidad: 0 } as const;
  const crecer = Math.max(parcial.alineacion, alineacion);

  if (agregado.clase === 'union') {
    return {
      bits: Math.max(parcial.bits, 8 * forma.bytes),
      bytes: Math.max(parcial.bytes, forma.bytes),
      alineacion: crecer,
      vacios: parcial.vacios,
      colocados: [
        ...parcial.colocados,
        { ...comun, desde: 0, bits: 8 * forma.bytes, antes: 0, motivo: 'union', choques: 0 },
      ],
    };
  }
  if (miembro.flexible === true) {
    const desde = redondear(bytesDe(parcial.bits), alineacion);
    return {
      bits: 8 * desde,
      bytes: Math.max(parcial.bytes, desde),
      alineacion: crecer,
      vacios: parcial.vacios,
      colocados: [
        ...parcial.colocados,
        {
          ...comun,
          desde: 8 * desde,
          bits: 0,
          antes: parcial.bits,
          motivo: motivoDe(parcial.bits, 8 * desde, 0, false),
          choques: 0,
        },
      ],
    };
  }
  const solapable = miembro.solapable === true;
  const vacio = solapable && forma.vacia;
  const { desde, choques, enCero } = buscarSitio(parcial, forma, alineacion, vacio);
  const ocupa = vacio ? 0 : solapable ? forma.propios : forma.bytes;
  return {
    bits: vacio ? parcial.bits : 8 * (desde + ocupa),
    bytes: Math.max(parcial.bytes, desde + (vacio ? forma.bytes : ocupa)),
    alineacion: crecer,
    vacios: [...parcial.vacios, ...desplazar(forma.vacios, desde)],
    colocados: [
      ...parcial.colocados,
      {
        ...comun,
        desde: 8 * desde,
        bits: 8 * ocupa,
        antes: parcial.bits,
        motivo: motivoDe(parcial.bits, 8 * desde, choques, enCero),
        choques,
      },
    ],
  };
}

/** Una clase es vacía si no tiene datos: solo bases vacías, miembros vacíos solapables y anchos cero. */
function esVacia(agregado: Agregado, contexto: Contexto): boolean {
  if (contexto.lenguaje === 'c' || agregado.clase === 'union') return false;
  const basesVacias = (agregado.bases ?? []).every((base) => formaDeTipo(base, contexto)?.vacia === true);
  const miembrosVacios = agregado.miembros.every((miembro) =>
    miembro.bits === undefined
      ? miembro.solapable === true &&
        miembro.cuantos === undefined &&
        formaDeMiembro(miembro, contexto)?.vacia === true
      : miembro.bits === 0,
  );
  return basesVacias && miembrosVacios;
}

/**
 * Termina un agregado: suma lo que ocupan del todo los miembros solapables, redondea el tamaño a la
 * alineación y calcula lo que hace falta para ponerlo dentro de otro.
 */
export function cerrar(parcial: Parcial, agregado: Agregado, contexto: Contexto): Disposicion {
  let bytes = parcial.bytes;
  for (const miembro of agregado.miembros) {
    if (miembro.solapable !== true) continue;
    const colocado = parcial.colocados.find(
      ({ componente, clase }) => clase === 'miembro' && componente === miembro.nombre,
    );
    const forma = formaDeMiembro(miembro, contexto);
    if (colocado !== undefined && forma !== null) bytes = Math.max(bytes, colocado.desde / 8 + forma.bytes);
  }
  const { alineacion } = parcial;
  const redondeado = redondear(bytes, alineacion);
  const total = contexto.lenguaje === 'c++' && redondeado === 0 ? alineacion : redondeado;
  const vacia = esVacia(agregado, contexto);
  const pod =
    (agregado.bases ?? []).length === 0 &&
    agregado.miembros.every((miembro) => formaDeMiembro(miembro, contexto)?.pod !== false);
  const conSolapables = agregado.miembros.some(
    (miembro) => miembro.solapable === true || formaDeMiembro(miembro, contexto)?.conSolapables === true,
  );
  return {
    nombre: agregado.nombre,
    clase: agregado.clase,
    bytes: total,
    alineacion,
    propios: pod ? total : parcial.bytes,
    vacia,
    pod,
    vacios: vacia ? [{ tipo: agregado.nombre, desde: 0 }, ...parcial.vacios] : parcial.vacios,
    conSolapables,
    discutida: pod && conSolapables && !vacia && parcial.bytes < total,
    colocados: parcial.colocados,
  };
}

/** Dispone un agregado entero de una vez. */
export function disponer(agregado: Agregado, contexto: Contexto): Disposicion {
  const conBases = (agregado.bases ?? []).reduce(
    (parcial, base) => colocarBase(parcial, base, agregado, contexto),
    empezar(agregado),
  );
  const conMiembros = agregado.miembros.reduce(
    (parcial, miembro) => colocarMiembro(parcial, miembro, agregado, contexto),
    conBases,
  );
  return cerrar(conMiembros, agregado, contexto);
}

/** Dispone una lista de agregados en orden: cada uno puede usar los anteriores. */
export function disponerTipos(tipos: readonly Agregado[], lenguaje: Lenguaje): readonly Disposicion[] {
  return tipos.reduce<readonly Disposicion[]>(
    (entorno, tipo) => [...entorno, disponer(tipo, { lenguaje, entorno })],
    [],
  );
}
