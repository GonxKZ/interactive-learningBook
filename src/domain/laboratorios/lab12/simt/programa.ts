/**
 * Convierte el árbol de un kernel en una lista de instrucciones y averigua dónde se vuelven a juntar los
 * carriles que se separan en cada salto.
 *
 * El sitio es el primero por el que pasan todos los caminos que salen del salto y llegan al final del
 * kernel; los que acaban en `return` no cuentan, salvo que acaben así todos.
 */
import type { Condicion, Lugar, Sentencia, Simple } from './lenguaje/arbol.ts';

export type Operacion =
  | { readonly tipo: 'simple'; readonly simple: Simple }
  /** Si la condición es cierta va a `sigue`; si es falsa, a `sino`. */
  | {
      readonly tipo: 'salto';
      readonly condicion: Condicion;
      readonly sino: number;
      /** Donde se vuelven a juntar los que se separen aquí; `null` si ningún camino llega al final. */
      readonly cita: number | null;
    }
  | { readonly tipo: 'romper' }
  | { readonly tipo: 'continuar' }
  | { readonly tipo: 'volver' }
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
    instruccion({ tipo: 'salto', condicion, sino, cita: null }, condicion.lugar);
  };
  const lista = (sentencias: readonly Sentencia[], salidas: Salidas): void => {
    for (const sentencia of sentencias) escribir(sentencia, salidas);
  };
  function escribir(sentencia: Sentencia, salidas: Salidas): void {
    switch (sentencia.tipo) {
      case 'si': {
        const [sino, fin] = [etiqueta(), etiqueta()];
        saltar(sentencia.condicion, sino);
        lista(sentencia.entonces, salidas);
        pasos.push({ tipo: 'ir', destino: fin });
        poner(sino);
        lista(sentencia.sino, salidas);
        poner(fin);
        return;
      }
      case 'bucle': {
        const [arriba, continuar, romper] = [etiqueta(), etiqueta(), etiqueta()];
        lista(sentencia.inicio, salidas);
        poner(arriba);
        saltar(sentencia.condicion, romper);
        lista(sentencia.cuerpo, { romper, continuar });
        poner(continuar);
        lista(sentencia.paso, salidas);
        pasos.push({ tipo: 'ir', destino: arriba });
        poner(romper);
        return;
      }
      case 'romper':
      case 'continuar':
        instruccion({ tipo: sentencia.tipo }, sentencia.lugar, salidas[sentencia.tipo]);
        return;
      case 'volver':
      case 'barrera':
        instruccion({ tipo: sentencia.tipo }, sentencia.lugar);
        return;
      case 'asignar':
      case 'guardar':
      case 'evaluar':
        instruccion({ tipo: 'simple', simple: sentencia }, sentencia.lugar);
    }
  }
  // Fuera de un bucle no hay `break` ni `continue`: el analizador los rechaza.
  lista(cuerpo, { romper: 0, continuar: 0 });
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

/** Las instrucciones desde las que se puede llegar al final del kernel sin pasar por un `return`. */
function lasQueLlegan(programa: Programa): ReadonlySet<number> {
  const llegan = new Set([programa.length]);
  for (let antes = 0; antes !== llegan.size;) {
    antes = llegan.size;
    programa.forEach((instruccion, numero) => {
      if (destinosDe(instruccion).some((destino) => llegan.has(destino))) llegan.add(numero);
    });
  }
  return llegan;
}

/**
 * Para cada instrucción, por cuáles pasan sin remedio todos los caminos que salen de ella y llegan al
 * final del kernel o, si no llega ninguno, todos los que acaban en `return`. `null` si da vueltas para
 * siempre.
 */
function pasosObligados(programa: Programa): readonly (ReadonlySet<number> | null)[] {
  const fin = programa.length;
  const llegan = lasQueLlegan(programa);
  const obligados: (ReadonlySet<number> | null)[] = programa.map(({ operacion }, numero) =>
    operacion.tipo === 'volver' ? new Set([numero]) : null,
  );
  obligados.push(new Set([fin]));
  for (let cambia = true; cambia;) {
    cambia = false;
    programa.forEach((instruccion, numero) => {
      const conocidos = destinosDe(instruccion)
        .filter((destino) => llegan.has(destino) || !llegan.has(numero))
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

function ponerCitas(programa: Programa): Programa {
  const obligados = pasosObligados(programa);
  return programa.map((instruccion, numero) => {
    const { operacion } = instruccion;
    if (operacion.tipo !== 'salto') return instruccion;
    // El más cercano es el que tiene más pasos obligados por delante.
    const [cita = null] = [...(obligados[numero] ?? [])]
      .filter((paso) => paso !== numero)
      .sort((uno, otro) => (obligados[otro]?.size ?? 0) - (obligados[uno]?.size ?? 0));
    return { ...instruccion, operacion: { ...operacion, cita } };
  });
}

export const traducir = (cuerpo: readonly Sentencia[]): Programa =>
  ponerCitas(numerar(escribirBorrador(cuerpo)));
