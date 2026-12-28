/**
 * Ejecuta un programa del Rust que entiende el laboratorio 7 y apunta, paso a paso, quién es el dueño de cada valor y
 * dónde se destruye.
 *
 * Aquí no se comprueba nada, que de eso se encarga el comprobador del laboratorio. Lo que se hace es lo que haría el
 * programa ya compilado: mover, copiar, llamar, y destruir en el orden en que lo hace Rust.
 */
import type {
  Bloque,
  Expresion,
  Funcion,
  Programa,
  Sentencia,
} from '#dominio/laboratorios/lab07/prestamos/lenguaje.ts';
import { bytesDeTexto } from '#dominio/lenguaje-l/posicion.ts';

/* — Los valores ————————————————————————————————————————————————————————————————— */

/** Un sitio en el que cabe un valor: una variable, un campo, una casilla de un vector o lo de dentro de una caja. */
interface Hueco {
  valor: Valor | null;
}
/** Los que se copian solos. */
type Copia =
  /** Una longitud no tiene signo. Lo que se calcula con ella, tampoco. */
  | { readonly clase: 'numero'; readonly n: bigint; readonly sinSigno: boolean }
  | { readonly clase: 'logico'; readonly si: boolean }
  | { readonly clase: 'trozo'; readonly texto: string }
  | { readonly clase: 'referencia'; readonly a: Hueco; readonly de: string }
  | { readonly clase: 'nada' };
/** Los que tienen un dueño, que es quien los destruye. */
type Dentro =
  | { readonly clase: 'string'; readonly texto: string }
  | { readonly clase: 'vec'; readonly elementos: readonly Hueco[] }
  | { readonly clase: 'box'; readonly dentro: Hueco }
  | {
      readonly clase: 'estructura';
      readonly nombre: string;
      readonly campos: ReadonlyMap<string, Hueco>;
    };
/** El `id` es el mismo mientras viva, esté en el sitio que esté. */
interface Propio {
  readonly id: number;
  dentro: Dentro;
}
type Valor = Propio | Copia;
type Numero = Extract<Copia, { clase: 'numero' }>;

const NADA: Copia = { clase: 'nada' };
const esPropio = (valor: Valor | null): valor is Propio => valor !== null && 'id' in valor;
const numero = (n: bigint, sinSigno = false): Numero => ({ clase: 'numero', n, sinSigno });
const logico = (si: boolean): Copia => ({ clase: 'logico', si });

const huecosDe = (dentro: Dentro): readonly Hueco[] => {
  switch (dentro.clase) {
    case 'string':
      return [];
    case 'vec':
      return dentro.elementos;
    case 'box':
      return [dentro.dentro];
    case 'estructura':
      return [...dentro.campos.values()];
  }
};

/** Como se escribe. Lo que se ha sacado deja un hueco. */
function decir(valor: Valor | null): string {
  if (valor === null) return '—';
  if (!esPropio(valor))
    switch (valor.clase) {
      case 'numero':
        return String(valor.n);
      case 'logico':
        return String(valor.si);
      case 'trozo':
        return `"${valor.texto}"`;
      case 'referencia':
        return `&${valor.de}`;
      case 'nada':
        return '()';
    }
  const { dentro } = valor;
  switch (dentro.clase) {
    case 'string':
      return `"${dentro.texto}"`;
    case 'vec':
      return `[${dentro.elementos.map((uno) => decir(uno.valor)).join(', ')}]`;
    case 'box':
      return `Box(${decir(dentro.dentro.valor)})`;
    case 'estructura':
      return `${dentro.nombre} { ${[...dentro.campos.values()].map((uno) => decir(uno.valor)).join(', ')} }`;
  }
}

/* — Lo que se apunta ——————————————————————————————————————————————————————————————— */

/** Un valor tal como se enseña. */
export interface Visto {
  /** `null` en los que se copian solos: cada copia es otro valor. */
  readonly id: number | null;
  readonly dice: string;
  /** Los que tiene dentro, si es el dueño de otros, en el orden en que se destruyen. */
  readonly dentro: readonly Visto[];
}
export interface Variable {
  readonly id: string;
  /** Está vacío en el valor que presta un `let` sin que nadie le haya puesto nombre: `let r = &String::new();`. */
  readonly nombre: string;
  /** La primera que se llama así, la segunda… Cada vuelta de un bucle estrena las suyas. */
  readonly vez: number;
  /** La línea en la que se declara. */
  readonly linea: number;
  /** Cuántas variables vivas había delante de ella en su función. */
  readonly puesto: number;
  readonly tiene: Visto | null;
  /** Alguna vez ha tenido un valor. */
  readonly estrenada: boolean;
}
/** Una función en marcha. */
export interface Llamada {
  /** 0 es `main`, y cada vez que se entra en una función hay otra. */
  readonly cual: number;
  readonly funcion: string;
  /** La línea por la que va. Si ha llamado a otra, la de la llamada. */
  readonly linea: number;
  readonly variables: readonly Variable[];
}

/** Cómo se sale de un bloque: por su llave, desde una línea de dentro o porque el programa se viene abajo. */
export type Cierre = 'llave' | 'salir' | 'panico';
export type Porque = Cierre | 'asignar' | 'drop' | 'vaciar' | 'nadie';
export type Hecho =
  /** Un valor recién hecho, o que acaba de salir de una función, ya tiene dueño. */
  | { readonly que: 'tiene'; readonly variable: string; readonly valor: Visto }
  | {
      readonly que: 'mueve' | 'copia' | 'clona';
      readonly valor: Visto;
      readonly de: string;
      readonly a: string;
    }
  | {
      readonly que: 'entra';
      readonly funcion: string;
      readonly lleva: readonly { readonly valor: Visto; readonly de: string | null; readonly a: string }[];
    }
  | { readonly que: 'devuelve'; readonly funcion: string; readonly valor: Visto; readonly de: string | null }
  | {
      readonly que: 'destruye';
      readonly valor: Visto;
      /** De quién era. `null` si nadie se lo ha llegado a quedar. */
      readonly de: string | null;
      readonly porque: Porque;
      /** Qué número hace entre los que se han destruido, contando desde 1. */
      readonly orden: number;
    }
  | { readonly que: 'mira'; readonly nombres: readonly string[] }
  /** `por` es la referencia con la que se ha llegado, si no se ha escrito el nombre de la que cambia. */
  | { readonly que: 'cambia'; readonly variable: string; readonly por: string | null }
  | { readonly que: 'declara'; readonly variable: string }
  | { readonly que: 'decide'; readonly si: boolean }
  /** Se cierra una llave. Las `vacias` ya no tenían nada. */
  | { readonly que: 'cierra'; readonly vacias: readonly string[]; readonly porque: Cierre }
  | { readonly que: 'se-para'; readonly porque: string };

export interface Paso {
  readonly linea: number;
  readonly hechos: readonly Hecho[];
  /** Las funciones en marcha, de fuera adentro. La última es la que ha dado el paso. */
  readonly llamadas: readonly Llamada[];
}
/**
 * Cómo acaba. `parado` es antes de una línea por la que no hay que pasar, y `vacio`, al leer algo que ya se habían
 * llevado: un programa que compila no llega nunca a eso.
 */
export type Final = 'bien' | 'panico' | 'sin-acabar' | 'parado' | 'vacio';
export interface Pisada {
  readonly linea: number;
  /** Los pasos que se habían dado al llegar a ella por primera vez. */
  readonly antes: number;
}
export interface Ejecucion {
  readonly pasos: readonly Paso[];
  readonly final: Final;
  /** La línea en la que se ha quedado. */
  readonly linea: number;
  /** Las líneas por las que se ha pasado, también las que no dan ningún paso. */
  readonly pisadas: readonly Pisada[];
}

/* — Ejecutar ————————————————————————————————————————————————————————————————————— */

/** Con un bucle que no acaba hay que parar en algún momento. */
export const PASOS_COMO_MUCHO = 200;
const LLAMADAS_COMO_MUCHO = 20;

interface Declarada {
  readonly id: string;
  readonly nombre: string;
  readonly vez: number;
  readonly linea: number;
  readonly puesto: number;
  readonly hueco: Hueco;
  estrenada: boolean;
}
interface Marco {
  readonly cual: number;
  readonly funcion: string;
  linea: number;
  readonly ambitos: Declarada[][];
  /** Lo que ha calculado la sentencia en la que está y todavía no es de nadie. */
  readonly sueltos: Hueco[];
}

/** Se deja de ejecutar, y ya no hay nada más que hacer. */
class Fin extends Error {
  readonly final: Final;
  constructor(final: Final, porque = '') {
    super(porque);
    this.final = final;
  }
}
/** Lo que hace que un bloque se quede a medias. */
type Salida =
  | { readonly como: 'break' | 'continue' }
  /** `alFinal` es el valor que da un cuerpo sin escribir `return`, y entonces se sale por la llave. */
  | { readonly como: 'return'; readonly valor: Valor; readonly alFinal: boolean };

/** Lo que se pone en el sitio del nombre cuando lo prestado es un valor recién calculado. */
export const SIN_NOMBRE = '…';
/** Lo que se escribe para nombrar un sitio: `p.nombre`, `v[…]`, `*caja`. */
function escribir(expresion: Expresion): string {
  if (expresion.clase === 'variable') return expresion.nombre;
  if (expresion.clase === 'campo') return `${escribir(expresion.de)}.${expresion.campo}`;
  if (expresion.clase === 'indice') return `${escribir(expresion.de)}[…]`;
  return expresion.clase === 'seguir' ? `*${escribir(expresion.de)}` : SIN_NOMBRE;
}
/** La variable de la que cuelga un sitio, si cuelga de alguna. */
function raizDe(expresion: Expresion): string | null {
  if (expresion.clase === 'variable') return expresion.nombre;
  const cuelga =
    expresion.clase === 'campo' ||
    expresion.clase === 'indice' ||
    expresion.clase === 'seguir' ||
    expresion.clase === 'prestar';
  return cuelga ? raizDe(expresion.de) : null;
}
const esLugar = ({ clase }: Expresion): boolean =>
  clase === 'variable' || clase === 'campo' || clase === 'indice' || clase === 'seguir';

class Ejecutor {
  private readonly pasos: Paso[] = [];
  private readonly funciones: ReadonlyMap<string, Funcion>;
  /** Los campos de cada estructura, en el orden en que se declaran, que es el orden en que se destruyen. */
  private readonly campos: ReadonlyMap<string, readonly string[]>;
  private readonly noPasar: ReadonlySet<number>;
  private readonly marcos: Marco[] = [];
  private readonly pisadas: Pisada[] = [];
  private hechos: Hecho[] = [];
  private valores = 0;
  /** Cuántas se han declarado con cada nombre. */
  private readonly variables = new Map<string, number>();
  private llamadas = 0;
  private destruidos = 0;
  private linea = 1;

  constructor({ funciones, estructuras }: Programa, noPasar: ReadonlySet<number>) {
    this.funciones = new Map(funciones.map((una) => [una.nombre, una]));
    this.campos = new Map(estructuras.map(({ nombre, campos }) => [nombre, campos.map((uno) => uno.nombre)]));
    this.noPasar = noPasar;
  }

  ejecutar(): Ejecucion {
    const principal = this.funciones.get('main');
    let final: Final = 'bien';
    try {
      if (principal !== undefined) {
        this.pisar(principal.linea);
        this.entrar(principal, [], []);
      }
    } catch (error) {
      if (!(error instanceof Fin)) throw error;
      ({ final } = error);
      if (final === 'panico') this.deshacer(error.message);
    }
    return { pasos: this.pasos, final, linea: this.linea, pisadas: this.pisadas };
  }

  /* — Apuntar — */

  private get marco(): Marco {
    const ultimo = this.marcos.at(-1);
    if (ultimo === undefined) throw new RangeError('No hay ninguna función en marcha');
    return ultimo;
  }
  private apunta(hecho: Hecho): void {
    this.hechos.push(hecho);
  }
  private pisar(linea: number): void {
    if (this.pisadas.some((una) => una.linea === linea)) return;
    this.pisadas.push({ linea, antes: this.pasos.length });
  }
  /** Ha cambiado lo que hay en una variable o, si es una referencia, lo que hay donde ella dice. */
  private cambiado(quien: string): void {
    const { valor } = this.buscar(quien).hueco;
    const deOtra = valor !== null && !esPropio(valor) && valor.clase === 'referencia';
    this.apunta({
      que: 'cambia',
      variable: deOtra ? valor.de.replace(/^mut /u, '') : quien,
      por: deOtra ? quien : null,
    });
  }
  /** Cierra el paso con lo que se haya apuntado. Si no ha pasado nada que se vea, no hay paso. */
  private paso(linea: number): void {
    if (this.hechos.length === 0) return;
    if (this.pasos.length >= PASOS_COMO_MUCHO) throw new Fin('sin-acabar');
    this.marco.linea = linea;
    this.pasos.push({
      linea,
      hechos: this.hechos,
      llamadas: this.marcos.map(({ ambitos, cual, funcion, linea: suya }): Llamada => ({
        cual,
        funcion,
        linea: suya,
        variables: ambitos.flat().map(({ hueco, ...una }): Variable => ({
          ...una,
          tiene: hueco.valor === null ? null : this.ver(hueco.valor),
        })),
      })),
    });
    this.hechos = [];
  }
  private ver(valor: Valor): Visto {
    if (!esPropio(valor)) return { id: null, dice: decir(valor), dentro: [] };
    const dentro = huecosDe(valor.dentro).flatMap(({ valor: uno }) => (esPropio(uno) ? [this.ver(uno)] : []));
    return { id: valor.id, dice: decir(valor), dentro };
  }

  private nuevo(dentro: Dentro): Propio {
    this.valores += 1;
    return { id: this.valores, dentro };
  }

  /* — Destruir — */

  private destruir(valor: Valor | null, de: string | null, porque: Porque): void {
    if (!esPropio(valor)) return;
    this.destruidos += 1;
    this.apunta({ que: 'destruye', valor: this.ver(valor), de, porque, orden: this.destruidos });
  }
  /** Se va de un ámbito, de la última variable a la primera. Cada una que se destruye es un paso. */
  private cerrar(linea: number, porque: Cierre): void {
    const suyas = this.marco.ambitos.at(-1) ?? [];
    const vacias: string[] = [];
    const habia = suyas.length > 0;
    let destruidas = 0;
    for (let una = suyas.at(-1); una !== undefined; una = suyas.at(-1)) {
      const { valor } = una.hueco;
      // Lo que se haya apuntado de la anterior es otro paso, y en él esta sigue ahí.
      if (esPropio(valor) && destruidas > 0) this.paso(linea);
      suyas.pop();
      if (valor === null && una.estrenada) vacias.push(una.nombre);
      if (!esPropio(valor)) continue;
      this.destruir(valor, una.nombre === '' ? null : una.nombre, porque);
      destruidas += 1;
    }
    // Si en esta misma línea se acaba de cerrar otro bloque, no se repite que aquí no hay nada.
    const seRepite = this.acabaDeCerrar(linea);
    if (vacias.length > 0 || (habia && destruidas === 0 && !seRepite))
      this.apunta({ que: 'cierra', vacias, porque });
    this.paso(linea);
    this.marco.ambitos.pop();
  }
  private acabaDeCerrar(linea: number): boolean {
    const ultimo = this.pasos.at(-1);
    return (
      ultimo?.linea === linea &&
      ultimo.hechos.some(
        (hecho) => hecho.que === 'cierra' || (hecho.que === 'destruye' && hecho.porque === 'llave'),
      )
    );
  }
  /** Un pánico va cerrando las funciones de dentro afuera, y destruye lo que encuentra en ellas. */
  private deshacer(porque: string): void {
    this.hechos = [{ que: 'se-para', porque }];
    this.paso(this.linea);
    while (this.marcos.length > 0) {
      while (this.marco.ambitos.length > 0) this.cerrar(this.marco.linea, 'panico');
      this.marcos.pop();
    }
  }
  /** Al acabar una sentencia se destruye lo que nadie se ha quedado. */
  private soltar(): void {
    const { sueltos } = this.marco;
    for (let uno = sueltos.pop(); uno !== undefined; uno = sueltos.pop())
      this.destruir(uno.valor, null, 'nadie');
  }

  /* — Variables y sitios — */

  private declarar(nombre: string, linea: number, valor: Valor | null): Declarada {
    const { ambitos } = this.marco;
    const vez = (this.variables.get(nombre) ?? 0) + 1;
    this.variables.set(nombre, vez);
    const suya: Declarada = {
      // Con el nombre y la vez, otra `a` no le quita su identificador a la que ya estaba.
      id: `variable-${vez}${enUnIdentificador(nombre)}`,
      nombre,
      vez,
      linea,
      puesto: ambitos.flat().length,
      hueco: { valor },
      estrenada: valor !== null,
    };
    ambitos.at(-1)?.push(suya);
    return suya;
  }
  private buscar(nombre: string): Declarada {
    const suya = this.marco.ambitos.flat().findLast((una) => una.nombre === nombre);
    if (suya === undefined) throw new RangeError(`No hay ninguna variable \`${nombre}\``);
    return suya;
  }
  private lleno({ valor }: Hueco): Valor {
    if (valor === null) throw new Fin('vacio');
    return valor;
  }
  /** Sigue referencias y cajas hasta dar con algo que sea lo que se busca. */
  private hasta(clase: Dentro['clase'] | null, desde: Hueco): Hueco {
    let aqui = desde;
    for (;;) {
      const valor = this.lleno(aqui);
      if (!esPropio(valor)) {
        if (valor.clase !== 'referencia') return aqui;
        aqui = valor.a;
      } else {
        if (valor.dentro.clase !== 'box' || clase === 'box') return aqui;
        aqui = valor.dentro.dentro;
      }
    }
  }
  private dentroDe<C extends Dentro['clase']>(clase: C, desde: Hueco): Extract<Dentro, { clase: C }> | null {
    const valor = this.lleno(this.hasta(clase, desde));
    const dentro = esPropio(valor) ? valor.dentro : null;
    return esDeClase(dentro, clase) ? dentro : null;
  }
  /** `delLet` es un sitio del que presta un `let`. Si es un valor sin nombre, dura lo que el bloque. */
  private lugar(expresion: Expresion, delLet = false): Hueco {
    if (expresion.clase === 'variable') return this.buscar(expresion.nombre).hueco;
    if (expresion.clase === 'campo') {
      const base = this.lugar(expresion.de, delLet);
      const suyo = this.dentroDe('estructura', base)?.campos.get(expresion.campo);
      if (suyo === undefined) throw new RangeError(`No hay ningún campo \`${expresion.campo}\``);
      return suyo;
    }
    if (expresion.clase === 'seguir') {
      const valor = this.lleno(this.lugar(expresion.de, delLet));
      if (esPropio(valor) && valor.dentro.clase === 'box') return valor.dentro.dentro;
      if (!esPropio(valor) && valor.clase === 'referencia') return valor.a;
      throw new RangeError('Eso no se puede seguir');
    }
    if (expresion.clase === 'indice') {
      const vector = this.dentroDe('vec', this.lugar(expresion.de, delLet));
      const cual = this.contar(expresion.indice);
      const casilla = vector?.elementos[cual];
      if (casilla === undefined)
        throw new Fin('panico', `\`${escribir(expresion.de)}\` no tiene ninguna casilla ${String(cual)}`);
      return casilla;
    }
    // Un valor recién calculado al que hay que buscarle un sitio.
    const valor = this.valor(expresion);
    if (delLet) return this.declarar('', expresion.linea, valor).hueco;
    const suelto: Hueco = { valor };
    this.marco.sueltos.push(suelto);
    return suelto;
  }

  /* — Valores — */

  private contar(expresion: Expresion): number {
    const valor = this.valor(expresion);
    return !esPropio(valor) && valor.clase === 'numero' ? Number(valor.n) : 0;
  }
  /**
   * Lo que da una expresión. Si nombra un sitio, se copia de él o se saca. `a` es cómo se llama el sitio al que va, para
   * contarlo, y sin él no se cuenta.
   */
  private valor(expresion: Expresion, a: string | null = null, delLet = false): Valor {
    if (esLugar(expresion)) {
      const hueco = this.lugar(expresion);
      const valor = this.lleno(hueco);
      if (esPropio(valor)) hueco.valor = null;
      if (a !== null)
        this.apunta({
          que: esPropio(valor) ? 'mueve' : 'copia',
          valor: this.ver(valor),
          de: escribir(expresion),
          a,
        });
      return valor;
    }
    switch (expresion.clase) {
      case 'numero':
        return numero(expresion.valor);
      case 'logico':
        return logico(expresion.valor);
      case 'texto':
        return { clase: 'trozo', texto: expresion.valor };
      case 'prestar':
        return {
          clase: 'referencia',
          a: this.lugar(expresion.de, delLet),

          de: `${expresion.exclusiva ? 'mut ' : ''}${escribir(expresion.de)}`,
        };
      case 'negar':
        return logico(!this.siNo(expresion.de));
      case 'operar':
        return this.operar(expresion);
      case 'vec':
        return this.nuevo({
          clase: 'vec',
          elementos: expresion.elementos.map((uno, i) => ({
            valor: this.valor(uno, enElSitio(a, `[${i}]`)),
          })),
        });
      case 'estructura': {
        const dados = new Map(
          expresion.campos.map(
            ({ nombre, valor }) =>
              [nombre, { valor: this.valor(valor, enElSitio(a, `.${nombre}`)) }] as const,
          ),
        );
        const enOrden = (this.campos.get(expresion.nombre) ?? []).map(
          (nombre) => [nombre, dados.get(nombre) ?? { valor: null }] as const,
        );
        return this.nuevo({ clase: 'estructura', nombre: expresion.nombre, campos: new Map(enOrden) });
      }
      case 'llamar':
        return this.deFuncion(expresion, a);
      case 'metodo':
        return this.deMetodo(expresion, a);
      // De las que nombran un sitio ya se ha ocupado el principio.
      case 'variable':
      case 'campo':
      case 'indice':
      case 'seguir':
        return NADA;
    }
  }
  private siNo(expresion: Expresion): boolean {
    const valor = this.valor(expresion);
    return !esPropio(valor) && valor.clase === 'logico' && valor.si;
  }
  private calcular(operador: '+' | '-' | '*', una: Numero, otra: Numero): Numero {
    const [a, b] = [una.n, otra.n];
    const da = operador === '+' ? a + b : operador === '-' ? a - b : a * b;
    const sinSigno = una.sinSigno || otra.sinSigno;
    if (sinSigno && da < 0n)
      throw new Fin('panico', `\`${String(a)} - ${String(b)}\` baja de cero, y una longitud no puede`);
    return numero(da, sinSigno);
  }
  private operar({ operador, izquierda, derecha }: Expresion & { clase: 'operar' }): Valor {
    if (operador === '&&') return logico(this.siNo(izquierda) && this.siNo(derecha));
    if (operador === '||') return logico(this.siNo(izquierda) || this.siNo(derecha));
    const [una, otra] = [this.cifra(izquierda), this.cifra(derecha)];
    const [a, b] = [una.n, otra.n];
    switch (operador) {
      case '+':
      case '-':
      case '*':
        return this.calcular(operador, una, otra);
      case '==':
        return logico(a === b);
      case '!=':
        return logico(a !== b);
      case '<':
        return logico(a < b);
      case '>':
        return logico(a > b);
      case '<=':
        return logico(a <= b);
      case '>=':
        return logico(a >= b);
    }
  }
  /** Un `false` es menor que un `true`, y al compararlos se cuentan como 0 y 1. */
  private cifra(expresion: Expresion): Numero {
    const suelto: Hueco = { valor: this.valor(expresion) };
    const valor = this.lleno(this.hasta(null, suelto));
    if (!esPropio(valor) && valor.clase === 'numero') return valor;
    return numero(!esPropio(valor) && valor.clase === 'logico' && valor.si ? 1n : 0n);
  }

  /* — Funciones y métodos — */

  private textoDe(expresion: Expresion): string {
    if (expresion.clase === 'texto') return expresion.valor;
    const valor = this.lleno(this.hasta('string', { valor: this.valor(expresion) }));
    if (esPropio(valor)) return valor.dentro.clase === 'string' ? valor.dentro.texto : '';
    return valor.clase === 'trozo' ? valor.texto : '';
  }
  private deFuncion({ funcion, argumentos }: Expresion & { clase: 'llamar' }, a: string | null): Valor {
    const [primero] = argumentos;
    switch (funcion) {
      case 'String::from':
        return this.nuevo({ clase: 'string', texto: primero === undefined ? '' : this.textoDe(primero) });
      case 'String::new':
        return this.nuevo({ clase: 'string', texto: '' });
      case 'Vec::new':
        return this.nuevo({ clase: 'vec', elementos: [] });
      case 'Box::new':
        return this.nuevo({
          clase: 'box',
          dentro: { valor: primero === undefined ? NADA : this.valor(primero, enElSitio(a, '')) },
        });
      case 'drop':
        if (primero !== undefined)
          this.destruir(this.valor(primero), esLugar(primero) ? escribir(primero) : null, 'drop');
        return NADA;
      default: {
        const suya = this.funciones.get(funcion);
        if (suya === undefined) throw new RangeError(`No hay ninguna función \`${funcion}\``);
        const lleva = argumentos.map((uno) => this.valor(uno));
        return this.entrar(
          suya,
          lleva,
          argumentos.map((uno) => (esLugar(uno) ? escribir(uno) : null)),
        );
      }
    }
  }
  /** Entra en una función con lo que se le da, la ejecuta entera y dice lo que devuelve. */
  private entrar(funcion: Funcion, lleva: readonly Valor[], de: readonly (string | null)[]): Valor {
    if (this.marcos.length >= LLAMADAS_COMO_MUCHO) throw new Fin('sin-acabar');
    const { nombre, parametros, linea, cuerpo } = funcion;
    const llama = this.marcos.at(-1);
    if (llama !== undefined) llama.linea = this.linea;
    this.marcos.push({ cual: this.llamadas, funcion: nombre, linea, ambitos: [[]], sueltos: [] });
    this.llamadas += 1;
    parametros.forEach((parametro, i) => this.declarar(parametro.nombre, linea, lleva[i] ?? NADA));
    if (llama !== undefined)
      this.apunta({
        que: 'entra',
        funcion: nombre,
        lleva: parametros.map((parametro, i) => ({
          valor: this.ver(lleva[i] ?? NADA),
          de: de[i] ?? null,
          a: parametro.nombre,
        })),
      });
    this.paso(linea);
    const salida = this.bloque(cuerpo, true);
    this.cerrar(salida.linea, porDonde(salida.como));
    this.marcos.pop();
    this.linea = llama?.linea ?? this.linea;
    return salida.como?.como === 'return' ? salida.como.valor : NADA;
  }

  private deMetodo({ de, metodo, argumentos }: Expresion & { clase: 'metodo' }, a: string | null): Valor {
    const suyo = this.lugar(de);
    const hueco = this.hasta(null, suyo);
    const valor = this.lleno(hueco);
    const quien = raizDe(de);
    const [primero, segundo] = argumentos;
    if (!esPropio(valor)) {
      // Un `&str` solo se mide y se copia.
      const texto = valor.clase === 'trozo' ? valor.texto : '';
      if (metodo === 'len') return numero(BigInt(bytesDeTexto(texto)), true);
      if (metodo === 'is_empty') return logico(texto === '');
      return this.nuevo({ clase: 'string', texto });
    }
    const { dentro } = valor;
    const cambia = (): void => {
      if (quien !== null) this.cambiado(quien);
    };
    if (metodo === 'clone' || metodo === 'to_string') {
      const otro = this.clonar(valor);
      if (a !== null && quien !== null)
        this.apunta({ que: 'clona', valor: this.ver(otro), de: escribir(de), a });
      return otro;
    }
    if (dentro.clase === 'string') {
      const { texto } = dentro;
      if (metodo === 'len') return numero(BigInt(bytesDeTexto(texto)), true);
      if (metodo === 'is_empty') return logico(texto === '');
      valor.dentro = {
        clase: 'string',
        texto: metodo === 'clear' || primero === undefined ? '' : texto + this.textoDe(primero),
      };
      cambia();
      return NADA;
    }
    if (dentro.clase !== 'vec') throw new RangeError(`No hay ningún método \`${metodo}\``);
    const { elementos } = dentro;
    const poner = (otros: readonly Hueco[]): void => {
      valor.dentro = { clase: 'vec', elementos: otros };
      cambia();
    };
    const enLaCasilla = (cual: number): string => `${escribir(de)}[${cual}]`;
    switch (metodo) {
      case 'len':
        return numero(BigInt(elementos.length), true);
      case 'is_empty':
        return logico(elementos.length === 0);
      case 'push':
        if (primero !== undefined)
          poner([...elementos, { valor: this.valor(primero, enLaCasilla(elementos.length)) }]);
        return NADA;
      case 'insert': {
        const cual = primero === undefined ? 0 : this.contar(primero);
        if (segundo === undefined) return NADA;
        const nuevo = { valor: this.valor(segundo, enLaCasilla(cual)) };
        if (cual > elementos.length)
          throw new Fin('panico', `\`${escribir(de)}\` no llega hasta la casilla ${String(cual)}`);
        poner(elementos.toSpliced(cual, 0, nuevo));
        return NADA;
      }
      case 'remove': {
        const cual = primero === undefined ? 0 : this.contar(primero);
        const sale = elementos[cual]?.valor ?? null;
        if (sale === null)
          throw new Fin('panico', `\`${escribir(de)}\` no tiene ninguna casilla ${String(cual)}`);
        poner(elementos.toSpliced(cual, 1));
        if (a !== null && esPropio(sale))
          this.apunta({ que: 'mueve', valor: this.ver(sale), de: enLaCasilla(cual), a });
        return sale;
      }
      default:
        for (const [cual, uno] of elementos.entries()) this.destruir(uno.valor, enLaCasilla(cual), 'vaciar');
        poner([]);
        return NADA;
    }
  }
  private clonar(valor: Valor): Valor {
    if (!esPropio(valor)) return valor;
    const copia = ({ valor: uno }: Hueco): Hueco => ({ valor: uno === null ? null : this.clonar(uno) });
    const { dentro } = valor;
    switch (dentro.clase) {
      case 'string':
        return this.nuevo(dentro);
      case 'vec':
        return this.nuevo({ clase: 'vec', elementos: dentro.elementos.map(copia) });
      case 'box':
        return this.nuevo({ clase: 'box', dentro: copia(dentro.dentro) });
      case 'estructura':
        return this.nuevo({
          ...dentro,
          campos: new Map([...dentro.campos].map(([nombre, uno]) => [nombre, copia(uno)])),
        });
    }
  }

  /* — Sentencias — */

  /** Ejecuta un bloque y dice por dónde ha salido. `conValor` es el cuerpo de una función, que puede dar algo al final. */
  private bloque(
    { sentencias, valor, cierra }: Bloque,
    conValor = false,
  ): { readonly como: Salida | null; readonly linea: number } {
    this.marco.ambitos.push([]);
    let como: Salida | null = null;
    for (const sentencia of sentencias) {
      como = this.sentencia(sentencia, conValor);
      if (como !== null) break;
    }
    if (como === null && valor !== null && conValor) {
      this.empezar(valor.linea);
      como = { como: 'return', valor: this.devolver(valor), alFinal: true };
    }
    const porque = porDonde(como);
    if (porque === 'llave') this.pisar(cierra);
    if (como === null) this.linea = cierra;
    const linea = porque === 'llave' ? cierra : this.linea;
    this.cerrar(linea, porque);
    return { como, linea };
  }
  private empezar(linea: number): void {
    if (this.noPasar.has(linea)) {
      this.linea = linea;
      throw new Fin('parado');
    }
    this.linea = linea;
    this.marco.linea = linea;
    this.pisar(linea);
  }
  private devolver(expresion: Expresion): Valor {
    const valor = this.valor(expresion);
    const { linea } = this;
    this.apunta({
      que: 'devuelve',
      funcion: this.marco.funcion,
      valor: this.ver(valor),
      de: esLugar(expresion) ? escribir(expresion) : null,
    });
    this.soltar();
    this.paso(linea);
    return valor;
  }

  private sentencia(sentencia: Sentencia, conValor: boolean): Salida | null {
    const { linea } = sentencia;
    this.empezar(linea);
    switch (sentencia.clase) {
      case 'sea': {
        const { nombre, valor } = sentencia;
        if (valor === null) {
          this.declarar(nombre, linea, null);
          this.apunta({ que: 'declara', variable: nombre });
        } else {
          const suyo = this.valor(valor, nombre, true);
          this.declarar(nombre, linea, suyo);

          this.siEstrena(nombre, suyo);
        }
        break;
      }
      case 'asignar': {
        const nombre = escribir(sentencia.lugar);
        const suyo = this.valor(sentencia.valor, nombre);
        const hueco = this.lugar(sentencia.lugar);
        const viejo = hueco.valor;
        hueco.valor = suyo;
        if (sentencia.lugar.clase === 'variable') this.buscar(nombre).estrenada = true;
        this.destruir(viejo, nombre, 'asignar');
        this.siEstrena(nombre, suyo);
        break;
      }
      case 'operar-y-asignar': {
        const cuanto = this.cifra(sentencia.valor);
        const hueco = this.hasta(null, this.lugar(sentencia.lugar));
        hueco.valor = this.calcular(sentencia.operador, this.cifra(sentencia.lugar), cuanto);
        const quien = raizDe(sentencia.lugar);
        if (quien !== null) this.cambiado(quien);
        break;
      }
      case 'expresion':
        this.marco.sueltos.push({ valor: this.valor(sentencia.valor) });
        if (this.hechos.length === 0) this.mira([sentencia.valor]);
        break;
      case 'mostrar':
        for (const uno of sentencia.valores) this.lugar(uno);
        this.mira(sentencia.valores);
        break;
      case 'si': {
        const si = this.siNo(sentencia.condicion);
        this.apunta({ que: 'decide', si });
        this.acabar(linea);
        const { entonces, siNo } = sentencia;
        // Al otro bloque se entra por la línea del `else`, que es la que cierra el primero.
        if (!si && siNo !== null) this.pisar(entonces.cierra);
        const rama = si ? entonces : siNo;
        return rama === null ? null : this.bloque(rama, conValor).como;
      }
      case 'mientras':
      case 'bucle':
        return this.dar(sentencia);
      case 'bloque':
        return this.bloque(sentencia.cuerpo).como;
      case 'salir':
      case 'seguir':
        return { como: sentencia.clase === 'salir' ? 'break' : 'continue' };
      case 'devolver':
        return {
          como: 'return',
          valor: sentencia.valor === null ? NADA : this.devolver(sentencia.valor),
          alFinal: false,
        };
    }
    this.acabar(linea);
    return null;
  }
  /** Acaba una sentencia: se destruye lo que nadie se ha quedado, y ya es un paso. */
  private acabar(linea: number): void {
    this.soltar();
    this.paso(linea);
  }
  /** Lo que no viene de otro sitio con nombre se cuenta como un valor que estrena dueño. */
  private siEstrena(nombre: string, valor: Valor): void {
    const contado = this.hechos.some(
      (hecho) =>
        (hecho.que === 'mueve' || hecho.que === 'copia' || hecho.que === 'clona') && hecho.a === nombre,
    );
    if (!contado) this.apunta({ que: 'tiene', variable: nombre, valor: this.ver(valor) });
  }
  private mira(valores: readonly Expresion[]): void {
    const nombres = new Set(valores.flatMap((uno) => raizDe(uno.clase === 'metodo' ? uno.de : uno) ?? []));
    this.apunta({ que: 'mira', nombres: [...nombres] });
  }

  private dar(sentencia: Sentencia & { clase: 'mientras' | 'bucle' }): Salida | null {
    const { linea, cuerpo } = sentencia;
    for (;;) {
      if (sentencia.clase === 'mientras') {
        this.empezar(linea);
        const si = this.siNo(sentencia.condicion);
        this.apunta({ que: 'decide', si });
        this.acabar(linea);
        if (!si) return null;
      }
      // Aunque el cuerpo no haga nada que se vea, cada vuelta cuenta.
      if (this.pasos.length + this.vueltas > PASOS_COMO_MUCHO) throw new Fin('sin-acabar');
      this.vueltas += 1;
      const { como } = this.bloque(cuerpo);
      if (como?.como === 'break') return null;
      if (como?.como === 'return') return como;
    }
  }
  private vueltas = 0;
}

/** Los nombres llevan rayas bajas y a veces mayúsculas, que en un identificador de pieza no caben: va su número. */
const enUnIdentificador = (nombre: string): string =>
  nombre.replaceAll(/[a-z\d]+|[^a-z\d]/gu, (trozo) =>
    /^[a-z\d]/u.test(trozo) ? `-${trozo}` : `/${trozo.codePointAt(0) ?? 0}`,
  );
/** Con un `return`, un `break` o un `continue` se sale desde su línea, sin llegar a la llave. */
const porDonde = (como: Salida | null): Cierre =>
  como === null || (como.como === 'return' && como.alFinal) ? 'llave' : 'salir';
/** El nombre de algo que está dentro de lo que se va a guardar en `a`. */
const enElSitio = (a: string | null, trozo: string): string | null =>
  a === null ? null : trozo === '' ? `*${a}` : `${a}${trozo}`;
const esDeClase = <C extends Dentro['clase']>(
  dentro: Dentro | null,
  clase: C,
): dentro is Extract<Dentro, { clase: C }> => dentro?.clase === clase;

/** Ejecuta un programa. Se para antes de las líneas de `noPasar`, que son las que no compilan. */
export const ejecutar = (programa: Programa, noPasar: ReadonlySet<number> = new Set()): Ejecucion =>
  new Ejecutor(programa, noPasar).ejecutar();
