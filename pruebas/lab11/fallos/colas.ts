/**
 * Colas de las que se sabe la respuesta exacta. Con llegadas y servicios exponenciales, la teoría dice cuánta
 * gente hay dentro de media y cuántos se quedan fuera; el motor de la mesa tiene que dar lo mismo.
 *
 * Las fórmulas son las de M/M/1, M/M/c (Erlang C), M/M/1/K y M/D/1 (Pollaczek-Jinchin).
 */
import { avanzarCarga, iniciarCarga } from '../../../src/domain/laboratorios/lab11/fallos/carga/motor.ts';
import type {
  ConfiguracionDeCarga,
  EstadoDeCarga,
  Reparto,
} from '../../../src/domain/laboratorios/lab11/fallos/carga/tipos.ts';

export const SEMILLA = 11;
/** Lo que tarda de media un servicio, en milisegundos del motor. */
const SERVICIO_MS = 10;

export interface Cola {
  readonly nombre: string;
  /** Trabajo que llega por puesto y unidad de tiempo: con 1 no daría abasto. */
  readonly ocupacion: number;
  readonly puestos: number;
  /** Los que caben esperando; `null` si no hay límite. */
  readonly esperan: number | null;
  readonly servicio: Reparto;
}

export const COLAS: readonly Cola[] = [
  { nombre: 'M/M/1 al 50 %', ocupacion: 0.5, puestos: 1, esperan: null, servicio: 'exponencial' },
  { nombre: 'M/M/1 al 80 %', ocupacion: 0.8, puestos: 1, esperan: null, servicio: 'exponencial' },
  { nombre: 'M/M/1 al 90 %', ocupacion: 0.9, puestos: 1, esperan: null, servicio: 'exponencial' },
  { nombre: 'M/M/3 al 80 %', ocupacion: 0.8, puestos: 3, esperan: null, servicio: 'exponencial' },
  { nombre: 'M/D/1 al 80 %', ocupacion: 0.8, puestos: 1, esperan: null, servicio: 'fijo' },
  { nombre: 'M/M/1/5 al 90 %', ocupacion: 0.9, puestos: 1, esperan: 4, servicio: 'exponencial' },
  { nombre: 'M/M/1/5 al 150 %', ocupacion: 1.5, puestos: 1, esperan: 4, servicio: 'exponencial' },
];

export interface Exacto {
  /** Cuántos hay dentro de media, entre la cola y los puestos. */
  readonly dentro: number;
  /** Parte de los que llegan y se encuentran la cola llena. */
  readonly rechazados: number;
}

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export function exacto({ ocupacion: rho, puestos, esperan, servicio }: Cola): Exacto {
  if (servicio === 'fijo') return { dentro: rho + rho ** 2 / (2 * (1 - rho)), rechazados: 0 };
  if (esperan !== null) {
    // Un solo puesto: la probabilidad de que haya n dentro es proporcional a rho elevado a n.
    const pesos = Array.from({ length: esperan + 2 }, (_, n) => rho ** n);
    const total = pesos.reduce((suma, peso) => suma + peso, 0);
    return {
      dentro: pesos.reduce((suma, peso, n) => suma + n * peso, 0) / total,
      rechazados: (pesos.at(-1) ?? 0) / total,
    };
  }
  const carga = rho * puestos;
  const todosOcupados = carga ** puestos / factorial(puestos) / (1 - rho);
  const conHueco = Array.from({ length: puestos }, (_, n) => carga ** n / factorial(n));
  const espera = todosOcupados / (conHueco.reduce((suma, peso) => suma + peso, 0) + todosOcupados);
  return { dentro: carga + (espera * rho) / (1 - rho), rechazados: 0 };
}

const configurar = (cola: Cola, semilla: number, cuantas: number): ConfiguracionDeCarga => ({
  modo: 'carga',
  semilla,
  llegadas: {
    compra: { cadaMs: SERVICIO_MS / (cola.ocupacion * cola.puestos), reparto: 'exponencial', cuantas },
  },
  destinos: {
    pagos: {
      puestos: cola.puestos,
      mediaMs: SERVICIO_MS,
      reparto: cola.servicio,
      cola: cola.esperan,
      miraElPlazo: false,
    },
    catalogo: { puestos: 1, mediaMs: 1, reparto: 'fijo', cola: null, miraElPlazo: false },
  },
  hilos: null,
  compartimentos: null,
  plazoMs: null,
  reintentos: { maximo: 0, esperaMs: 0, crece: false, topeMs: 0, alAzar: false },
  plomos: null,
  averias: [],
  lentitud: 1,
  tramoMs: null,
});

const TROZO_MS = 1000;
function correr(estado: EstadoDeCarga, servicios: number): EstadoDeCarga {
  let actual = estado;
  for (let ms = 0; ms < servicios * SERVICIO_MS; ms += TROZO_MS) {
    actual = avanzarCarga(actual, { tipo: 'adelanta', ms: TROZO_MS }).estado;
  }
  return actual;
}

export interface Medida {
  readonly media: number;
  /** Error típico de la media: la desviación entre repeticiones partida por la raíz de cuántas hay. */
  readonly error: number;
}

function resumir(valores: readonly number[]): Medida {
  const media = valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
  const varianza = valores.reduce((suma, valor) => suma + (valor - media) ** 2, 0) / (valores.length - 1);
  return { media, error: Math.sqrt(varianza / valores.length) };
}

export interface MedidaDeCola {
  readonly dentro: Medida;
  readonly rechazados: Medida;
  /**
   * Diferencia mayor, en todas las repeticiones, entre los dos lados de la ley de Little. Los dos salen de los
   * mismos sucesos: descubre un cliente perdido, pero lo que comprueba la teoría es la longitud media.
   */
  readonly peorLittle: number;
}

/**
 * Repite la cola con semillas distintas. En cada repetición deja pasar `calentar` servicios para que la cola
 * vacía del principio no cuente, y mide los `medir` siguientes.
 */
export function medirCola(
  cola: Cola,
  { repeticiones, calentar, medir }: { repeticiones: number; calentar: number; medir: number },
): MedidaDeCola {
  const dentro: number[] = [];
  const rechazados: number[] = [];
  let peorLittle = 0;
  // Cada cola tiene sus semillas. Si las compartieran, una racha de llegadas flojas se vería en todas a la vez
  // y parecería un sesgo del motor.
  const primera = SEMILLA + 1000 * COLAS.findIndex(({ nombre }) => nombre === cola.nombre);
  for (let vez = 0; vez < repeticiones; vez += 1) {
    const inicio = iniciarCarga(configurar(cola, primera + vez, Number.MAX_SAFE_INTEGER));
    const antes = correr(inicio, calentar);
    const despues = correr(antes, medir);
    dentro.push((despues.area - antes.area) / (despues.ahora - antes.ahora));
    const llamadas = despues.trabajos.pagos.llamadas - antes.trabajos.pagos.llamadas;
    rechazados.push((despues.trabajos.pagos.rechazadas - antes.trabajos.pagos.rechazadas) / llamadas);
    const deLosDeDentro = despues.peticiones.reduce((suma, { llego }) => suma + despues.ahora - llego, 0);
    peorLittle = Math.max(peorLittle, Math.abs(despues.area - despues.estancias - deLosDeDentro));
  }
  return { dentro: resumir(dentro), rechazados: resumir(rechazados), peorLittle };
}
