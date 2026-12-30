import type { Gramatica, Parte } from './ebnf.ts';

export interface Ficha {
  clase: string;
  texto: string;
}
export interface Nodo {
  regla: string;
  hijos: (Nodo | string)[];
}

/** Lo mínimo que ocupa cada parte. Hace falta para no dar vueltas. */
export function largosMinimos(
  gramatica: Gramatica,
): (parte: Parte) => number {
  const de = new Map<string, number>();
  const largo = (p: Parte): number => {
    if (p.clase === 'ficha') return 1;
    if (p.clase === 'nombre')
      return gramatica.has(p.nombre) ? (de.get(p.nombre) ?? Infinity) : 1;
    if (p.clase === 'seguidas') return largo(p.a) + largo(p.b);
    if (p.clase === 'una-de') return Math.min(...p.partes.map(largo));
    return 0;
  };
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const [nombre, parte] of gramatica) {
      const nuevo = largo(parte);
      if (nuevo === (de.get(nombre) ?? Infinity)) continue;
      de.set(nombre, nuevo);
      cambia = true;
    }
  }
  return largo;
}

// region: suma-y-producto
/** Cuántos árboles tiene un trozo, y los dos primeros. */
interface Trozo {
  cuantos: bigint;
  ejemplos: (Nodo | string)[][];
}
const NINGUNO: Trozo = { cuantos: 0n, ejemplos: [] };
const uno = (...hijos: (Nodo | string)[]): Trozo => ({
  cuantos: 1n,
  ejemplos: [hijos],
});

/** De una manera o de la otra: se suman. */
const oBien = (a: Trozo, b: Trozo): Trozo => ({
  cuantos: a.cuantos + b.cuantos,
  ejemplos: [...a.ejemplos, ...b.ejemplos].slice(0, 2),
});

/** Una parte y detrás la otra: se multiplican. */
function y(a: Trozo, siguiente: () => Trozo): Trozo {
  if (a.cuantos === 0n) return NINGUNO;
  const b = siguiente();
  const juntos = a.ejemplos.flatMap((antes) =>
    b.ejemplos.map((despues) => [...antes, ...despues]),
  );
  return { cuantos: a.cuantos * b.cuantos, ejemplos: juntos.slice(0, 2) };
}
// endregion

export function arbolesDe(
  gramatica: Gramatica,
  inicio: string,
  fichas: Ficha[],
): { cuantos: bigint; arboles: Nodo[] } {
  const largo = largosMinimos(gramatica);
  const hechos = new Map<Parte, Map<string, Trozo>>();

  /** Lo que ya se ha contado no se vuelve a contar. */
  function de(p: Parte, i: number, j: number): Trozo {
    const suyos = hechos.get(p) ?? new Map<string, Trozo>();
    hechos.set(p, suyos);
    const clave = `${i} ${j}`;
    const hecho = suyos.get(clave) ?? cuenta(p, i, j);
    suyos.set(clave, hecho);
    return hecho;
  }

  // region: cuenta
  /** De cuántas maneras salen de `p` las fichas que van de `i` a `j`. */
  function cuenta(p: Parte, i: number, j: number): Trozo {
    const ficha = j === i + 1 ? fichas[i] : undefined;
    switch (p.clase) {
      case 'ficha':
        return ficha?.texto === p.texto ? uno(p.texto) : NINGUNO;
      case 'nombre': {
        const suya = gramatica.get(p.nombre);
        if (suya !== undefined) return conNombre(p.nombre, de(suya, i, j));
        return ficha?.clase === p.nombre ? uno(ficha.texto) : NINGUNO;
      }
      case 'una-de':
        return p.partes.map((q) => de(q, i, j)).reduce(oBien);
      case 'seguidas': {
        let total = NINGUNO; // la primera llega hasta `k`
        for (let k = i + largo(p.a); k <= j - largo(p.b); k++)
          total = oBien(
            total,
            y(de(p.a, i, k), () => de(p.b, k, j)),
          );
        return total;
      }
      case 'opcional':
        return i === j ? uno() : de(p.dentro, i, j);
      case 'repetida': {
        let total = i === j ? uno() : NINGUNO; // una vez, y otra vez `p`
        for (let k = i + 1; k <= j; k++)
          total = oBien(
            total,
            y(de(p.dentro, i, k), () => de(p, k, j)),
          );
        return total;
      }
    }
  }
  // endregion

  const raiz: Parte = { clase: 'nombre', nombre: inicio };
  const { cuantos, ejemplos } = de(raiz, 0, fichas.length);
  const arboles = ejemplos.flat().filter((n) => typeof n !== 'string');
  return { cuantos, arboles };
}

const conNombre = (
  regla: string,
  { cuantos, ejemplos }: Trozo,
): Trozo => ({
  cuantos,
  ejemplos: ejemplos.map((hijos) => [{ regla, hijos }]),
});

/** Un árbol tumbado, con cada hijo más a la derecha que su padre. */
export function dibuja(nodo: Nodo, sangria = ''): string {
  const lineas = nodo.hijos.map((hijo) =>
    typeof hijo === 'string'
      ? `${sangria}  «${hijo}»`
      : dibuja(hijo, `${sangria}  `),
  );
  return [`${sangria}${nodo.regla}`, ...lineas].join('\n');
}
