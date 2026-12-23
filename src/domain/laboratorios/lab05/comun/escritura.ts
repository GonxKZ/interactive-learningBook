/**
 * El camino contrario: de una cadena de capas dicha en español a la declaración que la escribe.
 *
 * Se parte del nombre y se añade una capa cada vez. Un puntero o una referencia se escribe a la izquierda;
 * un array o una función, a la derecha. `[]` y `()` se pegan al nombre antes que `*`, así que cuando llega
 * un sufijo y lo último puesto era un prefijo hay que encerrar lo que ya está entre paréntesis.
 */
import type { Calificador, ValorDeReferencia } from './arbol.ts';
import {
  arrayDe,
  escribirTipo,
  fundamental,
  funcionQue,
  miembroDe,
  punteroA,
  referenciaA,
  SIN_CV,
} from './tipos.ts';
import type { Construido, Prohibicion, Tipo } from './tipos.ts';

/** Una capa elegida en español. Los parámetros de una función son tipos sencillos, escritos. */
export type CapaElegida =
  | { readonly clase: 'puntero'; readonly cv: readonly Calificador[] }
  | { readonly clase: 'referencia'; readonly valor: ValorDeReferencia }
  | { readonly clase: 'miembro'; readonly de: string }
  | { readonly clase: 'array'; readonly limite: number }
  | { readonly clase: 'funcion'; readonly parametros: readonly string[] };

/** Un trozo de la declaración escrita y quién lo puso. */
export interface Trozo {
  readonly texto: string;
  readonly de: 'base' | 'nombre' | 'capa' | 'parentesis' | 'final';
  /** Número de la capa que lo escribe, desde 0, o de la que obliga a poner el paréntesis. */
  readonly capa: number | null;
}

const esPrefijo = ({ clase }: CapaElegida): boolean => clase !== 'array' && clase !== 'funcion';

/** Cómo se escribe una capa suelta. */
export function signoDe(capa: CapaElegida): string {
  switch (capa.clase) {
    case 'puntero':
      return capa.cv.length === 0 ? '*' : `*${capa.cv.join(' ')} `;
    case 'referencia':
      return capa.valor === 'lvalue' ? '&' : '&&';
    case 'miembro':
      return `${capa.de}::*`;
    case 'array':
      return `[${capa.limite}]`;
    case 'funcion':
      return `(${capa.parametros.join(', ')})`;
  }
}

/** ¿Obliga esta capa a encerrar lo anterior entre paréntesis? */
export const pideParentesis = (anterior: CapaElegida | undefined, nueva: CapaElegida): boolean =>
  anterior !== undefined && esPrefijo(anterior) && !esPrefijo(nueva);

/** La declaración entera, en trozos. Sin base, su sitio queda con puntos suspensivos. */
export function trozosDe(
  nombre: string,
  capas: readonly CapaElegida[],
  base: string | null,
): readonly Trozo[] {
  let trozos: Trozo[] = [{ texto: nombre, de: 'nombre', capa: null }];
  capas.forEach((capa, numero) => {
    const suyo: Trozo = { texto: signoDe(capa), de: 'capa', capa: numero };
    if (esPrefijo(capa)) {
      trozos = [suyo, ...trozos];
      return;
    }
    if (pideParentesis(capas[numero - 1], capa)) {
      trozos = [
        { texto: '(', de: 'parentesis', capa: numero },
        ...trozos,
        { texto: ')', de: 'parentesis', capa: numero },
      ];
    }
    trozos = [...trozos, suyo];
  });
  return [
    { texto: `${base ?? '…'} `, de: 'base', capa: null },
    ...trozos,
    { texto: ';', de: 'final', capa: null },
  ];
}

export const textoDeTrozos = (trozos: readonly Trozo[]): string => trozos.map(({ texto }) => texto).join('');

/**
 * Por qué una cadena de capas no puede existir, o `null` si puede. Se construye el tipo de verdad, de
 * fuera hacia dentro, sobre la base que haya: basta la primera regla que se incumple.
 */
export function prohibicionDe(
  capas: readonly CapaElegida[],
  base: Tipo = fundamental('int'),
): Prohibicion | null {
  let tipo = base;
  for (const [posicion, capa] of [...capas].reverse().entries()) {
    const fuera = [...capas].reverse()[posicion - 1];
    if (capa.clase === 'referencia' && fuera?.clase === 'referencia') {
      return {
        mensaje:
          'No hay referencias a referencias: una referencia ya nombra al objeto, y no queda nada más que nombrar.',
        regla: '[dcl.ref] ¶5',
      };
    }
    const construido = aplicar(capa, tipo);
    if (!construido.ok) return construido.prohibicion;
    ({ tipo } = construido);
  }
  return null;
}

function aplicar(capa: CapaElegida, tipo: Tipo): Construido {
  switch (capa.clase) {
    case 'puntero':
      return punteroA(tipo, capa.cv, 'cpp');
    case 'referencia':
      return referenciaA(tipo, capa.valor, 'cpp');
    case 'miembro':
      return miembroDe(capa.de, tipo, SIN_CV, 'cpp');
    case 'array':
      return arrayDe(tipo, capa.limite, 'cpp');
    case 'funcion':
      return funcionQue(
        {
          parametros: capa.parametros.map((nombre) => ({
            tipo: fundamental(nombre),
            cvPropio: SIN_CV,
            paquete: false,
          })),
          variadica: false,
          cv: SIN_CV,
          referencia: null,
          noLanza: false,
          noexcept: '',
          retornoFinal: false,
          devuelve: tipo,
        },
        'cpp',
      );
  }
}

/** El tipo que forman las capas sobre la base, o `null` si alguna regla lo impide. */
export function tipoDeCapas(capas: readonly CapaElegida[], base: Tipo): Tipo | null {
  let tipo = base;
  for (const capa of [...capas].reverse()) {
    const construido = aplicar(capa, tipo);
    if (!construido.ok) return null;
    ({ tipo } = construido);
  }
  return tipo;
}

/** La misma declaración escrita por la vía del tipo: tiene que coincidir con la de los trozos. */
export const escritaPorElTipo = (
  nombre: string,
  capas: readonly CapaElegida[],
  base: Tipo,
): string | null => {
  const tipo = tipoDeCapas(capas, base);
  return tipo === null ? null : `${escribirTipo(tipo, nombre)};`;
};
