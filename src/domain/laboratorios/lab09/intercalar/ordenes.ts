/**
 * Lo que cada regla exige que quede en fila. Una ejecución está permitida si lo que tiene que ir antes que
 * otra cosa no da la vuelta: si no hay ningún ciclo.
 *
 * - `cpp`: el orden total S de las operaciones `seq_cst` ([atomics.order] 4 de C++20 y C++23).
 * - `x86`: el orden global de x86-TSO, en la forma axiomática equivalente a la máquina con búferes de
 *   Sewell y otros (2010). Cada línea se traduce como hacen GCC y Clang: `xchg` para guardar con `seq_cst`,
 *   una instrucción con `lock` para la valla `seq_cst` y para leer-modificar-escribir, y `mov` para lo demás.
 * - `armv8`: la relación *ordered-before* de Pulte y otros (2018, §7), con `ldar`, `stlr` y `dmb ish`.
 * - `sc`: nada que comprobar. En ese modo cada lectura ve la última escritura, así que la fila es la propia
 *   historia.
 */
import { escribe, lee, nivelDe, ocurreAntes, type Ejecucion, type Evento, type IdEvento } from './grafo.ts';
import { adquiere, libera, type Programa } from './programa.ts';

export type Regla = 'cpp' | 'sc' | 'x86' | 'armv8';

export const REGLAS: readonly Regla[] = ['cpp', 'sc', 'x86', 'armv8'];

/** Por qué un suceso tiene que ir antes que otro. */
export type PorQue =
  /** Está antes en el mismo hilo, y la regla respeta ese orden. */
  | 'programa'
  /** Ocurre antes, pasando por una sincronización. */
  | 'ocurre-antes'
  /** Lo que escribe uno lo lee el otro. */
  | 'lee-de'
  /** Los dos escriben en la misma variable, y este queda antes. */
  | 'escribe-antes'
  /** Lee un valor que el otro sustituye. */
  | 'lee-antes';

export interface Arista {
  readonly desde: IdEvento;
  readonly hasta: IdEvento;
  readonly porque: PorQue;
  /** Los dos accesos a la misma variable que obligan a ello, si no son los propios extremos. */
  readonly mediante?: readonly [IdEvento, IdEvento];
}

/** Por qué `a` queda antes que `b` en su variable. */
function choque(a: Evento, b: Evento): PorQue {
  if (b.fuente === a.id) return 'lee-de';
  return escribe(a) ? 'escribe-antes' : 'lee-antes';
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

/**
 * Restricciones del orden S. La norma pide además que las `seq_cst` sincronizadas entre sí vayan en ese
 * orden, pero eso ya lo dice la coherencia: quien lee de una liberación va detrás de ella en su variable.
 */
function aristasDeS(ejecucion: Ejecucion): readonly Arista[] {
  const eventos = enLosHilos(ejecucion);
  const enFila = eventos.filter(esSeqCst);
  if (enFila.length < 2) return [];
  const aristas: Arista[] = [];
  for (const a of enFila) {
    for (const b of enFila) {
      if (a.hilo === b.hilo) {
        if (a.linea < b.linea) aristas.push({ desde: a.id, hasta: b.id, porque: 'programa' });
        continue;
      }
      // «Ocurre antes fuertemente»: algo detrás de `a` ocurre antes que algo delante de `b`.
      const previo = ejecucion.hilos[b.hilo - 1]?.eventos.findLast(({ linea }) => linea < b.linea);
      if ((previo?.reloj[a.hilo - 1] ?? 0) > a.linea) {
        aristas.push({ desde: a.id, hasta: b.id, porque: 'ocurre-antes' });
      }
    }
  }
  const vallas = enFila.filter(({ clase }) => clase === 'valla');
  const atomicos = eventos.filter(({ variable, orden }) => variable !== null && orden !== null);
  for (const [a, b] of parejas(ejecucion, atomicos)) {
    const salidas = [...(esSeqCst(a) ? [a] : []), ...vallas.filter((valla) => ocurreAntes(valla, a))];
    const llegadas = [...(esSeqCst(b) ? [b] : []), ...vallas.filter((valla) => ocurreAntes(b, valla))];
    for (const desde of salidas) {
      for (const hasta of llegadas) {
        aristas.push({ desde: desde.id, hasta: hasta.id, porque: choque(a, b), mediante: [a.id, b.id] });
      }
    }
  }
  return aristas;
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
function aristasDeX86(ejecucion: Ejecucion): readonly Arista[] {
  const conLock = (evento: Evento): boolean =>
    evento.clase === 'rmw' || (evento.clase === 'escritura' && esSeqCst(evento));
  const aristas: Arista[] = [];
  for (const [a, b, vallas] of enElPrograma(ejecucion)) {
    const seAdelanta = a.clase === 'escritura' && b.clase === 'lectura';
    if (!seAdelanta || conLock(a) || vallas.some(esSeqCst)) {
      aristas.push({ desde: a.id, hasta: b.id, porque: 'programa' });
    }
  }
  const accesos = enLosHilos(ejecucion).filter(({ variable }) => variable !== null);
  for (const [a, b] of parejas(ejecucion, accesos)) {
    // Un hilo lee su propia escritura del búfer antes de que llegue a la memoria: eso no ordena nada.
    const deOtroHilo = b.fuente === a.id && a.hilo !== b.hilo;
    if (deOtroHilo || escribe(b)) aristas.push({ desde: a.id, hasta: b.id, porque: choque(a, b) });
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
      case 'bloquear':
        control.add(linea);
        break;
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

function aristasDeArm(programa: Programa, ejecucion: Ejecucion): readonly Arista[] {
  const aristas: Arista[] = [];
  const unir = (desde: IdEvento, hasta: IdEvento, porque: PorQue): void => {
    aristas.push({ desde, hasta, porque });
  };
  const partes = (
    evento: Evento,
  ): readonly { id: IdEvento; esLectura: boolean; a: boolean; l: boolean }[] => [
    ...(lee(evento) ? [{ id: lecturaDe(evento), esLectura: true, a: adquiere(evento.orden), l: false }] : []),
    ...(escribe(evento)
      ? [{ id: escrituraDe(evento), esLectura: false, a: false, l: libera(evento.orden) }]
      : []),
  ];
  const dependencias = ejecucion.hilos.map((_, posicion) =>
    dependenciasDe(programa, ejecucion, posicion + 1),
  );
  for (const evento of enLosHilos(ejecucion)) {
    if (evento.clase === 'rmw') unir(lecturaDe(evento), escrituraDe(evento), 'programa');
  }
  for (const [a, b, vallas] of enElPrograma(ejecucion)) {
    const suyas = dependencias[b.hilo - 1]?.get(b.linea);
    const entera = vallas.some(({ orden }) => libera(orden));
    const deCarga = vallas.some(({ orden }) => adquiere(orden));
    const mismaVariable = a.variable === b.variable;
    for (const una of partes(a)) {
      for (const otra of partes(b)) {
        const porValla = entera || (deCarga && una.esLectura);
        const porOrden = una.a || otra.l || (una.l && otra.a);
        const porDato = una.esLectura && !otra.esLectura && (suyas?.datos.has(a.linea) ?? false);
        const porSalto = una.esLectura && !otra.esLectura && (suyas?.control.has(a.linea) ?? false);
        if (porValla || porOrden || porDato || porSalto) unir(una.id, otra.id, 'programa');
      }
    }
    // Quien lee o sobrescribe una escritura del propio hilo hereda lo que esa escritura tenía delante.
    const suya = dependencias[a.hilo - 1]?.get(a.linea);
    if (!mismaVariable || !escribe(a)) continue;
    const delante = ejecucion.hilos[a.hilo - 1]?.eventos.filter(({ linea }) => linea < a.linea) ?? [];
    for (const previo of delante) {
      const porDato = lee(previo) && (suya?.datos.has(previo.linea) ?? false);
      const porSalto = lee(previo) && (suya?.control.has(previo.linea) ?? false);
      if (escribe(b)) {
        if (porDato || porSalto) unir(lecturaDe(previo), escrituraDe(b), 'programa');
        if (libera(a.orden) && previo.clase !== 'valla') {
          for (const una of partes(previo)) unir(una.id, escrituraDe(b), 'programa');
        }
      }
      if (porDato && b.fuente === a.id) unir(lecturaDe(previo), lecturaDe(b), 'programa');
    }
    if (a.clase === 'rmw' && b.fuente === a.id && adquiere(b.orden)) {
      unir(escrituraDe(a), lecturaDe(b), 'programa');
    }
  }
  const accesos = enLosHilos(ejecucion).filter(({ variable }) => variable !== null);
  for (const [a, b] of parejas(ejecucion, accesos)) {
    if (a.hilo === b.hilo) continue;
    if (b.fuente === a.id) unir(escrituraDe(a), lecturaDe(b), 'lee-de');
    if (escribe(a) && escribe(b)) unir(escrituraDe(a), escrituraDe(b), 'escribe-antes');
    if (lee(a) && escribe(b)) unir(lecturaDe(a), escrituraDe(b), 'lee-antes');
  }
  return aristas;
}

export function aristasDe(regla: Regla, programa: Programa, ejecucion: Ejecucion): readonly Arista[] {
  switch (regla) {
    case 'cpp':
      return aristasDeS(ejecucion);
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

/** Una fila S posible para las operaciones `seq_cst` que ya han ocurrido, de la primera a la última. */
export function filaSeqCst(ejecucion: Ejecucion): readonly IdEvento[] {
  const aristas = aristasDeS(ejecucion);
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
