/**
 * De una expresión al autómata de Thompson, y de él, por listas de estados, al determinista. Los estados se numeran en el
 * mismo orden que en `ejemplos/gramaticas/de-l/automata.ts`, así que los números son los del capítulo.
 */
import type { Expresion, Rango } from './expresion.ts';

/** Lo que se ha puesto por una operación: sus dos estados, por dónde se entra y por dónde se sale. */
export interface Trozo {
  readonly expresion: Expresion;
  readonly entra: number;
  readonly sale: number;
  /** Los que lleva dentro, por su lugar en la lista de trozos. */
  readonly dentro: readonly number[];
}

export type Paso =
  | { readonly clase: 'libre'; readonly de: number; readonly a: number }
  | {
      readonly clase: 'letra';
      readonly de: number;
      readonly a: number;
      readonly rangos: readonly Rango[];
      readonly escrita: string;
    };

export interface Automata {
  readonly estados: number;
  readonly pasos: readonly Paso[];
  /** En el orden en que se van acabando: primero los de dentro. */
  readonly trozos: readonly Trozo[];
  readonly principio: number;
  readonly final: number;
}

export function thompson(expresion: Expresion): Automata {
  const pasos: Paso[] = [];
  const trozos: Trozo[] = [];
  let estados = 0;
  const estado = (): number => (estados += 1) - 1;
  const une = (de: number, a: number): number => pasos.push({ clase: 'libre', de, a });

  function trozo(e: Expresion): Trozo & { readonly lugar: number } {
    const acaba = (entra: number, sale: number, dentro: readonly number[]) => {
      const hecho = { expresion: e, entra, sale, dentro };
      return { ...hecho, lugar: trozos.push(hecho) - 1 };
    };
    if (e.clase === 'seguidas') {
      const [a, b] = [trozo(e.a), trozo(e.b)];
      une(a.sale, b.entra);
      return acaba(a.entra, b.sale, [a.lugar, b.lugar]);
    }
    const [entra, sale] = [estado(), estado()];
    switch (e.clase) {
      case 'vacia':
        une(entra, sale);
        return acaba(entra, sale, []);
      case 'letra':
        pasos.push({ clase: 'letra', de: entra, a: sale, rangos: e.rangos, escrita: e.escrita });
        return acaba(entra, sale, []);
      case 'una-u-otra': {
        const partes = [e.a, e.b].map((parte) => {
          const hecha = trozo(parte);
          une(entra, hecha.entra);
          une(hecha.sale, sale);
          return hecha.lugar;
        });
        return acaba(entra, sale, partes);
      }
      case 'repetida': {
        const dentro = trozo(e.a);
        une(entra, dentro.entra);
        une(entra, sale);
        une(dentro.sale, dentro.entra);
        une(dentro.sale, sale);
        return acaba(entra, sale, [dentro.lugar]);
      }
    }
  }

  // Como en el ejemplo, delante va un estado del que salen las reglas. Aquí hay una sola.
  const principio = estado();
  const { entra, sale } = trozo(expresion);
  une(principio, entra);
  return { estados, pasos, trozos, principio, final: sale };
}

/** Un conjunto de estados, siempre de menor a mayor. */
export type Lista = readonly number[];
export const sonLaMisma = (una: Lista, otra: Lista): boolean => una.join() === otra.join();

/** Con los estados a los que se llega sin leer nada. */
export function alcanza({ pasos }: Automata, desde: Lista): Lista {
  const vistos = new Set(desde);
  for (const estado of vistos)
    for (const paso of pasos) if (paso.clase === 'libre' && paso.de === estado) vistos.add(paso.a);
  return Array.from(vistos).sort((a, b) => a - b);
}

const cabe = (rangos: readonly Rango[], letra: number): boolean =>
  rangos.some(([desde, hasta]) => desde <= letra && letra <= hasta);

/** De una lista a la siguiente, leyendo una letra: los que llegan con ella, y lo que se alcanza después sin leer. */
export function avanza(
  automata: Automata,
  lista: Lista,
  letra: number,
): { readonly llegan: Lista; readonly lista: Lista } {
  const llegan = automata.pasos.flatMap((paso) =>
    paso.clase === 'letra' && lista.includes(paso.de) && cabe(paso.rangos, letra) ? [paso.a] : [],
  );
  const suyos = Array.from(new Set(llegan)).sort((a, b) => a - b);
  return { llegan: suyos, lista: alcanza(automata, suyos) };
}

/** Un trozo del alfabeto que ninguna letra de la expresión parte por dentro. */
export interface Clase {
  readonly rango: Rango;
  readonly escrita: string;
}

/** Las clases de letras que llevan a algún sitio, en el orden del alfabeto. */
export function clasesDe({ pasos }: Automata): readonly Clase[] {
  const rangos = pasos.flatMap((paso) => (paso.clase === 'letra' ? paso.rangos : []));
  const cortes = Array.from(new Set(rangos.flatMap(([desde, hasta]) => [desde, hasta + 1]))).sort(
    (a, b) => a - b,
  );
  return cortes.slice(0, -1).flatMap((desde, i): readonly Clase[] => {
    const hasta = (cortes[i + 1] ?? desde + 1) - 1;
    if (!cabe(rangos, desde)) return [];
    const [primera, ultima] = [String.fromCodePoint(desde), String.fromCodePoint(hasta)];
    const escrita = desde === hasta ? primera : `${primera}${hasta === desde + 1 ? ' ' : '-'}${ultima}`;
    return [{ rango: [desde, hasta], escrita }];
  });
}

export const claseDe = (clases: readonly Clase[], letra: string): number => {
  const punto = letra.codePointAt(0) ?? 0;
  return clases.findIndex(({ rango: [desde, hasta] }) => desde <= punto && punto <= hasta);
};
