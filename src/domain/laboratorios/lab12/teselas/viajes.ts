/**
 * Las mesas y los viajes. Una mesa guarda unos cuantos números; los demás están fuera. Cuando hace falta uno que
 * no está, se trae, y si no queda sitio sale el que lleva más tiempo sin usarse. Al salir, uno que ha cambiado hay
 * que devolverlo y uno que no, se olvida.
 *
 * Puede haber dos mesas, una dentro de la otra: lo que falta en la pequeña se busca en la grande, y solo si
 * tampoco está allí se trae de fuera.
 */
import { buclesDe, recorrer, vueltasDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { tocarLosDe } from './toques.ts';
import type { Matriz, Uso } from './toques.ts';

export const MATRICES: readonly Matriz[] = ['A', 'B', 'C', 'Q', 'K', 'V', 'S', 'R', 'O'];

/** Más lado que el de cualquier matriz de la mesa. */
const ANCHO = 64;

export interface Numero {
  readonly matriz: Matriz;
  readonly fila: number;
  readonly columna: number;
}

const PRIMERA: Readonly<Record<Matriz, number>> = {
  A: 0,
  B: ANCHO ** 2,
  C: 2 * ANCHO ** 2,
  Q: 3 * ANCHO ** 2,
  K: 4 * ANCHO ** 2,
  V: 5 * ANCHO ** 2,
  S: 6 * ANCHO ** 2,
  R: 7 * ANCHO ** 2,
  O: 8 * ANCHO ** 2,
};
const CLAVES = MATRICES.length * ANCHO ** 2;

const claveDe = (matriz: Matriz, fila: number, columna: number): number =>
  PRIMERA[matriz] + fila * ANCHO + columna;

export const numeroDe = (clave: number): Numero => ({
  matriz: MATRICES[Math.floor(clave / ANCHO ** 2)] ?? 'A',
  fila: Math.floor(clave / ANCHO) % ANCHO,
  columna: clave % ANCHO,
});

/** Cuántos números de cada matriz han entrado y han salido, en el orden de `MATRICES`. */
export interface Viajes {
  readonly traidos: readonly number[];
  readonly devueltos: readonly number[];
}

/** Lo que hay en una mesa, del que lleva más tiempo sin usarse al último, y si ha cambiado desde que llegó. */
export type EnLaMesa = readonly { readonly clave: number; readonly cambiado: boolean }[];

export interface Trabajo {
  /** Vueltas del bucle de dentro que ya se han hecho. */
  readonly hechas: number;
  /** De la mesa más pequeña a la más grande. */
  readonly mesas: readonly { readonly dentro: EnLaMesa; readonly viajes: Viajes }[];
}

const NINGUNO: Viajes = { traidos: MATRICES.map(() => 0), devueltos: MATRICES.map(() => 0) };

export const empezar = (sitios: readonly number[]): Trabajo => ({
  hechas: 0,
  mesas: sitios.map(() => ({ dentro: [], viajes: NINGUNO })),
});

export const cuantos = (porMatriz: readonly number[]): number =>
  porMatriz.reduce((total, uno) => total + uno, 0);

const FUERA = 0;
const IGUAL = 1;
const CAMBIADO = 2;

/**
 * Una mesa mientras se trabaja. Los números que hay encima forman una cadena, del que lleva más tiempo sin usarse
 * al último, y cada uno sabe quién va delante y quién detrás: así usar uno es sacarlo de donde esté y ponerlo al
 * final. La clave `CLAVES`, que no es de ningún número, une los dos extremos.
 */
class Mesa {
  readonly #sitio: number;
  readonly #debajo: Mesa | null;
  readonly #detras = new Int32Array(CLAVES + 1);
  readonly #delante = new Int32Array(CLAVES + 1);
  readonly #como = new Uint8Array(CLAVES);
  readonly #traidos: number[];
  readonly #devueltos: number[];
  #cuantos = 0;

  constructor(sitio: number, debajo: Mesa | null, { dentro, viajes }: Trabajo['mesas'][number]) {
    this.#sitio = sitio;
    this.#debajo = debajo;
    this.#traidos = [...viajes.traidos];
    this.#devueltos = [...viajes.devueltos];
    this.#detras[CLAVES] = CLAVES;
    this.#delante[CLAVES] = CLAVES;
    for (const { clave, cambiado } of dentro) this.#poner(clave, cambiado ? CAMBIADO : IGUAL);
  }

  tocar(clave: number, uso: Uso): void {
    const estaba = this.#como[clave] ?? FUERA;
    if (estaba === FUERA) {
      if (uso !== 'crea') {
        apuntar(this.#traidos, clave);
        this.#debajo?.tocar(clave, 'lee');
      }
      if (this.#cuantos === this.#sitio) this.#sacarElPrimero();
    } else {
      this.#quitar(clave);
    }
    this.#poner(clave, uso === 'lee' && estaba !== CAMBIADO ? IGUAL : CAMBIADO);
  }

  #poner(clave: number, como: number): void {
    const ultimo = this.#delante[CLAVES] ?? CLAVES;
    this.#detras[ultimo] = clave;
    this.#delante[clave] = ultimo;
    this.#detras[clave] = CLAVES;
    this.#delante[CLAVES] = clave;
    this.#como[clave] = como;
    this.#cuantos += 1;
  }

  #quitar(clave: number): void {
    const [antes, despues] = [this.#delante[clave] ?? CLAVES, this.#detras[clave] ?? CLAVES];
    this.#detras[antes] = despues;
    this.#delante[despues] = antes;
    this.#como[clave] = FUERA;
    this.#cuantos -= 1;
  }

  #sacarElPrimero(): void {
    const clave = this.#detras[CLAVES] ?? CLAVES;
    if (this.#como[clave] === CAMBIADO) this.#devolver(clave);
    this.#quitar(clave);
  }

  #devolver(clave: number): void {
    apuntar(this.#devueltos, clave);
    this.#debajo?.tocar(clave, 'crea');
  }

  #claves(): readonly number[] {
    const claves: number[] = [];
    for (
      let clave = this.#detras[CLAVES] ?? CLAVES;
      clave !== CLAVES;
      clave = this.#detras[clave] ?? CLAVES
    ) {
      claves.push(clave);
    }
    return claves;
  }

  /** Al acabar, lo que ha cambiado vuelve a su sitio. Todo se queda en la mesa, que ya no hace falta mover nada. */
  devolver(): void {
    for (const clave of this.#claves()) {
      if (this.#como[clave] === CAMBIADO) {
        this.#devolver(clave);
        this.#como[clave] = IGUAL;
      }
    }
  }

  ver(): Trabajo['mesas'][number] {
    return {
      dentro: this.#claves().map((clave) => ({ clave, cambiado: this.#como[clave] === CAMBIADO })),
      viajes: { traidos: this.#traidos, devueltos: this.#devueltos },
    };
  }
}

function apuntar(cuenta: number[], clave: number): void {
  const matriz = Math.floor(clave / ANCHO ** 2);
  cuenta[matriz] = (cuenta[matriz] ?? 0) + 1;
}

/** Sigue un programa hasta la vuelta que se pida. En la última devuelve todo lo que ha cambiado. */
export function seguir(
  programa: Programa,
  sitios: readonly number[],
  trabajo: Trabajo,
  hasta: number,
): Trabajo {
  const bucles = buclesDe(programa);
  const total = vueltasDe(programa);
  const mesas: Mesa[] = [];
  for (let n = sitios.length - 1; n >= 0; n -= 1) {
    const suya = trabajo.mesas[n] ?? { dentro: [], viajes: NINGUNO };
    mesas.unshift(new Mesa(sitios[n] ?? 0, mesas[0] ?? null, suya));
  }
  const [cerca] = mesas;
  const fin = Math.min(hasta, total);
  recorrer(bucles, trabajo.hechas, fin, (letras) => {
    tocarLosDe(programa, letras, (matriz, fila, columna, uso) => {
      cerca?.tocar(claveDe(matriz, fila, columna), uso);
    });
  });
  if (fin === total && trabajo.hechas < total) for (const mesa of mesas) mesa.devolver();
  return { hechas: fin, mesas: mesas.map((mesa) => mesa.ver()) };
}

/** El programa entero, con las mesas vacías al empezar. */
export const entero = (programa: Programa, sitios: readonly number[]): Trabajo =>
  seguir(programa, sitios, empezar(sitios), vueltasDe(programa));
