/** Moverse por la clave, y partir una línea en lo que hay que señalar. */
import type { Estado, Simbolo } from './estado.ts';
import { CLAVE, FUERA } from './oficios.ts';
import type { Destino, IdOficio, Linea } from './oficios.ts';

/** Dónde se está: una pregunta, el oficio que ha salido o fuera del atlas. */
export const nodoEn = ({ simbolo, camino }: Pick<Estado, 'simbolo' | 'camino'>): Destino =>
  camino.reduce<Destino>(
    (nodo, cual) => (typeof nodo === 'string' ? nodo : (nodo.respuestas[cual]?.sigue ?? nodo)),
    CLAVE[simbolo],
  );

/** Los oficios a los que todavía se puede llegar. A algunos se llega por varios caminos, y se cuentan una vez. */
export function oficiosDesde(nodo: Destino): readonly IdOficio[] {
  if (nodo === FUERA) return [];
  return typeof nodo === 'string'
    ? [nodo]
    : [...new Set(nodo.respuestas.flatMap(({ sigue }) => oficiosDesde(sigue)))];
}

export const oficiosDe = (simbolo: Simbolo): readonly IdOficio[] => oficiosDesde(CLAVE[simbolo]);

/** Las respuestas que llevan a un oficio por el camino más corto, o `null` si por ahí no se llega. */
export function caminoHasta(oficio: IdOficio, nodo: Destino): readonly number[] | null {
  if (typeof nodo === 'string') return nodo === oficio ? [] : null;
  let corto: readonly number[] | null = null;
  for (const [cual, { sigue }] of nodo.respuestas.entries()) {
    const resto = caminoHasta(oficio, sigue);
    if (resto !== null && (corto === null || resto.length + 1 < corto.length)) corto = [cual, ...resto];
  }
  return corto;
}

/** Lo que se ha contestado hasta ahora, con cada pregunta. */
export function contestadas({
  simbolo,
  camino,
}: Pick<Estado, 'simbolo' | 'camino'>): readonly { readonly pregunta: string; readonly dice: string }[] {
  return camino.flatMap((cual, i) => {
    const nodo = nodoEn({ simbolo, camino: camino.slice(0, i) });
    const respuesta = typeof nodo === 'string' ? undefined : nodo.respuestas[cual];
    return typeof nodo === 'string' || respuesta === undefined
      ? []
      : [{ pregunta: nodo.pregunta, dice: respuesta.dice }];
  });
}

/** Lo más hondo que llega la clave de un símbolo. */
export const preguntasDe = (nodo: Destino): number =>
  typeof nodo === 'string' ? 0 : 1 + Math.max(...nodo.respuestas.map(({ sigue }) => preguntasDe(sigue)));

export interface Trozo {
  readonly texto: string;
  readonly esSimbolo: boolean;
  /** Con qué pregunta hay que mirarlo, contando desde cero. */
  readonly pista: number | null;
}

/** De dónde a dónde va cada trozo del símbolo. */
function dondeEstaElSimbolo({
  codigo,
  simbolo,
  detrasDe = '',
}: Linea): readonly (readonly [number, number])[] {
  let desde = detrasDe.length;
  return simbolo.map((trozo) => {
    const en = codigo.indexOf(trozo, desde);
    if (en < 0) throw new RangeError(`En «${codigo}» no está «${trozo}»`);
    desde = en + trozo.length;
    return [en, desde] as const;
  });
}

/** Lo que hay que mirar está pegado al símbolo, antes o después. Si es el propio símbolo, no hay más que señalar. */
function dondeEsta(pista: string, linea: Linea, [desde, hasta]: readonly [number, number]): number {
  if (pista === '') return -1;
  const detras = linea.codigo.indexOf(pista, hasta);
  const delante = linea.codigo.lastIndexOf(pista, desde - pista.length);
  return delante >= 0 && desde >= pista.length ? delante : detras;
}

export function enTrozos(linea: Linea): readonly Trozo[] {
  const sitios = dondeEstaElSimbolo(linea);
  const [primero = [0, 0] as const] = sitios;
  const esDelSimbolo = (letra: number): boolean =>
    sitios.some(([desde, hasta]) => letra >= desde && letra < hasta);
  const pistas = linea.pistas.map((pista, i) => {
    // La primera pregunta es por lo de la izquierda. Las demás, casi siempre por lo de la derecha.
    const detras = i === 0 ? -1 : linea.codigo.indexOf(pista, primero[1]);
    const en = pista !== '' && detras >= 0 ? detras : dondeEsta(pista, linea, primero);
    return [en, en + pista.length] as const;
  });
  const deCual = (letra: number): number | null => {
    const cual = pistas.findIndex(([desde, hasta]) => desde >= 0 && letra >= desde && letra < hasta);
    return cual < 0 || esDelSimbolo(letra) ? null : cual;
  };
  const trozos: Trozo[] = [];
  for (const [i, letra] of Array.from(linea.codigo).entries()) {
    const suyo = { esSimbolo: esDelSimbolo(i), pista: deCual(i) };
    const ultimo = trozos.at(-1);
    if (ultimo?.esSimbolo === suyo.esSimbolo && ultimo.pista === suyo.pista) {
      trozos[trozos.length - 1] = { ...ultimo, texto: ultimo.texto + letra };
    } else {
      trozos.push({ texto: letra, ...suyo });
    }
  }
  return trozos;
}
