/**
 * Lee un guion de enlazado.
 *
 * Entiende la parte del lenguaje que usa un programa pequeño para un microcontrolador: `ENTRY`, `MEMORY`,
 * `SECTIONS`, `KEEP`, `NOLOAD`, `SORT_BY_INIT_PRIORITY`, `/DISCARD/`, `>` y `AT >`, y las cuentas con `.`,
 * `ALIGN`, `ORIGIN`, `LENGTH`, `ADDR`, `LOADADDR` y `SIZEOF`. Lo que no entiende lo dice, con su línea.
 * Fuente: manual de GNU ld, capítulo 3.
 */

export interface RegionDelGuion {
  readonly nombre: string;
  readonly desde: number;
  readonly cuantos: number;
}

/** Una cuenta del guion, sin hacer: depende de por dónde vaya el enlazador. */
export type Cuenta =
  | { readonly tipo: 'numero'; readonly valor: number }
  | { readonly tipo: 'punto' }
  | { readonly tipo: 'simbolo'; readonly nombre: string }
  | { readonly tipo: 'alinear'; readonly a: Cuenta }
  | { readonly tipo: 'de-region'; readonly que: 'desde' | 'cuantos'; readonly region: string }
  | { readonly tipo: 'de-seccion'; readonly que: 'vma' | 'lma' | 'tamano'; readonly seccion: string }
  | { readonly tipo: 'suma'; readonly una: Cuenta; readonly otra: Cuenta; readonly signo: 1 | -1 };

export interface Asignacion {
  readonly tipo: 'asignar';
  /** `.` para mover el punto. Cualquier otro nombre se crea. */
  readonly nombre: string;
  readonly cuenta: Cuenta;
  readonly linea: number;
}
export interface Recoger {
  readonly tipo: 'recoger';
  readonly patrones: readonly string[];
}
export interface Salida {
  readonly tipo: 'salida';
  readonly nombre: string;
  readonly sinCargar: boolean;
  readonly dentro: readonly (Asignacion | Recoger)[];
  readonly region: string | null;
  /** La región donde se carga, si lleva `AT >`. */
  readonly carga: string | null;
  readonly linea: number;
}

export interface Guion {
  readonly regiones: readonly (Omit<RegionDelGuion, 'desde' | 'cuantos'> & {
    readonly desde: Cuenta;
    readonly cuantos: Cuenta;
    readonly linea: number;
  })[];
  readonly ordenes: readonly (Asignacion | Salida)[];
}

export interface NoSeEntiende {
  readonly clase: 'no-se-entiende';
  readonly linea: number;
  readonly que: string;
}

interface Ficha {
  readonly texto: string;
  readonly linea: number;
}

/** Se lanza en cuanto algo no encaja, y `leerGuion` lo convierte en una queja. */
class Atasco extends Error {
  readonly queja: NoSeEntiende;
  constructor(linea: number, que: string) {
    super(que);
    this.queja = { clase: 'no-se-entiende', linea, que };
  }
}

const FICHAS = /\/\*[\s\S]*?\*\/|\n|[^\S\n]+|[{}():;,=+>-]|[\w.$*/?]+|./gu;
const ES_NOMBRE = /^[A-Z_a-z][\w.$]*$/u;
const ES_PATRON = /^[\w.$*?]+$/u;
const FINAL = 'el final del guion';

function trocear(guion: string): readonly Ficha[] {
  const fichas: Ficha[] = [];
  let linea = 1;
  for (const [texto] of guion.matchAll(FICHAS)) {
    if (texto.startsWith('/*')) linea += texto.split('\n').length - 1;
    else if (texto === '\n') linea += 1;
    else if (texto.trim() !== '') fichas.push({ texto, linea });
  }
  return fichas;
}

const PESOS: Readonly<Record<string, number>> = { '': 1, k: 1024, m: 1024 * 1024 };

/** «128K», «0x20000000» o «4096»; `null` si no es un número. */
export function leerNumero(texto: string): number | null {
  const partes = /^(0x[\da-f]+|\d+)([km]?)$/iu.exec(texto);
  const numero = Number(partes?.[1]) * (PESOS[(partes?.[2] ?? '').toLowerCase()] ?? 1);
  return Number.isSafeInteger(numero) ? numero : null;
}

class Lector {
  private readonly fichas: readonly Ficha[];
  private sitio = 0;
  constructor(guion: string) {
    this.fichas = trocear(guion);
  }
  get actual(): string | null {
    return this.fichas[this.sitio]?.texto ?? null;
  }
  /** Lo que viene detrás de `actual`. */
  get siguiente(): string | null {
    return this.fichas[this.sitio + 1]?.texto ?? null;
  }
  get linea(): number {
    return (this.fichas[this.sitio] ?? this.fichas.at(-1))?.linea ?? 1;
  }
  tomar(): string {
    const { actual, linea } = this;
    if (actual === null) throw new Atasco(linea, FINAL);
    this.sitio += 1;
    return actual;
  }
  /** Avanza si lo que viene es `texto`. */
  si(texto: string): boolean {
    if (this.actual !== texto) return false;
    this.sitio += 1;
    return true;
  }
  exigir(...textos: readonly string[]): void {
    for (const texto of textos) if (!this.si(texto)) throw new Atasco(this.linea, this.actual ?? FINAL);
  }
  /** Un nombre que tenga la forma pedida. */
  nombre(forma: RegExp = ES_NOMBRE): string {
    const { linea } = this;
    const texto = this.tomar();
    if (!forma.test(texto)) throw new Atasco(linea, texto);
    return texto;
  }
}

const DE_REGION = { ORIGIN: 'desde', LENGTH: 'cuantos' } as const;
const DE_SECCION = { ADDR: 'vma', LOADADDR: 'lma', SIZEOF: 'tamano' } as const;

function leerFuncion(lector: Lector, funcion: string, linea: number): Cuenta {
  if (funcion === 'ALIGN') {
    const a = leerCuenta(lector);
    lector.exigir(')');
    return { tipo: 'alinear', a };
  }
  if (funcion === 'ORIGIN' || funcion === 'LENGTH') {
    const region = lector.nombre();
    lector.exigir(')');
    return { tipo: 'de-region', que: DE_REGION[funcion], region };
  }
  if (funcion === 'ADDR' || funcion === 'LOADADDR' || funcion === 'SIZEOF') {
    const seccion = lector.nombre(ES_PATRON);
    lector.exigir(')');
    return { tipo: 'de-seccion', que: DE_SECCION[funcion], seccion };
  }
  throw new Atasco(linea, funcion);
}

function leerTermino(lector: Lector): Cuenta {
  const { linea } = lector;
  if (lector.si('(')) {
    const dentro = leerCuenta(lector);
    lector.exigir(')');
    return dentro;
  }
  const texto = lector.tomar();
  const valor = leerNumero(texto);
  if (valor !== null) return { tipo: 'numero', valor };
  if (texto === '.') return { tipo: 'punto' };
  if (!ES_NOMBRE.test(texto)) throw new Atasco(linea, texto);
  return lector.si('(') ? leerFuncion(lector, texto, linea) : { tipo: 'simbolo', nombre: texto };
}

/** Sumas y restas de números, nombres y funciones. */
function leerCuenta(lector: Lector): Cuenta {
  let una = leerTermino(lector);
  for (;;) {
    if (lector.si('+')) una = { tipo: 'suma', una, otra: leerTermino(lector), signo: 1 };
    else if (lector.si('-')) una = { tipo: 'suma', una, otra: leerTermino(lector), signo: -1 };
    else return una;
  }
}

function leerAsignacion(lector: Lector): Asignacion {
  const { linea } = lector;
  const nombre = lector.si('.') ? '.' : lector.nombre();
  lector.exigir('=');
  const cuenta = leerCuenta(lector);
  lector.exigir(';');
  return { tipo: 'asignar', nombre, cuenta, linea };
}

/** `*(.text* .rodata*)`: los asteriscos de dentro son los nombres de las secciones de los archivos. */
function leerRecoger(lector: Lector): Recoger {
  lector.exigir('*', '(');
  const patrones: string[] = [];
  while (!lector.si(')')) {
    if (lector.si('SORT_BY_INIT_PRIORITY')) {
      lector.exigir('(');
      patrones.push(lector.nombre(ES_PATRON));
      lector.exigir(')');
    } else patrones.push(lector.nombre(ES_PATRON));
  }
  return { tipo: 'recoger', patrones };
}

function leerDentro(lector: Lector): Salida['dentro'] {
  const dentro: (Asignacion | Recoger)[] = [];
  lector.exigir('{');
  while (!lector.si('}')) {
    if (lector.si(';')) continue;
    if (lector.si('KEEP')) {
      lector.exigir('(');
      dentro.push(leerRecoger(lector));
      lector.exigir(')');
    } else dentro.push(lector.actual === '*' ? leerRecoger(lector) : leerAsignacion(lector));
  }
  return dentro;
}

const DESCARTE = '/DISCARD/';

function leerSalida(lector: Lector): Salida {
  const { linea } = lector;
  const nombre = lector.si(DESCARTE) ? DESCARTE : lector.nombre(ES_PATRON);
  const sinCargar = lector.si('(');
  if (sinCargar) lector.exigir('NOLOAD', ')');
  lector.exigir(':');
  const dentro = leerDentro(lector);
  const region = lector.si('>') ? lector.nombre() : null;
  let carga: string | null = null;
  if (lector.si('AT')) {
    lector.exigir('>');
    carga = lector.nombre();
  }
  return { tipo: 'salida', nombre, sinCargar, dentro, region, carga, linea };
}

/** `FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 128K` */
function leerRegion(lector: Lector): Guion['regiones'][number] {
  const { linea } = lector;
  const nombre = lector.nombre();
  if (lector.si('(')) {
    lector.nombre();
    lector.exigir(')');
  }
  lector.exigir(':', 'ORIGIN', '=');
  const desde = leerCuenta(lector);
  lector.exigir(',', 'LENGTH', '=');
  return { nombre, desde, cuantos: leerCuenta(lector), linea };
}

function leerEntero(lector: Lector): Guion {
  const regiones: Guion['regiones'][number][] = [];
  const ordenes: Guion['ordenes'][number][] = [];
  while (lector.actual !== null) {
    if (lector.si(';')) continue;
    if (lector.si('ENTRY')) {
      lector.exigir('(');
      lector.nombre();
      lector.exigir(')');
    } else if (lector.si('MEMORY')) {
      lector.exigir('{');
      while (!lector.si('}')) regiones.push(leerRegion(lector));
    } else if (lector.si('SECTIONS')) {
      lector.exigir('{');
      while (!lector.si('}')) if (!lector.si(';')) ordenes.push(leerOrden(lector));
    } else ordenes.push(leerAsignacion(lector));
  }
  return { regiones, ordenes };
}

/** Dentro de `SECTIONS`, `nombre =` crea un nombre y `nombre :` describe una sección. */
const leerOrden = (lector: Lector): Guion['ordenes'][number] =>
  lector.siguiente === '=' ? leerAsignacion(lector) : leerSalida(lector);

export const esDescarte = ({ nombre }: Salida): boolean => nombre === DESCARTE;

export function leerGuion(texto: string): Guion | NoSeEntiende {
  try {
    return leerEntero(new Lector(texto));
  } catch (error) {
    if (error instanceof Atasco) return error.queja;
    throw error;
  }
}
