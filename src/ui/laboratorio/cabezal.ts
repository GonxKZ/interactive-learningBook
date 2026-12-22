/**
 * La cabeza de la película: en qué punto de la historia está el dibujo, con decimales. En 3,4 el paso 4 va por
 * el 40 %. Un solo número lo mueve todo, así que rebobinar es recorrer lo mismo al revés, y cambiar de idea a
 * mitad de camino es cambiarle el destino.
 */
import { crearResorte, duracion, evaluar } from '#dominio/fisica/resorte.ts';
import type { EstadoDeResorte } from '#dominio/fisica/resorte.ts';

/** Sin rebote: pasarse sería enseñar un trozo del paso siguiente. */
const RESORTE = crearResorte(0.72);
/** Partes de un paso que ya no se aprecian. */
const UMBRAL = 0.004;

export class Cabezal {
  #destino: number;
  #salida: EstadoDeResorte = { distancia: 0, velocidad: 0 };
  #desde = 0;
  #dura = 0;
  /** Lo más tarde que se le ha preguntado. */
  #reloj = 0;

  constructor(posicion = 0) {
    this.#destino = posicion;
  }

  get destino(): number {
    return this.#destino;
  }

  /** Dónde está en ese instante, en milisegundos. */
  en(instante: number): number {
    const ahora = this.#sinVolver(instante);
    return this.quieto(ahora) ? this.#destino : this.#destino + this.#estado(ahora).distancia;
  }

  quieto(instante: number): boolean {
    return (this.#sinVolver(instante) - this.#desde) / 1000 >= this.#dura;
  }

  perseguir(destino: number, instante: number): void {
    if (destino === this.#destino) return;
    const ahora = this.#sinVolver(instante);
    const velocidad = this.quieto(ahora) ? 0 : this.#estado(ahora).velocidad;
    const distancia = this.en(ahora) - destino;
    // Si iba hacia el lado contrario, ese impulso la alejaría más: se para y vuelve.
    const acompana = distancia * velocidad <= 0;
    this.#salida = { distancia, velocidad: acompana ? velocidad : 0 };
    this.#destino = destino;
    this.#desde = ahora;
    this.#dura = duracion(RESORTE, this.#salida, UMBRAL);
  }

  /** La deja quieta en un punto: mientras un dedo arrastra la línea de tiempo, manda el dedo. */
  fijar(posicion: number): void {
    this.#destino = posicion;
    this.#dura = 0;
  }

  /**
   * `requestAnimationFrame` da la hora a la que empezó la imagen, y entre medias el dibujo ya se puede haber puesto al
   * día con una hora posterior. Con la de antes daría un paso atrás.
   */
  #sinVolver(instante: number): number {
    this.#reloj = Math.max(this.#reloj, instante);
    return this.#reloj;
  }

  #estado(ahora: number): EstadoDeResorte {
    return evaluar(RESORTE, this.#salida, (ahora - this.#desde) / 1000);
  }
}
