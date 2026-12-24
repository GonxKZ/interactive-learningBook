/** Qué se ve en cada casilla de la cuadrícula. Todo sale del estado: aquí solo se junta. */
import {
  caminoDeFila,
  esLaDelDato,
  fisicaDe,
  lineaDelAnfitrion,
  loQueToca,
  marcoDe,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import type { Celda, Estado } from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import {
  idDeFila,
  idDelHipervisor,
  idDelInvitado,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/narracion.ts';

export interface Casilla {
  readonly id: string;
  readonly como: Celda;
  readonly delInvitado: boolean;
  /** La línea que se ha leído en esa tabla, si ya se ha leído. */
  readonly linea: number | null;
  /** Es la última lectura que se ha hecho. */
  readonly ahora: boolean;
  /** Es la siguiente. */
  readonly toca: boolean;
}

export interface Fila {
  readonly id: string;
  readonly nombre: string;
  /** La página «física» que busca, si ya se sabe. */
  readonly fisica: number | null;
  /** El marco en el que está, si ya se sabe. Sin hipervisor no hay dos números. */
  readonly marco: number | null;
  /** El procesador ya sabía llegar más abajo. */
  readonly sobra: boolean;
  readonly esElDato: boolean;
  readonly casillas: readonly Casilla[];
}

/** La fila y la columna de la última lectura de esta página. */
function laUltima({ celdas }: Estado): string | null {
  const leidas = celdas.flatMap((columnas, fila) =>
    columnas.flatMap((celda, columna) => (celda === 'leida' ? [`${fila}/${columna}`] : [])),
  );
  return leidas.at(-1) ?? null;
}

export function filasDibujadas(estado: Estado): readonly Fila[] {
  const { celdas, anfitrion } = estado;
  const ultima = laUltima(estado);
  const siguiente = loQueToca(estado);
  return celdas.map((columnas, fila) => {
    const esElDato = esLaDelDato(estado, fila);
    const fisica = fisicaDe(estado, caminoDeFila(estado, fila));
    const sobra = !esElDato && columnas.every((celda) => celda === 'ahorrada');
    const seSabe = !sobra && (fila === 0 || celdas[fila - 1]?.at(-1) !== 'pendiente');
    const traducida = columnas.slice(0, anfitrion).every((celda) => celda !== 'pendiente');
    const lineaDelInvitado = caminoDeFila(estado, fila + 1).at(-1) ?? 0;
    return {
      id: idDeFila(fila),
      nombre: esElDato ? 'dato' : `tabla ${fila + 1}`,
      fisica: seSabe ? fisica : null,
      marco: seSabe && traducida && anfitrion > 0 ? marcoDe(fisica) : null,
      sobra,
      esElDato,
      casillas: columnas.map((como, columna): Casilla => {
        const delInvitado = columna === anfitrion;
        const linea = delInvitado ? lineaDelInvitado : lineaDelAnfitrion(fisica, columna, anfitrion);
        return {
          id: delInvitado ? idDelInvitado(fila) : idDelHipervisor(fila, columna),
          como,
          delInvitado,
          linea: como === 'leida' ? linea : null,
          ahora: `${fila}/${columna}` === ultima,
          toca: siguiente?.fila === fila && siguiente.columna === columna,
        };
      }),
    };
  });
}

/** Cuántas líneas de la dirección se han tomado ya en esta página, contando las que no hizo falta leer. */
export const lineasTomadas = ({ celdas, anfitrion }: Estado): number =>
  celdas.filter((columnas) => columnas.length > anfitrion && columnas[anfitrion] !== 'pendiente').length;
