/**
 * El análisis de niveles de FORTRAN I, como lo cuenta el artículo de 1957 en la p. 193.
 *
 * Al leer la fórmula de izquierda a derecha se abre un paréntesis delante de cada término y otro delante
 * de cada factor. Cada paréntesis que se abre es una cantidad nueva, u₁, u₂…, y su definición se va
 * escribiendo en una línea aparte. Al acabar, sobran las que solo copian a otra.
 */

/** Lo que se combina en una definición: sumandos, factores o potencias. */
export type Nivel = 'suma' | 'producto' | 'potencia';
export type Signo = '+' | '-' | '*' | '/' | '**';

export interface Operando {
  readonly signo: Signo;
  /** El nombre de una variable, o el número de otra cantidad. */
  readonly que: string | number;
}

export interface Definicion {
  readonly u: number;
  readonly nivel: Nivel;
  readonly operandos: readonly Operando[];
}

export interface Trozo {
  readonly clase: 'nombre' | 'signo' | 'abre' | 'cierra';
  readonly texto: string;
}

const TROZO = /\s*(?:(?<nombre>[A-Z][A-Z0-9]{0,5}|\d+)|(?<signo>\*\*|[-+*/])|(?<abre>\()|(?<cierra>\)))/uy;

/** Los trozos de la fórmula, o `null` si hay algo que no es de FORTRAN. */
export function trocear(formula: string): readonly Trozo[] | null {
  const trozos: Trozo[] = [];
  const texto = formula.trim();
  TROZO.lastIndex = 0;
  while (TROZO.lastIndex < texto.length) {
    const partes = TROZO.exec(texto)?.groups;
    if (partes === undefined) return null;
    const { nombre, signo, abre } = partes;
    if (nombre !== undefined) trozos.push({ clase: 'nombre', texto: nombre });
    else if (signo !== undefined) trozos.push({ clase: 'signo', texto: signo });
    else trozos.push(abre === undefined ? { clase: 'cierra', texto: ')' } : { clase: 'abre', texto: '(' });
  }
  return trozos;
}

/** Si los trozos forman una fórmula: un operando, un signo, un operando… y los paréntesis casados. */
export function esFormula(trozos: readonly Trozo[]): boolean {
  let abiertos = 0;
  let toca: 'operando' | 'signo' = 'operando';
  for (const { clase } of trozos) {
    if ((clase === 'nombre' || clase === 'abre') !== (toca === 'operando')) return false;
    if (clase === 'abre') abiertos++;
    else if (clase === 'cierra') {
      if (abiertos === 0) return false;
      abiertos--;
    } else toca = clase === 'nombre' ? 'signo' : 'operando';
  }
  return abiertos === 0 && toca === 'signo';
}

/** Lo que hay a medias en mitad de la lectura. */
export interface Lectura {
  readonly definiciones: readonly Definicion[];
  /** Los números de las cantidades abiertas, de fuera adentro. */
  readonly abiertas: readonly number[];
  readonly signo: Signo;
}

export const EMPEZAR: Lectura = {
  definiciones: [{ u: 0, nivel: 'suma', operandos: [] }],
  abiertas: [0],
  signo: '+',
};

const cima = ({ definiciones, abiertas }: Lectura): Definicion | undefined =>
  definiciones[abiertas.at(-1) ?? 0];

function poner(lectura: Lectura, que: string | number): Lectura {
  const abierta = cima(lectura);
  if (abierta === undefined) return lectura;
  const { definiciones, signo } = lectura;
  const con = { ...abierta, operandos: [...abierta.operandos, { signo, que }] };
  return { ...lectura, definiciones: definiciones.with(abierta.u, con) };
}

const PRIMER_SIGNO = { suma: '+', producto: '*', potencia: '**' } as const;

/** Abre un paréntesis: la cantidad nueva es un operando de la que estaba abierta. */
function abrir(lectura: Lectura, nivel: Nivel): Lectura {
  const u = lectura.definiciones.length;
  const { definiciones, abiertas } = poner(lectura, u);
  return {
    definiciones: [...definiciones, { u, nivel, operandos: [] }],
    abiertas: [...abiertas, u],
    signo: PRIMER_SIGNO[nivel],
  };
}

const cerrar = (lectura: Lectura): Lectura => ({ ...lectura, abiertas: lectura.abiertas.slice(0, -1) });

/** Cierra lo que haga falta para volver a una cantidad de ese nivel. */
function volverA(lectura: Lectura, nivel: Nivel): Lectura {
  let ahora = lectura;
  while (cima(ahora) !== undefined && cima(ahora)?.nivel !== nivel) ahora = cerrar(ahora);
  return ahora;
}

/** Si lo que se cierra en este paréntesis va a ser la base de una potencia. */
function sigueUnaPotencia(trozos: readonly Trozo[], abre: number): boolean {
  let dentro = 0;
  for (let i = abre; i < trozos.length; i++) {
    const clase = trozos[i]?.clase;
    if (clase === 'abre') dentro++;
    if (clase === 'cierra') dentro--;
    if (dentro === 0) return trozos[i + 1]?.texto === '**';
  }
  return false;
}

/** Lee un trozo más. Los trozos tienen que formar una fórmula. */
export function leer(lectura: Lectura, trozos: readonly Trozo[], lugar: number): Lectura {
  const trozo = trozos[lugar];
  if (trozo === undefined) return lectura;
  const { clase, texto } = trozo;
  if (clase === 'nombre' || clase === 'abre') {
    let ahora = lectura;
    if (cima(ahora)?.nivel === 'suma') ahora = abrir(ahora, 'producto');
    const suelto = clase === 'nombre' || sigueUnaPotencia(trozos, lugar);
    if (cima(ahora)?.nivel === 'producto' && suelto) ahora = abrir(ahora, 'potencia');
    return clase === 'nombre' ? poner(ahora, texto) : abrir(ahora, 'suma');
  }
  if (clase === 'cierra') return cerrar(volverA(lectura, 'suma'));
  if (texto === '**') return { ...volverA(lectura, 'potencia'), signo: '**' };
  if (texto === '*' || texto === '/') return { ...volverA(lectura, 'producto'), signo: texto };
  return { ...volverA(lectura, 'suma'), signo: texto === '-' ? '-' : '+' };
}

/** La lectura entera de una fórmula. */
export const leerEntera = (trozos: readonly Trozo[]): readonly Definicion[] =>
  trozos.reduce((lectura, _, lugar) => leer(lectura, trozos, lugar), EMPEZAR).definiciones;

const NEUTROS: ReadonlySet<Signo> = new Set(['+', '*', '**']);

/** Una cantidad sobra si no combina nada: tiene un operando, y con el signo que no hace nada. */
export const sobra = ({ u, operandos }: Definicion): boolean => {
  const [unico, otro] = operandos;
  return u !== 0 && unico !== undefined && otro === undefined && NEUTROS.has(unico.signo);
};

export interface Limpieza {
  readonly quitada: number;
  /** Lo que se pone donde estaba. Es `null` si su cuenta pasa a ser la de u₀, que solo la copiaba a ella. */
  readonly por: string | number | null;
  readonly quedan: readonly Definicion[];
}

/** Quita la última que sobra, y pone en su lugar lo que ella copiaba. */
export function quitarUna(definiciones: readonly Definicion[]): Limpieza | null {
  const quitada = definiciones.findLast(sobra);
  const por = quitada?.operandos[0]?.que;
  if (quitada !== undefined && por !== undefined) {
    const quedan = definiciones
      .filter(({ u }) => u !== quitada.u)
      .map((definicion) => ({
        ...definicion,
        operandos: definicion.operandos.map((operando) =>
          operando.que === quitada.u ? { ...operando, que: por } : operando,
        ),
      }));
    return { quitada: quitada.u, por, quedan };
  }
  const [entera, copiada] = definiciones;
  const [unico, otro] = entera?.operandos ?? [];
  if (copiada === undefined || otro !== undefined || unico?.que !== copiada.u || unico.signo !== '+')
    return null;
  return { quitada: copiada.u, por: null, quedan: [{ ...copiada, u: 0 }, ...definiciones.slice(2)] };
}

export function limpiar(definiciones: readonly Definicion[]): readonly Definicion[] {
  let ahora = definiciones;
  for (let paso = quitarUna(ahora); paso !== null; paso = quitarUna(ahora)) ahora = paso.quedan;
  return ahora;
}

/**
 * Las cantidades que no hace falta guardar. Se calculan de abajo arriba, así que la suma que va justo
 * encima encuentra el valor todavía en el acumulador.
 */
export function noSeGuardan(limpias: readonly Definicion[]): readonly number[] {
  return limpias.flatMap(({ nivel, operandos }, lugar) => {
    const deAbajo = limpias[lugar + 1];
    const laUsa = nivel === 'suma' && operandos.some(({ que, signo }) => que === deAbajo?.u && signo === '+');
    return deAbajo !== undefined && laUsa ? [deAbajo.u] : [];
  });
}

const OPERAR: Readonly<Record<Signo, (a: number, b: number) => number>> = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => a / b,
  '**': (a, b) => a ** b,
};
const NADA = { suma: 0, producto: 1, potencia: null } as const;

/** Lo que vale la fórmula, calculando las cantidades de la última a la primera. */
export function calcular(
  definiciones: readonly Definicion[],
  valores: Readonly<Record<string, number>>,
): number {
  const sabidas = new Map<number, number>();
  for (const { u, nivel, operandos } of definiciones.toReversed()) {
    const de = (que: string | number): number =>
      (typeof que === 'number' ? sabidas.get(que) : (valores[que] ?? Number(que))) ?? Number.NaN;
    const [primero, ...resto] = operandos;
    if (primero === undefined) return Number.NaN;
    const nada = NADA[nivel];
    const empieza = nada === null ? de(primero.que) : OPERAR[primero.signo](nada, de(primero.que));
    sabidas.set(
      u,
      resto.reduce((lleva, { signo, que }) => OPERAR[signo](lleva, de(que)), empieza),
    );
  }
  return sabidas.get(0) ?? Number.NaN;
}

/** Como en el artículo: `+ A + u3`. */
export const escribirDefinicion = ({ operandos }: Definicion): string =>
  operandos.map(({ signo, que }) => `${signo} ${typeof que === 'number' ? `u${que}` : que}`).join(' ');
