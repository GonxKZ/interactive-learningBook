/** Dónde va cada cosa en el dibujo del monitor y de las páginas. Aquí no se mide nada de la pantalla. */
import { haz } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/motor.ts';
import type { Estado, Leida, Suceso } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/motor.ts';
import {
  ALTO,
  FIGURA,
  TURNOS_POR_IMAGEN,
  esDeLaFigura,
  usaPaginas,
} from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/pantalla.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Lo ancha que es la cometa en cada raya que separa dos líneas, en partes de su rectángulo. */
const SILUETA = [0, 0.6, 1, 0.72, 0.48, 0.24, 0] as const;

/** El trozo de cometa que cae en una línea de la figura: lo que mide arriba y abajo. */
export function trozoDe(linea: number): { readonly arriba: number; readonly abajo: number } {
  const lugar = linea - FIGURA.primera;
  return { arriba: SILUETA[lugar] ?? 0, abajo: SILUETA[lugar + 1] ?? 0 };
}

export interface Renglon {
  readonly linea: number;
  /** La columna en la que empieza la figura, o `null` si en esta línea no hay. */
  readonly figura: number | null;
  /** Lo que se ve es de la imagen anterior, porque la lectura no ha llegado. */
  readonly vieja: boolean;
  /** La figura no está en la misma columna que en la línea de encima. */
  readonly corte: boolean;
}

function renglones(columnas: readonly Leida[], viejas: readonly Leida[]): readonly Renglon[] {
  const vistas = columnas.map((columna, linea) => columna ?? viejas[linea] ?? null);
  return columnas.map((columna, linea) => {
    const figura = esDeLaFigura(linea) ? (vistas[linea] ?? null) : null;
    const arriba = linea > FIGURA.primera && esDeLaFigura(linea) ? (columnas[linea - 1] ?? null) : null;
    return {
      linea,
      figura,
      vieja: columna === null,
      corte: columna !== null && arriba !== null && arriba !== columna,
    };
  });
}

/** Lo que hay en el cristal: lo que se lleva leído y, debajo, lo que queda de la imagen anterior. */
export const enElMonitor = ({ leyendo, ultima }: Estado): readonly Renglon[] =>
  renglones(leyendo, ultima?.lineas ?? []);

export const enLaPagina = ({ paginas }: Estado, pagina: 0 | 1): readonly Renglon[] =>
  renglones(paginas[pagina], []);

/** La fila en la que va la marca de la lectura. Mientras vuelve arriba, sube a saltos iguales. */
export function filaDelHaz(estado: Estado): { readonly fila: number; readonly vuelve: boolean } {
  const linea = haz(estado);
  if (linea !== null) return { fila: linea, vuelve: false };
  const vuelta = TURNOS_POR_IMAGEN - ALTO;
  const quedan = TURNOS_POR_IMAGEN - (estado.turno % TURNOS_POR_IMAGEN);
  return { fila: Math.round(((ALTO - 1) * (quedan - 1)) / vuelta), vuelve: true };
}

type Turno = Extract<Suceso, { readonly tipo: 'turno' }>;

export const turnoDe = (sucesos: readonly Suceso[]): Turno | undefined =>
  sucesos.find((suceso) => suceso.tipo === 'turno');

/** Las líneas que se acaban de escribir, para señalarlas en su página. */
export function recienEscritas(
  sucesos: readonly Suceso[],
  anterior: Estado | null,
): { readonly pagina: 0 | 1; readonly primera: number; readonly ultima: number } | null {
  const turno = turnoDe(sucesos);
  if (anterior === null || turno?.labor.que !== 'escribe') return null;
  const { primera, ultima } = turno.labor;
  return { pagina: usaPaginas(anterior.manera) && anterior.seVe === 0 ? 1 : 0, primera, ultima };
}

/** Lo que escribe el programa sale de él, o de la RAM, y lo que lee el monitor, de la página que se ve. */
export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  const turno = turnoDe(sucesos);
  if (turno === undefined) return [];
  const escritas = recienEscritas(sucesos, anterior);
  const { labor, lee, acaba } = turno;
  // Si acaba y cambia de página en el acto, la línea ya se lee de la otra.
  const seVe = acaba === 'cambia' ? (anterior.seVe === 0 ? 1 : 0) : anterior.seVe;
  return [
    ...(escritas === null || labor.que !== 'escribe'
      ? []
      : [
          {
            desde: anterior.manera === 'sucios' ? 'ram' : 'programa',
            hacia: `pagina-${escritas.pagina}/linea-${escritas.primera}`,
            que: `${labor.bytes} bytes`,
            tramo: [0, 0.5] as const,
          },
        ]),
    ...(lee === null
      ? []
      : [
          {
            desde: `pagina-${seVe}/linea-${lee}`,
            hacia: `pantalla/linea-${lee}`,
            que: `línea ${lee}`,
            tramo: [0.5, 1] as const,
          },
        ]),
  ];
}
