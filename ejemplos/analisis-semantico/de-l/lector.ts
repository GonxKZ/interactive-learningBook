import type { Nodo } from './arbol.ts';
import { fichasDe, type Ficha, type Sitio } from './fichas.ts';

export class ErrorDeSintaxis extends Error {
  sitio: Sitio;
  constructor(mensaje: string, { linea, columna }: Sitio) {
    super(`línea ${linea}, columna ${columna}: ${mensaje}`);
    this.sitio = { linea, columna };
  }
}

/** Las fichas de un programa y por cuál se va. */
export class Lector {
  toca = 0;
  readonly fichas: Ficha[];
  readonly errores: ErrorDeSintaxis[] = [];
  constructor(programa: string) {
    this.fichas = fichasDe(programa);
  }

  // region: lector
  /** La ficha que toca, o una de más adelante, sin moverse. */
  mira(lejos = 0): Ficha {
    const ultima = this.fichas.length - 1;
    const ficha = this.fichas[Math.min(this.toca + lejos, ultima)];
    if (ficha === undefined) throw new Error('no hay fichas');
    return ficha;
  }
  /** La misma, y se pasa a la siguiente. */
  pasa(): Ficha {
    const ficha = this.mira();
    this.toca += 1;
    return ficha;
  }
  hay(texto: string): boolean {
    return this.mira().texto === texto;
  }
  /** Si está, se pasa. Si no, no se toca nada. */
  quita(texto: string): boolean {
    const esta = this.hay(texto);
    if (esta) this.toca += 1;
    return esta;
  }
  /** Tiene que estar. */
  pide(texto: string): Ficha {
    return this.hay(texto) ? this.pasa() : this.falta(`«${texto}»`);
  }
  nombre(): Ficha {
    const { clase } = this.mira();
    return clase === 'nombre' ? this.pasa() : this.falta('un nombre');
  }
  // endregion

  // region: falta
  /** No se puede seguir leyendo esto. */
  falta(que: string): never {
    const { texto, sitio } = this.mira();
    const antes = this.fichas[this.toca - 1];
    if (antes !== undefined && antes.sitio.linea < sitio.linea) {
      const { linea, columna } = antes.sitio;
      const fin = { linea, columna: columna + antes.texto.length };
      throw new ErrorDeSintaxis(
        `falta ${que} después de «${antes.texto}»`,
        fin,
      );
    }
    const hallado =
      texto === '' ? 'se acaba el programa' : `hay «${texto}»`;
    throw new ErrorDeSintaxis(`falta ${que} y ${hallado}`, sitio);
  }
  /** Está mal, pero se sabe qué quería decir y se puede seguir. */
  avisa(mensaje: string): void {
    this.errores.push(new ErrorDeSintaxis(mensaje, this.mira().sitio));
  }
  // endregion

  /** Cero o más, separadas por comas, hasta `cierra`. */
  lista(cierra: string, uno: () => Nodo, sobraUna = false): Nodo[] {
    const nodos: Nodo[] = [];
    if (this.quita(cierra)) return nodos;
    do nodos.push(uno());
    while (this.quita(',') && !(sobraUna && this.hay(cierra)));
    this.pide(cierra);
    return nodos;
  }
}

export const crea = (
  clase: string,
  { texto, sitio }: Ficha,
  ...hijos: Nodo[]
): Nodo => ({ clase, texto, sitio, hijos });
