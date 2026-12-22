/** Lo que la caja cuenta con palabras. Todas las cifras vienen calculadas. */
import { cifra } from '#aplicacion/biblioteca/nombres.ts';
import { bitsDeFloat, type NoEsUnNumero } from '#dominio/particulas/binario32.ts';
import type { Contagio } from '#dominio/particulas/contagio.ts';
import { BYTES_POR_LINEA, lineasDe, type Campo } from '#dominio/particulas/memoria.ts';
import { CONSTANTES_P } from '#dominio/particulas/modelo.ts';
import { comparacionesPorPaso } from '#dominio/particulas/vecindario.ts';
import { calculadasALaVez, tramoDelHilo, VERSIONES } from '#dominio/particulas/versiones.ts';
import type { CampoReal, Ocupante, Seguida, Sesion } from './sesion.ts';

/** Un número con cuatro cifras que digan algo, por pequeño que sea. No se parte al final del renglón. */
export function corto(valor: number): string {
  if (valor !== 0 && (Math.abs(valor) < 1e-3 || Math.abs(valor) >= 1e6)) {
    const [cifras = '', exponente = ''] = valor.toExponential(1).split('e');
    const elevado = Array.from(exponente.replace('+', ''), (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
    return `${cifras.replace('.', ',').replace('-', '−')}\u00A0·\u00A010${elevado.join('')}`;
  }
  const redondeado = Number(valor.toPrecision(4));
  const [entera = '', decimales] = String(Math.abs(redondeado)).split('.');
  const signo = redondeado < 0 ? '−' : '';
  return `${signo}${cifra(Number(entera))}${decimales === undefined ? '' : `,${decimales}`}`;
}

const cuenta = (n: number, uno: string, varios: string): string => `${cifra(n)} ${n === 1 ? uno : varios}`;

export const NOMBRES_DE_CAMPO: Readonly<Record<CampoReal, string>> = {
  x: 'la x',
  y: 'la y',
  vx: 'la velocidad en x',
  vy: 'la velocidad en y',
};

// — Quién la empuja ————————————————————————————————————————————————————————————————————————————

export interface FilaDeEmpuje {
  readonly id: number;
  readonly texto: string;
}

/** Cuántas de las que la empujan se escriben, empezando por las que más. */
export const MAXIMO_DE_FILAS = 6;

const distancia = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function filasDeEmpujes({ particula, vecindario }: Seguida): readonly FilaDeEmpuje[] {
  return vecindario.vecinas
    .flatMap(({ id, x, y, empuje }) =>
      empuje === null
        ? []
        : [{ id, separadas: distancia(particula, { x, y }), fuerza: Math.hypot(empuje.fx, empuje.fy) }],
    )
    .toSorted((a, b) => b.fuerza - a.fuerza)
    .slice(0, MAXIMO_DE_FILAS)
    .map(({ id, separadas, fuerza }) => ({
      id,
      texto:
        separadas === 0
          ? 'está justo en el mismo punto, y sin una dirección no hay empuje'
          : `está a ${corto(separadas)} y empuja con ${corto(fuerza)}`,
    }));
}

/** Cuántas la empujan de verdad. A la que está en su mismo punto no la cuenta: sin dirección no hay empuje. */
const cuantasEmpujan = ({ vecinas }: Seguida['vecindario']): number =>
  vecinas.filter(({ empuje }) => empuje !== null && (empuje.fx !== 0 || empuje.fy !== 0)).length;

const velocidad = ({ vx, vy }: { vx: number; vy: number }): string => `(${corto(vx)}; ${corto(vy)})`;

export function relatoDelEmpuje(seguida: Seguida): string {
  const { particula, vecindario, despues, choca } = seguida;
  const { vecinas, total } = vecindario;
  const otras = vecinas.filter(({ id }) => id !== particula.id);
  const empujan = cuantasEmpujan(vecindario);
  const gravedad = `la gravedad, con ${CONSTANTES_P.GRAVEDAD} hacia abajo`;
  const cerca = Math.min(...otras.map((otra) => distancia(particula, otra)));
  const quien =
    otras.length === 0
      ? `No tiene a nadie al lado. Solo tira de ella ${gravedad}.`
      : empujan === 0
        ? `Nadie la empuja: ${cerca === 0 ? 'la única que tiene cerca está en su mismo punto, y sin una dirección no hay empuje' : `de las que mira, la más cercana está a ${corto(cerca)}, y solo se empujan a menos de 1`}. Tira de ella ${gravedad}.`
        : `${empujan === 1 ? 'La empuja una sola, con' : `La empujan ${empujan}, cada una hacia su lado, y entre todas queda un empuje de`} ${corto(Math.hypot(total.fx, total.fy))}. También tira de ella ${gravedad}.`;
  const cambio = `En el próximo paso su velocidad pasa de ${velocidad(particula)} a ${velocidad(despues)}`;
  return `${quien} ${cambio}${choca ? ', porque da contra la pared' : ''}.`;
}

// — Qué se lee de la memoria ———————————————————————————————————————————————————————————————————

export function relatoDeLaLectura({ sitio, vecindario, lectura }: Seguida): string {
  const { lineas, bytesUsados } = lectura;
  const traidos = lineas.length * BYTES_POR_LINEA;
  return [
    `Ocupa el sitio ${cifra(sitio)}.`,
    `Para saber quién la empuja hay que leer la posición de ${cuenta(vecindario.vecinas.length, 'partícula', 'partículas')}, la suya incluida.`,
    `Están en ${cuenta(lineas.length, 'línea', 'líneas')} de 64 bytes: se traen ${cifra(traidos)} bytes y se usan ${cifra(bytesUsados)}.`,
  ].join(' ');
}

export const NOMBRES_DE_TROZO: Readonly<Record<Campo, string>> = {
  puntero: 'puntero',
  id: 'identificador',
  x: 'x',
  y: 'y',
  vx: 'vx',
  vy: 'vy',
  dibujo: 'color, edad y lo que solo usa el dibujo',
};

/** Qué es un trozo de la memoria y dónde está. */
export function relatoDelTrozo({ id, trozo }: Ocupante): string {
  const { campo, direccion, bytes } = trozo;
  return `${NOMBRES_DE_TROZO[campo]} de la ${cifra(id)}: bytes ${cifra(direccion)} a ${cifra(direccion + bytes - 1)}`;
}

/** Si una struct cabe en una línea o está partida entre dos. Depende de dónde empiece el array. */
export function relatoDeLaStruct(sesion: Sesion, { trozos }: Seguida): string | null {
  const { disposicion } = sesion.memoria;
  if (disposicion !== 'estructuras' && disposicion !== 'separadas') return null;
  const suyos = trozos.filter(({ campo }) => disposicion === 'estructuras' || campo !== 'dibujo');
  const bytes = suyos.reduce((suma, trozo) => suma + trozo.bytes, 0);
  return lineasDe(suyos).length === 1
    ? `Sus ${bytes} bytes caben en una línea.`
    : `Sus ${bytes} bytes están partidos entre dos líneas, y al cambiarla de sitio hacen falta las dos.`;
}

export function relatoDeLosCarriles(sesion: Sesion, { vecindario }: Seguida): string | null {
  const { carriles, juntas } = VERSIONES[sesion.version];
  if (carriles === 1) return null;
  const aLaVez = calculadasALaVez(sesion.version, vecindario);
  if (aLaVez === null) return 'Cuántas se calculan a la vez lo decide el compilador.';
  const { enSuCelda } = vecindario;
  const partida =
    juntas === 'las-de-su-celda-en-su-bloque' && aLaVez < enSuCelda
      ? `Las ${enSuCelda} de su celda caen en más de un bloque. `
      : '';
  const cuales =
    aLaVez === 1
      ? 'Se calcula ella sola'
      : `Se calcula a la vez que ${aLaVez === 2 ? 'otra' : `otras ${aLaVez - 1}`}`;
  return `${partida}${cuales}: ${aLaVez === 1 ? 'trabaja 1' : `trabajan ${aLaVez}`} de los ${carriles} carriles.`;
}

/** El hilo que mueve a la que se sigue. Las celdas se reparten por filas, en tramos seguidos. */
export function hiloQueLaCalcula(sesion: Sesion, { vecindario }: Seguida): number | null {
  const { hilos } = VERSIONES[sesion.version];
  if (hilos === 1) return null;
  const celdas = sesion.bufer.celdasPorLado ** 2;
  let hilo = 0;
  while (vecindario.celda >= tramoDelHilo(celdas, hilo, hilos)[1]) hilo += 1;
  return hilo;
}

/** Lo que se cuenta de la memoria cuando no se sigue a ninguna. */
export function relatoDelPaso(sesion: Sesion): string {
  const comparaciones = comparacionesPorPaso(sesion.bufer, sesion.conRejilla);
  return `En el próximo paso se ${comparaciones === 1 ? 'hará' : 'harán'} ${cuenta(comparaciones, 'comparación', 'comparaciones')} entre partículas.`;
}

export function relatoDeLaMemoria(sesion: Sesion, seguida: Seguida | null): string {
  if (seguida === null) return relatoDelPaso(sesion);
  const hilo = hiloQueLaCalcula(sesion, seguida);
  return [
    relatoDeLaLectura(seguida),
    relatoDeLaStruct(sesion, seguida),
    relatoDeLosCarriles(sesion, seguida),
    hilo === null ? null : `Las fuerzas de su celda las suma el hilo ${hilo}.`,
  ]
    .filter((frase) => frase !== null)
    .join(' ');
}

// — Los bytes de un número —————————————————————————————————————————————————————————————————————

export interface ByteDeNumero {
  readonly hexadecimal: string;
  readonly direccion: number;
}

/**
 * Los cuatro bytes de un número, empezando por el que lleva el signo. Ese es el de la dirección más alta: en
 * x86-64, el byte de menos peso va primero.
 */
export function bytesDe({ particula, trozos }: Seguida, campo: CampoReal): readonly ByteDeNumero[] {
  const trozo = trozos.find((candidato) => candidato.campo === campo);
  if (trozo === undefined) return [];
  const bits = bitsDeFloat(particula[campo]);
  return [3, 2, 1, 0].map((k) => ({
    hexadecimal: ((bits >>> (8 * k)) & 0xff).toString(16).toUpperCase().padStart(2, '0'),
    direccion: trozo.direccion + k,
  }));
}

export function relatoDelRechazo(campo: CampoReal, valor: number | NoEsUnNumero): string {
  if (valor === 'NaN') {
    return `Con ese bit, ${NOMBRES_DE_CAMPO[campo]} dejaría de ser un número: es un NaN. Se queda como estaba.`;
  }
  const seria = valor === 'infinito' ? valor : corto(valor);
  const motivo =
    campo === 'x' || campo === 'y' ? 'quedaría fuera de la caja' : 'cruzaría la caja entera en un solo paso';
  return `Con ese bit, ${NOMBRES_DE_CAMPO[campo]} sería ${seria} y la partícula ${motivo}. Se queda como estaba.`;
}

// — Lo que cambia al tocarla ———————————————————————————————————————————————————————————————————

export function relatoDelContagio(sesion: Sesion, { cuantas, separacion }: Contagio): string {
  const { bufer, toque } = sesion;
  if (toque === null) return '';
  const pasos = bufer.paso - toque.paso;
  const cuando = pasos === 0 ? 'Acabas de tocar' : `Hace ${cuenta(pasos, 'paso', 'pasos')} que tocaste`;
  const alcance =
    cuantas === 0
      ? 'Todas tienen los mismos bits que si no la hubieras tocado'
      : cuantas === bufer.cuantas
        ? `Ya no queda ninguna con los bits que tendría sin ti, y la que más se ha apartado está a ${corto(separacion)} de donde estaría`
        : `${cuantas === 1 ? 'Hay una partícula' : `Hay ${cifra(cuantas)} partículas`} con algún bit distinto, y la que más se ha apartado está a ${corto(separacion)} de donde estaría`;
  return `${cuando} la ${cifra(toque.id)}. ${alcance}.`;
}

/** Con qué se puede comparar la huella de la caja. */
export function relatoDeLaHuella(sesion: Sesion): string {
  const { version, cuantas, semilla, bufer, toque } = sesion;
  if (toque !== null) return 'La has tocado, así que ningún programa da esta huella.';
  const quien = version === 'P0' ? 'Es la que escribe P0' : 'Es la que escriben todas, de P1 a P10,';
  return `${quien} con ${cuenta(cuantas, 'partícula', 'partículas')}, ${cuenta(bufer.paso, 'paso', 'pasos')} y la semilla ${semilla}.`;
}

/** Para quien no ve el dibujo: qué partícula ha elegido y dónde está. */
export function anuncioDe({ particula, sitio, vecindario }: Seguida, paso: number): string {
  const empujan = cuantasEmpujan(vecindario);
  return `Paso ${cifra(paso)}. Partícula ${cifra(particula.id)}, x ${corto(particula.x)}, y ${corto(particula.y)}, en el sitio ${cifra(sitio)}. ${empujan === 0 ? 'Nadie la empuja.' : `La ${empujan === 1 ? 'empuja una' : `empujan ${empujan}`}.`}`;
}

// — El sitio de cada texto —————————————————————————————————————————————————————————————————————

/** Tan largo como el número más largo que escribe `corto`. */
const NUMERO = corto(-8.8e-38);
const PARTICULAS = cifra(10_000);
const LECTURA = `Ocupa el sitio ${PARTICULAS}. Para saber quién la empuja hay que leer la posición de ${PARTICULAS} partículas, la suya incluida. Están en ${cifra(1024)} líneas de 64 bytes: se traen ${cifra(65_536)} bytes y se usan ${cifra(16_384)}.`;
const CAMBIO = `Tira de ella la gravedad, con ${CONSTANTES_P.GRAVEDAD} hacia abajo. En el próximo paso su velocidad pasa de (${NUMERO}; ${NUMERO}) a (${NUMERO}; ${NUMERO}), porque da contra la pared.`;
const APARTADO = `y la que más se ha apartado está a ${NUMERO} de donde estaría.`;

/**
 * Lo más largo que se llega a decir en cada sitio de la lámina. La página lo pone oculto debajo del texto, y así al
 * dar un paso o al tocar una partícula cambian las palabras y no se mueve nada.
 */
export const LO_MAS_LARGO = {
  empuje: [
    `La empujan ${cifra(1024)}, cada una hacia su lado, y entre todas queda un empuje de ${NUMERO}. También ${CAMBIO}`,
    `Nadie la empuja: la única que tiene cerca está en su mismo punto, y sin una dirección no hay empuje. ${CAMBIO}`,
  ],
  lectura: [
    `${LECTURA} Sus 64 bytes están partidos entre dos líneas, y al cambiarla de sitio hacen falta las dos.`,
    `${LECTURA} Las 88 de su celda caen en más de un bloque. Se calcula a la vez que otras 15: trabajan 16 de los 16 carriles.`,
    `${LECTURA} Se calcula a la vez que otras 15: trabajan 16 de los 16 carriles. Las fuerzas de su celda las suma el hilo 8.`,
  ],
  contagio: [
    `Hace ${cifra(8192)} pasos que tocaste la ${PARTICULAS}. Hay ${PARTICULAS} partículas con algún bit distinto, ${APARTADO}`,
    `Hace ${cifra(8192)} pasos que tocaste la ${PARTICULAS}. Ya no queda ninguna con los bits que tendría sin ti, ${APARTADO}`,
  ],
  rechazo: [
    `Con ese bit, la velocidad en x sería ${NUMERO} y la partícula cruzaría la caja entera en un solo paso. Se queda como estaba.`,
  ],
  huella: [
    `Es la que escriben todas, de P1 a P10, con ${PARTICULAS} partículas, ${cifra(8192)} pasos y la semilla ${cifra(4_294_967_295)}.`,
  ],
} as const satisfies Readonly<Record<string, readonly string[]>>;
