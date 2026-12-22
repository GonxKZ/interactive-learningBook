/**
 * Convierte el árbol de un kernel en una lista de instrucciones y averigua dónde se vuelven a juntar los
 * carriles que se separan en cada salto.
 *
 * El sitio es el primero por el que pasan todos los caminos que salen del salto, sin contar los que se van
 * antes con un `return`. Dentro de una rama que también acaba en `return`, se van antes los que no llegan
 * al suyo.
 */
import type { Condicion, Lugar, Sentencia, Simple } from './lenguaje/arbol.ts';

export type Operacion =
  | { readonly tipo: 'simple'; readonly simple: Simple }
  /** Si la condición es cierta va a `sigue`; si es falsa, a `sino`. */
  | {
      readonly tipo: 'salto';
      readonly condicion: Condicion;
      readonly sino: number;
      /** Donde se vuelven a juntar los que se separen aquí; `null` si los de un lado se van todos. */
      readonly cita: number | null;
      /**
       * Con pila, el grupo que va delante se queda aquí hasta que los demás llegan o se van con un `return`:
       * hasta entonces no les toca. Es `cita`, también cuando los de un lado se van todos.
       */
      readonly relevo: number | null;
    }
  | { readonly tipo: 'romper' }
  | { readonly tipo: 'continuar' }
  /** Cuanto mayor es `rango`, antes se va: 1 es el último `return` que se puede encontrar. */
  | { readonly tipo: 'volver'; readonly rango: number }
  | { readonly tipo: 'barrera' };

export interface Instruccion {
  readonly operacion: Operacion;
  /** Número de la que va después. El del final del kernel es uno más que el de la última. */
  readonly sigue: number;
  readonly lugar: Lugar;
}

/** Las instrucciones, numeradas desde 0. El kernel empieza por la 0. */
export type Programa = readonly Instruccion[];

interface Salidas {
  readonly romper: number;
  readonly continuar: number;
}

/** Una instrucción a medio traducir, con etiquetas donde irán números. */
type Borrador =
  | { readonly tipo: 'etiqueta'; readonly cual: number }
  /** Vuelve al principio de un bucle o se salta el `else`. La GPU la necesita, pero no es del kernel. */
  | { readonly tipo: 'ir'; readonly destino: number }
  | {
      readonly tipo: 'instruccion';
      readonly operacion: Operacion;
      /** Etiqueta a la que va, si no es a la siguiente. */
      readonly destino: number | null;
      readonly lugar: Lugar;
    };

/** Si ningún carril puede pasar a la sentencia de después. */
const noDejaSeguir = (sentencia: Sentencia): boolean =>
  sentencia.tipo === 'volver' ||
  sentencia.tipo === 'romper' ||
  sentencia.tipo === 'continuar' ||
  (sentencia.tipo === 'si' && sentencia.entonces.some(noDejaSeguir) && sentencia.sino.some(noDejaSeguir));

function escribirBorrador(cuerpo: readonly Sentencia[]): readonly Borrador[] {
  const pasos: Borrador[] = [];
  let etiquetas = 0;
  const etiqueta = (): number => (etiquetas += 1);
  const poner = (cual: number): void => {
    pasos.push({ tipo: 'etiqueta', cual });
  };
  const instruccion = (operacion: Operacion, lugar: Lugar, destino: number | null = null): void => {
    pasos.push({ tipo: 'instruccion', operacion, destino, lugar });
  };
  const saltar = (condicion: Condicion, sino: number): void => {
    instruccion({ tipo: 'salto', condicion, sino, cita: null, relevo: null }, condicion.lugar);
  };
  const lista = (sentencias: readonly Sentencia[], salidas: Salidas, rango: number): void => {
    const corte = sentencias.findIndex(noDejaSeguir);
    const ultima = corte === -1 ? sentencias.length - 1 : corte;
    sentencias.forEach((sentencia, sitio) => {
      escribir(sentencia, salidas, sitio === ultima ? rango : rango + 1);
    });
  };
  function escribir(sentencia: Sentencia, salidas: Salidas, rango: number): void {
    switch (sentencia.tipo) {
      case 'si': {
        const [sino, fin] = [etiqueta(), etiqueta()];
        saltar(sentencia.condicion, sino);
        lista(sentencia.entonces, salidas, rango);
        pasos.push({ tipo: 'ir', destino: fin });
        poner(sino);
        lista(sentencia.sino, salidas, rango);
        poner(fin);
        return;
      }
      case 'bucle': {
        const [arriba, continuar, romper] = [etiqueta(), etiqueta(), etiqueta()];
        lista(sentencia.inicio, salidas, rango);
        poner(arriba);
        saltar(sentencia.condicion, romper);
        lista(sentencia.cuerpo, { romper, continuar }, rango);
        poner(continuar);
        lista(sentencia.paso, salidas, rango);
        pasos.push({ tipo: 'ir', destino: arriba });
        poner(romper);
        return;
      }
      case 'romper':
      case 'continuar':
        instruccion({ tipo: sentencia.tipo }, sentencia.lugar, salidas[sentencia.tipo]);
        return;
      case 'volver':
        instruccion({ tipo: 'volver', rango }, sentencia.lugar);
        return;
      case 'barrera':
        instruccion({ tipo: 'barrera' }, sentencia.lugar);
        return;
      case 'asignar':
      case 'guardar':
      case 'evaluar':
        instruccion({ tipo: 'simple', simple: sentencia }, sentencia.lugar);
    }
  }
  // Fuera de un bucle no hay `break` ni `continue`: el analizador los rechaza.
  lista(cuerpo, { romper: 0, continuar: 0 }, 1);
  return pasos;
}

/** Cambia las etiquetas por números de instrucción y se salta los «ir». */
function numerar(pasos: readonly Borrador[]): Programa {
  const sitios = new Map<number, number>();
  pasos.forEach((paso, sitio) => {
    if (paso.tipo === 'etiqueta') sitios.set(paso.cual, sitio);
  });
  const numeros: number[] = [];
  let cuantas = 0;
  for (const paso of pasos) {
    numeros.push(cuantas);
    if (paso.tipo === 'instruccion') cuantas += 1;
  }
  /** La primera instrucción que se ejecuta al llegar a un sitio. Acaba siempre: todo bucle tiene una condición. */
  const desde = (sitio: number): number => {
    const paso = pasos[sitio];
    if (paso === undefined) return cuantas;
    if (paso.tipo === 'instruccion') return numeros[sitio] ?? cuantas;
    return paso.tipo === 'ir' ? alLlegarA(paso.destino) : desde(sitio + 1);
  };
  const alLlegarA = (etiqueta: number): number => desde(sitios.get(etiqueta) ?? pasos.length);
  return pasos.flatMap((paso, sitio) => {
    if (paso.tipo !== 'instruccion') return [];
    const { operacion, destino, lugar } = paso;
    return [
      {
        operacion: operacion.tipo === 'salto' ? { ...operacion, sino: alLlegarA(operacion.sino) } : operacion,
        sigue: destino === null ? desde(sitio + 1) : alLlegarA(destino),
        lugar,
      },
    ];
  });
}

/** A dónde puede ir una instrucción. */
export function destinosDe({ operacion, sigue }: Instruccion): readonly number[] {
  if (operacion.tipo === 'volver') return [];
  return operacion.tipo === 'salto' ? [sigue, operacion.sino] : [sigue];
}

/** La mejor salida a la que se puede llegar desde cada instrucción: 0 es el final del kernel, y luego va por rango. */
function mejoresSalidas(programa: Programa): readonly number[] {
  const salidas = programa.map(({ operacion }) => (operacion.tipo === 'volver' ? operacion.rango : Infinity));
  salidas.push(0);
  for (let cambia = true; cambia;) {
    cambia = false;
    programa.forEach((instruccion, numero) => {
      for (const destino of destinosDe(instruccion)) {
        const suya = salidas[destino] ?? Infinity;
        if (suya >= (salidas[numero] ?? Infinity)) continue;
        salidas[numero] = suya;
        cambia = true;
      }
    });
  }
  return salidas;
}

/**
 * Para cada instrucción, por cuáles pasan sin remedio todos los caminos que salen de ella y llegan a la
 * mejor salida que tiene. `null` si da vueltas para siempre.
 */
function pasosObligados(programa: Programa): readonly (ReadonlySet<number> | null)[] {
  const fin = programa.length;
  const salidas = mejoresSalidas(programa);
  const obligados: (ReadonlySet<number> | null)[] = programa.map(({ operacion }, numero) =>
    operacion.tipo === 'volver' ? new Set([numero]) : null,
  );
  obligados.push(new Set([fin]));
  for (let cambia = true; cambia;) {
    cambia = false;
    programa.forEach((instruccion, numero) => {
      const conocidos = destinosDe(instruccion)
        .filter((destino) => salidas[destino] === salidas[numero])
        .flatMap((destino) => obligados[destino] ?? []);
      const [primero, ...resto] = conocidos;
      if (primero === undefined) return;
      const comunes = [...primero].filter((paso) => resto.every((otros) => otros.has(paso)));
      const ahora = new Set([numero, ...comunes]);
      if (ahora.size === obligados[numero]?.size) return;
      obligados[numero] = ahora;
      cambia = true;
    });
  }
  return obligados;
}

function seLlega(programa: Programa, desde: number, hasta: number): boolean {
  const vistas = new Set([desde]);
  for (const numero of vistas) {
    const instruccion = programa[numero];
    for (const destino of instruccion === undefined ? [] : destinosDe(instruccion)) vistas.add(destino);
  }
  return vistas.has(hasta);
}

function ponerCitas(programa: Programa): Programa {
  const obligados = pasosObligados(programa);
  return programa.map((instruccion, numero) => {
    const { operacion } = instruccion;
    if (operacion.tipo !== 'salto') return instruccion;
    // El más cercano es el que tiene más pasos obligados por delante.
    const [relevo = null] = [...(obligados[numero] ?? [])]
      .filter((paso) => paso !== numero)
      .sort((uno, otro) => (obligados[otro]?.size ?? 0) - (obligados[uno]?.size ?? 0));
    // Si por un lado no se llega, no hay con quién juntarse: los de ese lado se van con un `return`.
    const seJuntan =
      relevo !== null && destinosDe(instruccion).every((destino) => seLlega(programa, destino, relevo));
    return { ...instruccion, operacion: { ...operacion, relevo, cita: seJuntan ? relevo : null } };
  });
}

export const traducir = (cuerpo: readonly Sentencia[]): Programa =>
  ponerCitas(numerar(escribirBorrador(cuerpo)));
