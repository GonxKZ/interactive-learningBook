/** Lee una expresión como `f(n + g(n...)...)` o `(x - ... - n)`. */
import { nombraElPaquete, OPERADORES, PAQUETE } from './arbol.ts';
import type { Argumento, Nodo, Operador } from './arbol.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';

type Simbolo = string;

const SIMBOLO = /\s*(?:(\.\.\.)|([a-z_]\w*|\d+)|([-+*(),]))/uy;

class NoSeEntiende extends Error {}

const EN_SUS_PARENTESIS = 'Un plegado va entre sus propios paréntesis.';
const UNA_SOLA_COSA =
  'A cada lado de los puntos va una sola cosa. Si es una cuenta, entre paréntesis, como en `(... + (n * n))`.';

function partir(texto: string): readonly Simbolo[] {
  const simbolos: Simbolo[] = [];
  const limpio = texto.trimEnd();
  let en = 0;
  while (en < limpio.length) {
    SIMBOLO.lastIndex = en;
    const encontrado = SIMBOLO.exec(limpio);
    if (encontrado === null) {
      const [raro = ''] = limpio.slice(en).trimStart();
      throw new NoSeEntiende(`No sé leer ${citarCodigo(raro)}.`);
    }
    simbolos.push(encontrado[0].trim());
    en = SIMBOLO.lastIndex;
  }
  return simbolos;
}

const esOperador = (simbolo: Simbolo | undefined): simbolo is Operador =>
  OPERADORES.some((uno) => uno === simbolo);

class Lector {
  private readonly simbolos: readonly Simbolo[];
  private en = 0;

  constructor(simbolos: readonly Simbolo[]) {
    this.simbolos = simbolos;
  }

  mirar(): Simbolo | undefined {
    return this.simbolos[this.en];
  }

  seguir(): Simbolo | undefined {
    this.en += 1;
    return this.simbolos[this.en - 1];
  }

  /** Si lo siguiente es eso, lo pasa. */
  si(simbolo: Simbolo): boolean {
    if (this.mirar() !== simbolo) return false;
    this.en += 1;
    return true;
  }

  cerrar(): void {
    if (!this.si(')')) throw new NoSeEntiende('Falta cerrar un paréntesis.');
  }

  /** ¿Viene un operador y detrás los puntos? Ahí acaba una expresión y puede empezar un plegado. */
  vienenPuntos(): boolean {
    return esOperador(this.mirar()) && this.simbolos[this.en + 1] === '...';
  }

  expresion(): Nodo {
    let izquierda = this.producto();
    for (
      let operador = this.mirar();
      (operador === '+' || operador === '-') && !this.vienenPuntos();
      operador = this.mirar()
    ) {
      this.seguir();
      izquierda = { clase: 'operacion', operador, izquierda, derecha: this.producto(operador) };
    }
    return izquierda;
  }

  private producto(detrasDe?: Operador): Nodo {
    let izquierda = this.unidad(detrasDe);
    while (this.mirar() === '*' && !this.vienenPuntos()) {
      this.seguir();
      izquierda = { clase: 'operacion', operador: '*', izquierda, derecha: this.unidad('*') };
    }
    return izquierda;
  }

  private unidad(detrasDe?: Operador): Nodo {
    const simbolo = this.mirar();
    if (simbolo === '(') {
      this.seguir();
      return this.entreParentesis();
    }
    if (simbolo === undefined || !/^\w/u.test(simbolo)) {
      throw new NoSeEntiende(
        detrasDe === undefined ? 'Falta algo entre los paréntesis.' : `Falta algo detrás de \`${detrasDe}\`.`,
      );
    }
    this.seguir();
    if (/^\d/u.test(simbolo) || !this.si('(')) return { clase: 'nombre', nombre: simbolo };
    if (simbolo === PAQUETE) throw new NoSeEntiende('Aquí `n` son valores, y no se pueden llamar.');
    return { clase: 'llamada', nombre: simbolo, argumentos: this.argumentos() };
  }

  private argumentos(): readonly Argumento[] {
    const leidos: Argumento[] = [];
    if (this.si(')')) return leidos;
    do {
      const patron = this.expresion();
      if (this.vienenPuntos()) throw new NoSeEntiende(EN_SUS_PARENTESIS);
      const puntos = this.si('...');
      if (puntos && !nombraElPaquete(patron)) {
        throw new NoSeEntiende('A la izquierda de los puntos no está el paquete `n`.');
      }
      leidos.push({ patron, puntos });
    } while (this.si(','));
    this.cerrar();
    return leidos;
  }

  /** Un plegado si hay puntos, y si no, una expresión con sus paréntesis. */
  private entreParentesis(): Nodo {
    if (this.si('...')) {
      const operador = this.operadorDePlegado();
      const patron = this.unidad(operador);
      this.cerrarPlegado();
      return this.plegado(operador, 'principio', patron, null);
    }
    const desde = this.en;
    const primero = this.unidad();
    const operador = this.mirar();
    if (!esOperador(operador) || !this.vienenPuntos()) {
      this.en = desde;
      const dentro = this.expresion();
      if (this.vienenPuntos()) throw new NoSeEntiende(UNA_SOLA_COSA);
      if (this.mirar() === '...') {
        throw new NoSeEntiende('Los puntos solo caben entre los paréntesis de una llamada, o en un plegado.');
      }
      this.cerrar();
      return { clase: 'parentesis', dentro };
    }
    this.seguir();
    this.seguir();
    if (this.si(')')) return this.plegado(operador, 'final', primero, null);
    if (this.operadorDePlegado() !== operador) {
      throw new NoSeEntiende('En un plegado, los dos operadores tienen que ser el mismo.');
    }
    const ultimo = this.unidad(operador);
    this.cerrarPlegado();
    if (nombraElPaquete(primero) && nombraElPaquete(ultimo)) {
      throw new NoSeEntiende('En un plegado, el paquete va a un solo lado de los puntos.');
    }
    return nombraElPaquete(ultimo)
      ? this.plegado(operador, 'principio', ultimo, primero)
      : this.plegado(operador, 'final', primero, ultimo);
  }

  private cerrarPlegado(): void {
    if (esOperador(this.mirar())) throw new NoSeEntiende(UNA_SOLA_COSA);
    this.cerrar();
  }

  private operadorDePlegado(): Operador {
    const operador = this.seguir();
    if (!esOperador(operador)) throw new NoSeEntiende('Al lado de los puntos de un plegado va un operador.');
    return operador;
  }

  private plegado(
    operador: Operador,
    desde: 'principio' | 'final',
    patron: Nodo,
    inicial: Nodo | null,
  ): Nodo {
    if (!nombraElPaquete(patron)) throw new NoSeEntiende('En el plegado no está el paquete `n`.');
    return { clase: 'plegado', operador, desde, patron, inicial };
  }
}

function leer(texto: string): Nodo {
  const simbolos = partir(texto);
  if (simbolos.length === 0) throw new NoSeEntiende('Escribe algo como `f(n...)`.');
  const lector = new Lector(simbolos);
  const arbol = lector.expresion();
  if (lector.vienenPuntos()) throw new NoSeEntiende(EN_SUS_PARENTESIS);
  const sobra = lector.mirar();
  if (sobra === '...') {
    throw new NoSeEntiende('Los puntos solo caben entre los paréntesis de una llamada, o en un plegado.');
  }
  if (sobra === ')') throw new NoSeEntiende('Sobra un paréntesis.');
  if (sobra !== undefined) throw new NoSeEntiende(`No sé qué hacer con \`${sobra}\`.`);
  if (!simbolos.includes('n')) throw new NoSeEntiende('Falta el paquete `n`, que es lo que se reparte.');
  if (nombraElPaquete(arbol)) {
    throw new NoSeEntiende('Hay una `n` sin puntos. Son varias cosas, y falta decir qué hacer con cada una.');
  }
  return arbol;
}

export function analizar(texto: string): { readonly arbol: Nodo } | { readonly error: string } {
  try {
    return { arbol: leer(texto) };
  } catch (error) {
    if (error instanceof NoSeEntiende) return { error: error.message };
    throw error;
  }
}
