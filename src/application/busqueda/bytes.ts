/**
 * Números pequeños en pocos bytes: siete cifras binarias por byte, y la octava dice si el número sigue. Los
 * que más se repiten son los más bajos, y ocupan uno solo.
 */

export class Escritor {
  readonly #bytes: number[] = [];

  /** Un entero de cero en adelante. */
  natural(numero: number): void {
    let resto = numero;
    while (resto > 0x7f) {
      this.#bytes.push((resto & 0x7f) | 0x80);
      resto = Math.floor(resto / 0x80);
    }
    this.#bytes.push(resto);
  }

  terminar(): Uint8Array {
    return Uint8Array.from(this.#bytes);
  }
}

export class Lector {
  readonly #bytes: Uint8Array;
  readonly #alAcabarse: () => Error;
  #donde = 0;

  /** `alAcabarse` da el error de un archivo cortado. */
  constructor(bytes: Uint8Array, alAcabarse: () => Error) {
    this.#bytes = bytes;
    this.#alAcabarse = alAcabarse;
  }

  natural(): number {
    let numero = 0;
    for (let peso = 1; ; peso *= 0x80) {
      const byte = this.#bytes[this.#donde];
      if (byte === undefined) throw this.#alAcabarse();
      this.#donde += 1;
      numero += (byte & 0x7f) * peso;
      if (byte <= 0x7f) return numero;
    }
  }

  get quedan(): number {
    return this.#bytes.length - this.#donde;
  }
}
