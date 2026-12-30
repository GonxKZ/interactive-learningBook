/** Las palabras de un trozo de Java, con el sitio en el que están. */
import { citarCodigo } from '#dominio/texto/marcado.ts';

export class NoSeEntiende extends Error {}

export function fallar(porQue: string): never {
  throw new NoSeEntiende(porQue);
}

export interface Ficha {
  readonly clase: 'nombre' | 'numero' | 'texto' | 'signo';
  readonly valor: string;
  readonly desde: number;
  readonly hasta: number;
}

const FICHAS =
  /\s+|\/\/.*|(?<nombre>[\p{L}_$][\p{L}\p{N}_$]*)|(?<numero>\d[\d_]*)|"(?<texto>[^"\n]*)"|(?<signo>->|::|==|!=|<=|>=|&&|\|\||[-+*/%<>!().,;])|(?<suelto>.)/gu;

export function trocear(texto: string): readonly Ficha[] {
  const fichas: Ficha[] = [];
  for (const { groups = {}, index, 0: entera } of texto.matchAll(FICHAS)) {
    const { nombre, numero, texto: comillas, signo, suelto } = groups;
    const sitio = { desde: index, hasta: index + entera.length };
    if (suelto !== undefined)
      fallar(suelto === '"' ? 'Falta la comilla que cierra un texto.' : `Aquí sobra ${citarCodigo(suelto)}.`);
    if (nombre !== undefined) fichas.push({ clase: 'nombre', valor: nombre, ...sitio });
    else if (numero !== undefined)
      fichas.push({ clase: 'numero', valor: numero.replaceAll('_', ''), ...sitio });
    else if (comillas !== undefined) fichas.push({ clase: 'texto', valor: comillas, ...sitio });
    else if (signo !== undefined) fichas.push({ clase: 'signo', valor: signo, ...sitio });
  }
  return fichas;
}

/** Las palabras de una en una. */
export class Cinta {
  readonly #texto: string;
  readonly #fichas: readonly Ficha[];
  #van = 0;

  constructor(texto: string) {
    this.#texto = texto;
    this.#fichas = trocear(texto);
  }

  mira(cuantasMas = 0): Ficha | undefined {
    return this.#fichas[this.#van + cuantasMas];
  }

  coge(): Ficha {
    const ficha = this.mira() ?? fallar('Falta un paréntesis que cierre.');
    this.#van += 1;
    return ficha;
  }

  es(valor: string, cuantasMas = 0): boolean {
    const ficha = this.mira(cuantasMas);
    return ficha !== undefined && ficha.clase !== 'texto' && ficha.valor === valor;
  }

  /** Avanza si lo que viene es eso, todo seguido. */
  sigue(...valores: readonly string[]): boolean {
    if (!valores.every((valor, lugar) => this.es(valor, lugar))) return false;
    this.#van += valores.length;
    return true;
  }

  pide(valor: string): void {
    if (this.sigue(valor)) return;
    const viene = this.mira();
    fallar(
      viene === undefined
        ? 'Falta un paréntesis que cierre.'
        : `Aquí va ${citarCodigo(valor)}, y hay ${citarCodigo(viene.valor)}.`,
    );
  }

  /** Lo escrito desde una ficha hasta la última que se ha leído, en un renglón. */
  desde({ desde }: Ficha): string {
    const hasta = this.#fichas[this.#van - 1]?.hasta ?? desde;
    return this.#texto.slice(desde, hasta).replace(/\s+/gu, ' ');
  }
}
