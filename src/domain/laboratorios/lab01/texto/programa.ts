/** Ejecutar el programa de la mesa `texto`: qué hace cada línea con el texto y con sus bytes. Sin textos. */
import {
  acabar,
  codificar,
  EN_REPOSO,
  existe,
  recibir,
  unidadesDe,
  type Codificacion,
  type Leido,
} from './codigos.ts';
import {
  LARGO_MAXIMO,
  lecturaDe,
  type ConfiguracionDeTexto,
  type EstadoDeTexto,
  type HechoDeTexto,
  type Linea,
  type Parada,
  type Previo,
} from './estado.ts';

type LineaDe<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

/** El que se pone donde había algo que no era una letra. */
export const REEMPLAZO = 0xfffd;

export const puntosDe = (texto: string): readonly number[] =>
  Array.from(texto, (letra) => letra.codePointAt(0) ?? REEMPLAZO);

/** El texto de unos puntos. Los que no existen, que solo salen leyendo sin mirar, se ven como un U+FFFD. */
export const textoDe = (puntos: readonly number[]): string =>
  puntos.map((punto) => (existe(punto) ? String.fromCodePoint(punto) : '\uFFFD')).join('');

const letras = new Intl.Segmenter('es', { granularity: 'grapheme' });

/** Los puntos agrupados en lo que una persona contaría como una letra. */
export const letrasDe = (puntos: readonly number[]): readonly string[] =>
  Array.from(letras.segment(textoDe(puntos)), ({ segment }) => segment);

export interface Medidas {
  readonly bytes: number;
  readonly unidades: number;
  readonly puntos: number;
  readonly letras: number;
}

/** Las cuatro maneras de contestar cuánto mide un texto. */
export const medir = (puntos: readonly number[]): Medidas => ({
  bytes: puntos.reduce((suma, punto) => suma + (codificar(punto, 'utf-8')?.length ?? 0), 0),
  unidades: puntos.reduce((suma, punto) => suma + unidadesDe(punto).length, 0),
  puntos: puntos.length,
  letras: letrasDe(puntos).length,
});

/* Empezar ----------------------------------------------------------------------------------------- */

const SIN_LEER = { lector: EN_REPOSO, leidos: [], leyendo: null } as const;

export function empezar({ entrada, lineas }: ConfiguracionDeTexto): EstadoDeTexto {
  return {
    entrada,
    lineas,
    linea: 0,
    hechos: 0,
    texto: entrada.clase === 'texto' ? puntosDe(entrada.texto).slice(0, LARGO_MAXIMO) : [],
    bytes: entrada.clase === 'bytes' ? entrada.bytes.slice(0, 4 * LARGO_MAXIMO) : [],
    escritoEn: null,
    cortes: [],
    ...SIN_LEER,
    previo: null,
    parada: null,
  };
}

/** Si alguna línea ya hecha, o la entrada, ha dado un valor a `b`. */
export const hayBytes = ({ entrada, lineas, linea }: EstadoDeTexto): boolean =>
  entrada.clase === 'bytes' || lineas.slice(0, linea).some(({ clase }) => clase === 'escribe');

/* Avanzar ----------------------------------------------------------------------------------------- */

export interface Paso {
  readonly estado: EstadoDeTexto;
  readonly hechos: readonly HechoDeTexto[];
}

const pasarDeLinea = (estado: EstadoDeTexto): EstadoDeTexto => ({
  ...estado,
  linea: estado.linea + 1,
  hechos: 0,
});

const parar = (estado: EstadoDeTexto, parada: Parada, antes: readonly HechoDeTexto[] = []): Paso => ({
  estado: { ...estado, parada },
  hechos: [...antes, { tipo: 'parado', parada }],
});

const loQueHay = ({ bytes, escritoEn, cortes, lector, leidos, leyendo }: EstadoDeTexto): Previo => ({
  bytes,
  escritoEn,
  cortes,
  lector,
  leidos,
  leyendo,
});

/**
 * Escribe un punto. El primero borra los bytes que hubiera, pero no los olvida: en Python, `b` no cambia hasta que
 * `encode` acaba, y si falla se queda como estaba.
 */
function escribir(estado: EstadoDeTexto, { codificacion }: LineaDe<'escribe'>): Paso {
  const { hechos, texto } = estado;
  const antes = hechos === 0 ? [] : estado.bytes;
  const cortes = hechos === 0 ? [] : estado.cortes;
  const previo = estado.previo ?? loQueHay(estado);
  const punto = texto[hechos];
  const limpio = { ...estado, ...SIN_LEER, bytes: antes, cortes, escritoEn: codificacion };
  if (punto === undefined)
    return {
      estado: pasarDeLinea(limpio),
      hechos: [{ tipo: 'escrito', cuantos: 0, codificacion }],
    };
  const suyos = codificar(punto, codificacion);
  if (suyos === null) {
    const [perdidos, habia] = [antes.length, hayBytes(estado)];
    return parar(
      { ...estado, ...previo, previo: null },
      { clase: 'no-se-puede-escribir', punto, codificacion, perdidos, habia },
    );
  }
  const nuevo: EstadoDeTexto = {
    ...limpio,
    bytes: [...antes, ...suyos],
    cortes: [...cortes, antes.length],
    hechos: hechos + 1,
    previo,
  };
  const escrito: HechoDeTexto = {
    tipo: 'punto-escrito',
    punto,
    codificacion,
    bytes: suyos,
    en: antes.length,
  };
  return hechos + 1 < texto.length
    ? { estado: nuevo, hechos: [escrito] }
    : {
        estado: pasarDeLinea({ ...nuevo, previo: null }),
        hechos: [escrito, { tipo: 'escrito', cuantos: nuevo.bytes.length, codificacion }],
      };
}

/** Lo que queda en `t` después de leer: cada letra y un U+FFFD por cada trozo que no lo era. */
export const textoLeido = (leidos: readonly Leido[]): readonly number[] =>
  leidos.map(({ punto }) => punto ?? REEMPLAZO);

const anchoDe = (codificacion: Codificacion): 1 | 2 => (codificacion === 'utf-16-le' ? 2 : 1);

/** Mira un byte, o dos si es UTF-16. Al acabarse, cierra la letra que haya quedado a medias. */
function leer(estado: EstadoDeTexto, linea: LineaDe<'lee'>): Paso {
  const { bytes, hechos } = estado;
  const desdeCero = hechos === 0 && estado.lector.faltan === 0 ? { ...estado, ...SIN_LEER } : estado;
  const leyendo: EstadoDeTexto = { ...desdeCero, cortes: [], leyendo: linea };
  const ancho = anchoDe(linea.codificacion);
  if (hechos + ancho > bytes.length) return cerrar(leyendo, linea, []);

  const { lector: antes, leidos } = leyendo;
  const { lector, sale, repite } = recibir(antes, bytes, hechos, linea.codificacion, lecturaDe(linea));
  const leido: HechoDeTexto = {
    tipo: 'byte-leido',
    linea,
    bytes: bytes.slice(hechos, hechos + ancho),
    en: hechos,
    antes,
    lector,
    sale,
    repite,
  };
  const nuevo: EstadoDeTexto = {
    ...leyendo,
    lector,
    leidos: sale === null ? leidos : [...leidos, sale],
    hechos: repite ? hechos : hechos + ancho,
  };
  if (sale?.punto === null && linea.alFallar === 'parar')
    return parar(nuevo, { clase: 'no-se-puede-leer', leido: sale }, [leido]);
  // Con el último byte se acaba la línea, si no hay que volver a mirarlo ni queda nada a medias.
  return nuevo.hechos === bytes.length && lector.faltan === 0
    ? cerrar(nuevo, linea, [leido])
    : { estado: nuevo, hechos: [leido] };
}

function cerrar(estado: EstadoDeTexto, linea: LineaDe<'lee'>, antes: readonly HechoDeTexto[]): Paso {
  const { lector, bytes, hechos } = estado;
  const sale = acabar(lector, bytes, hechos, linea.codificacion, lecturaDe(linea));
  const leidos = sale === null ? estado.leidos : [...estado.leidos, sale];
  const contado: readonly HechoDeTexto[] =
    sale === null ? antes : [...antes, { tipo: 'se-acaban', linea, sale }];
  const final: EstadoDeTexto = { ...estado, leidos, lector: EN_REPOSO, hechos: bytes.length };
  if (sale !== null && linea.alFallar !== 'sustituir')
    return parar(final, { clase: 'no-se-puede-leer', leido: sale }, contado);
  const texto = textoLeido(leidos);
  return {
    estado: { ...pasarDeLinea(final), texto },
    hechos: [
      ...contado,
      { tipo: 'leido', texto, fallos: leidos.filter(({ punto }) => punto === null).length },
    ],
  };
}

function cortar(estado: EstadoDeTexto, { desde }: LineaDe<'corta'>): Paso {
  const bytes = estado.bytes.slice(desde);
  const cortes = estado.cortes.map((corte) => (corte === null || corte < desde ? null : corte - desde));
  return {
    estado: pasarDeLinea({ ...estado, ...SIN_LEER, bytes, cortes }),
    hechos: [{ tipo: 'cortado', desde: Math.min(desde, estado.bytes.length), quedan: bytes.length }],
  };
}

function normalizar(estado: EstadoDeTexto, { forma }: LineaDe<'normaliza'>): Paso {
  const { texto: antes } = estado;
  const despues = puntosDe(textoDe(antes).normalize(forma));
  return {
    estado: pasarDeLinea({ ...estado, texto: despues, cortes: [] }),
    hechos: [{ tipo: 'normalizado', forma, antes, despues }],
  };
}

/** Lo siguiente que hace el programa, o `null` si ha terminado o se ha parado. */
export function avanzar(estado: EstadoDeTexto): Paso | null {
  const linea = estado.lineas[estado.linea];
  if (linea === undefined || estado.parada !== null) return null;
  switch (linea.clase) {
    case 'escribe':
      return escribir(estado, linea);
    case 'lee':
      return leer(estado, linea);
    case 'corta':
      return cortar(estado, linea);
    case 'normaliza':
      return normalizar(estado, linea);
  }
}

/** Si se cambia un bit, hay que volver a leer: la línea que lee estos bytes empieza otra vez. */
export function conOtrosBytes(estado: EstadoDeTexto, bytes: readonly number[]): EstadoDeTexto {
  // Cambiado a mano, lo que hay en `b` ya no es lo que se escribió con `t`, ni lo leído salió de ahí. Si la línea va
  // por la mitad, los puntos que faltan siguen teniendo cada uno su sitio.
  const cortes = estado.cortes.map(() => null);
  const nuevo: EstadoDeTexto = { ...estado, ...SIN_LEER, bytes, cortes };
  const { linea, lineas } = estado;
  const ultima = lineas.slice(0, linea + 1).findLastIndex(({ clase }) => clase !== 'normaliza');
  return lineas[ultima]?.clase === 'lee' ? { ...nuevo, linea: ultima, hechos: 0, parada: null } : nuevo;
}
