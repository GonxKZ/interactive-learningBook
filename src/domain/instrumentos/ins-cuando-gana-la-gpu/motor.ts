/** La misma cuenta con diez veces más números en cada paso, en la CPU y en la GPU, y desde cuántos acaba antes cada una. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { corte, enLaCpu, enLaGpu, LANZAR, tarda, VIAJE } from './costes.ts';
import type { Trabajo } from './costes.ts';

export type Configuracion = Trabajo;

export interface Estado extends Trabajo {
  readonly hechos: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | {
      readonly tipo: 'crece';
      readonly numeros: number;
      readonly cpu: number;
      readonly gpu: number;
      /** Desde cuántos acaba antes la GPU, si se ha pasado por ahí en este paso. */
      readonly adelanta: number | null;
    }
  | { readonly tipo: 'acabado' }
);

/** Uno, diez, cien… y hasta cien millones. */
export const PASOS = 9;
export const MAS_NUMEROS = 10 ** (PASOS - 1);
/** Los números que hay ahora, o cero si no se ha empezado. */
export const numerosDe = ({ hechos }: Estado): number => (hechos === 0 ? 0 : 10 ** (hechos - 1));

/** Con dos, las cuentas de la mesa no salen a mano. */
const conTresCifras = escritor({ maximumSignificantDigits: 3 });
const conDosCifras = escritor({ maximumSignificantDigits: 2 });
const UNIDADES = [
  { ns: 1e9, nombre: 's' },
  { ns: 1e6, nombre: 'ms' },
  { ns: 1e3, nombre: 'µs' },
] as const;
export function tiempoEscrito(ns: number): string {
  // Con tres cifras, 999,6 ns ya se lee como un microsegundo.
  const unidad = UNIDADES.find((una) => ns >= 0.9995 * una.ns);
  return unidad === undefined
    ? `${conTresCifras(ns)} ns`
    : `${conTresCifras(ns / unidad.ns)} ${unidad.nombre}`;
}

export const tiempos = (estado: Estado): { readonly cpu: number; readonly gpu: number } => ({
  cpu: tarda(enLaCpu(estado), numerosDe(estado)),
  gpu: tarda(enLaGpu(estado), numerosDe(estado)),
});

export const vecesEscritas = (estado: Estado): string => {
  const { cpu, gpu } = tiempos(estado);
  return conDosCifras(Math.max(cpu, gpu) / Math.min(cpu, gpu));
};

/** El corte, cuando ya se ha pasado por él. */
export function corteVisto(estado: Estado): number | null {
  const donde = corte(estado);
  return donde !== null && donde <= numerosDe(estado) ? donde : null;
}
export const corteEscrito = (numeros: number): string => conTresCifras(numeros);

const seAcabo = ({ hechos }: Estado): boolean => hechos === PASOS;
const enSenos = (senos: number): string => (senos === 1 ? 'un seno' : `${String(senos)} senos`);

const piezas = (estado: Estado): readonly IdPieza[] => [
  'cpu',
  'gpu',
  'gana',
  'corte',
  ...(corteVisto(estado) === null ? [] : ['cruce']),
];
type Dicho = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

function decirElCorte(estado: Estado): Dicho {
  const nombre = 'Desde cuándo gana la GPU';
  const visto = corteVisto(estado);
  if (visto !== null)
    return {
      nombre,
      valor: `desde unos ${corteEscrito(visto)} números`,
      explicacion:
        'Hasta ahí, lo que cuesta llegar pesa más que la ventaja que saca con cada número. A partir de ahí, cuantos más haya, mejor le va.',
    };
  if (!seAcabo(estado))
    return { nombre, valor: 'todavía no', explicacion: 'Con tan pocos números acaba antes la CPU.' };
  return {
    nombre,
    valor: 'nunca',
    explicacion:
      corte(estado) === null
        ? 'Tarda más que la CPU por cada número, y además tiene un coste fijo. Con más números pierde más.'
        : 'Haría falta tener más números de los que se han probado.',
  };
}

function decir(estado: Estado, id: IdPieza): Dicho | null {
  const { senos, hilos, viajan, hechos } = estado;
  const { cpu, gpu } = tiempos(estado);
  const { porNumero } = enLaCpu(estado);
  switch (id) {
    case 'cpu':
      return {
        nombre: hilos === 1 ? 'La CPU, con un hilo' : `La CPU, con ${String(hilos)} hilos`,
        valor: hechos === 0 ? 'sin empezar' : tiempoEscrito(cpu),
        explicacion: `Tarda ${tiempoEscrito(porNumero)} por número, con ${enSenos(senos)} de cada uno. Los datos ya están en su memoria y no paga nada por empezar.`,
      };
    case 'gpu':
      return {
        nombre: 'La GPU',
        valor: hechos === 0 ? 'sin empezar' : tiempoEscrito(gpu),
        explicacion: viajan
          ? `Paga ${tiempoEscrito(LANZAR + VIAJE)} antes de empezar, entre lanzar y las dos copias, y después ${tiempoEscrito(enLaGpu(estado).porNumero)} por número. De eso, ${tiempoEscrito(enLaGpu(estado).porNumero - enLaGpu({ ...estado, viajan: false }).porNumero)} son del viaje.`
          : `Los números ya están allí. Paga ${tiempoEscrito(LANZAR)} por lanzar el kernel y después ${tiempoEscrito(enLaGpu(estado).porNumero)} por número.`,
      };
    case 'gana':
      return {
        nombre: 'Quién acaba antes',
        valor:
          hechos === 0
            ? 'sin empezar'
            : `la ${cpu <= gpu ? 'CPU' : 'GPU'}, ${vecesEscritas(estado)} veces antes`,
        explicacion:
          hechos === 0
            ? 'Falta poner el primer número.'
            : `Con ${numeroEscrito(numerosDe(estado))} ${numerosDe(estado) === 1 ? 'número' : 'números'}, ${tiempoEscrito(cpu)} contra ${tiempoEscrito(gpu)}.`,
      };
    case 'corte':
      return decirElCorte(estado);
    case 'cruce': {
      const visto = corteVisto(estado) ?? 0;
      return {
        nombre: 'Donde se cruzan',
        valor: `${corteEscrito(visto)} números`,
        explicacion: `Con esos números tardan las dos ${tiempoEscrito(tarda(enLaCpu(estado), visto))}.`,
      };
    }
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  if (suceso.tipo === 'acabado') return 'No se prueba con más de cien millones.';
  const { numeros, cpu, gpu, adelanta } = suceso;
  const van = `Con ${numeroEscrito(numeros)} ${numeros === 1 ? 'número' : 'números'}, la CPU tarda ${tiempoEscrito(cpu)} y la GPU, ${tiempoEscrito(gpu)}.`;
  return adelanta === null
    ? van
    : `${van} La GPU ha adelantado a la CPU, más o menos en los ${corteEscrito(adelanta)}.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cuando-gana-la-gpu',
  iniciar: ({ senos, hilos, viajan }) => ({ senos, hilos, viajan, hechos: 0 }),
  reducir: (antes) => {
    if (seAcabo(antes)) return { estado: antes, sucesos: [{ tipo: 'acabado', piezas: [] }] };
    const estado = { ...antes, hechos: antes.hechos + 1 };
    const adelanta = corteVisto(antes) === null ? corteVisto(estado) : null;
    return {
      estado,
      sucesos: [
        {
          tipo: 'crece',
          numeros: numerosDe(estado),
          ...tiempos(estado),
          adelanta,
          piezas: piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'seguir' }),
  describir: (_, estado) => {
    if (seAcabo(estado)) return 'Ya ha acabado';
    const numeros = numerosDe({ ...estado, hechos: estado.hechos + 1 });
    return `Con ${numeroEscrito(numeros)} ${numeros === 1 ? 'número' : 'números'}`;
  },
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'se prueba con entre uno y cien millones de números',
      seCumple: ({ hechos }) => Number.isInteger(hechos) && hechos >= 0 && hechos <= PASOS,
    },
    {
      nombre: 'antes del corte acaba antes la CPU, y después la GPU',
      seCumple: (estado) => {
        const { cpu, gpu } = tiempos(estado);
        return estado.hechos === 0 || (corteVisto(estado) === null ? cpu <= gpu : gpu <= cpu);
      },
    },
  ],
};
