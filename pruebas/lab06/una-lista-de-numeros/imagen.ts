/**
 * La memoria de una lista escrita en líneas que se pueden comparar: las mismas que escriben los programas.
 *
 * Las direcciones cambian en cada ejecución, así que una referencia se escribe con la distancia desde el
 * primer elemento del arreglo hasta el número al que lleva. Las cajas que Java ya tenía hechas se miden
 * desde la del −128, la primera de todas.
 */
import { createHash } from 'node:crypto';
import { escribirOctetos } from '#dominio/laboratorios/lab06/comun/bytes.ts';
import {
  bytesPedidos,
  octetosDeElemento,
  octetosDeSuelto,
  yaEstabaHecha,
} from '#dominio/laboratorios/lab06/una-lista-de-numeros/memoria.ts';
import { motor } from '#dominio/laboratorios/lab06/una-lista-de-numeros/motor.ts';
import { compararCon } from '#dominio/laboratorios/lab06/una-lista-de-numeros/piezas.ts';
import type { Caso } from './casos.ts';

const BYTES_DE_CAJA = 16;

export function imagenDe({ configuracion }: Caso): readonly string[] {
  const estado = motor.iniciar(configuracion);
  const { numeros } = estado.configuracion;
  const [franja] = estado.franjas;
  if (franja === undefined) throw new Error('No hay ninguna lista');
  const { lista, memoria } = franja;
  const lineas = numeros.flatMap((numero, puesto) => {
    const sitio = memoria.sitios[puesto] ?? null;
    if (sitio === null || numero === null) {
      return [`${puesto} ${escribirOctetos(octetosDeElemento(lista, numero, sitio))}`];
    }
    const hecha = lista.lenguaje === 'java' && yaEstabaHecha(numero);
    const lleva = hecha
      ? `hecha+${BYTES_DE_CAJA * (numero + 128)}`
      : `suelto+${sitio - memoria.arreglo.direccion}`;
    // De la cabecera de una caja se compara qué clase dice que es, no el número que tiene esa clase.
    const octetos = octetosDeSuelto(lista, numero).slice(lista.lenguaje === 'java' ? 12 : 0);
    return [`${puesto} ${lleva} ${escribirOctetos(octetos)}`];
  });
  const iguales = numeros
    .slice(1)
    .map((_, puesto) => (compararCon(estado, franja, [puesto, puesto + 1]).iguales ? '1' : '0'));
  return [`pedidos ${bytesPedidos(memoria)}`, ...lineas, `iguales ${iguales.join('') || '-'}`];
}

export const huellaDe = (lineas: readonly string[]): string =>
  createHash('sha256').update(lineas.join('\n')).digest('hex').slice(0, 12);

/** Pone «··» en los bytes que para el modelo no significan nada, que en la memoria valen cualquier cosa. */
export function sinLoQueNoSignifica(
  medidas: readonly string[],
  modelo: readonly string[],
): readonly string[] {
  return medidas.map((medida, cual) => {
    const esperados = (modelo[cual] ?? '').split(' ');
    return medida
      .split(' ')
      .map((parte, posicion) => (esperados[posicion] === '··' ? '··' : parte))
      .join(' ');
  });
}
