/** Dos tipos, uno encima del otro. Donde tienen la misma forma se abren, y quedan parejas más pequeñas. */
import { escribirTipo, unificar } from '#dominio/instrumentos/ins-algoritmo-w/tipos.ts';
import type { Sabido, Tipo } from '#dominio/instrumentos/ins-algoritmo-w/tipos.ts';

export interface Pareja {
  readonly uno: string;
  readonly otro: string;
  /** Si resuelve una letra, si no puede ser, si ya era verdad, o si no se ha llegado a mirar. */
  readonly como: 'resuelve' | 'choca' | 'igual' | 'sin-mirar';
}

type Abierta = string | { readonly uno: Tipo; readonly otro: Tipo };

/** En qué parte de cada tipo hacen falta paréntesis, y para cuáles. */
const APRIETA: Readonly<Record<string, readonly (readonly string[])[]>> = {
  '->': [['->'], []],
  '*': [
    ['->', '*'],
    ['->', '*'],
  ],
  ref: [['->', '*']],
};

function abrir(uno: Tipo, otro: Tipo): readonly Abierta[] {
  if (
    uno.clase === 'letra' ||
    otro.clase === 'letra' ||
    uno.nombre !== otro.nombre ||
    uno.partes.length === 0
  )
    return [{ uno, otro }];
  const partes = uno.partes.map((parte, lugar): readonly Abierta[] => {
    const suya = otro.partes[lugar] ?? parte;
    const dentro = abrir(parte, suya);
    // Una pareja sin abrir ya se lee como una caja y no necesita paréntesis.
    const aprieta = parte.clase === 'cosa' && APRIETA[uno.nombre]?.[lugar]?.includes(parte.nombre) === true;
    return dentro.length > 1 && aprieta ? ['(', ...dentro, ')'] : dentro;
  });
  const [primera = [], segunda] = partes;
  return segunda === undefined ? [...primera, ` ${uno.nombre}`] : [...primera, ` ${uno.nombre} `, ...segunda];
}

const letrasDe = (tipo: Tipo): number =>
  tipo.clase === 'letra' ? tipo.numero : Math.max(0, ...tipo.partes.map(letrasDe));

/** Los signos que comparten los dos y, entre ellos, las parejas, en el orden en que se resuelven. */
export function casar(uno: Tipo, otro: Tipo): readonly (string | Pareja)[] {
  let sabido: Sabido = Array.from({ length: Math.max(letrasDe(uno), letrasDe(otro)) }, () => null);
  let choca = false;
  return abrir(uno, otro).map((trozo) => {
    if (typeof trozo === 'string') return trozo;
    const escrita = { uno: escribirTipo(trozo.uno), otro: escribirTipo(trozo.otro) };
    if (choca) return { ...escrita, como: 'sin-mirar' };
    const { sabido: ahora, nuevas, choque } = unificar(trozo.uno, trozo.otro, sabido);
    sabido = ahora;
    choca = choque !== null;
    return { ...escrita, como: choca ? 'choca' : nuevas.length > 0 ? 'resuelve' : 'igual' };
  });
}
