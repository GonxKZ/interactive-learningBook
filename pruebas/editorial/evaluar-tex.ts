/**
 * Hace la cuenta que hay escrita en la línea con números de una fórmula, tal como la haría quien la lee: con esas cifras
 * y esas unidades, y sin mirar `calcular`.
 */
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { cambiarSimbolos } from '#dominio/explicaciones/formula/simbolos.ts';
import { enFormula } from '#ui/editorial/ecuacion/dibujo.ts';

/** Cuánto vale cada unidad en las del Sistema Internacional. Solo hacen falta las de las fórmulas que las llevan dentro. */
const UNIDADES: Readonly<Record<string, number>> = {
  '': 1,
  V: 1,
  W: 1,
  GHz: 1e9,
  fF: 1e-15,
  ms: 1e-3,
  µs: 1e-6,
  KiB: 1024,
  MiB: 1024 ** 2,
  MB: 1e6,
  'MB/s': 1e6,
};
const EN_ALTO = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** «(28 × 10⁹)», «5 242 880», «1 fF»: el número que se lee. */
export function leerNumero(escrito: string): number {
  const partes =
    /^\(?(−?)([\d\u202F]+(?:,\d+)?)(?:\s*×\s*10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?:\u00a0(\D.*?))?\)?$/u.exec(escrito);
  if (partes === null) throw new Error(`No es un número: «${escrito}»`);
  const [, signo = '', cifras = '', menos = '', alto = '', unidad = ''] = partes;
  const factor = UNIDADES[unidad];
  if (factor === undefined) throw new Error(`No se sabe cuánto vale «${unidad}»`);
  const exponente =
    Number(alto.replace(/./gu, (cifra) => String(EN_ALTO.indexOf(cifra)))) * (menos === '' ? 1 : -1);
  const numero = Number(`${cifras.replaceAll('\u202F', '').replace(',', '.')}e${String(exponente)}`);
  return (signo === '' ? 1 : -1) * numero * factor;
}

const factorial = (numero: number): number => (numero <= 1 ? 1 : numero * factorial(numero - 1));
const resto = (uno: number, otro: number): number => uno - otro * Math.floor(uno / otro);

/** Un analizador de lo que usan las fórmulas del libro. Lo que no conoce lo dice, para que nadie crea que lo ha mirado. */
class Cuenta {
  readonly #fichas: readonly string[];
  readonly #valores: Readonly<Record<string, string>>;
  #lugar = 0;

  constructor(tex: string, valores: Readonly<Record<string, string>>) {
    // El tamaño de los paréntesis y los espacios no cambian la cuenta. `30\,000` es un número, y `299{,}79` también.
    const limpio = tex
      .replace(/(\d)\\,(?=\d)/gu, '$1')
      .replace(/(\d)\{,\}(?=\d)/gu, '$1.')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr)(?![a-z])|\\[,!; ]|\\q?quad|\s+/gu, ' ');
    this.#fichas = limpio.match(/\\[a-zA-Z]+|\d+(?:\.\d+)?|[^\s\\]/gu) ?? [];
    this.#valores = valores;
  }

  entera(): number {
    const total = this.#suma();
    if (this.#mira() !== undefined) throw new Error(`No se entiende «${this.#mira() ?? ''}»`);
    return total;
  }

  #mira(): string | undefined {
    return this.#fichas[this.#lugar];
  }
  #coge(): string {
    this.#lugar += 1;
    return this.#fichas[this.#lugar - 1] ?? '';
  }
  #pide(ficha: string): void {
    const esta = this.#coge();
    if (esta !== ficha) throw new Error(`Se esperaba «${ficha}» y hay «${esta}»`);
  }
  #grupo(): number {
    if (this.#mira() !== '{') return this.#pieza();
    this.#pide('{');
    const dentro = this.#suma();
    this.#pide('}');
    return dentro;
  }
  #entre(cierra: string): number {
    const dentro = this.#suma();
    this.#pide(cierra);
    return dentro;
  }

  #suma(): number {
    let total = this.#mira() === '-' ? 0 : this.#producto();
    for (;;) {
      const signo = this.#mira();
      if (signo !== '+' && signo !== '-') return total;
      this.#coge();
      total += (signo === '+' ? 1 : -1) * this.#producto();
    }
  }
  #producto(): number {
    let total = this.#potencia();
    for (;;) {
      const ficha = this.#mira();
      if (ficha === undefined || /^(?:[-+})\],>]|\\r(?:ceil|floor))$/u.test(ficha)) return total;
      if (ficha === '/') {
        this.#coge();
        total /= this.#potencia();
      } else if (ficha === '\\bmod') {
        this.#coge();
        total = resto(total, this.#potencia());
      } else if (ficha === '\\oplus') {
        this.#coge();
        total = Number(BigInt(total) ^ BigInt(this.#potencia()));
      } else {
        if (ficha === '\\cdot' || ficha === '\\times') this.#coge();
        total *= this.#potencia();
      }
    }
  }
  #potencia(): number {
    let base = this.#pieza();
    for (;;) {
      if (this.#mira() === '!') {
        this.#coge();
        base = factorial(base);
      } else if (this.#mira() === '^') {
        this.#coge();
        base **= this.#grupo();
      } else return base;
    }
  }
  /** Los ángulos del libro se escriben en grados. */
  #angulo(): number {
    return (this.#potencia() * Math.PI) / 180;
  }
  #pieza(): number {
    const ficha = this.#coge();
    if (/^\d/u.test(ficha)) return Number(ficha);
    switch (ficha) {
      case '(':
        return this.#entre(')');
      case '{':
        return this.#entre('}');
      case '[': {
        // Los corchetes de Iverson: 1 si lo de dentro es verdad y 0 si no.
        const uno = this.#entre('>');
        return uno > this.#entre(']') ? 1 : 0;
      }
      case '\\sqrt':
        return Math.sqrt(this.#grupo());
      case '\\lceil':
        return Math.ceil(this.#entre('\\rceil'));
      case '\\lfloor':
        return Math.floor(this.#entre('\\rfloor'));
      case '\\min': {
        this.#pide('(');
        const primero = this.#suma();
        this.#pide(',');
        return Math.min(primero, this.#entre(')'));
      }
      case '\\max': {
        // Aquí puede haber más de dos.
        this.#pide('(');
        let mayor = this.#suma();
        while (this.#mira() === ',') {
          this.#coge();
          mayor = Math.max(mayor, this.#suma());
        }
        this.#pide(')');
        return mayor;
      }
      case '\\frac':
      case '\\dfrac': {
        const arriba = this.#grupo();
        return arriba / this.#grupo();
      }
      case '\\log': {
        this.#pide('_');
        const base = this.#grupo();
        return Math.log2(this.#potencia()) / Math.log2(base);
      }
      case '\\ln':
        return Math.log(this.#potencia());
      case '\\cos':
        return Math.cos(this.#angulo());
      case '\\tan':
        return Math.tan(this.#angulo());
      case 'e':
        return Math.E;
      case '\\pi':
        return Math.PI;
      case '\\vale': {
        this.#pide('{');
        const numero = this.#coge();
        this.#pide('}');
        return leerNumero(this.#valores[numero] ?? '');
      }
      default:
        throw new Error(`No se entiende «${ficha}»`);
    }
  }
}

/** El resultado de la línea con números que se lee debajo de la fórmula. */
export function hacerLaCuenta(ecuacion: Ecuacion, valores: Readonly<Record<string, number>>): number {
  // Lo que va detrás de una coma explica un símbolo de lo de delante, y también hay que hacerlo.
  const { simbolos, tex, resultado } = ecuacion;
  const escritos = Object.fromEntries(
    simbolos.map((simbolo, lugar) => [
      String(lugar),
      enFormula(valores[simbolo.id] ?? NaN, simbolo, ecuacion),
    ]),
  );
  const marcas = simbolos.map((simbolo, lugar) => ({ id: String(lugar), tex: simbolo.tex }));
  const [principal = '', ...aclaraciones] = tex.split(/,\s*\\q?quad/u);
  const partes = principal.split('=');
  const suyo = partes.at(-1) ?? '';
  if (partes[0]?.trim() !== resultado.tex) throw new Error(`No empieza por ${resultado.tex}`);
  const conAclaraciones = aclaraciones.reduce((entera, aclaracion) => {
    const [cual = '', cuanto = ''] = aclaracion.split('=');
    // Entero: la «c» que se explica no es la de `\frac`.
    const nombre = new RegExp(
      `(?<![\\\\a-zA-Z])${cual.trim().replace(/[\\^$.*+?()[\]{}|]/gu, '\\$&')}(?![a-zA-Z])`,
      'gu',
    );
    return entera.replace(nombre, () => `(${cuanto})`);
  }, suyo);
  return new Cuenta(
    cambiarSimbolos(conAclaraciones, marcas, (id) => `\\vale{${id}}`, true).tex,
    escritos,
  ).entera();
}
