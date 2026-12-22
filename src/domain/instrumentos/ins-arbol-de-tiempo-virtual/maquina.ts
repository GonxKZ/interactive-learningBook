/**
 * El reparto por tiempo virtual, con las dos reglas que ha tenido Linux para elegir: CFS y EEVDF. Un procesador. El
 * tiempo se lleva en microsegundos enteros, para que las cuentas salgan exactas.
 */
import { insertar } from './arbol.ts';
import type { Arbol } from './arbol.ts';

/** Peso de cada valor de `nice`, de −20 a 19: la tabla `prio_to_weight` de Linux (OSTEP, §9.7). */
const PESOS = [
  88_761, 71_755, 56_483, 46_273, 36_291, 29_154, 23_254, 18_705, 14_949, 11_916, 9548, 7620, 6100, 4904,
  3906, 3121, 2501, 1991, 1586, 1277, 1024, 820, 655, 526, 423, 335, 272, 215, 172, 137, 110, 87, 70, 56, 45,
  36, 29, 23, 18, 15,
] as const;
export const PESO_DE_CERO = 1024;
export const pesoDe = (nice: number): number =>
  PESOS[Math.min(39, Math.max(0, (Math.trunc(nice) || 0) + 20))] ?? PESO_DE_CERO;

const MS = 1000;

export interface Encargo {
  readonly nombre: string;
  readonly nice: number;
  /** Cuánto tiempo pide cada vez, en ms. Solo lo mira EEVDF. */
  readonly porcion: number;
  /** Corre un rato, duerme otro y vuelve, en ms. Sin él, corre siempre. */
  readonly ritmo?: { readonly corre: number; readonly duerme: number };
  /** Empieza dormida y despierta en este ms. */
  readonly despierta?: number;
}

export interface Configuracion {
  readonly reparto: 'cfs' | 'eevdf';
  readonly tareas: readonly Encargo[];
  /** En CFS, el rato en el que todas tienen que haber corrido, y lo mínimo que corre cada una. En ms. */
  readonly latencia: number;
  readonly minima: number;
  /** Con qué tiempo virtual vuelve en CFS la que ha dormido. El margen es media latencia por detrás de las demás. */
  readonly alDespertar: 'con-margen' | 'el-suyo';
}

export interface Tarea {
  readonly nombre: string;
  readonly nice: number;
  readonly peso: number;
  readonly porcion: number;
  readonly ritmo: { readonly corre: number; readonly duerme: number } | null;
  /** Cuándo despertará, si está dormida. */
  readonly despierta: number | null;
  readonly virtual: number;
  readonly plazo: number;
  /** Lo que se le debía al dormirse, en tiempo virtual, y por dónde iba entonces la media. */
  readonly deuda: number;
  readonly mediaAlDormir: number;
  readonly corrido: number;
  /** Lo que lleva despierta sin volver a dormir. */
  readonly deRacha: number;
  /** Desde cuándo quiere correr y no ha podido. */
  readonly listaDesde: number | null;
  readonly esperas: readonly number[];
}

export interface Rato {
  readonly quien: string | null;
  readonly desde: number;
  readonly hasta: number;
}

export interface Estado {
  readonly reglas: Omit<Configuracion, 'tareas'>;
  readonly ahora: number;
  readonly tareas: readonly Tarea[];
  readonly ratos: readonly Rato[];
}

export type Accion =
  { readonly tipo: 'sigue' } | { readonly tipo: 'nice'; readonly quien: string; readonly valor: number };

export type Suceso =
  | {
      readonly tipo: 'corre';
      readonly quien: string;
      readonly peso: number;
      readonly desde: number;
      readonly hasta: number;
      /** Lo que ha avanzado su reloj virtual. */
      readonly avanza: number;
      readonly motivo: 'porcion' | 'duerme' | 'despiertan';
    }
  | { readonly tipo: 'parado'; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'despierta'; readonly quien: string; readonly cuando: number; readonly virtual: number }
  | {
      readonly tipo: 'nice';
      readonly quien: string;
      readonly valor: number;
      readonly peso: number;
      readonly parte: number;
    }
  | { readonly tipo: 'no-existe'; readonly quien: string }
  | { readonly tipo: 'nadie' };

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Number.isFinite(valor) ? valor : minimo));
const enMicros = (ms: number, minimo: number): number => Math.round(entre(ms, minimo, 10_000) * MS);

/** Un rato de procesador en el reloj de la tarea: con más peso, el reloj va más despacio. */
export const aVirtual = (micros: number, peso: number): number => Math.round((micros * PESO_DE_CERO) / peso);
/** Los microsegundos justos para que ese reloj llegue a avanzar tanto, contando con que se redondea. */
const aReal = (virtual: number, peso: number): number => Math.ceil(((virtual - 0.5) * peso) / PESO_DE_CERO);

export function iniciar({ tareas, ...reglas }: Configuracion): Estado {
  return {
    reglas: {
      ...reglas,
      latencia: enMicros(reglas.latencia, 1),
      minima: enMicros(reglas.minima, 0.1),
    },
    ahora: 0,
    ratos: [],
    tareas: tareas.slice(0, 12).map((encargo): Tarea => {
      const peso = pesoDe(encargo.nice);
      const porcion = enMicros(encargo.porcion, 0.1);
      const dormida = encargo.despierta !== undefined && encargo.despierta > 0;
      return {
        nombre: encargo.nombre,
        nice: PESOS.findIndex((candidato) => candidato === peso) - 20,
        peso,
        porcion,
        ritmo:
          encargo.ritmo === undefined
            ? null
            : { corre: enMicros(encargo.ritmo.corre, 0.1), duerme: enMicros(encargo.ritmo.duerme, 0.1) },
        despierta: dormida ? enMicros(encargo.despierta, 0) : null,
        virtual: 0,
        plazo: aVirtual(porcion, peso),
        deuda: 0,
        mediaAlDormir: 0,
        corrido: 0,
        deRacha: 0,
        listaDesde: dormida ? null : 0,
        esperas: [],
      };
    }),
  };
}

export const listas = ({ tareas }: Estado): readonly Tarea[] =>
  tareas.filter(({ despierta }) => despierta === null);
export const pesoTotal = (tareas: readonly Tarea[]): number =>
  tareas.reduce((suma, { peso }) => suma + peso, 0);

/** El tiempo virtual medio, contando más a la que más pesa. Es por donde irían todas en un reparto perfecto. */
export const medio = (tareas: readonly Tarea[]): number =>
  tareas.length === 0
    ? 0
    : tareas.reduce((suma, { virtual, peso }) => suma + virtual * peso, 0) / pesoTotal(tareas);

/** Se le debe tiempo, o está en paz. La cuenta se hace sin dividir para que no se pierda ni un microsegundo. */
export function puedeElegirse(tareas: readonly Tarea[], tarea: Tarea): boolean {
  return tareas.reduce((suma, { virtual, peso }) => suma + (virtual - tarea.virtual) * peso, 0) >= 0;
}

const laMenor = (tareas: readonly Tarea[], medida: (tarea: Tarea) => number): Tarea | undefined =>
  tareas.reduce<Tarea | undefined>(
    (mejor, otra) => (mejor === undefined || medida(otra) < medida(mejor) ? otra : mejor),
    undefined,
  );

export function leToca(estado: Estado): Tarea | undefined {
  const candidatas = listas(estado);
  return estado.reglas.reparto === 'cfs'
    ? laMenor(candidatas, ({ virtual }) => virtual)
    : laMenor(
        candidatas.filter((tarea) => puedeElegirse(candidatas, tarea)),
        ({ plazo }) => plazo,
      );
}

/** En CFS, la parte de la latencia que le toca por su peso, sin bajar del mínimo. En EEVDF, lo que le queda de lo pedido. */
export function lePertenece(estado: Estado, { peso, plazo, virtual }: Tarea): number {
  const { reparto, latencia, minima } = estado.reglas;
  return reparto === 'cfs'
    ? Math.max(minima, Math.round((latencia * peso) / pesoTotal(listas(estado))))
    : Math.max(1, aReal(plazo - virtual, peso));
}

/** Las que quieren correr, colocadas en un árbol. En CFS por su tiempo virtual, y en EEVDF por su plazo. */
export const enArbol = (estado: Estado): Arbol<Tarea> =>
  listas(estado).reduce<Arbol<Tarea>>(
    (arbol, tarea) => insertar(arbol, estado.reglas.reparto === 'cfs' ? tarea.virtual : tarea.plazo, tarea),
    null,
  );

const proximoDespertar = ({ tareas }: Estado): number =>
  Math.min(...tareas.map(({ despierta }) => despierta ?? Infinity));

const poner = (estado: Estado, nueva: Tarea): Estado => ({
  ...estado,
  tareas: estado.tareas.map((tarea) => (tarea.nombre === nueva.nombre ? nueva : tarea)),
});

/** Con qué tiempo virtual vuelve a la cola la que estaba dormida. */
function alVolver(estado: Estado, tarea: Tarea): number {
  const despiertas = listas(estado);
  if (despiertas.length === 0) return tarea.virtual;
  if (estado.reglas.reparto === 'cfs')
    return estado.reglas.alDespertar === 'con-margen'
      ? Math.max(
          tarea.virtual,
          Math.min(...despiertas.map(({ virtual }) => virtual)) - Math.round(estado.reglas.latencia / 2),
        )
      : tarea.virtual;
  // Lo que se le debía se le sigue debiendo. Lo que había corrido de más se le perdona según avanza la media.
  const media = medio(despiertas);
  const deuda = tarea.deuda < 0 ? Math.min(0, tarea.deuda + media - tarea.mediaAlDormir) : tarea.deuda;
  // Al entrar mueve la media, y hay que colocarla un poco más lejos para que la diferencia quede como estaba.
  const total = pesoTotal(despiertas);
  // Hacia abajo: una que vuelve en paz tiene que poder elegirse, y un redondeo hacia arriba se lo impediría.
  return Math.floor(media - (deuda * (total + tarea.peso)) / total);
}

function despertar(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  let actual = estado;
  const sucesos: Suceso[] = [];
  for (const { nombre } of estado.tareas) {
    const tarea = actual.tareas.find((candidata) => candidata.nombre === nombre);
    if (tarea === undefined || tarea.despierta === null || tarea.despierta > estado.ahora) continue;
    const virtual = alVolver(actual, tarea);
    sucesos.push({ tipo: 'despierta', quien: nombre, cuando: tarea.despierta, virtual });
    actual = poner(actual, {
      ...tarea,
      despierta: null,
      listaDesde: tarea.despierta,
      virtual,
      plazo: virtual + aVirtual(tarea.porcion, tarea.peso),
    });
  }
  return { estado: actual, sucesos };
}

const anotar = (ratos: readonly Rato[], nuevo: Rato): readonly Rato[] => {
  const anterior = ratos.at(-1);
  return anterior?.quien === nuevo.quien
    ? [...ratos.slice(0, -1), { ...anterior, hasta: nuevo.hasta }]
    : [...ratos, nuevo];
};

function correr(
  estado: Estado,
  tarea: Tarea,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { ahora } = estado;
  const porcion = lePertenece(estado, tarea);
  const racha = tarea.ritmo === null ? Infinity : tarea.ritmo.corre - tarea.deRacha;
  const micros = Math.min(porcion, racha, proximoDespertar(estado) - ahora);
  const hasta = ahora + micros;
  const avanza = aVirtual(micros, tarea.peso);
  const virtual = tarea.virtual + avanza;
  const corrida: Tarea = {
    ...tarea,
    virtual,
    plazo: virtual >= tarea.plazo ? virtual + aVirtual(tarea.porcion, tarea.peso) : tarea.plazo,
    corrido: tarea.corrido + micros,
    deRacha: tarea.deRacha + micros,
    listaDesde: null,
    esperas: tarea.listaDesde === null ? tarea.esperas : [...tarea.esperas, ahora - tarea.listaDesde],
  };
  const despues: Estado = {
    ...poner(estado, corrida),
    ahora: hasta,
    ratos: anotar(estado.ratos, { quien: tarea.nombre, desde: ahora, hasta }),
  };
  const seDuerme = tarea.ritmo !== null && micros === racha;
  const parado = seDuerme
    ? poner(despues, {
        ...corrida,
        deRacha: 0,
        despierta: hasta + tarea.ritmo.duerme,
        deuda: medio(listas(despues)) - corrida.virtual,
        mediaAlDormir: medio(listas(despues)),
      })
    : despues;
  const { estado: final, sucesos } = despertar(parado);
  return {
    estado: final,
    sucesos: [
      {
        tipo: 'corre',
        quien: tarea.nombre,
        peso: tarea.peso,
        desde: ahora,
        hasta,
        avanza,
        motivo: seDuerme ? 'duerme' : micros === porcion ? 'porcion' : 'despiertan',
      },
      ...sucesos,
    ],
  };
}

function cambiarNice(estado: Estado, quien: string, valor: number): ReturnType<typeof correr> {
  const tarea = estado.tareas.find(({ nombre }) => nombre === quien);
  if (tarea === undefined) return { estado, sucesos: [{ tipo: 'no-existe', quien }] };
  const nice = Math.min(19, Math.max(-20, Math.trunc(valor) || 0));
  const peso = pesoDe(nice);
  const quedaba = aReal(tarea.plazo - tarea.virtual, tarea.peso);
  const cambiada = { ...tarea, nice, peso, plazo: tarea.virtual + aVirtual(quedaba, peso) };
  const despues = nice === tarea.nice ? estado : poner(estado, cambiada);
  const parte = peso / pesoTotal(despues.tareas);
  return { estado: despues, sucesos: [{ tipo: 'nice', quien, valor: nice, peso, parte }] };
}

export function siguiente(estado: Estado): Accion | null {
  return listas(estado).length > 0 || Number.isFinite(proximoDespertar(estado)) ? { tipo: 'sigue' } : null;
}

export function avanzar(estado: Estado, accion: Accion): ReturnType<typeof correr> {
  if (accion.tipo === 'nice') return cambiarNice(estado, accion.quien, accion.valor);
  const tarea = leToca(estado);
  if (tarea !== undefined) return correr(estado, tarea);
  const hasta = proximoDespertar(estado);
  if (!Number.isFinite(hasta)) return { estado, sucesos: [{ tipo: 'nadie' }] };
  const { estado: despues, sucesos } = despertar({
    ...estado,
    ahora: hasta,
    ratos: anotar(estado.ratos, { quien: null, desde: estado.ahora, hasta }),
  });
  return { estado: despues, sucesos: [{ tipo: 'parado', desde: estado.ahora, hasta }, ...sucesos] };
}
