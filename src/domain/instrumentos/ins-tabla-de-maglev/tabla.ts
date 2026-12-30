/**
 * La tabla de Maglev. Cada servidor tiene una lista con todas las casillas en su orden, y para hacerla le bastan dos números: por
 * cuál empieza y de cuántas en cuántas salta. Van por turnos, y cada uno se queda con la primera de la suya que siga libre.
 */
export interface Servidor {
  readonly id: string;
  readonly nombre: string;
  readonly empieza: number;
  readonly salta: number;
}
export type Casillas = 7 | 8 | 13 | 19;

/** Los dos números de cada uno. En las de 13 y 19 son los que saca `tabla.py` de los nombres, y los de 7, los del artículo. */
const NUMEROS: Readonly<Record<Casillas, readonly (readonly [empieza: number, salta: number])[]>> = {
  7: [
    [3, 4],
    [0, 2],
    [3, 1],
  ],
  // El que propone el ejercicio, que solo pasa por cuatro, y otro que pasa por todas.
  8: [
    [1, 2],
    [3, 1],
  ],
  13: [
    [8, 6],
    [7, 9],
    [6, 7],
    [2, 7],
    [1, 2],
  ],
  19: [
    [14, 18],
    [4, 9],
    [7, 1],
    [9, 13],
    [0, 2],
  ],
};
/** Los que están delante tienen el nombre del artículo o el del programa. */
const inicialDe = (casillas: Casillas): string => (casillas < 10 ? 'B' : 's');
export const losDeSuNombre = (casillas: Casillas, cuantos: number): readonly Servidor[] =>
  NUMEROS[casillas].slice(0, cuantos).map(([empieza, salta], i) => {
    const nombre = `${inicialDe(casillas)}${i}`;
    return { id: nombre.toLowerCase(), nombre, empieza, salta };
  });
/** Con el resto de dividir, cada uno empieza en su puesto y salta tantas como servidores hay. Si falta uno, cambian los dos. */
export const porSuPuesto = (servidores: readonly Servidor[]): readonly Servidor[] =>
  servidores.map((uno, puesto) => ({ ...uno, empieza: puesto, salta: servidores.length }));

export const casillaDe = ({ empieza, salta }: Servidor, vez: number, casillas: number): number =>
  (empieza + vez * salta) % casillas;
export const listaDe = (servidor: Servidor, casillas: number): readonly number[] =>
  Array.from({ length: casillas }, (_, vez) => casillaDe(servidor, vez, casillas));

/** De quién es cada casilla. */
export type Duenos = readonly (string | null)[];
export interface Reparto {
  readonly tabla: Duenos;
  /** Cuántas de su lista ha mirado cada uno. */
  readonly miradas: Readonly<Record<string, number>>;
  readonly turno: number;
  /** Las casillas que ha mirado el último en jugar. Se ha quedado con la última, si estaba libre. */
  readonly ultimo: { readonly quien: string; readonly paradas: readonly number[] } | null;
  /** Al último le ha dado la vuelta su lista sin encontrar ninguna, y seguiría siempre. */
  readonly atascado: boolean;
}
export const repartoNuevo = (casillas: number): Reparto => ({
  tabla: Array.from({ length: casillas }, () => null),
  miradas: {},
  turno: 0,
  ultimo: null,
  atascado: false,
});
export const estaLlena = ({ tabla }: Pick<Reparto, 'tabla'>): boolean => !tabla.includes(null);
export const aQuienLeToca = ({ turno }: Reparto, servidores: readonly Servidor[]): Servidor | undefined =>
  servidores[turno % servidores.length];

export function unTurno(reparto: Reparto, servidores: readonly Servidor[]): Reparto {
  const quien = aQuienLeToca(reparto, servidores);
  if (quien === undefined || estaLlena(reparto) || reparto.atascado) return reparto;
  const { tabla, miradas, turno } = reparto;
  const paradas: number[] = [];
  for (let vez = miradas[quien.id] ?? 0; ; vez += 1) {
    const casilla = casillaDe(quien, vez, tabla.length);
    if (paradas.includes(casilla))
      return { ...reparto, turno: turno + 1, ultimo: { quien: quien.id, paradas }, atascado: true };
    paradas.push(casilla);
    if (tabla[casilla] === null)
      return {
        tabla: tabla.map((suyo, i) => (i === casilla ? quien.id : suyo)),
        miradas: { ...miradas, [quien.id]: vez + 1 },
        turno: turno + 1,
        ultimo: { quien: quien.id, paradas },
        atascado: false,
      };
  }
}
/** La tabla entera, o hasta donde se pueda llenar. */
export function llenar(servidores: readonly Servidor[], casillas: number): Reparto {
  let reparto = repartoNuevo(casillas);
  while (servidores.length > 0 && !estaLlena(reparto) && !reparto.atascado)
    reparto = unTurno(reparto, servidores);
  return reparto;
}

/** Una tabla ya llena, con los que estaban en pie. */
export interface Vieja {
  readonly tabla: Duenos;
  readonly vivos: readonly string[];
}
/**
 * Qué le ha pasado a una casilla. Tiene motivo la que era de uno que ya no está o pasa a uno que acaba de llegar, y no lo tiene la
 * que va de uno a otro estando los dos en las dos tablas.
 */
export type Cambio = 'igual' | 'con-motivo' | 'sin-motivo';
export function cambioDe(antes: Vieja, { tabla, vivos }: Vieja, casilla: number): Cambio | null {
  const [era = null, es = null] = [antes.tabla[casilla], tabla[casilla]];
  if (era === null || es === null) return null;
  if (era === es) return 'igual';
  return vivos.includes(era) && antes.vivos.includes(es) ? 'sin-motivo' : 'con-motivo';
}
