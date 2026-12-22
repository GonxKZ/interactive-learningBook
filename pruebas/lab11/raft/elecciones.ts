/**
 * Cuánto se tarda en tener otro líder, medido como en el § 9.3 del artículo: cinco servidores, el líder se
 * cae en un momento cualquiera entre dos latidos, justo antes ha mandado uno a todos a la vez, y los registros
 * de los que quedan tienen longitudes distintas, de modo que dos de los cuatro no pueden ganar.
 */
import type { ConfiguracionDeRaft, Intervalo } from '#dominio/laboratorios/lab11/raft/estado.ts';
import { lideres } from '#dominio/laboratorios/lab11/raft/estado.ts';
import { motorDeRaft } from '#dominio/laboratorios/lab11/raft/motor.ts';
import { crearSorteo, grupoDe } from './casos.ts';

/** Si en este tiempo no hay líder, se deja de esperar. */
export const LIMITE = 10_000;

/** Los plazos de la figura 16. */
export const FIGURA_16: readonly Intervalo[] = [
  { minimo: 150, maximo: 150 },
  { minimo: 150, maximo: 151 },
  { minimo: 150, maximo: 155 },
  { minimo: 150, maximo: 175 },
  { minimo: 150, maximo: 200 },
  { minimo: 150, maximo: 300 },
  { minimo: 12, maximo: 24 },
  { minimo: 25, maximo: 50 },
  { minimo: 50, maximo: 100 },
  { minimo: 100, maximo: 200 },
];

/** Veces que se repite cada una, las mismas que en el artículo. */
export const INTENTOS = 1000;

/**
 * El artículo dice que mandar a todos y recibir respuesta costaba unos 15 ms, sin decir cuánto era red y
 * cuánto escribir en el disco. Importa: un voto queda decidido al llegar la petición, y lo que se tarde en
 * apuntarlo solo retrasa la respuesta. Se mide con los 15 ms en la red y con casi ninguno.
 */
export const VIAJES = {
  corto: { minimo: 1, maximo: 2 },
  largo: { minimo: 5, maximo: 10 },
} as const satisfies Readonly<Record<string, Intervalo>>;

export function unaEleccion(plazo: Intervalo, viaje: Intervalo, semilla: number): number {
  const latido = Math.floor(plazo.minimo / 2);
  const configuracion: ConfiguracionDeRaft = {
    ...grupoDe(5),
    grano: 'reloj',
    semilla,
    plazo,
    latido,
    viaje,
    servidores: grupoDe(5).servidores.map((servidor, indice) => ({
      ...servidor,
      registro: Array.from({ length: 5 - indice }, () => 1),
    })),
  };
  const seCae = crearSorteo(semilla)(0, latido);
  let estado = motorDeRaft.reducir(motorDeRaft.iniciar(configuracion), {
    tipo: 'apagar',
    servidor: 's1',
  }).estado;
  while (lideres(estado).length === 0 && estado.ahora < LIMITE) {
    ({ estado } = motorDeRaft.reducir(estado, { tipo: 'seguir' }));
  }
  return estado.ahora - seCae;
}

export interface MedidaDeEleccion {
  readonly plazo: Intervalo;
  readonly viaje: Intervalo;
  readonly intentos: number;
  readonly mediana: number;
  readonly media: number;
  readonly peor: number;
  /** Cuántas llegaron al límite sin líder. */
  readonly sinLider: number;
}

export function medirElecciones(plazo: Intervalo, viaje: Intervalo, intentos: number): MedidaDeEleccion {
  const tiempos = Array.from({ length: intentos }, (_, cual) => unaEleccion(plazo, viaje, cual + 1)).toSorted(
    (uno, otro) => uno - otro,
  );
  return {
    plazo,
    viaje,
    intentos,
    mediana: tiempos[Math.floor(intentos / 2)] ?? 0,
    media: Math.round((10 * tiempos.reduce((suma, uno) => suma + uno, 0)) / intentos) / 10,
    peor: tiempos.at(-1) ?? 0,
    sinLider: tiempos.filter((uno) => uno > LIMITE - plazo.maximo).length,
  };
}
