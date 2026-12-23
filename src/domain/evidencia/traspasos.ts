/**
 * Cuándo deja una variable de Rust de tener valor, contado por el compilador.
 *
 * Al pasar un `String` a otra variable, sus bytes siguen donde estaban y ninguna información de depuración
 * dice que ya no valen. Lo sabe el compilador, y lo escribe en el MIR, la forma intermedia en la que
 * comprueba los préstamos: `_2 = move _1`, con la línea y la columna del código de las que sale.
 */

export interface Traspaso {
  readonly hace: 'mueve' | 'asigna';
  readonly archivo: string;
  readonly linea: number;
  readonly variable: string;
  /** Línea en la que se declara: puede haber varias con el mismo nombre. */
  readonly declarada: number;
  /** Si solo se mueve una parte, cuál: `punto.nombre`, el campo 0 de `punto`, es `[0]`. */
  readonly parte: readonly number[];
}

export interface VidaDeLasVariables {
  /** En el orden en que los escribe el compilador. */
  readonly traspasos: readonly Traspaso[];
  /** Las que se declaran sin valor, como `let r;`. */
  readonly sinValor: readonly Pick<Traspaso, 'archivo' | 'variable' | 'declarada'>[];
}

const FUNCION = /^(?:fn|const|static|promoted)\b/u;
const LUGAR = String.raw`(?<archivo>[^:]+):(?<linea>\d+):\d+: \d+:(?<hasta>\d+)`;
const DECLARACION = new RegExp(
  String.raw`^\s*debug (?<variable>\S+) => (?<local>_\d+);\s*// in scope \d+ at ${LUGAR}$`,
  'u',
);
const SENTENCIA = new RegExp(String.raw`^\s*(?<sentencia>\S.*?);?\s*// scope \d+ at ${LUGAR}$`, 'u');
const BLOQUE = /^\s*bb\d+(?<limpieza> \(cleanup\))?: \{$/u;
const ASIGNACION = /^(?<local>_\d+) = /u;
/** `move _1`, `move (_1.0: String)`, `move (*_1)`, `move ((_1.0: Punto).1: String)`. */
const MOVIMIENTO = /move (?<que>[(*]*(?<local>_\d+)(?:\.\d+: [^)]*\))*\)*)/gu;
const CAMPO = /\.(\d+): /gu;
/** Lo que sigue al nombre en «let r;» y en «let r: &i32;». */
const SIN_VALOR = /^\s*(?::[^=;]*)?;/u;

interface Variable {
  readonly variable: string;
  readonly declarada: number;
}

/** Lee el MIR que escribe `rustc --emit=mir -Zmir-include-spans`. Lo que no es de los archivos del ejemplo no cuenta. */
export function leerTraspasos(mir: string, fuentes: ReadonlyMap<string, string>): VidaDeLasVariables {
  const traspasos: Traspaso[] = [];
  const sinValor: VidaDeLasVariables['sinValor'][number][] = [];
  let variables = new Map<string, Variable>();
  let limpiando = false;
  for (const escrita of mir.split('\n')) {
    if (FUNCION.test(escrita)) variables = new Map();
    // Los bloques de limpieza solo se ejecutan al deshacer la pila tras un pánico.
    const bloque = BLOQUE.exec(escrita)?.groups;
    if (bloque !== undefined) limpiando = bloque['limpieza'] !== undefined;

    const declaracion = DECLARACION.exec(escrita)?.groups;
    if (declaracion !== undefined) {
      const { variable = '', local = '', archivo = '', linea, hasta } = declaracion;
      const codigo = fuentes.get(archivo);
      if (codigo === undefined) continue;
      const declarada = Number(linea);
      variables.set(local, { variable, declarada });
      const resto = codigo.split('\n')[declarada - 1]?.slice(Number(hasta) - 1) ?? '';
      if (SIN_VALOR.test(resto)) sinValor.push({ archivo, variable, declarada });
      continue;
    }

    const dicha = limpiando ? undefined : SENTENCIA.exec(escrita)?.groups;
    if (dicha === undefined) continue;
    const { sentencia = '', archivo = '' } = dicha;
    if (!fuentes.has(archivo)) continue;
    // De una llamada escrita en varias líneas, la última instrucción es de la primera: es la que llama.
    const linea = Number(dicha['linea']);
    for (const { groups } of sentencia.matchAll(MOVIMIENTO)) {
      const suya = variables.get(groups?.['local'] ?? '');
      if (suya === undefined) continue;
      const parte = [...(groups?.['que'] ?? '').matchAll(CAMPO)].map(([, cual]) => Number(cual));
      traspasos.push({ hace: 'mueve', archivo, linea, ...suya, parte });
    }
    const asignada = variables.get(ASIGNACION.exec(sentencia)?.groups?.['local'] ?? '');
    if (asignada !== undefined) traspasos.push({ hace: 'asigna', archivo, linea, ...asignada, parte: [] });
  }
  return { traspasos, sinValor };
}
