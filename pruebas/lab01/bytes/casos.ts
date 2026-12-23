/**
 * Los casos del contraste de `bytes`, iguales en la máquina que los ejecuta y en la integración continua,
 * que solo vuelve a calcular el motor.
 */
import type {
  Acceso,
  ConfiguracionDeBytes,
  EstadoDeBytes,
  Linea,
  Orden,
} from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { mesaDeBytes } from '#dominio/laboratorios/lab01/bytes/mesa.ts';
import { literalEnC } from '#dominio/laboratorios/lab01/bytes/literal.ts';
import { estaDefinido } from '#dominio/laboratorios/lab01/bytes/norma.ts';
import { avanzar, darLaVuelta, empezar, variableDe } from '#dominio/laboratorios/lab01/bytes/programa.ts';
import { escribirLinea } from '#dominio/laboratorios/lab01/bytes/textos.ts';
import {
  bitsDe,
  bytesDe,
  esEnteroSinSigno,
  TIPOS,
  valorEscrito,
  type Tipo,
} from '#dominio/laboratorios/lab01/bytes/tipos.ts';
import { crearSorteo } from '../comun/sorteo.ts';

export const ORDENES: readonly Orden[] = ['little', 'big'];
const LARGO = 16;
const DIRECCION = 0x1000;

const sitios = (tipo: Tipo): readonly number[] =>
  Array.from({ length: LARGO - bytesDe(tipo) + 1 }, (_, en) => en);

function ejecutar(orden: Orden, ...lineas: readonly Linea[]): EstadoDeBytes {
  const configuracion: ConfiguracionDeBytes = { direccion: DIRECCION, orden, lineas, mirando: 0 };
  let estado = empezar(configuracion);
  for (let paso = avanzar(estado); paso !== null; paso = avanzar(estado)) estado = paso.estado;
  return estado;
}

const declara = (tipo: Tipo, patron: bigint): Linea =>
  // Un `float` escrito con sus bits en hexadecimal guarda exactamente esos bits.
  ({ clase: 'declara', nombre: 'x', tipo, texto: `0x${patron.toString(16)}` });

/* Mover números ----------------------------------------------------------------------------------- */

export interface Movimiento {
  readonly orden: Orden;
  readonly guarda: Tipo;
  readonly en: number;
  readonly patron: bigint;
  readonly lee: Tipo;
  readonly desde: number;
}

/** Cada tipo en cada sitio, leído con cada tipo en cada sitio, en los dos órdenes y con bits al azar. */
export function* movimientos(semilla: bigint): Generator<Movimiento> {
  const sorteo = crearSorteo(semilla);
  for (const orden of ORDENES)
    for (const guarda of TIPOS)
      for (const en of sitios(guarda))
        for (const lee of TIPOS)
          for (const desde of sitios(lee))
            yield { orden, guarda, en, patron: BigInt.asUintN(bitsDe(guarda), sorteo()), lee, desde };
}

/** Los mismos campos y en el mismo orden en que los lee `tira.c`. */
export const entradaDeMovimiento = ({ orden, guarda, en, patron, lee, desde }: Movimiento): string =>
  [ORDENES.indexOf(orden), TIPOS.indexOf(guarda), en, patron.toString(16), TIPOS.indexOf(lee), desde].join(
    ' ',
  );

/** La tira, el patrón leído y su valor, como los escribe `tira.c`. */
export function movimientoEnElMotor({ orden, guarda, en, patron, lee, desde }: Movimiento): string {
  const estado = ejecutar(
    orden,
    declara(guarda, patron),
    { clase: 'guarda', nombre: 'x', en, como: 'memcpy' },
    { clase: 'lee', nombre: 'y', tipo: lee, en: desde, como: 'memcpy' },
  );
  const tira = estado.memoria.map(({ valor }) => valor.toString(16).padStart(2, '0')).join('');
  const leido = variableDe(estado, 'y')?.patron ?? 0n;
  const valor =
    lee === 'float' || lee === 'double'
      ? 'real'
      : valorEscrito(lee, leido).replaceAll('\u202F', '').replace('−', '-');
  return `${tira} ${leido.toString(16)} ${valor}`;
}

/* El orden de la red ------------------------------------------------------------------------------- */

export function* patronesDeRed(semilla: bigint, cuantos: number): Generator<bigint> {
  const sorteo = crearSorteo(semilla);
  yield* [0n, 1n, 80n, 443n, 0x0123_4567_89ab_cdefn, 0xffff_ffff_ffff_ffffn];
  for (let i = 0; i < cuantos; i += 1) yield sorteo();
}

/** Las tres anchuras, y otra vez las tres: `tira.c` escribe `hton…` y `__builtin_bswap…`. */
export function redEnElMotor(patron: bigint): string {
  const vueltas = [2, 4, 8].map((cuantos) =>
    darLaVuelta(BigInt.asUintN(8 * cuantos, patron), cuantos).toString(16),
  );
  return [...vueltas, ...vueltas].join(' ');
}

/* Lo que C permite --------------------------------------------------------------------------------- */

export type Escrito = Tipo | 'texto' | 'nada';
export const ESCRITOS: readonly Escrito[] = [...TIPOS, 'texto', 'nada'];

export interface Permiso {
  readonly escrito: Escrito;
  /** Copiado de una variable de ese tipo, o escrito con un puntero. */
  readonly como: Acceso;
  readonly en: number;
  readonly lee: Tipo;
  readonly desde: number;
}

function sitiosDeLoEscrito(escrito: Escrito): readonly number[] {
  if (escrito === 'nada') return [0];
  return escrito === 'texto' ? Array.from({ length: LARGO - 3 }, (_, en) => en) : sitios(escrito);
}

/** Con un puntero solo se escribe donde está permitido, para que el detector juzgue la lectura y no la escritura. */
function sePuedeEscribir(escrito: Escrito, en: number, como: Acceso): boolean {
  if (como === 'memcpy') return true;
  return escrito !== 'texto' && escrito !== 'nada' && en % bytesDe(escrito) === 0;
}

/** Todo lo que se puede haber escrito, en cada sitio y de las dos maneras, leído con cada tipo en cada sitio. */
export function* permisos(): Generator<Permiso> {
  for (const como of ['memcpy', 'puntero'] as const)
    for (const escrito of ESCRITOS)
      for (const en of sitiosDeLoEscrito(escrito)) {
        if (!sePuedeEscribir(escrito, en, como)) continue;
        for (const lee of TIPOS) for (const desde of sitios(lee)) yield { escrito, como, en, lee, desde };
      }
}

export const entradaDePermiso = ({ escrito, como, en, lee, desde }: Permiso): string =>
  [ESCRITOS.indexOf(escrito), como === 'puntero' ? 1 : 0, en, TIPOS.indexOf(lee), desde].join(' ');

/** Lo que se copia de una variable de caracteres tiene tipo, pero TypeSanitizer no lo apunta. */
export const copiadoComoCaracteres = ({ escrito, como }: Permiso): boolean =>
  como === 'memcpy' && (escrito === 'texto' || escrito === 'uint8_t' || escrito === 'int8_t');

/** Qué regla aplica el motor a esa lectura con un puntero. */
export function reglaEnElMotor({ escrito, como, en, lee, desde }: Permiso): string {
  const antes: readonly Linea[] =
    escrito === 'nada'
      ? []
      : escrito === 'texto'
        ? [{ clase: 'copia', en, bytes: [0x48, 0x4f, 0x4c, 0x41] }]
        : [declara(escrito, 1n), { clase: 'guarda', nombre: 'x', en, como }];
  const { reglas } = ejecutar('little', ...antes, {
    clase: 'lee',
    nombre: 'y',
    tipo: lee,
    en: desde,
    como: 'puntero',
  });
  const regla = reglas.at(-1);
  if (regla === undefined || regla === null) throw new Error('La lectura no ha dejado ninguna regla');
  return `${regla} ${estaDefinido(regla) ? 'definido' : 'indefinido'}`;
}

/* Lo que se lee en la mesa, compilado -------------------------------------------------------------- */

/** Maneras de teclear un valor. De un `float` se escriben sus bits, o un decimal cualquiera. */
function textoTecleado(tipo: Tipo, sorteo: () => bigint): string {
  const patron = BigInt.asUintN(bitsDe(tipo), sorteo() >> (sorteo() % BigInt(bitsDe(tipo))));
  const [forma, menos] = [Number(sorteo() % 5n), sorteo() % 2n === 0n ? '−' : ''];
  if (forma === 0)
    return `0x${patron
      .toString(16)
      .toUpperCase()
      .padStart(2 * bytesDe(tipo), '0')}`;
  if (tipo === 'float' || tipo === 'double') {
    const exponente = Number(sorteo() % (tipo === 'float' ? 80n : 620n)) - (tipo === 'float' ? 42 : 310);
    if (forma === 1) return `${menos}${sorteo() % 100_000n},${sorteo() % 1000n}`;
    return `${menos}${sorteo() % 10n}.${sorteo()}e${exponente}`;
  }
  const mitad = BigInt.asUintN(bitsDe(tipo) - 1, patron);
  if (forma === 1) return `0b${patron.toString(2)}`;
  if (forma === 2) return `0x${patron.toString(16).replace(/(?<=.)(?=(?:.{4})+$)/gu, '_')}`;
  const conMillares = mitad.toString().replace(/(?<=\d)(?=(?:\d{3})+$)/gu, forma === 3 ? '\u202F' : '.');
  return `${esEnteroSinSigno(tipo) || tipo === 'uint8_t' ? '' : menos}${conMillares}`;
}

const CON_NOMBRE = [
  '0',
  '-0',
  '1',
  'inf',
  '-infinito',
  'NaN',
  '-nan',
  '0x01234567',
  '16777217',
  '1/3',
  '010',
];
const sinNombre = (tipo: Tipo): readonly string[] => [
  valorEscrito(tipo, 1n << BigInt(bitsDe(tipo) - 1)),
  valorEscrito(tipo, (1n << BigInt(bitsDe(tipo) - 1)) - 1n),
  valorEscrito(tipo, (1n << BigInt(bitsDe(tipo))) - 1n),
];

/** Un programa corto con un número, un sitio donde guardarlo y otro desde el que leerlo. */
function unPrograma(sorteo: () => bigint): readonly Linea[] {
  const uno = <T>(lista: readonly T[]): readonly T[] => {
    const cual = Number(sorteo() % BigInt(lista.length));
    return lista.slice(cual, cual + 1);
  };
  return uno(TIPOS).flatMap((tipo) =>
    uno(TIPOS).flatMap((lee) => {
      const aMano = esEnteroSinSigno(lee) ? (['primero-el-mas', 'primero-el-menos'] as const) : [];
      const red: readonly Linea[] =
        esEnteroSinSigno(tipo) && sorteo() % 3n === 0n ? [{ clase: 'a-red', nombre: 'x' }] : [];
      const guarda = uno(sitios(tipo)).flatMap((en) =>
        uno(['memcpy', 'puntero'] as const).map((como): Linea => ({
          clase: 'guarda',
          nombre: 'x',
          en,
          como,
        })),
      );
      const lectura = uno(sitios(lee)).flatMap((en) =>
        uno(['memcpy', 'puntero', ...aMano] as const).map((como): Linea => ({
          clase: 'lee',
          nombre: 'y',
          tipo: lee,
          en,
          como,
        })),
      );
      return [
        { clase: 'declara', nombre: 'x', tipo, texto: textoTecleado(tipo, sorteo) },
        ...red,
        ...guarda,
        ...lectura,
      ];
    }),
  );
}

/**
 * Programas que la mesa enseña y que C define: declarar cada tipo de todas las maneras, las escenas y otros al
 * azar. Solo en little-endian, que es lo que es esta máquina.
 */
export function programasEscritos(semilla: bigint, cuantos: number): readonly EstadoDeBytes[] {
  const sorteo = crearSorteo(semilla);
  const declaraciones = TIPOS.flatMap((tipo) =>
    [
      ...CON_NOMBRE,
      ...sinNombre(tipo),
      ...Array.from({ length: 200 }, () => textoTecleado(tipo, sorteo)),
    ].map((texto): readonly Linea[] => [{ clase: 'declara', nombre: 'x', tipo, texto }]),
  );
  const escenas = mesaDeBytes.escenarios.flatMap(({ configuracion, comparar }) => [
    configuracion.lineas,
    ...(comparar === undefined ? [] : [comparar.configuracion.lineas]),
  ]);
  const alAzar = Array.from({ length: cuantos }, () => unPrograma(sorteo));
  return [...declaraciones, ...escenas, ...alAzar]
    .filter((lineas) =>
      lineas.every((linea) => linea.clase !== 'declara' || literalEnC(linea.tipo, linea.texto) !== null),
    )
    .map((lineas) => ejecutar('little', ...lineas))
    .filter(({ reglas }) => reglas.every((regla) => regla === null || estaDefinido(regla)));
}

/** Las variables y la tira al acabar, cada una con sus bytes en el orden de la memoria. */
export function finalEnElMotor({ variables, memoria }: EstadoDeBytes): string {
  const enHexadecimal = (bytes: readonly number[]): string =>
    bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    ...variables.map(({ tipo, patron }) =>
      enHexadecimal(
        Array.from({ length: bytesDe(tipo) }, (_, lugar) => Number((patron >> BigInt(8 * lugar)) & 0xffn)),
      ),
    ),
    enHexadecimal(memoria.map(({ valor }) => valor)),
  ].join(' ');
}

/** El programa como se lee en la mesa, seguido. */
export const enUnaLinea = (estado: EstadoDeBytes): string =>
  estado.lineas.map((linea) => escribirLinea(estado, linea)).join(' ');

/** Las líneas tal como se leen en la mesa, dentro de una función que después lo escribe todo. */
const funcionEnC = (estado: EstadoDeBytes, numero: number): string =>
  [
    `static void programa_${numero}(unsigned char *p) {`,
    ...estado.lineas.map((linea) => `  ${escribirLinea(estado, linea)}`),
    ...estado.variables.map(({ nombre }) => `  volcar(&${nombre}, sizeof ${nombre}, ' ');`),
    "  volcar(p, 16, '\\n');",
    '}',
  ].join('\n');

export const fuenteEnC = (programas: readonly EstadoDeBytes[]): string =>
  [
    '#include <arpa/inet.h>',
    '#include <endian.h>',
    '#include <math.h>',
    '#include <stdint.h>',
    '#include <stdio.h>',
    '#include <stdlib.h>',
    '#include <string.h>',
    '',
    'static void volcar(const void *que, size_t bytes, char final) {',
    '  const unsigned char *aqui = que;',
    '  for (size_t i = 0; i < bytes; i++) printf("%02x", aqui[i]);',
    '  putchar(final);',
    '}',
    '',
    ...programas.map(funcionEnC),
    '',
    'int main(void) {',
    '  unsigned char *p;',
    ...programas.map(
      (_, numero) => `  if ((p = calloc(16, 1)) == NULL) return 1;\n  programa_${numero}(p);\n  free(p);`,
    ),
    '  return 0;',
    '}',
    '',
  ].join('\n');
