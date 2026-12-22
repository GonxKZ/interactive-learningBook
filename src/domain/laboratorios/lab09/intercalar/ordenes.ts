/**
 * Lo que cada regla exige que quede en fila. Una ejecución está permitida si lo que tiene que ir antes que
 * otra cosa no da la vuelta: si no hay ningún ciclo.
 *
 * - `cpp`: el axioma SC de RC11 (Lahav y otros, 2017, §2.2 y §3.2) para las operaciones `seq_cst`.
 * - `norma`: el orden total S al pie de la letra de [atomics.order] 4, desde C++20 hasta el borrador de
 *   C++26. Quiso copiar a RC11 y se pasó: también ordena lo que un hilo lee de una escritura que no es
 *   `seq_cst`, y así prohíbe finales que da cualquier x86 (defecto LWG 3941, sin resolver). En lo demás es
 *   como `cpp`, también en lo que prohíbe de más: la norma no impide que en LB los dos hilos lean 1.
 * - `x86`: el orden global de x86-TSO, en la forma axiomática equivalente a la máquina con búferes de
 *   Sewell y otros (2010). Cada línea se traduce como hacen GCC y Clang: `xchg` para guardar con `seq_cst`,
 *   una instrucción con `lock` para la valla `seq_cst` y para leer-modificar-escribir, y `mov` para lo demás.
 * - `armv8`: la relación *ordered-before* de Pulte y otros (2018, §7), con `ldar`, `stlr` y `dmb ish`.
 * - `sc`: nada que comprobar. En ese modo cada lectura ve la última escritura, así que la fila es la propia
 *   historia.
 */
import { escribe, lee, nivelDe, ocurreAntes, type Ejecucion, type Evento, type IdEvento } from './grafo.ts';
import { adquiere, libera, type Programa } from './programa.ts';

export type Regla = 'cpp' | 'norma' | 'sc' | 'x86' | 'armv8';

export const REGLAS: readonly Regla[] = ['cpp', 'norma', 'sc', 'x86', 'armv8'];

/** Las reglas del lenguaje sincronizan y tienen carreras. En una máquina, cualquier acceso vale algo. */
export const esDelLenguaje = (regla: Regla): boolean => regla === 'cpp' || regla === 'norma';

/** Por qué un suceso tiene que ir antes que otro. */
export type PorQue =
  /** Está antes en el mismo hilo, y la fila de C++ respeta ese orden. */
  | 'programa'
  /** Ocurre antes, pasando por una sincronización. */
  | 'ocurre-antes'
  /** Lo que escribe uno lo lee el otro. */
  | 'lee-de'
  /** Los dos escriben en la misma variable, y este queda antes. */
  | 'escribe-antes'
  /** Lee un valor que el otro sustituye. */
  | 'lee-antes'
  /** El otro no escribe: ya ha leído un valor posterior, que ha dejado un tercero. */
  | 'lee-algo-posterior'
  /** En x86, todo menos una escritura seguida de una lectura va en orden. */
  | 'en-orden'
  /** En x86, uno de los dos es una instrucción con `lock`, que vacía el búfer. */
  | 'lleva-lock'
  /** Entre los dos hay una valla que los separa. */
  | 'valla'
  /** En ARMv8, el primero es un `ldar`; el segundo, un `stlr`; o las dos cosas al revés. */
  | 'adquiere'
  | 'libera'
  | 'libera-y-adquiere'
  /** En ARMv8, lo que escribe el segundo sale de lo que ha leído el primero, o depende de ello un salto. */
  | 'dato'
  | 'salto'
  /** En ARMv8, el segundo hereda lo que esperaba una escritura de su hilo: la sobrescribe o la lee. */
  | 'sobrescribe'
  | 'lee-lo-suyo';

/** Un valor y la escritura que lo dejó. */
export interface Dejado {
  readonly escritura: IdEvento;
  readonly valor: number;
}

export interface Arista {
  readonly desde: IdEvento;
  readonly hasta: IdEvento;
  readonly porque: PorQue;
  /** Los dos accesos a la misma variable que obligan a ello, si no son los propios extremos. */
  readonly mediante?: readonly [IdEvento, IdEvento];
  /** Con `lee-algo-posterior`: lo que lee o escribe el primero, y lo que ya ha leído el segundo. */
  readonly valores?: readonly [Dejado, Dejado];
  /** La instrucción que obliga, cuando es una. */
  readonly instruccion?: string;
}

type Razon = Omit<Arista, 'desde' | 'hasta'>;

/** Por qué `a` queda antes que `b` en su variable. */
function choque(a: Evento, b: Evento): Razon {
  if (b.fuente === a.id) return { porque: 'lee-de' };
  if (escribe(b)) return { porque: escribe(a) ? 'escribe-antes' : 'lee-antes' };
  const suyo = escribe(a)
    ? { escritura: a.id, valor: a.escrito ?? 0 }
    : { escritura: a.fuente ?? '', valor: a.leido ?? 0 };
  return {
    porque: 'lee-algo-posterior',
    valores: [suyo, { escritura: b.fuente ?? '', valor: b.leido ?? 0 }],
  };
}

const enLosHilos = (ejecucion: Ejecucion): readonly Evento[] =>
  ejecucion.hilos.flatMap(({ eventos }) => eventos);

const esSeqCst = ({ orden }: Evento): boolean => orden === 'seq_cst';

/** Parejas de accesos a una misma variable en las que el primero queda antes en su orden de coherencia. */
function parejas(ejecucion: Ejecucion, accesos: readonly Evento[]): readonly (readonly [Evento, Evento])[] {
  const conNivel = accesos.map((evento) => ({ evento, nivel: nivelDe(ejecucion, evento) }));
  return conNivel.flatMap(({ evento: a, nivel }) =>
    conNivel.flatMap(({ evento: b, nivel: otro }): (readonly [Evento, Evento])[] =>
      a.variable === b.variable && nivel < otro ? [[a, b]] : [],
    ),
  );
}

/** Por qué `a` tiene que ir antes que `b` en la fila, si es que tiene que ir. */
type Restriccion = (a: Evento, b: Evento) => Razon | null;

/**
 * Pone en fila las operaciones `seq_cst`. Cada pareja de sucesos que `restriccion` ordena obliga a sus
 * extremos y a las vallas `seq_cst` que los rodean: las que ocurren antes que el primero y las que ocurren
 * después del segundo. `entreVallas` ordena además lo que solo importa cuando hay una valla a cada lado.
 */
function enFila(
  ejecucion: Ejecucion,
  restriccion: Restriccion,
  entreVallas: Restriccion = () => null,
): readonly Arista[] {
  const eventos = enLosHilos(ejecucion);
  const vallas = eventos.filter((evento) => evento.clase === 'valla' && esSeqCst(evento));
  const aristas: Arista[] = [];
  const unir = (desde: Evento, hasta: Evento, razon: Razon, a: Evento, b: Evento): void => {
    const directa = desde === a && hasta === b;
    // La valla puede ser de otro hilo, que ocurre antes que este: entonces no están escritas en el mismo.
    const ajena = razon.porque === 'programa' && desde.hilo !== hasta.hilo;
    aristas.push({
      desde: desde.id,
      hasta: hasta.id,
      ...razon,
      ...(ajena ? { porque: 'ocurre-antes' } : {}),
      ...(directa ? {} : { mediante: [a.id, b.id] }),
    });
  };
  for (const a of eventos) {
    const antes = vallas.filter((valla) => ocurreAntes(valla, a));
    const salidas = esSeqCst(a) ? [a, ...antes] : antes;
    if (salidas.length === 0) continue;
    for (const b of eventos) {
      if (a === b) continue;
      const despues = vallas.filter((valla) => ocurreAntes(b, valla));
      const razon = restriccion(a, b);
      const soloVallas = razon === null ? entreVallas(a, b) : null;
      if (razon !== null) {
        for (const x of salidas) {
          for (const y of esSeqCst(b) ? [b, ...despues] : despues) unir(x, y, razon, a, b);
        }
      }
      if (soloVallas !== null) for (const x of antes) for (const y of despues) unir(x, y, soloVallas, a, b);
    }
  }
  return aristas;
}

const mismaVariable = (a: Evento, b: Evento): boolean => a.variable !== null && a.variable === b.variable;

/** Hay un suceso detrás de `a` que ocurre antes que otro que está delante de `b`, y ninguno toca su variable. */
function porOtraVariable(ejecucion: Ejecucion, a: Evento, b: Evento): boolean {
  const detras = ejecucion.hilos[a.hilo - 1]?.eventos.find((c) => c.linea > a.linea && !mismaVariable(a, c));
  if (detras === undefined) return false;
  return (ejecucion.hilos[b.hilo - 1]?.eventos ?? []).some(
    (d) => d.linea < b.linea && !mismaVariable(b, d) && ocurreAntes(detras, d),
  );
}

/** El axioma SC de RC11: scb entre accesos, y toda la coherencia extendida entre dos vallas. */
function aristasDeRc11(ejecucion: Ejecucion): readonly Arista[] {
  const antesEnSuVariable = (a: Evento, b: Evento): boolean =>
    mismaVariable(a, b) && nivelDe(ejecucion, a) < nivelDe(ejecucion, b);
  return enFila(
    ejecucion,
    (a, b) => {
      if (a.hilo === b.hilo) return a.linea < b.linea ? { porque: 'programa' } : null;
      if (antesEnSuVariable(a, b) && (escribe(b) || ocurreAntes(a, b))) return choque(a, b);
      const antes = mismaVariable(a, b) ? ocurreAntes(a, b) : porOtraVariable(ejecucion, a, b);
      return antes ? { porque: 'ocurre-antes' } : null;
    },
    (a, b) => (antesEnSuVariable(a, b) ? choque(a, b) : null),
  );
}

/**
 * El orden S tal como lo escribe la norma. Pide además que las `seq_cst` que se sincronizan entre sí vayan
 * en ese orden, pero eso ya lo dice la coherencia: quien lee de una liberación va detrás de ella.
 */
function aristasDeLaNorma(ejecucion: Ejecucion): readonly Arista[] {
  return enFila(ejecucion, (a, b) => {
    if (a.hilo === b.hilo && a.linea < b.linea && esSeqCst(a) && esSeqCst(b)) {
      return { porque: 'programa' };
    }
    const enOrden = mismaVariable(a, b) && nivelDe(ejecucion, a) < nivelDe(ejecucion, b);
    if (enOrden && a.orden !== null && b.orden !== null) return choque(a, b);
    if (a.hilo === b.hilo || !esSeqCst(a) || !esSeqCst(b)) return null;
    // «Ocurre antes fuertemente»: algo detrás de `a` ocurre antes que algo delante de `b`.
    const previo = ejecucion.hilos[b.hilo - 1]?.eventos.findLast(({ linea }) => linea < b.linea);
    return (previo?.reloj[a.hilo - 1] ?? 0) > a.linea ? { porque: 'ocurre-antes' } : null;
  });
}

/** Parejas de accesos de un mismo hilo, en el orden del programa, con las vallas que hay entre los dos. */
function* enElPrograma(ejecucion: Ejecucion): Generator<readonly [Evento, Evento, readonly Evento[]]> {
  for (const { eventos } of ejecucion.hilos) {
    for (const [i, a] of eventos.entries()) {
      if (a.clase === 'valla') continue;
      for (const [j, b] of eventos.entries()) {
        if (j <= i || b.clase === 'valla') continue;
        yield [a, b, eventos.slice(i + 1, j).filter(({ clase }) => clase === 'valla')];
      }
    }
  }
}

/** Con x86, solo una escritura seguida de una lectura puede cambiar de orden, y no si hay un `lock` de por medio. */
function razonDeX86(a: Evento, b: Evento, vallas: readonly Evento[]): Razon | null {
  if (!escribe(a) || !lee(b)) return { porque: 'en-orden' };
  if (a.clase === 'rmw' || b.clase === 'rmw' || esSeqCst(a)) return { porque: 'lleva-lock' };
  return vallas.some(esSeqCst) ? { porque: 'valla', instruccion: 'lock or' } : null;
}

function aristasDeX86(ejecucion: Ejecucion): readonly Arista[] {
  const aristas: Arista[] = [];
  for (const [a, b, vallas] of enElPrograma(ejecucion)) {
    const razon = razonDeX86(a, b, vallas);
    if (razon !== null) aristas.push({ desde: a.id, hasta: b.id, ...razon });
  }
  const accesos = enLosHilos(ejecucion).filter(({ variable }) => variable !== null);
  for (const [a, b] of parejas(ejecucion, accesos)) {
    // Un hilo lee su propia escritura del búfer antes de que llegue a la memoria: eso no ordena nada.
    const deOtroHilo = b.fuente === a.id && a.hilo !== b.hilo;
    if (deOtroHilo || escribe(b)) aristas.push({ desde: a.id, hasta: b.id, ...choque(a, b) });
  }
  return aristas;
}

interface Dependencias {
  /** Líneas de las lecturas cuyo valor usa lo que escribe la línea. */
  readonly datos: ReadonlySet<number>;
  /** Líneas de las lecturas de las que ha dependido un salto anterior. */
  readonly control: ReadonlySet<number>;
}

/** De qué lecturas de su hilo depende cada línea ya ejecutada. */
function dependenciasDe(
  programa: Programa,
  ejecucion: Ejecucion,
  hilo: number,
): ReadonlyMap<number, Dependencias> {
  const ultimaLectura = new Map<string, number>();
  const control = new Set<number>();
  const dependencias = new Map<number, Dependencias>();
  const { eventos = [], siguiente = 0 } = ejecucion.hilos[hilo - 1] ?? {};
  (programa.hilos[hilo - 1] ?? []).slice(0, siguiente).forEach((instruccion, posicion) => {
    const linea = posicion + 1;
    const lecturaDe = (registro: string): readonly number[] => {
      const suya = ultimaLectura.get(registro);
      return suya === undefined ? [] : [suya];
    };
    if (instruccion.si !== undefined) for (const una of lecturaDe(instruccion.si.registro)) control.add(una);
    if (!eventos.some((evento) => evento.linea === linea)) return;
    const operando = instruccion.tipo === 'guardar' || instruccion.tipo === 'esperar' ? instruccion.valor : 0;
    const datos = new Set(typeof operando === 'number' ? [] : lecturaDe(operando.registro));
    dependencias.set(linea, { datos, control: new Set(control) });
    switch (instruccion.tipo) {
      case 'cargar':
      case 'sumar':
      case 'intercambiar':
        if (instruccion.registro !== undefined) ultimaLectura.set(instruccion.registro, linea);
        break;
      case 'esperar':
        // El bucle sale por un salto que compara lo leído con lo que se espera.
        for (const una of datos) control.add(una);
        control.add(linea);
        break;
      case 'girar':
        control.add(linea);
        break;
      // Un `lock()` es de adquisición, y eso ya ordena todo lo que viene detrás.
      case 'bloquear':
      case 'guardar':
      case 'desbloquear':
      case 'valla':
        break;
    }
  });
  return dependencias;
}

/**
 * En ARMv8, leer-modificar-escribir son dos sucesos, la lectura y la escritura: `ldaxr` y `stlxr`. La
 * escritura lleva detrás esta marca.
 */
const PARTE_ESCRITA = '#escribe';

const lecturaDe = (evento: Evento): IdEvento => evento.id;
const escrituraDe = (evento: Evento): IdEvento =>
  evento.clase === 'rmw' ? `${evento.id}${PARTE_ESCRITA}` : evento.id;

/** La lectura o la escritura de un acceso, con la instrucción que la ordena si la ordena alguna. */
interface Parte {
  readonly id: IdEvento;
  readonly linea: number;
  readonly esLectura: boolean;
  /** `ldar` o `ldaxr` en una lectura que adquiere; `stlr` o `stlxr` en una escritura que libera. */
  readonly instruccion: string | null;
}

function partesDe(evento: Evento): readonly Parte[] {
  const { linea, orden } = evento;
  const deDosMitades = evento.clase === 'rmw';
  const carga = deDosMitades ? 'ldaxr' : 'ldar';
  const guardado = deDosMitades ? 'stlxr' : 'stlr';
  return [
    ...(lee(evento)
      ? [{ id: lecturaDe(evento), linea, esLectura: true, instruccion: adquiere(orden) ? carga : null }]
      : []),
    ...(escribe(evento)
      ? [{ id: escrituraDe(evento), linea, esLectura: false, instruccion: libera(orden) ? guardado : null }]
      : []),
  ];
}

/** Lo que obliga a un ARMv8 a hacer en orden dos accesos de un hilo; `null` si puede cambiarlos. */
function razonDeArm(
  una: Parte,
  otra: Parte,
  vallas: readonly Evento[],
  suyas: Dependencias | undefined,
): Razon | null {
  if (una.esLectura && una.instruccion !== null) return { porque: 'adquiere', instruccion: una.instruccion };
  if (!otra.esLectura && otra.instruccion !== null)
    return { porque: 'libera', instruccion: otra.instruccion };
  if (una.instruccion !== null && otra.instruccion !== null) return { porque: 'libera-y-adquiere' };
  if (vallas.some(({ orden }) => libera(orden))) return { porque: 'valla', instruccion: 'dmb ish' };
  if (!una.esLectura) return null;
  if (vallas.some(({ orden }) => adquiere(orden))) return { porque: 'valla', instruccion: 'dmb ishld' };
  if (otra.esLectura) return null;
  if (suyas?.datos.has(una.linea) ?? false) return { porque: 'dato' };
  return (suyas?.control.has(una.linea) ?? false) ? { porque: 'salto' } : null;
}

function aristasDeArm(programa: Programa, ejecucion: Ejecucion): readonly Arista[] {
  const aristas: Arista[] = [];
  const unir = (desde: IdEvento, hasta: IdEvento, razon: Razon): void => {
    aristas.push({ desde, hasta, ...razon });
  };
  const dependencias = ejecucion.hilos.map((_, posicion) =>
    dependenciasDe(programa, ejecucion, posicion + 1),
  );
  for (const evento of enLosHilos(ejecucion)) {
    if (evento.clase === 'rmw') unir(lecturaDe(evento), escrituraDe(evento), { porque: 'programa' });
  }
  for (const [a, b, vallas] of enElPrograma(ejecucion)) {
    const suyas = dependencias[b.hilo - 1]?.get(b.linea);
    for (const una of partesDe(a)) {
      for (const otra of partesDe(b)) {
        const razon = razonDeArm(una, otra, vallas, suyas);
        if (razon !== null) unir(una.id, otra.id, razon);
      }
    }
    // Quien lee o sobrescribe una escritura del propio hilo hereda lo que esa escritura tenía delante.
    const suya = dependencias[a.hilo - 1]?.get(a.linea);
    if (a.variable !== b.variable || !escribe(a)) continue;
    const mediante = [a.id, b.id] as const;
    const delante = ejecucion.hilos[a.hilo - 1]?.eventos.filter(({ linea }) => linea < a.linea) ?? [];
    for (const previo of delante) {
      const porDato = lee(previo) && (suya?.datos.has(previo.linea) ?? false);
      const porSalto = lee(previo) && (suya?.control.has(previo.linea) ?? false);
      if (escribe(b)) {
        const razon = { porque: 'sobrescribe', mediante } as const;
        if (porDato || porSalto) unir(lecturaDe(previo), escrituraDe(b), razon);
        if (libera(a.orden)) for (const una of partesDe(previo)) unir(una.id, escrituraDe(b), razon);
      }
      if (porDato && b.fuente === a.id) {
        unir(lecturaDe(previo), lecturaDe(b), { porque: 'lee-lo-suyo', mediante });
      }
    }
    if (a.clase === 'rmw' && b.fuente === a.id && adquiere(b.orden)) {
      unir(escrituraDe(a), lecturaDe(b), { porque: 'lee-de' });
    }
  }
  const accesos = enLosHilos(ejecucion).filter(({ variable }) => variable !== null);
  for (const [a, b] of parejas(ejecucion, accesos)) {
    if (a.hilo === b.hilo) continue;
    if (b.fuente === a.id) unir(escrituraDe(a), lecturaDe(b), { porque: 'lee-de' });
    if (escribe(a) && escribe(b)) unir(escrituraDe(a), escrituraDe(b), { porque: 'escribe-antes' });
    if (lee(a) && escribe(b)) unir(lecturaDe(a), escrituraDe(b), { porque: 'lee-antes' });
  }
  return aristas;
}

export function aristasDe(regla: Regla, programa: Programa, ejecucion: Ejecucion): readonly Arista[] {
  switch (regla) {
    case 'cpp':
      return aristasDeRc11(ejecucion);
    case 'norma':
      return aristasDeLaNorma(ejecucion);
    case 'sc':
      return [];
    case 'x86':
      return aristasDeX86(ejecucion);
    case 'armv8':
      return aristasDeArm(programa, ejecucion);
  }
}

function salidasDe(aristas: readonly Arista[]): ReadonlyMap<IdEvento, readonly Arista[]> {
  const salidas = new Map<IdEvento, Arista[]>();
  for (const arista of aristas) {
    const suyas = salidas.get(arista.desde);
    if (suyas === undefined) salidas.set(arista.desde, [arista]);
    else suyas.push(arista);
  }
  return salidas;
}

export function hayCiclo(aristas: readonly Arista[]): boolean {
  const salidas = salidasDe(aristas);
  const abiertos = new Set<IdEvento>();
  const cerrados = new Set<IdEvento>();
  const visitar = (nodo: IdEvento): boolean => {
    if (cerrados.has(nodo)) return false;
    if (abiertos.has(nodo)) return true;
    abiertos.add(nodo);
    const vuelve = (salidas.get(nodo) ?? []).some(({ hasta }) => visitar(hasta));
    abiertos.delete(nodo);
    cerrados.add(nodo);
    return vuelve;
  };
  return [...salidas.keys()].some(visitar);
}

const sinParte = (id: IdEvento): IdEvento => id.replace(PARTE_ESCRITA, '');

/** El ciclo más corto, arista a arista, o `null` si no hay ninguno. Es la prueba de que algo está prohibido. */
export function cicloMasCorto(aristas: readonly Arista[]): readonly Arista[] | null {
  const salidas = salidasDe(aristas);
  let mejor: readonly Arista[] | null = null;
  for (const inicio of salidas.keys()) {
    const llegadas = new Map<IdEvento, Arista>();
    const pendientes = [inicio];
    for (const nodo of pendientes) {
      for (const arista of salidas.get(nodo) ?? []) {
        if (llegadas.has(arista.hasta)) continue;
        llegadas.set(arista.hasta, arista);
        pendientes.push(arista.hasta);
      }
    }
    const camino: Arista[] = [];
    let ultima = llegadas.get(inicio);
    while (ultima !== undefined) {
      camino.unshift(ultima);
      ultima = ultima.desde === inicio ? undefined : llegadas.get(ultima.desde);
    }
    if (camino.length > 0 && (mejor === null || camino.length < mejor.length)) mejor = camino;
  }
  return (
    mejor
      ?.map((arista) => ({ ...arista, desde: sinParte(arista.desde), hasta: sinParte(arista.hasta) }))
      .filter(({ desde, hasta }) => desde !== hasta) ?? null
  );
}

/** Una fila que la regla admite para las `seq_cst` que ya han ocurrido, de la primera a la última. */
export function filaSeqCst(regla: Regla, programa: Programa, ejecucion: Ejecucion): readonly IdEvento[] {
  const aristas = aristasDe(regla, programa, ejecucion);
  const fila: IdEvento[] = [];
  let quedan = enLosHilos(ejecucion).filter(esSeqCst);
  while (quedan.length > 0) {
    const primera = quedan.find(
      ({ id }) => !aristas.some(({ desde, hasta }) => hasta === id && !fila.includes(desde)),
    );
    if (primera === undefined) return [];
    fila.push(primera.id);
    quedan = quedan.filter((evento) => evento !== primera);
  }
  return fila;
}
