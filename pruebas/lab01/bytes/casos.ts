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
import { estaDefinido } from '#dominio/laboratorios/lab01/bytes/norma.ts';
import { avanzar, darLaVuelta, empezar, variableDe } from '#dominio/laboratorios/lab01/bytes/programa.ts';
import { bitsDe, bytesDe, TIPOS, valorEscrito, type Tipo } from '#dominio/laboratorios/lab01/bytes/tipos.ts';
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
