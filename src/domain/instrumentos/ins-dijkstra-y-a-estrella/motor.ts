/**
 * Dijkstra y A* por una ciudad pequeña, cerrando una esquina en cada paso. Es el mismo programa que se lee en el
 * capítulo: una cola ordenada por lo que se lleva más una cota de lo que falta. Con la cota a cero es Dijkstra.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { callesDe, cuantas, manzanas, nombreDe, tiemposDeVerdad, trazar } from './ciudad.ts';
import type { Esquina, Plano } from './ciudad.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  readonly filas: number;
  readonly columnas: number;
  /** De ella salen los tiempos de las calles. */
  readonly semilla: number;
  /** Lo que tarda una calle, en segundos: entre el mínimo y el máximo. */
  readonly minimo: number;
  readonly maximo: number;
  readonly salida: Esquina;
  readonly llegada: Esquina;
  readonly cortadas: readonly Esquina[];
  /** Los segundos por calle que promete la cota. Con cero no hay cota. */
  readonly porCalle: number;
  /** Si se para al cerrar la llegada o sigue con la ciudad entera. */
  readonly parar: boolean;
}

/** Un apunte en la cola. De una esquina puede haber varios: uno por cada vez que se ha mejorado. */
export interface Apunte {
  readonly esquina: Esquina;
  /** Lo que se tardaba en llegar cuando se apuntó. */
  readonly lleva: number;
  /** Lo anterior más la cota de lo que falta. La cola se ordena por esto. */
  readonly suma: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly plano: Plano;
  /** Lo que se tarda en llegar a cada esquina por el mejor camino visto, o `null` si no se ha visto ninguno. */
  readonly lleva: readonly (number | null)[];
  /** La esquina de la que se viene por ese camino. */
  readonly desde: readonly (Esquina | null)[];
  /** En el orden en que se han cerrado. */
  readonly cerradas: readonly Esquina[];
  /** En el orden en que van a salir. */
  readonly cola: readonly Apunte[];
  /** Cuántos apuntes han entrado en la cola desde el principio. */
  readonly apuntes: number;
  /** Los que han salido cuando su esquina ya estaba cerrada. */
  readonly sobras: number;
}

export type Accion =
  | { readonly tipo: 'cerrar' }
  | { readonly tipo: 'terminar' }
  | { readonly tipo: 'cortar' | 'salida' | 'llegada'; readonly esquina: Esquina };

export interface Vecina {
  readonly nombre: string;
  readonly lleva: number;
  /** Lo que se tardaba antes de encontrar este camino, o `null` si no se había llegado a ella. */
  readonly antes: number | null;
}

export type Suceso =
  | {
      readonly tipo: 'cierra';
      readonly nombre: string;
      readonly papel: 'salida' | 'llegada' | null;
      readonly lleva: number;
      /** Lo que falta como poco. `null` sin cota. */
      readonly falta: number | null;
      readonly mejora: readonly Vecina[];
      /** Los apuntes que han salido antes y no servían. */
      readonly tirados: number;
      /** Por qué no hay más pasos detrás de este, si no los hay. */
      readonly acaba: 'llegada' | 'vacia' | 'sin-llegar' | null;
    }
  | { readonly tipo: 'de-golpe'; readonly cerradas: number; readonly tarda: number | null }
  | { readonly tipo: 'cambia'; readonly nombre: string; readonly que: 'corta' | 'abre' | 'salida' | 'llegada' }
  | { readonly tipo: 'no-se-puede'; readonly motivo: 'ocupada' | 'cortada' | 'fuera' }
  | { readonly tipo: 'ya-esta'; readonly tarda: number | null };

const alMenosUno = (n: number): number => Math.max(1, Math.floor(n));

/** Lo que falta desde una esquina, como poco, según la cota. */
export const faltaDesde = (esquina: Esquina, configuracion: Configuracion): number =>
  configuracion.porCalle * manzanas(esquina, configuracion.llegada, configuracion);

export const estaCerrada = ({ cerradas }: Estado, esquina: Esquina): boolean => cerradas.includes(esquina);

/** Los apuntes que todavía sirven, en el orden en que van a salir. */
export const enEspera = (estado: Estado): readonly Apunte[] => {
  const vistas = new Set(estado.cerradas);
  return estado.cola.filter(({ esquina }) => {
    if (vistas.has(esquina)) return false;
    vistas.add(esquina);
    return true;
  });
};

/** Lo que se tarda hasta la llegada, cuando ya es seguro. */
export function tardaEnLlegar(estado: Estado): number | null {
  const { llegada } = estado.configuracion;
  return estaCerrada(estado, llegada) ? (estado.lleva[llegada] ?? null) : null;
}

/** El camino que se ha encontrado, desde la salida hasta una esquina. */
export function caminoHasta(esquina: Esquina, { desde }: Pick<Estado, 'desde'>): readonly Esquina[] {
  const camino = [esquina];
  for (let previa = desde[esquina] ?? null; previa !== null; previa = desde[previa] ?? null) camino.unshift(previa);
  return camino;
}

const haParado = (estado: Estado): boolean =>
  estado.configuracion.parar && estaCerrada(estado, estado.configuracion.llegada);

function iniciar(pedida: Configuracion): Estado {
  const [filas, columnas] = [alMenosUno(pedida.filas), alMenosUno(pedida.columnas)];
  const total = cuantas({ filas, columnas });
  const dentro = (esquina: Esquina): Esquina => Math.min(total - 1, Math.max(0, Math.floor(esquina)));
  const [salida, llegada] = [dentro(pedida.salida), dentro(pedida.llegada)];
  const configuracion: Configuracion = {
    ...pedida,
    filas,
    columnas,
    salida,
    llegada,
    cortadas: pedida.cortadas.filter((una) => una !== salida && una !== llegada),
    porCalle: Math.max(0, pedida.porCalle),
  };
  const nada = Array.from({ length: total }, () => null);
  return {
    configuracion,
    plano: trazar(configuracion, configuracion.semilla, configuracion, configuracion.cortadas),
    lleva: nada.with(salida, 0),
    desde: nada,
    cerradas: [],
    cola: [{ esquina: salida, lleva: 0, suma: faltaDesde(salida, configuracion) }],
    apuntes: 1,
    sobras: 0,
  };
}

/** Sale antes el que menos suma y, si suman lo mismo, el de la esquina con el número más bajo. */
const porOrden = (uno: Apunte, otro: Apunte): number => uno.suma - otro.suma || uno.esquina - otro.esquina;

function cerrar(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, plano, cola } = estado;
  const lugar = cola.findIndex((apunte) => !estaCerrada(estado, apunte.esquina));
  const sale = cola[lugar];
  if (sale === undefined || haParado(estado)) return yaEsta(estado);

  const { esquina } = sale;
  const cerradas = [...estado.cerradas, esquina];
  const lleva = [...estado.lleva];
  const desde = [...estado.desde];
  const mejora: Vecina[] = [];
  const nuevos: Apunte[] = [];
  const esLaLlegada = esquina === configuracion.llegada;
  // Al cerrar la llegada ya no se mira nada más, si es que hay que parar.
  for (const { hacia, segundos } of esLaLlegada && configuracion.parar ? [] : callesDe(esquina, plano)) {
    const [antes, ahora] = [lleva[hacia] ?? null, sale.lleva + segundos];
    if (cerradas.includes(hacia) || (antes !== null && ahora >= antes)) continue;
    lleva[hacia] = ahora;
    desde[hacia] = esquina;
    mejora.push({ nombre: nombreDe(hacia, plano), lleva: ahora, antes });
    nuevos.push({ esquina: hacia, lleva: ahora, suma: ahora + faltaDesde(hacia, configuracion) });
  }
  const siguiente: Estado = {
    ...estado,
    lleva,
    desde,
    cerradas,
    cola: [...cola.slice(lugar + 1), ...nuevos].sort(porOrden),
    apuntes: estado.apuntes + nuevos.length,
    sobras: estado.sobras + lugar,
  };
  const papel = esquina === configuracion.salida ? 'salida' : esLaLlegada ? 'llegada' : null;
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'cierra',
        nombre: nombreDe(esquina, plano),
        papel,
        lleva: sale.lleva,
        falta: configuracion.porCalle === 0 ? null : faltaDesde(esquina, configuracion),
        mejora,
        tirados: lugar,
        acaba: porQueAcaba(siguiente),
      },
    ],
  };
}

function porQueAcaba(estado: Estado): 'llegada' | 'vacia' | 'sin-llegar' | null {
  if (haParado(estado)) return 'llegada';
  if (enEspera(estado).length > 0) return null;
  return tardaEnLlegar(estado) === null ? 'sin-llegar' : 'vacia';
}

const yaEsta = (estado: Estado): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'ya-esta', tarda: tardaEnLlegar(estado) }],
});

/** Hasta el final, sin parar en cada esquina. */
export function acabar(partida: Estado): Estado {
  let estado = partida;
  while (porQueAcaba(estado) === null) estado = cerrar(estado).estado;
  return estado;
}

function terminar(partida: Estado): Transicion<Estado, Suceso> {
  if (porQueAcaba(partida) !== null) return yaEsta(partida);
  const estado = acabar(partida);
  return {
    estado,
    sucesos: [
      {
        tipo: 'de-golpe',
        cerradas: estado.cerradas.length - partida.cerradas.length,
        tarda: tardaEnLlegar(estado),
      },
    ],
  };
}

/** Cambiar la ciudad obliga a empezar otra vez: lo que se había cerrado se cerró con las calles de antes. */
function cambiar(estado: Estado, que: 'cortar' | 'salida' | 'llegada', esquina: Esquina): Transicion<Estado, Suceso> {
  const { configuracion, plano } = estado;
  const no = (motivo: 'ocupada' | 'cortada' | 'fuera'): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo: 'no-se-puede', motivo }],
  });
  if (!Number.isInteger(esquina) || esquina < 0 || esquina >= cuantas(plano)) return no('fuera');
  if (esquina === configuracion.salida || esquina === configuracion.llegada) return no('ocupada');
  const nombre = nombreDe(esquina, plano);
  const cortada = plano.cortadas.includes(esquina);
  if (que !== 'cortar') {
    if (cortada) return no('cortada');
    return {
      estado: iniciar({ ...configuracion, [que]: esquina }),
      sucesos: [{ tipo: 'cambia', nombre, que }],
    };
  }
  const cortadas = cortada
    ? plano.cortadas.filter((una) => una !== esquina)
    : [...plano.cortadas, esquina].sort((una, otra) => una - otra);
  return {
    estado: iniciar({ ...configuracion, cortadas }),
    sucesos: [{ tipo: 'cambia', nombre, que: cortada ? 'abre' : 'corta' }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'cerrar') return cerrar(estado);
  if (accion.tipo === 'terminar') return terminar(estado);
  return cambiar(estado, accion.tipo, accion.esquina);
}

/** La cota no se pasa nunca si promete, por cada calle, como mucho lo que tarda la más rápida que puede haber. */
export const cotaDeFiar = ({ porCalle, minimo }: Configuracion): boolean => porCalle <= minimo;

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Hasta una esquina cerrada no hay ningún camino más rápido que el encontrado',
    seCumple: ({ configuracion, plano, cerradas, lleva }) => {
      const deVerdad = tiemposDeVerdad(configuracion.salida, plano);
      return cerradas.every((esquina) => lleva[esquina] === deVerdad[esquina]);
    },
    exigible: ({ configuracion }) => cotaDeFiar(configuracion),
  },
  {
    nombre: 'Las esquinas se cierran de menor a mayor suma',
    seCumple: ({ configuracion, cerradas, lleva }) => {
      const sumas = cerradas.map((esquina) => (lleva[esquina] ?? 0) + faltaDesde(esquina, configuracion));
      return sumas.every((suma, lugar) => suma >= (sumas[lugar - 1] ?? 0));
    },
    exigible: ({ configuracion }) => cotaDeFiar(configuracion),
  },
  {
    nombre: 'Ninguna esquina se cierra dos veces ni está cortada',
    seCumple: ({ cerradas, plano }) =>
      new Set(cerradas).size === cerradas.length && !cerradas.some((una) => plano.cortadas.includes(una)),
  },
  {
    nombre: 'Lo que ha entrado en la cola se ha cerrado, se ha tirado o sigue en ella',
    seCumple: ({ apuntes, cerradas, sobras, cola }) => apuntes === cerradas.length + sobras + cola.length,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-dijkstra-y-a-estrella',
  iniciar,
  reducir,
  siguiente: (estado) => (porQueAcaba(estado) === null ? { tipo: 'cerrar' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
