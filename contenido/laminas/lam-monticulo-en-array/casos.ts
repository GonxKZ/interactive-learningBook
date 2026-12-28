/**
 * Qué número hay en cada casilla de los dos montículos en cada paso. Nada está puesto a mano: se mete, se saca y se
 * construye como lo hacen `subir` y `bajar` en `colas-de-prioridad/monticulo`, y `de_abajo_arriba` en `construir`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export const HIJOS = { dos: 2, cuatro: 4 } as const;
export type Cual = keyof typeof HIJOS;
export const LOS_DOS = ['dos', 'cuatro'] as const satisfies readonly Cual[];

/** En el orden en que llegan en el programa. */
const LLEGAN = [31, 18, 40, 7, 25, 12, 60, 3, 45, 22, 9, 50] as const;
export const CASILLAS = LLEGAN.length;

export const padreDe = (casilla: number, cual: Cual): number => Math.floor((casilla - 1) / HIJOS[cual]);

type Casillas = readonly (number | null)[];
export interface Monton {
  readonly casillas: Casillas;
  /** El que acaba de salir. */
  readonly fuera: number | null;
  /** El que estaba el último y espera a que haya un sitio para él, encima de la casilla que ha dejado. */
  readonly espera: { readonly numero: number; readonly casilla: number } | null;
}
const con = (casillas: Casillas): Monton => ({ casillas, fuera: null, espera: null });
const VACIO: Monton = con(Array.from({ length: CASILLAS }, () => null));

/** Se pone en la primera casilla vacía y cambia de sitio con su padre mientras sea menor. Un montículo por cada paso. */
function meter({ casillas }: Monton, numero: number, cual: Cual): readonly Monton[] {
  const pasos: Monton[] = [];
  const ahora = [...casillas];
  let aqui = ahora.indexOf(null);
  ahora[aqui] = numero;
  pasos.push(con([...ahora]));
  for (let padre = padreDe(aqui, cual); aqui > 0; padre = padreDe(aqui, cual)) {
    const deArriba = ahora[padre] ?? numero;
    if (deArriba <= numero) break;
    ahora[aqui] = deArriba;
    ahora[padre] = numero;
    aqui = padre;
    pasos.push(con([...ahora]));
  }
  return pasos;
}

/** La casilla del menor de los hijos de `aqui`, si es menor que `numero`. */
function porDondeBaja(casillas: Casillas, aqui: number, numero: number, cual: Cual): number | null {
  let menor: number | null = null;
  for (let hijo = HIJOS[cual] * aqui + 1; hijo <= HIJOS[cual] * (aqui + 1); hijo += 1) {
    const suyo = casillas[hijo] ?? null;
    if (suyo !== null && suyo < (menor === null ? numero : (casillas[menor] ?? numero))) menor = hijo;
  }
  return menor;
}

/** Sale el primero, y por el hueco van subiendo los menores hasta que cabe el último. */
function sacar({ casillas }: Monton, cual: Cual): readonly Monton[] {
  const ahora = [...casillas];
  const fuera = ahora[0] ?? null;
  const ultima = ahora.findLastIndex((numero) => numero !== null);
  const numero = ahora[ultima] ?? 0;
  ahora[0] = null;
  ahora[ultima] = null;
  if (ultima === 0) return [{ ...VACIO, fuera }];
  const espera = { numero, casilla: ultima };
  const pasos: Monton[] = [{ casillas: [...ahora], fuera, espera }];
  let hueco = 0;
  for (let hijo = porDondeBaja(ahora, 0, numero, cual); hijo !== null;) {
    ahora[hueco] = ahora[hijo] ?? null;
    ahora[hijo] = null;
    hueco = hijo;
    hijo = porDondeBaja(ahora, hueco, numero, cual);
    if (hijo === null) ahora[hueco] = numero;
    pasos.push({ casillas: [...ahora], fuera, espera: hijo === null ? null : espera });
  }
  return pasos;
}

/** Los doce como llegan, y después de dejar bajar a cada padre, empezando por el último. */
function construir(cual: Cual): readonly Monton[] {
  const ahora: (number | null)[] = [...LLEGAN];
  const pasos = [con([...ahora])];
  for (let padre = padreDe(CASILLAS - 1, cual); padre >= 0; padre -= 1) {
    let aqui = padre;
    const numero = ahora[aqui] ?? 0;
    for (let hijo = porDondeBaja(ahora, aqui, numero, cual); hijo !== null;) {
      ahora[aqui] = ahora[hijo] ?? null;
      ahora[hijo] = numero;
      aqui = hijo;
      hijo = porDondeBaja(ahora, aqui, numero, cual);
    }
    pasos.push(con([...ahora]));
  }
  return pasos;
}

const alFinal = (pasos: readonly Monton[]): Monton => pasos.at(-1) ?? VACIO;
const meterlos = (cual: Cual): Monton =>
  LLEGAN.reduce((monton, numero) => alFinal(meter(monton, numero, cual)), VACIO);

export interface Estado extends Readonly<Record<Cual, Monton>> {
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}
export const REPOSO: Estado = { dos: meterlos('dos'), cuatro: meterlos('cuatro'), luces: [] };

const fichas = (cual: Cual, ...numeros: readonly number[]): readonly string[] =>
  numeros.map((numero) => `ficha-${cual}-${String(numero)}`);
/** Lo que hay en un paso del montículo de dos, o en el de cuatro, con las luces que le tocan. */
const enElDeDos = (monton: Monton | undefined, ...numeros: readonly number[]): Estado => ({
  ...{ ...REPOSO, dos: monton ?? REPOSO.dos },
  luces: fichas('dos', ...numeros),
});
const enElDeCuatro = (
  { dos, cuatro }: Readonly<Record<Cual, Monton | undefined>>,
  ...numeros: readonly number[]
): Estado => ({
  ...{ dos: dos ?? REPOSO.dos, cuatro: cuatro ?? REPOSO.cuatro },
  luces: fichas('cuatro', ...numeros),
});

const SACANDO = { dos: sacar(REPOSO.dos, 'dos'), cuatro: sacar(REPOSO.cuatro, 'cuatro') } as const;
/** Ya ha salido el 3, y la última casilla está libre. */
const ONCE = {
  dos: con(alFinal(SACANDO.dos).casillas),
  cuatro: con(alFinal(SACANDO.cuatro).casillas),
} as const;
const EL_5 = { dos: meter(ONCE.dos, 5, 'dos'), cuatro: meter(ONCE.cuatro, 5, 'cuatro') } as const;
const DE_GOLPE = construir('dos');
const QUEDA_UNO = con(LLEGAN.map((_, casilla) => (casilla === 0 ? 60 : null)));

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-padre-en-padre': [
    { ...REPOSO, luces: [...fichas('dos', 25, 9), 'alambre-dos-9'] },
    { ...REPOSO, luces: [...fichas('dos', 9, 7), 'alambre-dos-4'] },
    { ...REPOSO, luces: [...fichas('dos', 7, 3), 'alambre-dos-1'] },
    { ...REPOSO, luces: [...fichas('cuatro', 40, 9, 3), 'alambre-cuatro-9', 'alambre-cuatro-2'] },
  ],
  'no-esta-ordenado': [enElDeDos(undefined, 12, 9), enElDeDos(undefined, 60)],
  sacar: [
    enElDeDos(SACANDO.dos[0], 3, 50),
    enElDeDos(SACANDO.dos[1], 7, 12),
    enElDeDos(SACANDO.dos[2], 18, 9),
    enElDeDos(SACANDO.dos[3], 25, 22, 50),
  ],
  'sacar-con-cuatro': [
    enElDeCuatro({ dos: ONCE.dos, cuatro: SACANDO.cuatro[0] }, 3, 50),
    enElDeCuatro({ dos: ONCE.dos, cuatro: SACANDO.cuatro[1] }, 7, 9, 18, 25),
    enElDeCuatro({ dos: ONCE.dos, cuatro: SACANDO.cuatro[2] }, 31, 60, 12, 45, 50),
  ],
  'meter-el-5': [
    { ...enElDeDos(EL_5.dos[0], 5, 40), cuatro: ONCE.cuatro },
    { ...enElDeDos(EL_5.dos[1], 5, 12), cuatro: ONCE.cuatro },
    { ...enElDeDos(EL_5.dos[2], 5, 7), cuatro: ONCE.cuatro },
    { ...enElDeDos(EL_5.dos[3], 5), cuatro: ONCE.cuatro },
    enElDeCuatro({ dos: EL_5.dos[3], cuatro: alFinal(EL_5.cuatro) }, 5, 7, 9),
  ],
  'meter-el-42': [
    { ...enElDeDos(ONCE.dos), cuatro: ONCE.cuatro },
    { ...enElDeDos(meter(ONCE.dos, 42, 'dos')[0], 42, 40), cuatro: ONCE.cuatro },
  ],
  'buscar-el-22': [
    enElDeDos(undefined, 3, 7, 12),
    enElDeDos(undefined, 18, 9, 40, 60),
    enElDeDos(undefined, 31, 45, 25, 22),
  ],
  'todos-de-golpe': [
    enElDeDos(DE_GOLPE[0], 31, 18, 40, 7, 25, 12),
    enElDeDos(DE_GOLPE[3], 3, 9, 12),
    enElDeDos(DE_GOLPE[5], 40, 18),
    enElDeDos(DE_GOLPE[6], 31),
  ],
  'el-ultimo-que-queda': [enElDeDos(QUEDA_UNO, 60), enElDeDos(sacar(QUEDA_UNO, 'dos')[0], 60)],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
