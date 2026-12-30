/** Cómo se cuenta cada tramo que se ejecuta. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { mideTramo } from './funcion.ts';
import type { Cuando, Sitio } from './funcion.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';
import type { Pedido, Perfil } from './perfil.ts';
import { COSAS } from './perfil.ts';
import type { Cosa, Veces } from './perfil.ts';

export const describir = (_: Accion, { tramos, sitio }: Estado): string =>
  sitio === null
    ? 'Seguir ejecutando'
    : tramos.length === 0
      ? 'Ejecutar desde el principio hasta que toque saltar'
      : 'Ejecutar desde ahí hasta que toque saltar';

export const cuantas = (numero: number, una: string, varias: string): string =>
  `${numero} ${numero === 1 ? una : varias}`;

/** Lo que se ha visto del pedido justo antes de saltar. */
const PORQUE: Readonly<Record<Exclude<Cuando, 'siempre'>, string>> = {
  falta: 'No quedan bastantes unidades',
  'no-falta': 'Quedan bastantes unidades',
  vale: 'El pedido trae un vale',
  'no-vale': 'El pedido no trae vale',
  fuera: 'El pedido va fuera',
  'no-fuera': 'El pedido no va fuera',
};

/** Adónde lleva un salto, desde donde está. */
export function lejos(desde: Sitio, hasta: Sitio): string {
  if (desde.parte !== hasta.parte) {
    return hasta.parte === 'aparte' ? 'a la parte que está aparte' : 'de vuelta a la parte principal';
  }
  const bytes = hasta.byte - desde.byte;
  return `${cuantas(Math.abs(bytes), 'byte', 'bytes')} hacia ${bytes > 0 ? 'delante' : 'atrás'}`;
}

/** Una instrucción de salto y nada más. Es lo que deja GCC cuando el sitio al que hay que ir está muy lejos. */
const SOLO_UN_SALTO = 5;

function contar(hecho: Hecho): string {
  if (hecho.tipo === 'acabada') return 'La función ya ha acabado.';
  const { tramo, fin } = hecho;
  const { detras, cuando, adonde } = tramo.salto;
  const mide = mideTramo(tramo);
  const seguidos = mide === 1 ? 'Se ejecuta 1 byte' : `Se ejecutan ${mide} bytes seguidos`;
  if (adonde === null || fin !== null) {
    const { saltos, lineas } = fin ?? { saltos: 0, lineas: 0 };
    const dados = saltos === 0 ? 'No ha dado ningún salto' : `Ha dado ${cuantas(saltos, 'salto', 'saltos')}`;
    return `${seguidos}, y ya está lo que hay que cobrar. ${dados} y ha tocado ${cuantas(lineas, 'línea', 'líneas')} de la caché.`;
  }
  const alli = lejos(detras, adonde);
  if (cuando !== 'siempre') return `${seguidos}. ${PORQUE[cuando]}, y hay que saltar ${alli}.`;
  return mide <= SOLO_UN_SALTO
    ? `Ahí solo hay otro salto, que lleva ${alli}.`
    : `${seguidos}. Acabado eso, hay que saltar ${alli}.`;
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });

export const COMO_SE_LLAMA: Readonly<Record<Cosa, string>> = {
  falta: 'faltan unidades',
  vale: 'trae vale',
  fuera: 'va fuera',
};

export const VECES_ESCRITAS: Readonly<Record<Veces, string>> = {
  0: 'nunca',
  1: '1 de cada 100',
  99: '99 de cada 100',
};

const LISTA = new Intl.ListFormat('es');

/** El pedido, en pocas palabras: «corriente» o lo que le pasa. */
export function escribirPedido(pedido: Pedido): string {
  const suyas = COSAS.filter((cosa) => pedido[cosa]).map((cosa) => COMO_SE_LLAMA[cosa]);
  return suyas.length === 0 ? 'corriente' : LISTA.format(suyas);
}

/** El perfil, en pocas palabras. */
export const escribirPerfil = (perfil: Perfil | null): string =>
  perfil === null
    ? 'ninguno'
    : COSAS.map((cosa) => `${COMO_SE_LLAMA[cosa]}, ${VECES_ESCRITAS[perfil[cosa]]}`).join('; ');
