/**
 * Los envíos que ejecuta la GPU para el contraste, siempre los mismos: los de las escenas, una rejilla de
 * tamaños y trozos, y más de mil planes al azar con semilla fija. `medido.json` guarda solo los tiempos.
 */
import { createHash } from 'node:crypto';
import { crearAzar, elegir, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { ESCENAS } from '#dominio/laboratorios/lab12/envios/escenas.ts';
import { ALINEACION, repartir } from '#dominio/laboratorios/lab12/envios/programa.ts';
import type { Calculo, Espera, Memoria, Plan } from '#dominio/laboratorios/lab12/envios/programa.ts';

export const SEMILLA = 2026;

/** Planes al azar que se miden si no se pide otra cosa. */
export const AL_AZAR = 1200;

export interface Caso {
  readonly grupo: 'escena' | 'rejilla' | 'trozos' | 'sin-esperar' | 'azar';
  readonly plan: Plan;
  /** Cuántos streams se usan, por turnos. */
  readonly streams: number;
}

const KIB = 2 ** 10;
const MIB = 2 ** 20;

const caso = (grupo: Caso['grupo'], streams: number, plan: Omit<Plan, 'streams'>): Caso => ({
  grupo,
  streams,
  plan: { ...plan, streams: repartir(plan.trozos, streams) },
});

const MEMORIAS: readonly [Memoria, Memoria] = ['fijada', 'paginable'];
const CALCULOS: readonly [Calculo, Calculo] = ['ligero', 'pesado'];
const ESPERAS: readonly [Espera, ...Espera[]] = ['al-final', 'cada-trozo', 'por-evento'];

/** Las dos historias de cada escena, tal como las ve el lector. */
const deLasEscenas = (): Caso[] =>
  ESCENAS.flatMap(({ configuracion, ...escena }) => [
    configuracion,
    ...('comparar' in escena ? [escena.comparar.configuracion] : []),
  ]).map((plan) => ({ grupo: 'escena', streams: Math.max(...plan.streams), plan }));

/** Cada tamaño, en uno, cuatro y dieciséis trozos, con uno y con cuatro streams. */
function rejilla(): Caso[] {
  const casos: Caso[] = [];
  for (const memoria of MEMORIAS)
    for (const calculo of CALCULOS)
      for (const bytes of [64 * KIB, 256 * KIB, MIB, 4 * MIB, 16 * MIB, 64 * MIB, 256 * MIB])
        for (const [trozos, streams] of [
          [1, 1],
          [4, 1],
          [4, 4],
          [16, 4],
        ] as const)
          casos.push(
            caso('rejilla', streams, { memoria, calculo, bytes, trozos, espera: 'al-final', usar: false }),
          );
  return casos;
}

/** Los mismos 16 MiB, partidos en cada vez más trozos: de aquí sale la curva que se dibuja. */
const porTrozos = (): Caso[] =>
  CALCULOS.flatMap((calculo) =>
    [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024].map((trozos) =>
      caso('trozos', 4, {
        memoria: 'fijada',
        calculo,
        bytes: 16 * MIB,
        trozos,
        espera: 'al-final',
        usar: false,
      }),
    ),
  );

/** Usar los resultados sin esperar a que lleguen. */
const sinEsperar = (): Caso[] =>
  MEMORIAS.flatMap((memoria) =>
    [1, 4, 16].flatMap((trozos) =>
      [MIB, 16 * MIB].map((bytes) =>
        caso('sin-esperar', 4, { memoria, calculo: 'pesado', bytes, trozos, espera: 'ninguna', usar: true }),
      ),
    ),
  );

function alAzar(cuantos: number): Caso[] {
  let azar: Azar = crearAzar(SEMILLA);
  const entero = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const una = <T>(opciones: readonly [T, ...T[]]): T => {
    const tirada = elegir(azar, opciones);
    azar = tirada.azar;
    return tirada.valor;
  };
  return Array.from({ length: cuantos }, () => {
    const { valor, azar: siguiente } = tirarReal(azar);
    azar = siguiente;
    const trozos = entero(1, 48);
    // De 64 KiB a 128 MiB, repartidos por igual en cada potencia de dos.
    const bytes = Math.max(
      trozos * ALINEACION,
      Math.round((64 * KIB * 2 ** (valor * 11)) / ALINEACION) * ALINEACION,
    );
    return caso('azar', entero(1, 8), {
      memoria: una(MEMORIAS),
      calculo: una(CALCULOS),
      bytes,
      trozos,
      espera: una(ESPERAS),
      usar: entero(0, 1) === 1,
    });
  });
}

export const casos = (cuantos: number = AL_AZAR): readonly Caso[] => [
  ...deLasEscenas(),
  ...rejilla(),
  ...porTrozos(),
  ...sinEsperar(),
  ...alAzar(cuantos),
];

/** La línea que lee `tuberia.cu`. */
export const linea = ({ plan, streams }: Caso, id: string): string =>
  [id, plan.memoria, plan.bytes, plan.trozos, streams, plan.calculo, plan.espera, plan.usar ? 1 : 0].join(
    ' ',
  );

export const huellaDeLosCasos = (lista: readonly Caso[]): string =>
  createHash('sha256')
    .update(lista.map((uno) => linea(uno, '-')).join('\n'))
    .digest('hex');
