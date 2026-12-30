/** Los cuatro resultados, con cada cifra en la columna que le toca. */
import {
  OPERACIONES,
  cifrasDe,
  guardadoDe,
  lugaresIguales,
  operacionQueToca,
  operar,
} from '#dominio/instrumentos/ins-cancelacion/lectura.ts';
import type { Estado, Operacion } from '#dominio/instrumentos/ins-cancelacion/lectura.ts';
import { examinar } from '#dominio/instrumentos/ins-cancelacion/piezas.ts';

export interface CeldaDeCifra {
  readonly lugar: number;
  readonly digito: string;
  /** La pieza que se toca, si la cifra la ha guardado la máquina. */
  readonly pieza: string | null;
  /** El otro producto lleva la misma y la resta se la lleva. */
  readonly seAnula: boolean;
  /** Un cero que solo sirve para colocar las demás o para completar el formato. */
  readonly deRelleno: boolean;
}

export interface Renglon {
  readonly cual: Operacion;
  readonly hecha: boolean;
  readonly negativo: boolean;
  /** Tiene decimales, y detrás de las unidades va la coma. */
  readonly conComa: boolean;
  readonly celdas: readonly CeldaDeCifra[];
}

/** La cuenta acabada. Las columnas salen de ella para que ninguna cifra cambie de sitio a mitad. */
export function hastaElFinal(estado: Estado): Estado {
  const toca = operacionQueToca(estado);
  return toca === undefined ? estado : hastaElFinal(operar(estado, toca));
}

const lugaresDe = (estado: Estado, cual: Operacion): readonly number[] => {
  const guardado = guardadoDe(estado, cual);
  return guardado === null ? [] : cifrasDe(guardado, estado.cifras).map(({ lugar }) => lugar);
};

/** De la cifra que más vale a la que menos, contando siempre las unidades. */
export function columnasDe(estado: Estado): readonly number[] {
  const final = hastaElFinal(estado);
  const todos = [0, ...OPERACIONES.flatMap((cual) => lugaresDe(final, cual))];
  const [primera, ultima] = [Math.max(...todos), Math.min(...todos)];
  return Array.from({ length: primera - ultima + 1 }, (_, cual) => primera - cual);
}

export function renglonesDe(estado: Estado): readonly Renglon[] {
  const columnas = columnasDe(estado);
  const iguales = lugaresIguales(estado);
  const restados = [...lugaresDe(estado, 'cuadrado'), ...lugaresDe(estado, 'producto')];
  return OPERACIONES.map((cual): Renglon => {
    const guardado = guardadoDe(estado, cual);
    const suyas = guardado === null ? [] : cifrasDe(guardado, estado.cifras);
    const piezas = examinar(estado, cual)?.partes ?? [];
    const primera = suyas[0]?.lugar ?? 0;
    const celdas = columnas.map((lugar): CeldaDeCifra => {
      const puesto = suyas.findIndex((cifra) => cifra.lugar === lugar);
      const cifra = suyas[puesto];
      if (cifra === undefined) {
        // En 0,0292 hay que escribir el cero de las unidades y el de las décimas.
        const cero = guardado !== null && lugar <= 0 && lugar > primera;
        return { lugar, digito: cero ? '0' : '', pieza: null, seAnula: false, deRelleno: true };
      }
      return {
        lugar,
        digito: cifra.digito,
        pieza: piezas[puesto] ?? null,
        seAnula: (cual === 'cuadrado' || cual === 'producto') && iguales.includes(lugar),
        deRelleno: cual === 'resta' && lugar < Math.min(...restados),
      };
    });
    return {
      cual,
      hecha: guardado !== null,
      negativo: guardado !== null && guardado.n < 0n,
      conComa: celdas.some(({ lugar, digito }) => lugar < 0 && digito !== ''),
      celdas,
    };
  });
}
