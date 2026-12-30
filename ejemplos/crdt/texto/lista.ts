// Una nota en la que cada letra tiene un nombre que no cambia.

/** La hora de Lamport y el aparato, para que no haya dos iguales. */
type Nombre = readonly [hora: number, aparato: string];

type Letra = {
  readonly nombre: Nombre;
  readonly letra: string;
  readonly tras: Nombre | null;
};

const posterior = (a: Nombre, b: Nombre): boolean =>
  a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);

const mismo = (a: Nombre, b: Nombre): boolean =>
  a[0] === b[0] && a[1] === b[1];

// region: lista
export class Nota {
  readonly #aparato: string;
  #hora = 0;
  #letras: Letra[] = [];
  #borradas: Nombre[] = [];

  constructor(aparato: string) {
    this.#aparato = aparato;
  }

  /** Pone una letra detrás de otra, o al principio. */
  escribe(letra: string, tras: Nombre | null): Letra {
    const nueva: Letra = {
      nombre: [this.#hora + 1, this.#aparato], letra, tras,
    };
    this.recibe(nueva);
    return nueva;
  }

  recibe(nueva: Letra): void {
    const { nombre, tras } = nueva;
    this.#hora = Math.max(this.#hora, nombre[0]);
    let donde = tras === null ? 0 : 1 + this.#letras.findIndex(
      (una) => mismo(una.nombre, tras),
    );
    // Las que son posteriores a esta se quedan delante.
    for (;;) {
      const siguiente = this.#letras[donde];
      if (!siguiente || !posterior(siguiente.nombre, nombre)) break;
      donde += 1;
    }
    this.#letras.splice(donde, 0, nueva);
  }

  /** La letra no se quita. Se apunta que ya no se enseña. */
  borra(nombre: Nombre): Nombre {
    this.#borradas.push(nombre);
    return nombre;
  }
  // endregion

  texto(): string {
    return this.#letras
      .filter((una) => !this.#borradas.some((b) => mismo(b, una.nombre)))
      .map((una) => una.letra)
      .join('');
  }

  guardadas(): number {
    return this.#letras.length;
  }
}

/** Escribe una palabra seguida y devuelve lo que hay que mandar. */
export const palabra = (
  nota: Nota,
  letras: string,
  tras: Nombre | null,
): Letra[] => {
  const mandadas: Letra[] = [];
  let detras = tras;
  for (const letra of letras) {
    const puesta = nota.escribe(letra, detras);
    mandadas.push(puesta);
    detras = puesta.nombre;
  }
  return mandadas;
};
