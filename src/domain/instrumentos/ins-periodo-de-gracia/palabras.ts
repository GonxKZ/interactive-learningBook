/** Cómo se cuenta lo que ocurre en cada instante. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { elSiguiente } from './espera.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

const LISTA = new Intl.ListFormat('es');
/** Dos lecturas de la misma persona se nombran una vez. */
export const nombrar = (quienes: readonly string[]): string => LISTA.format([...new Set(quienes)]);

export function describir(_: Accion, estado: Estado): string {
  const instante = elSiguiente(estado);
  return instante === null ? 'Seguir adelante' : `Pasar al instante ${instante}`;
}

const uno = (quienes: readonly string[]): boolean => new Set(quienes).size === 1;
const estan = (quienes: readonly string[]): string =>
  `${uno(quienes) ? 'está' : 'están'} ${nombrar(quienes)}`;

function alEntrar({ quienes, instante, nuevos }: Hecho & { readonly tipo: 'entran' }): string {
  const entran = `${nombrar(quienes)} ${uno(quienes) ? 'entra' : 'entran'} en el ${instante}`;
  if (nuevos) return `${entran} y ${uno(quienes) ? 'encuentra' : 'encuentran'} los precios nuevos.`;
  return `${entran} y ${uno(quienes) ? 'coge' : 'cogen'} los precios que hay.`;
}

function alSalir({ quienes, instante, faltan }: Hecho & { readonly tipo: 'salen' }): string {
  const salen = `${nombrar(quienes)} ${uno(quienes) ? 'sale' : 'salen'} en el ${instante}.`;
  return faltan === null || faltan.length === 0 ? salen : `${salen} Todavía ${estan(faltan)}.`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'entran':
      return alEntrar(hecho);
    case 'retira':
      return `En el ${hecho.instante} se ponen los precios nuevos y se retiran los viejos. Dentro ${
        hecho.dentro.length === 0
          ? 'no hay nadie'
          : `${estan(hecho.dentro)}, que ${uno(hecho.dentro) ? 'podría' : 'podrían'} tenerlos`
      }.`;
    case 'salen':
      return alSalir(hecho);
    case 'libera':
      return hecho.manera === 'los-que-estaban'
        ? `Ya no queda nadie de los que estaban, y los viejos se liberan en el ${hecho.instante}.`
        : `Dentro no queda nadie, y los viejos se liberan en el ${hecho.instante}.`;
    case 'acabado':
      return 'El dibujo no llega más lejos.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
