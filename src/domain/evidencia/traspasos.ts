/**
 * Cuándo deja una variable de Rust de tener valor, contado por el compilador.
 *
 * Al pasar un `String` a otra variable, sus bytes siguen donde estaban y ninguna información de depuración
 * dice que ya no valen. Lo sabe el compilador, y lo escribe en el MIR, la forma intermedia en la que
 * comprueba los préstamos: `_2 = move _1`, con la línea y la columna del código de las que sale.
 *
 * Que un movimiento esté escrito no quiere decir que ocurra: puede estar en la rama que no se ejecuta. Por eso
 * cada uno lleva también su columna, con la que el depurador encuentra la instrucción que lo hace.
 */

/** Por dónde se llega de una variable a lo que se mueve: el número de un campo, o `dentro` de una `Box`. */
export type PasoHastaLaParte = number | 'dentro';

export interface Traspaso {
  readonly hace: 'mueve' | 'asigna';
  readonly archivo: string;
  readonly linea: number;
  /** En bytes y desde 1, que es como la guarda el ejecutable. */
  readonly columna: number;
  /** En una función puede haber varias instrucciones que salgan del mismo sitio: cuál es, desde 0, y cuántas hay. */
  readonly vez: number;
  readonly veces: number;
  readonly variable: string;
  /** Línea en la que se declara: puede haber varias con el mismo nombre. */
  readonly declarada: number;
  /** Si solo se mueve una parte, cuál: `punto.nombre`, el campo 0 de `punto`, es `[0]`. */
  readonly parte: readonly PasoHastaLaParte[];
}

export interface VidaDeLasVariables {
  /** En el orden en que los escribe el compilador. */
  readonly traspasos: readonly Traspaso[];
  /** Las que se declaran sin valor, como `let r;`. */
  readonly sinValor: readonly Pick<Traspaso, 'archivo' | 'variable' | 'declarada'>[];
}

const FUNCION = /^(?:fn|const|static|promoted)\b/u;
const SITIO = String.raw`(?<archivo>[^:]+):(?<linea>\d+):(?<columna>\d+): \d+:(?<hasta>\d+)`;
const DECLARACION = new RegExp(
  String.raw`^\s*debug (?<variable>\S+) => (?<local>_\d+);\s*// in scope \d+ at ${SITIO}$`,
  'u',
);
const SENTENCIA = new RegExp(String.raw`^\s*(?<sentencia>\S.*?);?\s*// scope \d+ at ${SITIO}$`, 'u');
const BLOQUE = /^\s*bb\d+(?<limpieza> \(cleanup\))?: \{$/u;
/** Estas no dan ninguna instrucción, o la que dan es un salto que puede no estar. */
const SIN_CODIGO = /^(?:Storage|FakeRead|PlaceMention|AscribeUserType|Retag|Coverage|nop|goto)/u;
/** Lo que sigue al nombre en «let r;» y en «let r: &i32;», y no en el parámetro de «|x: i32| x + 1;». */
const SIN_VALOR = /^\s*(?::[^=;|]*)?;/u;

/** Lo que ocupa en UTF-8 un texto. */
const bytesDe = (texto: string): number =>
  Array.from(texto).reduce((suma, letra) => {
    const punto = letra.codePointAt(0) ?? 0;
    return suma + (punto < 0x80 ? 1 : punto < 0x800 ? 2 : punto < 0x10000 ? 3 : 4);
  }, 0);
/** De una `Box`, el puntero que lleva dentro. */
const PUNTERO_DE_BOX = /^(?:std|core)::ptr::Unique</u;

interface Variable {
  readonly variable: string;
  readonly declarada: number;
}

type Salto = { readonly campo: number; readonly tipo: string } | 'dentro';
/** `((*_1).0: String)`: una variable del MIR y por dónde se sigue desde ella. */
interface Lugar {
  readonly local: string;
  readonly saltos: readonly Salto[];
  /** Dónde acaba de estar escrito. */
  readonly fin: number;
}

/** Dónde se cierra el paréntesis que está abierto en `desde`. */
function cierreDe(texto: string, desde: number): number {
  let abiertos = 1;
  for (let i = desde; i < texto.length; i += 1) {
    if (texto[i] === '(') abiertos += 1;
    else if (texto[i] === ')') abiertos -= 1;
    if (abiertos === 0) return i;
  }
  return -1;
}

const empiezaPor = (patron: RegExp, texto: string, desde: number): RegExpExecArray | null => {
  patron.lastIndex = desde;
  return patron.exec(texto);
};

/** `_1`, `(*_1)`, `(_1.0: String)`, `(_1 as Some)` y `_1[0 of 2]`, unos dentro de otros. `null` si es otra cosa. */
function leerLugar(texto: string, desde = 0): Lugar | null {
  const local = empiezaPor(/_\d+/uy, texto, desde)?.[0];
  let lugar: Lugar | null =
    local === undefined
      ? leerEntreParentesis(texto, desde)
      : { local, saltos: [], fin: desde + local.length };
  while (lugar !== null && texto[lugar.fin] === '[') {
    // Con un índice que no es fijo no se sabe qué elemento es.
    const elemento = empiezaPor(/\[(\d+) of \d+\]/uy, texto, lugar.fin);
    lugar =
      elemento === null
        ? null
        : {
            local: lugar.local,
            saltos: [...lugar.saltos, { campo: Number(elemento[1]), tipo: '' }],
            fin: lugar.fin + elemento[0].length,
          };
  }
  return lugar;
}

function leerEntreParentesis(texto: string, desde: number): Lugar | null {
  if (texto[desde] !== '(') return null;
  const seSigue = texto[desde + 1] === '*';
  const dentro = leerLugar(texto, desde + (seSigue ? 2 : 1));
  if (dentro === null) return null;
  const { local, saltos, fin } = dentro;
  if (seSigue) return texto[fin] === ')' ? { local, saltos: [...saltos, 'dentro'], fin: fin + 1 } : null;
  const campo = empiezaPor(/\.(\d+): /uy, texto, fin);
  const cierre = cierreDe(texto, fin);
  if (cierre < 0) return null;
  if (campo !== null) {
    const tipo = texto.slice(fin + campo[0].length, cierre);
    return { local, saltos: [...saltos, { campo: Number(campo[1]), tipo }], fin: cierre + 1 };
  }
  // Los datos de una variante se numeran dentro de ella: que sea esa ya lo sabe quien mira el valor.
  return texto.startsWith(' as ', fin) ? { local, saltos, fin: cierre + 1 } : null;
}

/** Los movimientos y las asignaciones de una función, según se van leyendo. */
class Lectura {
  readonly #fuentes: ReadonlyMap<string, string>;
  readonly variables = new Map<string, Variable>();
  /** Los punteros que saca el compilador de una `Box` para llegar a lo que hay en ella, y de cuál son. */
  readonly #deBox = new Map<string, Lugar>();
  readonly #veces = new Map<string, number>();
  readonly #hallados: (Omit<Traspaso, 'veces'> & { readonly clave: string })[] = [];
  #anterior: string | null = null;

  constructor(fuentes: ReadonlyMap<string, string>) {
    this.#fuentes = fuentes;
  }

  get traspasos(): readonly Traspaso[] {
    return this.#hallados.map(({ clave, ...uno }) => ({ ...uno, veces: this.#veces.get(clave) ?? 1 }));
  }

  sentencia(sentencia: string, archivo: string, linea: number, letra: number): void {
    const codigo = this.#fuentes.get(archivo);
    if (codigo === undefined || SIN_CODIGO.test(sentencia)) return;
    const escrita = codigo.split('\n')[linea - 1] ?? '';
    const columna =
      bytesDe(
        Array.from(escrita)
          .slice(0, letra - 1)
          .join(''),
      ) + 1;
    const clave = `${archivo}:${String(linea)}:${String(columna)}`;
    if (clave !== this.#anterior) this.#veces.set(clave, (this.#veces.get(clave) ?? 0) + 1);
    this.#anterior = clave;
    const vez = (this.#veces.get(clave) ?? 1) - 1;
    const apuntar = (hace: Traspaso['hace'], lugar: Lugar | null): void => {
      const suya = lugar === null ? null : this.#deQuien(lugar);
      if (suya !== null) this.#hallados.push({ hace, archivo, linea, columna, vez, ...suya, clave });
    };

    for (const { index } of sentencia.matchAll(/\bmove (?=[_(])/gu)) {
      apuntar('mueve', leerLugar(sentencia, index + 'move '.length));
    }
    const destino = leerLugar(sentencia);
    if (destino === null || !sentencia.startsWith(' = ', destino.fin)) return;
    apuntar('asigna', destino);
    this.#recordarBox(destino, sentencia.slice(destino.fin + ' = '.length));
  }

  /** `_38 = copy (((_1.0: Unique<T>).0: NonNull<T>)…) as *const T (Transmute)`. */
  #recordarBox({ local, saltos }: Lugar, valor: string): void {
    if (saltos.length > 0 || this.variables.has(local)) return;
    const origen = valor.startsWith('copy ') ? leerLugar(valor, 'copy '.length) : null;
    const cual =
      origen?.saltos.findIndex((salto) => salto !== 'dentro' && PUNTERO_DE_BOX.test(salto.tipo)) ?? -1;
    if (origen !== null && cual >= 0) {
      this.#deBox.set(local, { ...origen, saltos: origen.saltos.slice(0, cual) });
    } else this.#deBox.delete(local);
  }

  /** La variable del programa a la que pertenece un lugar, y qué parte de ella es. */
  #deQuien({ local, saltos }: Lugar): (Variable & Pick<Traspaso, 'parte'>) | null {
    const caja = this.#deBox.get(local);
    if (caja !== undefined) {
      // El puntero no es la caja: moverlo a él, o darle otro valor, no le hace nada.
      return saltos.length === 0 ? null : this.#deQuien({ ...caja, saltos: [...caja.saltos, ...saltos] });
    }
    const suya = this.variables.get(local);
    if (suya === undefined) return null;
    return { ...suya, parte: saltos.map((salto) => (salto === 'dentro' ? salto : salto.campo)) };
  }
}

/**
 * Lee el MIR que escribe `rustc --emit=mir -Zmir-include-spans -Zmir-opt-level=0`. Lo que no es de los archivos del
 * ejemplo no cuenta.
 */
export function leerTraspasos(mir: string, fuentes: ReadonlyMap<string, string>): VidaDeLasVariables {
  const traspasos: Traspaso[] = [];
  const sinValor: VidaDeLasVariables['sinValor'][number][] = [];
  let funcion = new Lectura(fuentes);
  let limpiando = false;
  for (const escrita of mir.split('\n')) {
    if (FUNCION.test(escrita)) {
      traspasos.push(...funcion.traspasos);
      funcion = new Lectura(fuentes);
    }
    // Los bloques de limpieza solo se ejecutan al deshacer la pila tras un pánico.
    const bloque = BLOQUE.exec(escrita)?.groups;
    if (bloque !== undefined) limpiando = bloque['limpieza'] !== undefined;

    const declaracion = DECLARACION.exec(escrita)?.groups;
    if (declaracion !== undefined) {
      const { variable = '', local = '', archivo = '', linea, hasta } = declaracion;
      const codigo = fuentes.get(archivo);
      if (codigo === undefined) continue;
      const declarada = Number(linea);
      funcion.variables.set(local, { variable, declarada });
      const resto = codigo.split('\n')[declarada - 1]?.slice(Number(hasta) - 1) ?? '';
      if (SIN_VALOR.test(resto)) sinValor.push({ archivo, variable, declarada });
      continue;
    }

    const dicha = limpiando ? undefined : SENTENCIA.exec(escrita)?.groups;
    if (dicha === undefined) continue;
    // De una llamada escrita en varias líneas, la última instrucción es de la primera: es la que llama.
    const { sentencia = '', archivo = '', linea, columna } = dicha;
    funcion.sentencia(sentencia, archivo, Number(linea), Number(columna));
  }
  return { traspasos: [...traspasos, ...funcion.traspasos], sinValor };
}
