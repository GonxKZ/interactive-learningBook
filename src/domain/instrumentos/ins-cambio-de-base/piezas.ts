/** Las piezas del instrumento: el patrón con sus bits, sus dos lecturas, sus cifras hexadecimales y la cuenta. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { narrarPaso, pesoDe, seSabeElBit, seSabeElNumero, seSabeLaCifra } from './cuenta.ts';
import type { EstadoDeBase, Fila } from './estado.ts';
import { bitDe, cifraHexadecimal, enBinario, enDecimal, leer } from './representacion.ts';

export const PIEZAS_PRINCIPALES = ['patron', 'lecturas', 'hexadecimal', 'cuenta'] as const;

const lugares = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);
const alReves = (cuantos: number): readonly number[] => lugares(cuantos).toReversed();

/** Lo que va en el sitio de una cifra que aún no ha salido. */
const POR_SALIR = '·';
const SIN_CALCULAR = 'Aún no se sabe';

function losBits(estado: EstadoDeBase): string {
  return alReves(estado.anchura)
    .map((lugar) => {
      const cifra = seSabeElBit(estado, lugar) ? String(bitDe(estado.patron, lugar)) : POR_SALIR;
      return lugar % 4 === 0 && lugar > 0 ? `${cifra} ` : cifra;
    })
    .join('');
}

const cifraDe = ({ patron }: EstadoDeBase, lugar: number): number => Math.floor(patron / 16 ** lugar) % 16;

function elPatron(estado: EstadoDeBase): PiezaViva {
  const { anchura } = estado;
  return {
    id: 'patron',
    padre: null,
    nombre: 'El patrón',
    valor: losBits(estado),
    explicacion: `Son ${anchura} bits. No dicen por sí solos si el número lleva signo.`,
    termino: 'bit',
    partes: alReves(anchura).map((lugar) => `patron/bit-${lugar}`),
    relaciones: [
      { tipo: 'alimenta', hacia: 'lecturas', explicacion: 'De estos bits salen los dos números.' },
      { tipo: 'alimenta', hacia: 'hexadecimal', explicacion: 'Cada cuatro bits son una cifra.' },
    ],
  };
}

function unBit(estado: EstadoDeBase, lugar: number): PiezaViva | null {
  if (lugar >= estado.anchura) return null;
  const bit = bitDe(estado.patron, lugar);
  const peso = pesoDe(estado, lugar);
  const enNegativo = peso < 0 ? ', en negativo porque es el primero de un número con signo' : '';
  const cifra = String(Math.floor(lugar / 4));
  const seSabe = seSabeElBit(estado, lugar);
  const comoEsta = seSabe
    ? `Está a ${bit === 1 ? '1, así que cuenta' : '0, así que no suma nada'}.`
    : 'Todavía no ha salido.';
  return {
    id: `patron/bit-${lugar}`,
    padre: 'patron',
    nombre: `Bit ${lugar}`,
    valor: seSabe ? String(bit) : POR_SALIR,
    explicacion: `Está en el lugar ${lugar} y pesa ${enDecimal(peso)}${enNegativo}. ${comoEsta}`,
    cifras: [{ nombre: 'peso', valor: enDecimal(peso), categoria: 'norma' }],
    termino: 'bit',
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: `hexadecimal/cifra-${cifra}`,
        explicacion: 'Es uno de los cuatro bits de esa cifra.',
      },
    ],
  };
}

function lasLecturas(estado: EstadoDeBase): PiezaViva {
  const { patron, anchura, conSigno } = estado;
  return {
    id: 'lecturas',
    padre: null,
    nombre: 'El número',
    valor: seSabeElNumero(estado) ? enDecimal(leer(patron, anchura, conSigno)) : SIN_CALCULAR,
    explicacion: `Los mismos bits, leídos ${conSigno ? 'con' : 'sin'} signo.`,
    partes: ['lecturas/sin-signo', 'lecturas/con-signo'],
    relaciones: [],
  };
}

function unaLectura(estado: EstadoDeBase, conSigno: boolean): PiezaViva {
  const { patron, anchura } = estado;
  return {
    id: conSigno ? 'lecturas/con-signo' : 'lecturas/sin-signo',
    padre: 'lecturas',
    nombre: conSigno ? 'Con signo' : 'Sin signo',
    valor: seSabeElNumero(estado) ? enDecimal(leer(patron, anchura, conSigno)) : SIN_CALCULAR,
    explicacion: conSigno
      ? 'En complemento a dos: el bit de la izquierda pesa en negativo.'
      : 'Todos los bits pesan en positivo.',
    termino: conSigno ? 'complemento-a-dos' : 'entero-sin-signo',
    partes: [],
    relaciones: [],
  };
}

function elHexadecimal(estado: EstadoDeBase): PiezaViva {
  const cifras = alReves(estado.anchura / 4);
  const escritas = cifras.map((lugar) =>
    seSabeLaCifra(estado, lugar) ? cifraHexadecimal(cifraDe(estado, lugar)) : POR_SALIR,
  );
  return {
    id: 'hexadecimal',
    padre: null,
    nombre: 'En hexadecimal',
    valor: `0x${escritas.join('')}`,
    explicacion: 'Una cifra por cada cuatro bits, detrás del prefijo que usa C.',
    termino: 'hexadecimal',
    partes: cifras.map((lugar) => `hexadecimal/cifra-${lugar}`),
    relaciones: [],
  };
}

function unaCifra(estado: EstadoDeBase, lugar: number): PiezaViva | null {
  if (lugar >= estado.anchura / 4) return null;
  const valor = cifraDe(estado, lugar);
  const seSabe = seSabeLaCifra(estado, lugar);
  return {
    id: `hexadecimal/cifra-${lugar}`,
    padre: 'hexadecimal',
    nombre: `Cifra hexadecimal ${lugar}`,
    valor: seSabe ? cifraHexadecimal(valor) : POR_SALIR,
    explicacion: seSabe
      ? `Son los bits ${enBinario(valor, 4)}, que valen ${valor}.`
      : `Saldrá de los bits ${4 * lugar + 3} a ${4 * lugar}.`,
    termino: 'hexadecimal',
    partes: [],
    relaciones: [],
  };
}

function porDondeVa({ metodo, anchura, filas }: EstadoDeBase): string {
  const ultima = filas.at(-1);
  if (ultima === undefined) return 'Sin empezar';
  if (metodo === 'grupos') return `${filas.length} de ${anchura / 4} cifras`;
  return `${metodo === 'restos' ? 'Quedan' : 'La suma va por'} ${enDecimal(ultima.queda)}`;
}

function laCuenta(estado: EstadoDeBase): PiezaViva {
  return {
    id: 'cuenta',
    padre: null,
    nombre: 'La cuenta',
    valor: porDondeVa(estado),
    explicacion: 'Los pasos dados hasta ahora, uno por fila.',
    partes: estado.filas.map((_, i) => `cuenta/paso-${i}`),
    relaciones: [],
  };
}

function comoSeEscribe({ metodo }: EstadoDeBase, { entra, cifra, queda }: Fila): string {
  if (metodo === 'restos') return `${enDecimal(entra)} = 2 · ${enDecimal(queda)} + ${cifra}`;
  if (metodo === 'grupos') return `${enBinario(cifra, 4)} → ${cifraHexadecimal(cifra)}`;
  const suma = queda - entra;
  return `${enDecimal(entra)} ${suma < 0 ? '−' : '+'} ${enDecimal(Math.abs(suma))} = ${enDecimal(queda)}`;
}

function adondeVa({ metodo, conSigno }: EstadoDeBase, lugar: number): string {
  if (metodo === 'restos') return `patron/bit-${lugar}`;
  if (metodo === 'grupos') return `hexadecimal/cifra-${lugar}`;
  return conSigno ? 'lecturas/con-signo' : 'lecturas/sin-signo';
}

function unPaso(estado: EstadoDeBase, indice: number): PiezaViva | null {
  const fila = estado.filas[indice];
  if (fila === undefined) return null;
  return {
    id: `cuenta/paso-${indice}`,
    padre: 'cuenta',
    nombre: `Paso ${indice + 1}`,
    valor: comoSeEscribe(estado, fila),
    explicacion: narrarPaso({
      tipo: 'paso',
      metodo: estado.metodo,
      fila,
      peso: pesoDe(estado, fila.lugar),
    }),
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: adondeVa(estado, fila.lugar),
        explicacion: 'Ahí va lo que sale de este paso.',
      },
    ],
  };
}

const NUMERADA = /^(?<grupo>patron\/bit|hexadecimal\/cifra|cuenta\/paso)-(?<lugar>0|[1-9]\d*)$/u;

export function examinar(estado: EstadoDeBase, id: string): PiezaViva | null {
  if (id === 'patron') return elPatron(estado);
  if (id === 'lecturas') return lasLecturas(estado);
  if (id === 'lecturas/sin-signo') return unaLectura(estado, false);
  if (id === 'lecturas/con-signo') return unaLectura(estado, true);
  if (id === 'hexadecimal') return elHexadecimal(estado);
  if (id === 'cuenta') return laCuenta(estado);
  const { grupo, lugar } = NUMERADA.exec(id)?.groups ?? {};
  const numero = Number(lugar);
  if (grupo === 'patron/bit') return unBit(estado, numero);
  if (grupo === 'hexadecimal/cifra') return unaCifra(estado, numero);
  return grupo === 'cuenta/paso' ? unPaso(estado, numero) : null;
}
