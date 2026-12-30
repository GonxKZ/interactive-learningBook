/**
 * Qué hay en cada mitad del dibujo en cada paso: qué estelas viven, qué dirección guarda cada una y qué queda en cada trozo.
 *
 * Los trozos llevan el número con el que los nombra `ejemplos/semantica-de-valor/otras-copias`, y la prueba de la lámina
 * compara lo que aquí se pide y se devuelve con lo que escribe ese programa.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Mitad = 'superficial' | 'profunda';
/** El 1 está detrás de `real` y el 2, detrás de la copia. El 3 es el que se pide al asignar. */
export type Numero = 1 | 2 | 3;

export interface Trozo {
  /** Dónde empieza: las últimas cifras de su dirección. */
  readonly donde: string;
  /** Lo que se lee en él. En las que son `null` ha escrito glibc, y ya no hay ninguna altura. */
  readonly alturas: readonly (string | null)[] | 'un millón';
  /** Cuántas veces lo han devuelto desde la última vez que se pidió. */
  readonly devuelto: 0 | 1 | 2;
}

export interface Objeto {
  readonly nombre: string;
  /** El segundo nombre, que le da una referencia. */
  readonly tambien?: string;
  readonly n: string;
  /** El trozo cuya dirección guarda. Sin trozo, el puntero es nulo. */
  readonly y?: Numero;
  /** Cómo está, si no es una estela viva con sus dos miembros. */
  readonly es?: 'vector' | 'a medias' | 'muerto';
}

export interface Aviso {
  readonly pieza: string;
  readonly renglones: readonly string[];
}

export interface Escena {
  /** De qué manera se copia, y la línea del programa que lo pide. */
  readonly clase: string;
  readonly linea: string;
  readonly real: Objeto;
  /** Quien está al lado de `real`: la copia, un parámetro u otra estela. */
  readonly otro?: Objeto;
  /** El parámetro de la asignación, que vive lo que dura la llamada. */
  readonly tercero?: Objeto;
  readonly trozos: Readonly<Partial<Record<Numero, Trozo>>>;
  /** Lo que contestan el compilador, glibc o `new`. */
  readonly aviso?: Aviso;
}

export interface Estado extends Readonly<Record<Mitad, Escena>> {
  /** Las piezas encendidas. Para señalar un trozo o una estela y no los demás de su pieza: `profunda/trozo/3`, `profunda/otra`. */
  readonly luz: readonly string[];
}

const DONDE: Readonly<Record<Numero, string>> = { 1: '…2b0', 2: '…2d0', 3: '…2f0' };
const MEDIDAS = ['10', '9,5', '8,1'] as const;
const CORREGIDAS = ['10', '9,5', '99'] as const;
const OTRAS = ['1', '2', '3'] as const;

const con = (cual: Numero, alturas: Trozo['alturas']): Trozo => ({
  donde: DONDE[cual],
  alturas,
  devuelto: 0,
});
/** glibc usa los 16 primeros bytes de lo que le devuelven, que son dos alturas. */
const pisadas = (alturas: Trozo['alturas']): Trozo['alturas'] =>
  typeof alturas === 'string' ? alturas : alturas.map((una, i) => (i < 2 ? null : una));
const devuelto = (trozo: Trozo): Trozo => ({
  ...trozo,
  alturas: pisadas(trozo.alturas),
  devuelto: trozo.devuelto === 0 ? 1 : 2,
});

const estela = (nombre: string, y: Numero, n = '3'): Objeto => ({ nombre, n, y });
const muerto = ({ nombre }: Objeto): Objeto => ({ nombre, n: '', es: 'muerto' });
const PRUEBA_MUERTA: Objeto = { nombre: 'prueba', n: '', es: 'muerto' };

const DEL_COMPILADOR = 'copia del compilador';
const DE_VERDAD = 'copia de verdad';
const COPIAR = 'Estela prueba = real;';

/** Solo está `real`, y todavía no se ha copiado nada. */
const SOLA: Escena = {
  clase: DEL_COMPILADOR,
  linea: COPIAR,
  real: estela('real', 1),
  trozos: { 1: con(1, MEDIDAS) },
};
/** Dos estelas y un trozo. */
const COMPARTIDA: Escena = { ...SOLA, otro: estela('prueba', 1) };
const COMPARTIDA_Y_CORREGIDA: Escena = { ...COMPARTIDA, trozos: { 1: con(1, CORREGIDAS) } };
/** Dos estelas y dos trozos. */
const SOLA_DE_VERDAD: Escena = { ...SOLA, clase: DE_VERDAD };
const DOBLE: Escena = {
  ...SOLA_DE_VERDAD,
  otro: estela('prueba', 2),
  trozos: { 1: con(1, MEDIDAS), 2: con(2, MEDIDAS) },
};
const DOBLE_Y_CORREGIDA: Escena = {
  ...DOBLE,
  trozos: { 1: con(1, MEDIDAS), 2: con(2, CORREGIDAS) },
};

export const REPOSO: Estado = {
  superficial: COMPARTIDA_Y_CORREGIDA,
  profunda: DOBLE_Y_CORREGIDA,
  luz: [],
};

const aLaIzquierda = (superficial: Escena, ...luz: readonly string[]): Estado => ({
  ...REPOSO,
  superficial,
  luz,
});
const aLaDerecha = (profunda: Escena, ...luz: readonly string[]): Estado => ({ ...REPOSO, profunda, luz });

/** Devuelve un trozo de los que hay. */
function devolver(cual: Numero, escena: Escena): Escena {
  const trozo = escena.trozos[cual];
  return trozo === undefined ? escena : { ...escena, trozos: { ...escena.trozos, [cual]: devuelto(trozo) } };
}

/** Lo que pasa cuando `real` devuelve un trozo que ya estaba devuelto. */
const dosVeces = (escena: Escena): Escena => ({
  ...devolver(1, escena),
  aviso: { pieza: 'superficial/alturas', renglones: ['double free', 'detected'] },
});

function probarConLaDelCompilador(): readonly Estado[] {
  const sinPrueba = devolver(1, { ...COMPARTIDA_Y_CORREGIDA, otro: PRUEBA_MUERTA });
  return [
    aLaIzquierda(SOLA, 'superficial/real'),
    aLaIzquierda(COMPARTIDA, 'superficial/prueba/y'),
    aLaIzquierda(COMPARTIDA_Y_CORREGIDA, 'superficial/alturas/ultima'),
    aLaIzquierda(sinPrueba, 'superficial/alturas'),
    aLaIzquierda(dosVeces(sinPrueba), 'superficial/real/y'),
  ];
}

function probarConUnaDeVerdad(): readonly Estado[] {
  const sinPrueba = devolver(2, { ...DOBLE_Y_CORREGIDA, otro: PRUEBA_MUERTA });
  return [
    aLaDerecha(SOLA_DE_VERDAD, 'profunda/real'),
    aLaDerecha(DOBLE, 'profunda/prueba/alturas'),
    aLaDerecha(DOBLE_Y_CORREGIDA, 'profunda/prueba/alturas/ultima'),
    aLaDerecha(sinPrueba, 'profunda/prueba'),
    aLaDerecha(devolver(1, { ...sinPrueba, real: muerto(sinPrueba.real) }), 'profunda/real'),
  ];
}

/** Antes de asignar, `prueba` ya tiene sus alturas. */
const CADA_UNA_LA_SUYA: Escena = {
  ...SOLA,
  linea: 'prueba = real;',
  otro: estela('prueba', 2),
  trozos: { 1: con(1, MEDIDAS), 2: con(2, OTRAS) },
};

function asignarConLaDelCompilador(): readonly Estado[] {
  const asignada: Escena = { ...CADA_UNA_LA_SUYA, otro: estela('prueba', 1) };
  const sinPrueba = devolver(1, { ...asignada, otro: PRUEBA_MUERTA });
  return [
    aLaIzquierda(CADA_UNA_LA_SUYA, 'superficial/prueba'),
    aLaIzquierda(asignada, 'superficial/prueba/y', 'superficial/trozo/2'),
    aLaIzquierda(sinPrueba, 'superficial/trozo/1'),
    aLaIzquierda(dosVeces(sinPrueba), 'superficial/real/y'),
  ];
}

function asignarConUnaDeVerdad(): readonly Estado[] {
  const antes: Escena = { ...CADA_UNA_LA_SUYA, clase: DE_VERDAD };
  const conOtra: Escena = {
    ...antes,
    linea: 'operator=(Estela otra)',
    tercero: estela('otra', 3),
    trozos: { ...antes.trozos, 3: con(3, MEDIDAS) },
  };
  const cambiadas: Escena = { ...conOtra, otro: estela('prueba', 3), tercero: estela('otra', 2) };
  return [
    aLaDerecha(antes, 'profunda/prueba'),
    aLaDerecha(conOtra, 'profunda/otra', 'profunda/trozo/3'),
    aLaDerecha(cambiadas, 'profunda/prueba', 'profunda/otra'),
    aLaDerecha(
      devolver(2, { ...cambiadas, tercero: { nombre: 'otra', n: '', es: 'muerto' } }),
      'profunda/trozo/2',
      'profunda/otra',
    ),
  ];
}

/** Con una asignación que devuelve lo viejo antes de copiar. */
function asignarlaASiMisma(): readonly Estado[] {
  const antes: Escena = { ...SOLA, clase: 'suelta y copia', linea: 'real = real;' };
  const soltada = devolver(1, antes);
  return [
    aLaDerecha(antes, 'profunda/real'),
    aLaDerecha(soltada, 'profunda/real/alturas'),
    aLaDerecha(
      { ...antes, trozos: { 1: con(1, pisadas(MEDIDAS)) } },
      'profunda/real',
      'profunda/real/alturas',
    ),
  ];
}

function pasarlaAUnaFuncion(): readonly Estado[] {
  const antes: Escena = { ...SOLA, linea: 'mirar(real);' };
  const e = estela('e', 1);
  return [
    aLaIzquierda(antes, 'superficial/real'),
    aLaIzquierda({ ...antes, otro: e }, 'superficial/prueba'),
    aLaIzquierda(devolver(1, { ...antes, otro: muerto(e) }), 'superficial/alturas'),
  ];
}

function elTrozoParaOtra(): readonly Estado[] {
  const otra = estela('otra', 1);
  const libre = devolver(1, { ...SOLA, linea: 'Estela otra{1, 2, 3};', otro: PRUEBA_MUERTA });
  const deOtra: Escena = { ...libre, otro: otra, trozos: { 1: con(1, OTRAS) } };
  const pisada: Escena = { ...deOtra, trozos: { 1: con(1, ['7', '2', '3']) } };
  return [
    aLaIzquierda(libre, 'superficial/real/y'),
    aLaIzquierda(deOtra, 'superficial/prueba', 'superficial/alturas'),
    aLaIzquierda(pisada, 'superficial/real'),
    aLaIzquierda(dosVeces(devolver(1, { ...pisada, otro: muerto(otra) })), 'superficial/real/y'),
  ];
}

function sinMemoriaParaLaCopia(): readonly Estado[] {
  const pidiendo: Escena = { ...SOLA_DE_VERDAD, otro: { nombre: 'prueba', n: '3', es: 'a medias' } };
  return [
    aLaDerecha(pidiendo, 'profunda/prueba'),
    aLaDerecha(
      {
        ...pidiendo,
        aviso: { pieza: 'profunda/prueba/alturas', renglones: ['new double[3]', 'std::bad_alloc'] },
      },
      'profunda/prueba/alturas',
    ),
    aLaDerecha(SOLA_DE_VERDAD, 'profunda/real'),
  ];
}

function otroNombre(): readonly Estado[] {
  const antes: Escena = { ...SOLA, clase: 'sin copia', linea: 'Estela& prueba = real;' };
  const conDos: Escena = { ...antes, real: { ...antes.real, tambien: 'prueba' } };
  return [
    aLaIzquierda(conDos, 'superficial/real'),
    aLaIzquierda({ ...conDos, trozos: { 1: con(1, CORREGIDAS) } }, 'superficial/alturas/ultima'),
    aLaIzquierda({ ...antes, trozos: { 1: con(1, CORREGIDAS) } }, 'superficial/real'),
  ];
}

/** El único miembro es un vector, y el compilador lo copia como se copia un vector. */
function conUnVector(): readonly Estado[] {
  const conVector = (nombre: string, y: Numero): Objeto => ({ nombre, n: '', y, es: 'vector' });
  const sola: Escena = { ...SOLA, real: conVector('real', 1) };
  const copiada: Escena = {
    ...sola,
    otro: conVector('prueba', 2),
    trozos: { 1: con(1, MEDIDAS), 2: con(2, MEDIDAS) },
  };
  const corregida: Escena = { ...copiada, trozos: { 1: con(1, MEDIDAS), 2: con(2, CORREGIDAS) } };
  return [
    aLaIzquierda(sola, 'superficial/real'),
    aLaIzquierda(copiada, 'superficial/prueba', 'superficial/trozo/2'),
    aLaIzquierda(corregida, 'superficial/alturas/ultima'),
    aLaIzquierda(
      devolver(1, devolver(2, { ...corregida, real: muerto(sola.real), otro: PRUEBA_MUERTA })),
      'superficial/alturas',
    ),
  ];
}

function copiaProhibida(): readonly Estado[] {
  return [
    aLaIzquierda(
      {
        ...SOLA,
        clase: 'copia prohibida',
        aviso: { pieza: 'superficial/prueba', renglones: ['use of', 'deleted', 'function'] },
      },
      'superficial/prueba',
    ),
    aLaIzquierda(
      { ...SOLA, clase: 'sin copia', linea: 'mirar(real);', real: { ...SOLA.real, tambien: 'e' } },
      'superficial/real',
    ),
  ];
}

function unMillonDeAlturas(): readonly Estado[] {
  const n = '10⁶';
  const muchas = (donde: string): Trozo => ({ donde, alturas: 'un millón', devuelto: 0 });
  const uno = { 1: muchas('…e010') };
  const izquierda: Escena = { ...SOLA, real: estela('real', 1, n), trozos: uno };
  const derecha: Escena = { ...SOLA_DE_VERDAD, real: estela('real', 1, n), trozos: uno };
  const doble: Escena = {
    ...derecha,
    otro: estela('prueba', 2, n),
    trozos: { ...uno, 2: muchas('…c010') },
  };
  return [
    { superficial: izquierda, profunda: derecha, luz: ['profunda/real/alturas'] },
    { superficial: izquierda, profunda: doble, luz: ['profunda/prueba/alturas'] },
    {
      superficial: { ...izquierda, otro: estela('prueba', 1, n) },
      profunda: doble,
      luz: ['superficial/prueba/y'],
    },
  ];
}

function unaVacia(): readonly Estado[] {
  const sola: Escena = { ...SOLA_DE_VERDAD, real: estela('real', 1, '0'), trozos: { 1: con(1, []) } };
  const doble: Escena = {
    ...sola,
    otro: estela('prueba', 2, '0'),
    trozos: { 1: con(1, []), 2: con(2, []) },
  };
  return [
    aLaDerecha(sola, 'profunda/real'),
    aLaDerecha(doble, 'profunda/prueba/alturas'),
    aLaDerecha(
      devolver(1, devolver(2, { ...doble, real: muerto(sola.real), otro: PRUEBA_MUERTA })),
      'profunda/real/alturas',
      'profunda/prueba/alturas',
    ),
  ];
}

function moverEnLugarDeCopiar(): readonly Estado[] {
  const antes: Escena = {
    ...SOLA_DE_VERDAD,
    clase: 'mover, sin copiar',
    linea: 'Estela prueba = std::move(real);',
  };
  const movida: Escena = { ...antes, real: { nombre: 'real', n: '0' }, otro: estela('prueba', 1) };
  return [
    aLaDerecha(antes, 'profunda/real'),
    aLaDerecha(movida, 'profunda/prueba'),
    aLaDerecha(
      devolver(1, { ...movida, real: muerto(antes.real), otro: PRUEBA_MUERTA }),
      'profunda/real/alturas',
    ),
  ];
}

export const estadoDelPaso = pasosDe<Estado>({
  'probar-con-la-del-compilador': probarConLaDelCompilador(),
  'probar-con-una-de-verdad': probarConUnaDeVerdad(),
  'asignar-con-la-del-compilador': asignarConLaDelCompilador(),
  'asignar-con-una-de-verdad': asignarConUnaDeVerdad(),
  'asignarla-a-si-misma': asignarlaASiMisma(),
  'pasarla-a-una-funcion': pasarlaAUnaFuncion(),
  'el-trozo-para-otra': elTrozoParaOtra(),
  'sin-memoria-para-la-copia': sinMemoriaParaLaCopia(),
  'otro-nombre': otroNombre(),
  'con-un-vector': conUnVector(),
  'copia-prohibida': copiaProhibida(),
  'un-millon-de-alturas': unMillonDeAlturas(),
  'una-vacia': unaVacia(),
  'mover-en-lugar-de-copiar': moverEnLugarDeCopiar(),
}) satisfies EstadoDelPaso<Estado>;
