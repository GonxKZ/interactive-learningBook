/**
 * Lo que `rustc` dice del programa antes de ejecutarlo.
 *
 * El programa va recto, sin ramas ni bucles, así que bastan tres cosas: qué variables siguen teniendo su
 * valor, en qué tramos está vivo cada puntero prestado y qué préstamos están en vigor en cada línea. Un
 * préstamo dura mientras viva algún puntero que salga de él, y no hasta el final de su bloque (RFC 2094).
 */
import { ambitoTras, AMBITO_VACIO, declaraEn, declarada } from './ambito.ts';
import type { Ambito } from './ambito.ts';
import type { ErrorDeCompilacion, Instruccion, Lugar } from './tipos.ts';

/** Una variable concreta: el mismo nombre en dos bloques distintos son dos variables. */
interface Local {
  readonly nombre: string;
  readonly numero: number;
}

/**
 * Hasta dónde llega una lectura: la variable entera, `''`; lo que hay en su caja, `'*'`; o un campo de eso,
 * `'*.izq'`. Solo `Box` deja pasar al compilador: a través de un `Rc` se lee siempre la variable.
 */
interface Lectura {
  readonly local: Local;
  readonly hasta: string;
}

interface Linea {
  readonly instruccion: Instruccion;
  /** Lo que se lee, incluidas las variables que se mueven. */
  readonly lee: readonly Lectura[];
  readonly mueve: Local | null;
  /** Recibe un valor nuevo, y pierde el que tuviera. */
  readonly escribe: Local | null;
  /** Presta de `de` a `a`, que son dos variables distintas. */
  readonly presta: { readonly de: Local; readonly a: Local } | null;
  /** Las que desaparecen al cerrarse el bloque, en el orden en que se destruyen. */
  readonly acaban: readonly Local[];
}

/** Resuelve cada nombre a su variable y resume lo que hace cada línea con ellas. */
function leerLineas(programa: readonly Instruccion[]): readonly Linea[] {
  let ambito: Ambito = AMBITO_VACIO;
  let locales: readonly (readonly Local[])[] = [[]];
  let cuantos = 0;
  const buscar = (nombre: string): Local =>
    locales.flat().find((una) => una.nombre === nombre) ?? { nombre, numero: -1 };
  const leer = (nombre: string, dentro: string | null): Lectura => ({
    local: buscar(nombre),
    hasta: dentro !== null && declarada(ambito, nombre)?.vinculo === 'unico' ? dentro : '',
  });
  const leerLugar = ({ variable, campo }: Lugar): Lectura =>
    leer(variable, campo === undefined ? '*' : `*.${campo}`);

  return programa.map((instruccion) => {
    const nueva = declaraEn(ambito, instruccion);
    const acaban = instruccion.tipo === 'cerrar' ? (locales.at(-1) ?? []).toReversed() : [];
    const antes = ambito;
    ambito = ambitoTras(ambito, instruccion);
    if (instruccion.tipo === 'abrir') locales = [...locales, []];
    if (instruccion.tipo === 'cerrar') locales = locales.slice(0, -1);
    if (nueva !== null) {
      const suya = { nombre: nueva.nombre, numero: cuantos };
      cuantos += 1;
      locales = [...locales.slice(0, -1), [...(locales.at(-1) ?? []), suya]];
    }
    const nada: Linea = { instruccion, lee: [], mueve: null, escribe: null, presta: null, acaban };
    switch (instruccion.tipo) {
      case 'crear':
        return { ...nada, escribe: buscar(instruccion.variable) };
      case 'usar':
        return { ...nada, lee: [leerLugar(instruccion.lugar)] };
      case 'soltar': {
        const { lugar } = instruccion;
        return lugar.campo === undefined
          ? { ...nada, lee: [leer(lugar.variable, null)], mueve: buscar(lugar.variable) }
          : { ...nada, lee: [leerLugar(lugar)] };
      }
      case 'asignar': {
        const { hacia, paso } = instruccion;
        const de = buscar(instruccion.de);
        const a = buscar(hacia.variable);
        const enCampo = hacia.campo !== undefined;
        return {
          ...nada,
          lee: [
            ...(enCampo ? [leerLugar(hacia)] : []),
            leer(instruccion.de, paso === 'prestar' ? '*' : null),
          ],
          mueve: paso === 'mover' ? de : null,
          escribe: enCampo ? null : a,
          // Copiar un `&T` no presta nada nuevo: los dos salen del mismo préstamo.
          presta:
            paso === 'prestar' && declarada(antes, instruccion.de)?.vinculo !== 'prestado' ? { de, a } : null,
        };
      }
      case 'abrir':
      case 'cerrar':
      case 'liberar':
      case 'recolectar':
        return nada;
    }
  });
}

const esLa =
  (una: Local) =>
  (otra: Local | null): boolean =>
    otra?.numero === una.numero;

/** Los huecos entre líneas en los que el valor de una variable todavía se va a leer. */
function dondeVive(lineas: readonly Linea[], local: Local): ReadonlySet<number> {
  const vivos = new Set<number>();
  const es = esLa(local);
  let vive = false;
  for (let numero = lineas.length - 1; numero >= 0; numero -= 1) {
    if (vive) vivos.add(numero);
    const linea = lineas[numero];
    if (linea === undefined) continue;
    if (es(linea.escribe)) vive = false;
    if (linea.lee.some(({ local: leida }) => es(leida))) vive = true;
  }
  return vivos;
}

interface Prestamo {
  readonly de: Local;
  readonly linea: number;
  /** Última línea a la que llega vigente. */
  readonly hasta: number;
}

/** Los préstamos, con lo que dura cada uno. */
function prestamosDe(lineas: readonly Linea[]): readonly Prestamo[] {
  /** De qué puntero prestado se ha copiado cada uno. */
  const copias = lineas.flatMap(({ instruccion, lee: [leida], escribe, presta }) =>
    instruccion.tipo === 'asignar' && instruccion.paso === 'prestar' && presta === null && leida && escribe
      ? [{ de: leida.local, a: escribe }]
      : [],
  );
  const region = (local: Local, vistos: ReadonlySet<number> = new Set()): ReadonlySet<number> => {
    if (vistos.has(local.numero)) return new Set();
    const suyos = new Set([...vistos, local.numero]);
    return new Set([
      ...dondeVive(lineas, local),
      ...copias.filter(({ de }) => esLa(local)(de)).flatMap(({ a }) => [...region(a, suyos)]),
    ]);
  };
  return lineas.flatMap(({ presta }, linea) => {
    if (presta === null) return [];
    const suya = region(presta.a);
    // Se acaba cuando ya no queda quien lo use, o cuando la variable prestada recibe otro valor.
    let hasta = linea;
    while (suya.has(hasta) && (hasta === linea || !esLa(presta.de)(lineas[hasta]?.escribe ?? null)))
      hasta += 1;
    return [{ de: presta.de, linea, hasta }];
  });
}

/** Dónde se movió una variable que está sin valor, y el uso que se señala de los que vienen detrás. */
interface Movida {
  uso: { readonly instruccion: number; readonly hasta: string } | null;
  readonly variable: string;
}

/** Los errores, en el orden de las líneas que señalan. */
export function compilar(programa: readonly Instruccion[]): readonly ErrorDeCompilacion[] {
  const lineas = leerLineas(programa);
  const prestamos = prestamosDe(lineas);
  const errores: ErrorDeCompilacion[] = [];
  const sinValor = new Map<number, Movida>();
  const movidas: Movida[] = [];

  for (const [numero, { instruccion, lee, mueve, escribe, acaban }] of lineas.entries()) {
    const enVigor = (local: Local): readonly Prestamo[] =>
      prestamos.filter(({ de, linea: desde, hasta }) => esLa(local)(de) && desde < numero && hasta >= numero);

    for (const { local, hasta } of lee) {
      const movida = sinValor.get(local.numero);
      // De todos los usos de una variable movida, `rustc` señala el último que llegue más adentro o a otro sitio.
      if (movida !== undefined && movida.uso?.hasta.startsWith(hasta) !== true) {
        movida.uso = { instruccion: numero, hasta };
      }
    }
    if (mueve !== null) {
      const enSuPropioCampo = instruccion.tipo === 'asignar' && instruccion.hacia.variable === mueve.nombre;
      if (enVigor(mueve).length > 0 || enSuPropioCampo) {
        errores.push({ codigo: 'E0505', instruccion: numero, variable: mueve.nombre });
      }
      const movida: Movida = { uso: null, variable: mueve.nombre };
      movidas.push(movida);
      sinValor.set(mueve.numero, movida);
    }
    if (escribe !== null) {
      if (enVigor(escribe).length > 0) {
        errores.push({ codigo: 'E0506', instruccion: numero, variable: escribe.nombre });
      }
      sinValor.delete(escribe.numero);
    }
    for (const acaba of acaban) {
      for (const { linea, hasta } of enVigor(acaba)) {
        if (hasta > numero) errores.push({ codigo: 'E0597', instruccion: linea, variable: acaba.nombre });
      }
    }
  }
  const usos = movidas.flatMap(({ uso, variable }): readonly ErrorDeCompilacion[] =>
    uso === null ? [] : [{ codigo: 'E0382', instruccion: uso.instruccion, variable }],
  );
  return [...errores, ...usos].sort((uno, otro) => uno.instruccion - otro.instruccion);
}
