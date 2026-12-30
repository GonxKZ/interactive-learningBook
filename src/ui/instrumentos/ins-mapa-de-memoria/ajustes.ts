/** Lo que se cambia en la escena de las dos historias: qué bit se enciende y qué había antes en la palabra. */
import { aliasDelBit, bitDelAlias } from '#dominio/cortex-m/mapa.ts';
import type { Configuracion, Pedido } from '#dominio/instrumentos/ins-mapa-de-memoria/estado.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

/** El bit que enciende un acceso: el del alias, o el único que lleva puesto el número que se escribe. */
function bitDe({ direccion, valor }: Pedido): number {
  const suyo = bitDelAlias(direccion);
  return suyo === null ? Math.log2(valor) : (suyo.direccion % 4) * 8 + suyo.bit;
}

export const queBit = ({ accesos: [primero] }: Configuracion): number =>
  primero === undefined ? 0 : bitDe(primero);

/** Cada historia sigue escribiendo como escribía, una en el alias del bit y la otra en la palabra. */
export function conOtroBit(configuracion: Configuracion, bit: number): Configuracion {
  const palabra = configuracion.palabras[0]?.direccion ?? 0;
  return {
    ...configuracion,
    accesos: configuracion.accesos.map((acceso) =>
      bitDelAlias(acceso.direccion) === null
        ? { ...acceso, valor: 2 ** bit }
        : { ...acceso, direccion: aliasDelBit(palabra, bit) ?? acceso.direccion },
    ),
  };
}

export const conLaPalabraEn = (configuracion: Configuracion, valor: number): Configuracion => ({
  ...configuracion,
  palabras: configuracion.palabras.map((palabra) => ({ ...palabra, valor })),
});

const AL_EMPEZAR = [
  { valor: '1', rotulo: 'solo el bit 0 encendido' },
  { valor: '4294967295', rotulo: 'todos los bits encendidos' },
  { valor: '0', rotulo: 'todos apagados' },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'bit',
    rotulo: 'El bit que se enciende',
    ayuda: 'Cada bit tiene su alias, cuatro bytes más allá del anterior.',
    minimo: 0,
    maximo: 31,
    leer: queBit,
    poner: conOtroBit,
  },
  {
    clase: 'elegir',
    id: 'al-empezar',
    rotulo: 'La palabra, al empezar',
    opciones: AL_EMPEZAR,
    leer: ({ palabras }) => String(palabras[0]?.valor ?? 0),
    poner: (configuracion, valor) => conLaPalabraEn(configuracion, Number(valor)),
  },
];
