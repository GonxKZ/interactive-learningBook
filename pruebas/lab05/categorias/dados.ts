/** El azar del libro, con memoria: cada tirada deja preparado el siguiente número. */
import { crearAzar, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export class Dados {
  private azar: Azar;

  constructor(semilla: number) {
    this.azar = crearAzar(semilla);
  }

  /** Un entero entre los dos, ambos incluidos. */
  entero(minimo: number, maximo: number): number {
    const tirada = tirarEntero(this.azar, minimo, maximo);
    this.azar = tirada.azar;
    return tirada.valor;
  }

  /** Cierto tantas veces de cada cien como se pida. */
  sale(deCadaCien: number): boolean {
    const tirada = tirarReal(this.azar);
    this.azar = tirada.azar;
    return tirada.valor * 100 < deCadaCien;
  }

  uno<Dato>(lista: readonly Dato[]): Dato {
    const dato = lista[this.entero(0, lista.length - 1)];
    if (dato === undefined) throw new RangeError('No hay entre qué elegir');
    return dato;
  }
}
