/** Lo que se puede señalar: cada casilla, la cuenta de lo que se ha calculado y la solución. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import type { Casilla } from './problemas.ts';
import { caminoDe, solucionDe } from './problemas.ts';
import { casillas as tantas, conMayuscula } from './texto.ts';

export const idDe = ({ fila, columna }: Pick<Casilla, 'fila' | 'columna'>): string =>
  `tabla/f${fila}-c${columna}`;

/** Las que ya tienen su número. */
export const escritas = ({ tabla: { casillas }, turnos, dados }: Estado): ReadonlySet<number> =>
  new Set([
    ...casillas.flatMap(({ dada }, lugar) => (dada ? [lugar] : [])),
    ...turnos.slice(0, dados).flat(),
  ]);

/** Las que se acaban de calcular. */
export const recientes = ({ turnos, dados, vuelta }: Estado): readonly number[] =>
  vuelta || dados === 0 ? [] : (turnos[dados - 1] ?? []);

const POR_QUE_TABLA = {
  edicion:
    'Una casilla por cada pareja de principios. La fila dice cuántas letras se han tomado de la primera palabra y la columna, cuántas de la segunda.',
  mochila:
    'Una casilla por cada peso y por cada grupo de cosas. La fila dice cuáles se pueden usar y la columna, cuántos kilos caben.',
  creciente:
    'Una casilla por cada número. Dice cuántos hay en la subsecuencia creciente más larga que acaba en él.',
} as const;

function examinarCasilla(estado: Estado, casilla: Casilla, lugar: number): PiezaViva {
  const { casillas } = estado.tabla;
  const vista = escritas(estado).has(lugar);
  const { pregunta, valor, dada, llegadas, gana } = casilla;
  const elegida = gana === null ? undefined : llegadas[gana];
  return {
    id: idDe(casilla),
    padre: 'tabla',
    nombre: conMayuscula(pregunta),
    valor: vista ? String(valor) : 'sin calcular',
    explicacion: !vista
      ? 'Todavía no le ha tocado, o nadie la ha necesitado.'
      : dada
        ? 'Se sabe sin calcular nada.'
        : elegida === undefined
          ? 'No viene de ninguna otra. Empieza aquí.'
          : `Se llega ${elegida.como}. ${llegadas.length === 1 ? 'No hay otra manera.' : 'Las demás maneras no lo mejoran.'}`,
    partes: [],
    relaciones: llegadas.flatMap(({ desde, suma, como }) => {
      const otra = casillas[desde];
      return otra === undefined
        ? []
        : [
            {
              tipo: 'necesita' as const,
              hacia: idDe(otra),
              explicacion: `${conMayuscula(como)}${suma === 0 ? ', sin sumar nada' : `, sumando ${suma}`}.`,
            },
          ];
    }),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { problema, tabla, turnos, dados, vuelta } = estado;
  const cual = tabla.casillas.findIndex((casilla) => idDe(casilla) === id);
  const casilla = tabla.casillas[cual];
  if (casilla !== undefined) return examinarCasilla(estado, casilla, cual);
  switch (id) {
    case 'tabla':
      return {
        id,
        padre: null,
        nombre: 'La tabla',
        valor: `${tabla.filas.length} × ${tabla.columnas.length}`,
        explicacion: POR_QUE_TABLA[problema.tipo],
        partes: tabla.casillas.map(idDe),
        relaciones: [],
      };
    case 'cuenta': {
      const hechas = turnos.slice(0, dados).flat().length;
      return {
        id,
        padre: null,
        nombre: 'Lo que se lleva calculado',
        valor: `${tantas(hechas)} en ${dados === 1 ? '1 turno' : `${dados} turnos`}`,
        explicacion:
          estado.orden === 'a-la-vez'
            ? 'En cada turno se calculan todas las que ya tienen lo que necesitan.'
            : estado.orden === 'libreta'
              ? 'Solo se calculan las que alguien pregunta, y cada una se apunta para la próxima vez.'
              : 'Una por turno, de izquierda a derecha y de arriba abajo.',
        partes: [],
        relaciones: [{ tipo: 'describe', hacia: 'tabla', explicacion: 'Cuenta las casillas escritas.' }],
      };
    }
    case 'solucion': {
      const respuesta = tabla.casillas[tabla.respuesta];
      return {
        id,
        padre: null,
        nombre: 'La solución',
        valor: vuelta && respuesta !== undefined ? String(respuesta.valor) : 'todavía nada',
        explicacion: vuelta
          ? solucionDe(problema, tabla)
          : 'Cuando la tabla esté rellena se vuelve desde la respuesta, mirando en cada casilla de dónde venía.',
        partes: [],
        relaciones: vuelta
          ? caminoDe(tabla).flatMap((lugar) => {
              const suya = tabla.casillas[lugar];
              return suya === undefined
                ? []
                : [{ tipo: 'necesita' as const, hacia: idDe(suya), explicacion: 'Se pasa por aquí.' }];
            })
          : [],
      };
    }
    default:
      return null;
  }
}
