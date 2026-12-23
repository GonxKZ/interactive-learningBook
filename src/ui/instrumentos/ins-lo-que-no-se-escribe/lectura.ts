/** El texto de un programa por renglones, con lo que se está ejecutando marcado y lo que calla escrito debajo. */
import type { Tramo } from '#dominio/evidencia/evidencia.ts';
import { OPERACIONES } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import type {
  Callada,
  Operacion,
  Programa,
} from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import { calladasDe, tramosDe } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/texto.ts';

export interface Trozo {
  readonly texto: string;
  readonly ahora: boolean;
}

/** Algo que ocurre en ese renglón sin que lo diga. */
export interface Apostilla {
  readonly id: string;
  /** Cómo se escribiría, si el lenguaje deja; si no, qué es. */
  readonly dice: string;
  readonly esCodigo: boolean;
  readonly ahora: boolean;
}

export interface Renglon {
  readonly numero: number;
  readonly trozos: readonly Trozo[];
  /** Las operaciones que empiezan en él. Cada una sale en un solo renglón. */
  readonly operaciones: readonly Operacion[];
  readonly calladas: readonly Apostilla[];
}

function enTrozos(texto: string, linea: number, tramos: readonly Tramo[]): readonly Trozo[] {
  const suyos = tramos
    .filter((tramo) => tramo.linea <= linea && linea <= tramo.lineaFinal)
    .map((tramo) => ({
      desde: tramo.linea === linea ? tramo.columna - 1 : 0,
      hasta: tramo.lineaFinal === linea ? tramo.columnaFinal - 1 : texto.length,
    }))
    .toSorted((uno, otro) => uno.desde - otro.desde);
  const trozos: Trozo[] = [];
  let leido = 0;
  for (const { desde, hasta } of suyos) {
    if (desde > leido) trozos.push({ texto: texto.slice(leido, desde), ahora: false });
    if (hasta > desde) trozos.push({ texto: texto.slice(desde, hasta), ahora: true });
    leido = hasta;
  }
  if (leido < texto.length) trozos.push({ texto: texto.slice(leido), ahora: false });
  return trozos;
}

/** `this->x = …`, si lo que calla se puede escribir en una línea. */
function apostillaDe({ id, nombre, operacion, escrita }: Callada, ahora: Operacion | null): Apostilla {
  const [unico, ...mas] = escrita;
  const suelta = unico?.por.trim().split('\n').at(0);
  const esCodigo = suelta !== undefined && mas.length === 0;
  return {
    id: `${operacion}/${id}`,
    dice: esCodigo ? suelta : nombre,
    esCodigo,
    ahora: operacion === ahora,
  };
}

/** En qué renglón empieza cada operación: la primera de las veces que sale. */
export const renglonDe = (programa: Programa, operacion: Operacion): number =>
  tramosDe(programa, operacion)[0]?.linea ?? 1;

export function leer(programa: Programa, ahora: Operacion | null, conCalladas: boolean): readonly Renglon[] {
  const tramos = ahora === null ? [] : tramosDe(programa, ahora);
  return programa.texto
    .trimEnd()
    .split('\n')
    .map((texto, i) => {
      const numero = i + 1;
      const operaciones = OPERACIONES.filter((una) => renglonDe(programa, una) === numero);
      return {
        numero,
        trozos: enTrozos(texto, numero, tramos),
        operaciones,
        calladas: conCalladas
          ? operaciones.flatMap((una) =>
              calladasDe(programa, una).map((callada) => apostillaDe(callada, ahora)),
            )
          : [],
      };
    });
}
