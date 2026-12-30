/**
 * La CPU prepara fotogramas y la GPU los dibuja, cada una de uno en uno. La CPU puede adelantarse, pero solo hasta que
 * haya tantos en vuelo como se permita: el que hace ese número espera a que salga uno. Es la misma cuenta que hace el
 * ejemplo del capítulo.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  /** Milisegundos que tarda cada una con un fotograma. */
  readonly cpu: number;
  readonly gpu: number;
  readonly enVuelo: number;
  /** Si la CPU se atasca con uno de los fotogramas. */
  readonly tropieza: boolean;
}

export interface Fotograma {
  readonly numero: number;
  /** Cuándo empieza a prepararlo la CPU, cuándo lo deja listo, y cuándo lo coge y lo acaba la GPU. */
  readonly empieza: number;
  readonly listo: number;
  readonly dibuja: number;
  readonly acaba: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly fotogramas: readonly Fotograma[];
  /** En milisegundos. `null` si no ha empezado. */
  readonly ahora: number | null;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | { readonly tipo: 'sale'; readonly numero: number; readonly tarda: number }
  | { readonly tipo: 'listo'; readonly numero: number; readonly seHaAtascado: boolean }
  | { readonly tipo: 'dibuja'; readonly numero: number; readonly reciente: boolean }
  | { readonly tipo: 'gpu-parada' }
  | { readonly tipo: 'empieza'; readonly numero: number }
  | { readonly tipo: 'cpu-espera'; readonly numero: number; readonly enVuelo: number }
  | { readonly tipo: 'no-procede' };

/** Los que se ven en la historia. Con cuatro en vuelo, el séptimo ya tarda lo que van a tardar todos. */
export const CUANTOS = 8;
export const MAXIMO_EN_VUELO = 4;
const TROPIEZO = 24;
/** El quinto, contando desde 0. */
const EL_QUE_TROPIEZA = 4;

/** Cuándo pasa cada cosa, con lo que tarda la CPU en cada fotograma. */
export function simular(
  cpu: (cual: number) => number,
  gpu: number,
  enVuelo: number,
  cuantos: number,
): readonly Fotograma[] {
  const fotogramas: Fotograma[] = [];
  for (let cual = 0; cual < cuantos; cual += 1) {
    const anterior = fotogramas.at(-1);
    // Usa lo mismo que el que va `enVuelo` por delante, así que espera a que salga.
    const suValla = fotogramas[cual - enVuelo];
    const empieza = Math.max(anterior?.listo ?? 0, suValla?.acaba ?? 0);
    const listo = empieza + cpu(cual);
    const dibuja = Math.max(listo, anterior?.acaba ?? 0);
    fotogramas.push({ numero: cual + 1, empieza, listo, dibuja, acaba: dibuja + gpu });
  }
  return fotogramas;
}

const iniciar = (configuracion: Configuracion): Estado => {
  const { cpu, gpu, enVuelo, tropieza } = configuracion;
  const loQueTarda = (cual: number): number => (tropieza && cual === EL_QUE_TROPIEZA ? TROPIEZO : cpu);
  return { configuracion, fotogramas: simular(loQueTarda, gpu, enVuelo, CUANTOS), ahora: null };
};

/** Cuándo pasa lo siguiente. */
function proximo({ fotogramas, ahora }: Estado): number | null {
  const momentos = fotogramas.flatMap(({ empieza, listo, dibuja, acaba }) => [empieza, listo, dibuja, acaba]);
  const quedan = momentos.filter((momento) => ahora === null || momento > ahora);
  return quedan.length === 0 ? null : Math.min(...quedan);
}

/** Todo lo que pasa en un mismo momento, en el orden en que se cuenta. */
function* sucesosEn({ fotogramas, configuracion }: Estado, ahora: number): Generator<Suceso> {
  const sale = fotogramas.find(({ acaba }) => acaba === ahora);
  const listo = fotogramas.find((uno) => uno.listo === ahora);
  const dibuja = fotogramas.find((uno) => uno.dibuja === ahora);
  const empieza = fotogramas.find((uno) => uno.empieza === ahora);
  const siguiente = fotogramas.find((uno) => uno.empieza > ahora);
  if (sale !== undefined) yield { tipo: 'sale', numero: sale.numero, tarda: sale.acaba - sale.empieza };
  if (listo !== undefined) {
    const seHaAtascado = listo.listo - listo.empieza > configuracion.cpu;
    yield { tipo: 'listo', numero: listo.numero, seHaAtascado };
  }
  if (dibuja !== undefined)
    yield { tipo: 'dibuja', numero: dibuja.numero, reciente: listo?.numero === dibuja.numero };
  else if (sale !== undefined && sale.numero < CUANTOS) yield { tipo: 'gpu-parada' };
  if (empieza !== undefined) yield { tipo: 'empieza', numero: empieza.numero };
  else if (listo !== undefined && siguiente !== undefined)
    yield { tipo: 'cpu-espera', numero: siguiente.numero, enVuelo: configuracion.enVuelo };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const ahora = proximo(estado);
  if (ahora === null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  return { estado: { ...estado, ahora }, sucesos: [...sucesosEn(estado, ahora)] };
}

/** Los que ya han salido. */
export const salidos = ({ fotogramas, ahora }: Estado): readonly Fotograma[] =>
  fotogramas.filter(({ acaba }) => ahora !== null && acaba <= ahora);

/** Los que están empezados y sin acabar. */
export const volando = ({ fotogramas, ahora }: Estado): readonly Fotograma[] =>
  fotogramas.filter(({ empieza, acaba }) => ahora !== null && empieza <= ahora && acaba > ahora);

export interface Medidas {
  /** De que salió el anterior a que ha salido este. */
  readonly ritmo: number;
  /** De que la CPU lo empezó a que ha salido. */
  readonly tarda: number;
  /** De lo que va de uno a otro, el tanto por ciento en el que la GPU no ha hecho nada, con un decimal. */
  readonly parada: number;
}

/** Las del último que ha salido, si hay otro con el que compararlo. */
export function medidas(estado: Estado): Medidas | null {
  const [anterior, ultimo] = salidos(estado).slice(-2);
  if (anterior === undefined || ultimo === undefined) return null;
  const ritmo = ultimo.acaba - anterior.acaba;
  return {
    ritmo,
    tarda: ultimo.acaba - ultimo.empieza,
    parada: Math.round(1000 * (1 - (ultimo.acaba - ultimo.dibuja) / ritmo)) / 10,
  };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'nunca hay más en vuelo de los que se permiten',
    seCumple: (estado) => volando(estado).length <= estado.configuracion.enVuelo,
  },
  {
    nombre: 'cada una hace uno cada vez, y por orden',
    seCumple: ({ fotogramas }) =>
      fotogramas.every((uno, cual) => {
        const anterior = fotogramas[cual - 1];
        return anterior === undefined || (uno.empieza >= anterior.listo && uno.dibuja >= anterior.acaba);
      }),
  },
  {
    nombre: 'la GPU no coge ninguno que no esté listo',
    seCumple: ({ fotogramas }) => fotogramas.every(({ listo, dibuja }) => dibuja >= listo),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-fotogramas-en-vuelo',
  iniciar,
  reducir: seguir,
  siguiente: (estado) => (proximo(estado) === null ? null : { tipo: 'seguir' }),
  reloj: { momento: ({ ahora }) => ahora ?? 0, describir: (momento) => `${String(momento)} ms` },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
