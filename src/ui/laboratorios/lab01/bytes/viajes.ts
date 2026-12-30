/** Qué bytes se mueven en cada paso, y de dónde a dónde. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDeBytes, SucesoDeBytes } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { byteDe } from '#dominio/laboratorios/lab01/bytes/programa.ts';
import { bytesDe, valorEscrito } from '#dominio/laboratorios/lab01/bytes/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

interface PasoDado {
  readonly sucesos: readonly SucesoDeBytes[];
  readonly anterior: EstadoDeBytes;
  readonly estado: EstadoDeBytes;
}

export const enHex = (byte: number): string => byte.toString(16).padStart(2, '0');

export function viajes({ sucesos, anterior }: PasoDado): readonly Viaje[] {
  const linea: IdPieza = `programa/linea-${String(anterior.linea + 1)}`;
  const casilla = (direccion: number): IdPieza => `memoria/byte-${String(direccion - anterior.direccion)}`;
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'declarada': {
        const { nombre, tipo, patron } = suceso.variable;
        return [
          { desde: linea, hacia: `var-${nombre}`, que: valorEscrito(tipo, patron).replaceAll('`', '') },
        ];
      }
      case 'byte-guardado': {
        const { linea: suya, peso, direccion, valor } = suceso;
        return [
          { desde: `var-${suya.nombre}/byte-${String(peso)}`, hacia: casilla(direccion), que: enHex(valor) },
        ];
      }
      case 'byte-copiado':
        return [{ desde: linea, hacia: casilla(suceso.direccion), que: enHex(suceso.valor) }];
      case 'byte-leido': {
        const { linea: suya, peso, direccion, valor } = suceso;
        return [
          { desde: casilla(direccion), hacia: `var-${suya.nombre}/byte-${String(peso)}`, que: enHex(valor) },
        ];
      }
      case 'a-red': {
        const { nombre, tipo, patron } = suceso.antes;
        // En una big-endian ya están en su orden y no se mueve ninguno.
        if (suceso.orden === 'big') return [];
        const cuantos = bytesDe(tipo);
        return Array.from({ length: cuantos }, (_, peso) => ({
          desde: `var-${nombre}/byte-${String(peso)}`,
          hacia: `var-${nombre}/byte-${String(cuantos - 1 - peso)}`,
          que: enHex(byteDe(patron, peso)),
        }));
      }
      case 'desde-el-principio':
      case 'linea-cambiada':
      case 'orden-elegido':
      case 'bit-cambiado':
      case 'mirando':
      case 'leida':
      case 'norma':
      case 'no-procede':
        return [];
    }
  });
}
