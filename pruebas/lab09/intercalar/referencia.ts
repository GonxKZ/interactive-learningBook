/**
 * Comprobador de referencia para la mesa `intercalar`. No comparte con el motor más que el tipo de los
 * programas, y llega a los finales por otro camino:
 *
 * - En C++ y en ARMv8 inventa ejecuciones enteras (qué lee cada lectura, de qué escritura y en qué orden
 *   quedan las escrituras) y tira las que no cumplen los axiomas, escritos con matrices tal como están en
 *   las fuentes: N4950 para C++, Lahav y otros (2017) para RC11 y Pulte y otros (2018) para ARMv8.
 * - En x86 y con consistencia secuencial ejecuta una máquina: la de Sewell y otros (2010), con un búfer de
 *   escrituras por hilo, y otra que da los pasos de uno en uno.
 *
 * Solo sirve para programas pequeños: el motor paso a paso no tiene ese límite.
 */
import type {
  Instruccion,
  Operando,
  Orden,
  Programa,
} from '#dominio/laboratorios/lab09/intercalar/programa.ts';

interface Suceso {
  readonly hilo: number;
  readonly linea: number;
  readonly lugar: string | null;
  readonly lee: number | null;
  readonly escribe: number | null;
  readonly orden: Orden | null;
  readonly esValla: boolean;
  /** Posiciones, dentro de su hilo, de las lecturas de las que depende su valor. */
  readonly datos: readonly number[];
  /** Posiciones, dentro de su hilo, de las lecturas de las que depende algún salto anterior. */
  readonly control: readonly number[];
}

interface Traza {
  readonly sucesos: readonly Suceso[];
  readonly registros: ReadonlyMap<string, number>;
}

/** Filas de bits: el bit `j` de la fila `i` dice si `i` está relacionado con `j`. */
type Matriz = number[];

const NUNCA = 'la referencia no trata esta línea';

const vacia = (n: number): Matriz => Array.from({ length: n }, () => 0);
const tiene = (m: Matriz, i: number, j: number): boolean => (((m[i] ?? 0) >> j) & 1) === 1;
const poner = (m: Matriz, i: number, j: number): void => {
  m[i] = (m[i] ?? 0) | (1 << j);
};
const cuando = (n: number, vale: (i: number, j: number) => boolean): Matriz => {
  const m = vacia(n);
  for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) if (vale(i, j)) poner(m, i, j);
  return m;
};
const union = (...todas: Matriz[]): Matriz =>
  (todas[0] ?? []).map((_, i) => todas.reduce((fila, m) => fila | (m[i] ?? 0), 0));
/** `a ; b`: ir por `a` y seguir por `b`. */
const seguida = (a: Matriz, b: Matriz): Matriz =>
  a.map((fila) => b.reduce((hasta, suya, k) => ((fila >> k) & 1 ? hasta | suya : hasta), 0));
/** `[A] ; m ; [B]`. */
const entre = (m: Matriz, desde: (i: number) => boolean, hasta: (j: number) => boolean): Matriz =>
  cuando(m.length, (i, j) => desde(i) && hasta(j) && tiene(m, i, j));
const cierre = (m: Matriz): Matriz => {
  const c = [...m];
  for (let k = 0; k < c.length; k += 1) {
    for (let i = 0; i < c.length; i += 1) if (tiene(c, i, k)) c[i] = (c[i] ?? 0) | (c[k] ?? 0);
  }
  return c;
};
const daLaVuelta = (m: Matriz): boolean => cierre(m).some((fila, i) => ((fila >> i) & 1) === 1);
const identidad = (n: number): Matriz => cuando(n, (i, j) => i === j);

function valorDe(operando: Operando, registros: ReadonlyMap<string, number>): number {
  if (typeof operando === 'number') return operando;
  return (registros.get(operando.registro) ?? 0) + (operando.mas ?? 0);
}

const esAtomica = (programa: Programa, nombre: string): boolean =>
  programa.variables.some((variable) => variable.nombre === nombre && variable.atomica);

/** Todas las trazas de un hilo si cada lectura pudiera devolver cualquiera de los valores dados. */
function trazasDe(
  programa: Programa,
  hilo: number,
  valores: ReadonlyMap<string, ReadonlySet<number>>,
): readonly Traza[] {
  const lineas = programa.hilos[hilo] ?? [];
  const seguir = (
    posicion: number,
    sucesos: readonly Suceso[],
    registros: ReadonlyMap<string, number>,
    origen: ReadonlyMap<string, number>,
    control: readonly number[],
  ): readonly Traza[] => {
    const instruccion: Instruccion | undefined = lineas[posicion];
    if (instruccion === undefined) return [{ sucesos, registros }];
    const { si } = instruccion;
    const saltos =
      si !== undefined && origen.has(si.registro) ? [...control, origen.get(si.registro) ?? -1] : control;
    if (si !== undefined && (registros.get(si.registro) ?? 0) !== si.igual) {
      return seguir(posicion + 1, sucesos, registros, origen, saltos);
    }
    const base = { hilo, linea: posicion + 1, datos: [], control: saltos, esValla: false };
    const con = (suceso: Suceso, nuevos = registros, origenes = origen): readonly Traza[] =>
      seguir(posicion + 1, [...sucesos, suceso], nuevos, origenes, saltos);
    const leyendo = (
      lugar: string,
      orden: Orden | null,
      registro: string | undefined,
      escribir: ((leido: number) => number) | null,
    ): readonly Traza[] =>
      [...(valores.get(lugar) ?? [])].flatMap((leido) =>
        con(
          { ...base, lugar, orden, lee: leido, escribe: escribir === null ? null : escribir(leido) },
          registro === undefined ? registros : new Map([...registros, [registro, leido]]),
          registro === undefined ? origen : new Map([...origen, [registro, sucesos.length]]),
        ),
      );
    switch (instruccion.tipo) {
      case 'guardar': {
        const { valor, variable } = instruccion;
        const datos =
          typeof valor !== 'number' && origen.has(valor.registro) ? [origen.get(valor.registro) ?? -1] : [];
        const orden = esAtomica(programa, variable) ? (instruccion.orden ?? 'seq_cst') : null;
        return con({ ...base, lugar: variable, orden, lee: null, escribe: valorDe(valor, registros), datos });
      }
      case 'cargar':
        return leyendo(
          instruccion.variable,
          esAtomica(programa, instruccion.variable) ? (instruccion.orden ?? 'seq_cst') : null,
          instruccion.registro,
          null,
        );
      case 'sumar':
        return leyendo(
          instruccion.variable,
          instruccion.orden,
          instruccion.registro,
          (leido) => leido + instruccion.operando,
        );
      case 'intercambiar':
        return leyendo(
          instruccion.variable,
          instruccion.orden,
          instruccion.registro,
          () => instruccion.valor,
        );
      case 'valla':
        return con({
          ...base,
          lugar: null,
          orden: instruccion.orden,
          lee: null,
          escribe: null,
          esValla: true,
        });
      case 'girar':
      case 'esperar':
      case 'bloquear':
      case 'desbloquear':
        throw new Error(NUNCA);
    }
  };
  return seguir(0, [], new Map(), new Map(), []);
}

/**
 * Valores que puede llegar a tener cada variable. Un valor nuevo solo sale de una línea que depende de algo
 * leído, porque suma o porque lleva un `if`, y cada línea se ejecuta una vez: basta con tantas vueltas como
 * líneas así, y una más.
 */
function valoresPosibles(programa: Programa): ReadonlyMap<string, ReadonlySet<number>> {
  const dependen = programa.hilos
    .flat()
    .filter(
      (una) =>
        una.si !== undefined ||
        una.tipo === 'sumar' ||
        (una.tipo === 'guardar' && typeof una.valor !== 'number'),
    ).length;
  const valores = new Map(programa.variables.map(({ nombre, inicial = 0 }) => [nombre, new Set([inicial])]));
  for (let vuelta = 0; vuelta <= dependen; vuelta += 1) {
    const nuevos = programa.hilos.flatMap((_, hilo) => trazasDe(programa, hilo, valores));
    for (const { sucesos } of nuevos) {
      for (const { lugar, escribe } of sucesos) {
        if (lugar !== null && escribe !== null) valores.get(lugar)?.add(escribe);
      }
    }
  }
  return valores;
}

function permutaciones<T>(lista: readonly T[]): readonly (readonly T[])[] {
  if (lista.length === 0) return [[]];
  return lista.flatMap((uno, i) =>
    permutaciones([...lista.slice(0, i), ...lista.slice(i + 1)]).map((resto) => [uno, ...resto]),
  );
}

function* producto<T>(listas: readonly (readonly T[])[]): Generator<readonly T[]> {
  const [primera, ...resto] = listas;
  if (primera === undefined) {
    yield [];
    return;
  }
  for (const uno of primera) for (const otros of producto(resto)) yield [uno, ...otros];
}

/** Una ejecución entera inventada: puede que ninguna regla la permita. */
interface Candidata {
  readonly s: readonly Suceso[];
  /** Orden del programa, incluidas las escrituras iniciales, que van antes que todo. */
  readonly sb: Matriz;
  readonly rf: Matriz;
  /** Orden de las escrituras de cada variable. */
  readonly mo: Matriz;
  readonly final: string;
}

function* candidatas(programa: Programa): Generator<Candidata> {
  const valores = valoresPosibles(programa);
  const trazas = programa.hilos.map((_, hilo) => trazasDe(programa, hilo, valores));
  const iniciales = programa.variables.map(({ nombre, inicial = 0 }): Suceso => ({
    hilo: -1,
    linea: 0,
    lugar: nombre,
    lee: null,
    escribe: inicial,
    orden: null,
    esValla: false,
    datos: [],
    control: [],
  }));
  for (const elegidas of producto(trazas)) {
    const s = [...iniciales, ...elegidas.flatMap(({ sucesos }) => sucesos)];
    const n = s.length;
    const fuentes = s.flatMap(({ lee, lugar }, i) =>
      lee === null
        ? []
        : [
            s.flatMap((otro, w): readonly (readonly [number, number])[] =>
              w !== i && otro.lugar === lugar && otro.escribe === lee ? [[w, i]] : [],
            ),
          ],
    );
    if (fuentes.some(({ length }) => length === 0)) continue;
    const ordenes = programa.variables.map(({ nombre }) => {
      const [primera = -1, ...otras] = s.flatMap(({ lugar, escribe }, i) =>
        lugar === nombre && escribe !== null ? [i] : [],
      );
      return permutaciones(otras).map((resto) => [primera, ...resto]);
    });
    const sb = cuando(n, (i, j) => {
      const [a, b] = [s[i], s[j]];
      if (a === undefined || b === undefined || b.hilo === -1) return false;
      return a.hilo === -1 || (a.hilo === b.hilo && a.linea < b.linea);
    });
    const registros = new Map(elegidas.flatMap((traza) => [...traza.registros]));
    for (const lecturas of producto(fuentes)) {
      const rf = vacia(n);
      for (const [w, r] of lecturas) poner(rf, w, r);
      for (const enFila of producto(ordenes)) {
        const mo = vacia(n);
        for (const fila of enFila) {
          fila.forEach((a, i) => {
            for (const b of fila.slice(i + 1)) poner(mo, a, b);
          });
        }
        const nombres = programa.observar ?? [...registros.keys()];
        const partes = nombres.flatMap((nombre) => {
          const variable = programa.variables.findIndex((una) => una.nombre === nombre);
          const valor = variable === -1 ? registros.get(nombre) : s[enFila[variable]?.at(-1) ?? -1]?.escribe;
          return valor === undefined || valor === null ? [] : [`${nombre} = ${valor}`];
        });
        yield { s, sb, rf, mo, final: partes.length === 0 ? 'terminan' : partes.join(', ') };
      }
    }
  }
}

const ADQUIERE: readonly (Orden | null)[] = ['acquire', 'acq_rel', 'seq_cst'];
const LIBERA: readonly (Orden | null)[] = ['release', 'acq_rel', 'seq_cst'];

export interface ReferenciaDeCpp {
  /** Finales con el orden S de C++20, con «carrera de datos» si alguna ejecución permitida la tiene. */
  readonly cpp20: ReadonlySet<string>;
  /** Lo mismo con el axioma psc de RC11 en lugar del orden S. */
  readonly rc11: ReadonlySet<string>;
}

export function referenciaDeCpp(programa: Programa): ReferenciaDeCpp {
  const cpp20 = new Set<string>();
  const rc11 = new Set<string>();
  for (const { s, sb, rf, mo, final } of candidatas(programa)) {
    const n = s.length;
    const de = (i: number): Suceso | undefined => s[i];
    // Nada sale de la nada: el programa y «lee de», juntos, no dan la vuelta.
    if (daLaVuelta(union(sb, rf))) continue;
    // fr: quien lee un valor va antes que las escrituras que lo sustituyen.
    const rb = cuando(n, (r, w) => r !== w && s.some((_, x) => tiene(rf, x, r) && tiene(mo, x, w)));
    // Leer-modificar-escribir: nada entre la escritura leída y la propia.
    const esRmw = (i: number): boolean => de(i)?.lee !== null && de(i)?.escribe !== null;
    if (s.some((_, u) => esRmw(u) && s.some((__, w) => tiene(rb, u, w) && tiene(mo, w, u)))) continue;

    const esValla = (i: number): boolean => de(i)?.esValla ?? false;
    const libera = (i: number): boolean => LIBERA.includes(de(i)?.orden ?? null);
    const adquiere = (i: number): boolean => ADQUIERE.includes(de(i)?.orden ?? null);
    const atomico = (i: number): boolean => (de(i)?.orden ?? null) !== null && !esValla(i);
    const escribe = (i: number): boolean => (de(i)?.escribe ?? null) !== null;
    const lee = (i: number): boolean => (de(i)?.lee ?? null) !== null;

    // Secuencia de liberación: la cabeza y las operaciones de leer-modificar-escribir que la siguen.
    const rfRmw = entre(rf, () => true, esRmw);
    const secuencia = union(identidad(n), cierre(rfRmw));
    // sw = [rel]; ([F]; sb)?; [W atómica]; rs; rf; [R atómica]; (sb; [F])?; [acq]
    const salida = union(
      cuando(n, (i, j) => i === j && libera(i) && atomico(i) && escribe(i)),
      entre(
        sb,
        (i) => esValla(i) && libera(i),
        (j) => atomico(j) && escribe(j),
      ),
    );
    const llegada = union(
      cuando(n, (i, j) => i === j && adquiere(i) && atomico(i) && lee(i)),
      entre(
        sb,
        (i) => atomico(i) && lee(i),
        (j) => esValla(j) && adquiere(j),
      ),
    );
    const sw = seguida(seguida(seguida(salida, secuencia), rf), llegada);
    const hb = cierre(union(sb, sw));
    if (daLaVuelta(hb)) continue;
    // Coherencia: hb no contradice a lo que se ve en cada variable.
    const eco = cierre(union(rf, mo, rb));
    if (seguida(hb, eco).some((fila, i) => ((fila >> i) & 1) === 1)) continue;
    if (eco.some((fila, i) => ((fila >> i) & 1) === 1)) continue;

    const carrera = s.some((a, i) =>
      s.some(
        (b, j) =>
          a.hilo >= 0 &&
          b.hilo > a.hilo &&
          a.lugar !== null &&
          a.lugar === b.lugar &&
          (escribe(i) || escribe(j)) &&
          (a.orden === null || b.orden === null) &&
          !tiene(hb, i, j) &&
          !tiene(hb, j, i),
      ),
    );
    const visto = carrera ? 'carrera de datos' : final;
    if (existeS(s, sb, sw, hb, eco)) cpp20.add(visto);
    if (cumplePsc(s, sb, hb, eco, mo, rb)) rc11.add(visto);
  }
  return { cpp20, rc11 };
}

const esSeqCst = (suceso: Suceso | undefined): boolean => suceso?.orden === 'seq_cst';

/** [atomics.order] 4, al pie de la letra: prueba todas las filas posibles. */
function existeS(s: readonly Suceso[], sb: Matriz, sw: Matriz, hb: Matriz, eco: Matriz): boolean {
  const n = s.length;
  const esSc = (i: number): boolean => esSeqCst(s[i]);
  const enFila = s.flatMap((_, i) => (esSc(i) ? [i] : []));
  if (enFila.length < 2) return true;
  const fuerte = cierre(
    union(
      sb,
      entre(
        sw,
        (i) => esSc(i) && s[i]?.esValla === false,
        (j) => esSc(j) && s[j]?.esValla === false,
      ),
      seguida(seguida(sb, hb), sb),
    ),
  );
  const atomico = (i: number): boolean => s[i]?.orden !== null && s[i]?.esValla === false;
  const scoValla = (i: number): boolean => esSc(i) && s[i]?.esValla === true;
  const antes = cuando(n, (x, y) => {
    if (x === y || !esSc(x) || !esSc(y)) return false;
    if (tiene(fuerte, x, y)) return true;
    return s.some((_, a) =>
      s.some(
        (__, b) =>
          atomico(a) &&
          atomico(b) &&
          tiene(eco, a, b) &&
          (x === a || (scoValla(x) && tiene(hb, x, a))) &&
          (y === b || (scoValla(y) && tiene(hb, b, y))),
      ),
    );
  });
  return permutaciones(enFila).some((fila) =>
    fila.every((x, i) => fila.slice(0, i).every((previa) => !tiene(antes, x, previa))),
  );
}

/** El axioma SC de RC11 (Lahav y otros, 2017, §3.3): psc = psc_base ∪ psc_F no da la vuelta. */
function cumplePsc(
  s: readonly Suceso[],
  sb: Matriz,
  hb: Matriz,
  eco: Matriz,
  mo: Matriz,
  rb: Matriz,
): boolean {
  const n = s.length;
  const mismoLugar = (i: number, j: number): boolean => s[i]?.lugar !== null && s[i]?.lugar === s[j]?.lugar;
  const sbOtro = cuando(n, (i, j) => tiene(sb, i, j) && !mismoLugar(i, j));
  const hbMismo = cuando(n, (i, j) => tiene(hb, i, j) && mismoLugar(i, j));
  const scb = union(sb, seguida(seguida(sbOtro, hb), sbOtro), hbMismo, mo, rb);
  const uno = identidad(n);
  const acceso = cuando(n, (i, j) => i === j && esSeqCst(s[i]) && s[i]?.esValla === false);
  const valla = cuando(n, (i, j) => i === j && esSeqCst(s[i]) && s[i]?.esValla === true);
  const cualquiera = union(acceso, valla);
  const hbQuiza = union(uno, hb);
  const base = seguida(
    seguida(union(cualquiera, seguida(valla, hbQuiza)), scb),
    union(cualquiera, seguida(hbQuiza, valla)),
  );
  const deVallas = seguida(seguida(valla, union(hb, seguida(seguida(hb, eco), hb))), valla);
  return !daLaVuelta(union(base, deVallas));
}

export interface ReferenciaDeArm {
  /** Finales de las ejecuciones en las que el programa y «lee de» no dan la vuelta. */
  readonly sinVuelta: ReadonlySet<string>;
  /** Todos los que permite ARMv8, también los de lecturas que se adelantan a escrituras posteriores. */
  readonly todos: ReadonlySet<string>;
}

/** Un suceso de los de siempre, o la mitad que lee o la que escribe. */
interface Parte {
  readonly suceso: Suceso;
  readonly i: number;
  readonly hilo: number;
  readonly parte: 'valla' | 'lee' | 'escribe';
}

/** Los axiomas de Pulte y otros (2018), §7. Una operación de leer-modificar-escribir son dos sucesos. */
export function referenciaDeArm(programa: Programa): ReferenciaDeArm {
  const sinVuelta = new Set<string>();
  const todos = new Set<string>();
  for (const { s, sb, rf, mo, final } of candidatas(programa)) {
    const primeras = programa.hilos.map((_, hilo) => s.findIndex((suceso) => suceso.hilo === hilo));
    // Partes: cada suceso da su lectura, su escritura o las dos.
    const p = s.flatMap((suceso, i): readonly Parte[] => {
      const comun = { suceso, i, hilo: suceso.hilo };
      if (suceso.esValla) return [{ ...comun, parte: 'valla' }];
      return [
        ...(suceso.lee === null ? [] : [{ ...comun, parte: 'lee' } as const]),
        ...(suceso.escribe === null ? [] : [{ ...comun, parte: 'escribe' } as const]),
      ];
    });
    const n = p.length;
    const lee = (i: number): boolean => p[i]?.parte === 'lee';
    const escribe = (i: number): boolean => p[i]?.parte === 'escribe';
    const orden = (i: number): Orden | null => p[i]?.suceso.orden ?? null;
    const A = (i: number): boolean => lee(i) && ADQUIERE.includes(orden(i));
    const L = (i: number): boolean => escribe(i) && LIBERA.includes(orden(i));
    const entera = (i: number): boolean => p[i]?.parte === 'valla' && LIBERA.includes(orden(i));
    const deCarga = (i: number): boolean => p[i]?.parte === 'valla' && orden(i) === 'acquire';
    const o = (i: number): number => p[i]?.i ?? -1;
    const cualquiera = (): boolean => true;
    const rmw = cuando(n, (i, j) => o(i) === o(j) && lee(i) && escribe(j));
    const po = union(
      cuando(n, (i, j) => tiene(sb, o(i), o(j))),
      rmw,
    );
    const rfp = cuando(n, (i, j) => escribe(i) && lee(j) && tiene(rf, o(i), o(j)));
    const co = cuando(n, (i, j) => escribe(i) && escribe(j) && tiene(mo, o(i), o(j)));
    const fr = cuando(n, (r, w) => p.some((_, x) => tiene(rfp, x, r) && tiene(co, x, w)));
    const dentro = (i: number, j: number): boolean => p[i]?.hilo === p[j]?.hilo;
    const externa = (m: Matriz): Matriz => cuando(n, (i, j) => tiene(m, i, j) && !dentro(i, j));
    const interna = (m: Matriz): Matriz => cuando(n, (i, j) => tiene(m, i, j) && dentro(i, j));
    const mismoLugar = cuando(
      n,
      (i, j) => tiene(po, i, j) && p[i]?.suceso.lugar !== null && p[i]?.suceso.lugar === p[j]?.suceso.lugar,
    );
    if (daLaVuelta(union(mismoLugar, co, fr, rfp))) continue;
    if (seguida(externa(fr), externa(co)).some((fila, i) => (fila & (rmw[i] ?? 0)) !== 0)) continue;
    const depende = (cual: 'datos' | 'control') =>
      cuando(n, (i, j) => {
        const [a, b] = [p[i], p[j]];
        if (a === undefined || b === undefined || !lee(i) || a.hilo < 0 || a.hilo !== b.hilo) return false;
        return b.suceso[cual].includes(a.i - (primeras[a.hilo] ?? 0));
      });
    const datos = entre(depende('datos'), lee, escribe);
    const control = depende('control');
    const coi = interna(co);
    const rfi = interna(rfp);
    const obs = union(externa(rfp), externa(fr), externa(co));
    const dob = union(
      datos,
      entre(control, lee, escribe),
      seguida(union(control, datos), coi),
      seguida(datos, rfi),
    );
    const aob = union(
      rmw,
      entre(rfi, (i) => rmw.some((fila) => ((fila >> i) & 1) === 1), A),
    );
    const bob = union(
      seguida(entre(po, cualquiera, entera), po),
      entre(po, L, A),
      seguida(entre(po, lee, deCarga), po),
      entre(po, A, cualquiera),
      entre(po, cualquiera, L),
      seguida(entre(po, cualquiera, L), coi),
    );
    if (daLaVuelta(union(obs, dob, aob, bob))) continue;
    todos.add(final);
    if (!daLaVuelta(union(sb, rf))) sinVuelta.add(final);
  }
  return { sinVuelta, todos };
}

/** Una máquina con memoria y, si se pide, un búfer de escrituras por hilo. */
export function referenciaDeMaquina(programa: Programa, conBufer: boolean): ReadonlySet<string> {
  interface Estado {
    readonly pc: readonly number[];
    readonly registros: readonly (readonly (readonly [string, number])[])[];
    readonly memoria: readonly number[];
    readonly buferes: readonly (readonly (readonly [number, number])[])[];
  }
  const lugar = (nombre: string): number => programa.variables.findIndex((una) => una.nombre === nombre);
  const cambiar = <T>(lista: readonly T[], i: number, valor: T): readonly T[] =>
    lista.map((otro, j) => (i === j ? valor : otro));
  const finales = new Set<string>();
  const vistos = new Set<string>();
  const pendientes: Estado[] = [
    {
      pc: programa.hilos.map(() => 0),
      registros: programa.hilos.map(() => []),
      memoria: programa.variables.map(({ inicial = 0 }) => inicial),
      buferes: programa.hilos.map(() => []),
    },
  ];
  for (let estado = pendientes.pop(); estado !== undefined; estado = pendientes.pop()) {
    const clave = JSON.stringify(estado);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const { pc, registros, memoria, buferes } = estado;
    const quedaban = pendientes.length;
    programa.hilos.forEach((lineas, h) => {
      const bufer = buferes[h] ?? [];
      const suyos = new Map(registros[h] ?? []);
      const [vieja, ...resto] = bufer;
      if (vieja !== undefined) {
        pendientes.push({
          ...estado,
          memoria: cambiar(memoria, vieja[0], vieja[1]),
          buferes: cambiar(buferes, h, resto),
        });
      }
      const instruccion = lineas[pc[h] ?? 0];
      if (instruccion === undefined) return;
      const avanzar = (cambios: Partial<Estado>): void => {
        pendientes.push({ ...estado, ...cambios, pc: cambiar(pc, h, (pc[h] ?? 0) + 1) });
      };
      const apuntar = (registro: string | undefined, valor: number): Partial<Estado> =>
        registro === undefined ? {} : { registros: cambiar(registros, h, [...suyos.set(registro, valor)]) };
      const { si } = instruccion;
      if (si !== undefined && (suyos.get(si.registro) ?? 0) !== si.igual) {
        avanzar({});
        return;
      }
      switch (instruccion.tipo) {
        case 'guardar': {
          const destino = lugar(instruccion.variable);
          const valor = valorDe(instruccion.valor, suyos);
          const conLock =
            esAtomica(programa, instruccion.variable) && (instruccion.orden ?? 'seq_cst') === 'seq_cst';
          if (conBufer && !conLock) avanzar({ buferes: cambiar(buferes, h, [...bufer, [destino, valor]]) });
          else if (bufer.length === 0) avanzar({ memoria: cambiar(memoria, destino, valor) });
          break;
        }
        case 'cargar': {
          const destino = lugar(instruccion.variable);
          const propia = bufer.findLast(([donde]) => donde === destino)?.[1];
          avanzar(apuntar(instruccion.registro, propia ?? memoria[destino] ?? 0));
          break;
        }
        case 'sumar':
        case 'intercambiar': {
          if (bufer.length > 0) break;
          const destino = lugar(instruccion.variable);
          const leido = memoria[destino] ?? 0;
          const escrito = instruccion.tipo === 'sumar' ? leido + instruccion.operando : instruccion.valor;
          avanzar({ ...apuntar(instruccion.registro, leido), memoria: cambiar(memoria, destino, escrito) });
          break;
        }
        case 'valla':
          if (instruccion.orden !== 'seq_cst' || bufer.length === 0) avanzar({});
          break;
        case 'girar':
        case 'esperar':
        case 'bloquear':
        case 'desbloquear':
          throw new Error(NUNCA);
      }
    });
    const acabado = programa.hilos.every((lineas, h) => (pc[h] ?? 0) === lineas.length);
    if (!acabado || pendientes.length > quedaban) continue;
    const todos = new Map(registros.flat());
    const nombres = programa.observar ?? [...todos.keys()];
    const partes = nombres.flatMap((nombre) => {
      const valor = lugar(nombre) === -1 ? todos.get(nombre) : memoria[lugar(nombre)];
      return valor === undefined ? [] : [`${nombre} = ${valor}`];
    });
    finales.add(partes.length === 0 ? 'terminan' : partes.join(', '));
  }
  return finales;
}
