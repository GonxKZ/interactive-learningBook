/**
 * Una expresión a medio calcular, como se ve en el papel: lo que ya se sabe está cambiado por su valor y donde se espera
 * algo hay un hueco. Sale de la propia historia, repasando lo que ha pasado desde que se empezó con ella.
 */
import { comoExpresion } from '#dominio/instrumentos/ins-eval-de-1960/evaluador.ts';
import type { Apunte, Nivel, Valor } from '#dominio/instrumentos/ins-eval-de-1960/evaluador.ts';
import { elementos, escribir, esAtomo } from '#dominio/instrumentos/ins-eval-de-1960/expresion.ts';
import type { Expresion } from '#dominio/instrumentos/ins-eval-de-1960/expresion.ts';
import type { Estado } from '#dominio/instrumentos/ins-eval-de-1960/motor.ts';

/** `valor` es algo ya calculado; `hueco`, lo que se espera; `sobra`, lo que no se va a calcular. */
export type Como = 'valor' | 'hueco' | 'sobra';

export interface Trozo {
  readonly texto: string;
  readonly como: Como | null;
}

const PUNTOS = '…';

/** Las maneras de escribirla, de la entera a la más corta. */
function maneras(expresion: Expresion): readonly string[] {
  const entera = escribir(expresion);
  if (esAtomo(expresion) || expresion.car === 'QUOTE') return entera.length > 1 ? [entera, PUNTOS] : [entera];
  const [orden, parametros] = elementos(expresion);
  const resumida =
    orden === 'LAMBDA' && parametros !== undefined
      ? `(LAMBDA ${parametros === 'NIL' ? '()' : escribir(parametros)} ${PUNTOS})`
      : `(${orden === undefined || !esAtomo(orden) ? '' : `${orden} `}${PUNTOS})`;
  return resumida.length < entera.length ? [entera, resumida, PUNTOS] : [entera, PUNTOS];
}

/** La expresión en esas letras como mucho. */
export const abreviar = (expresion: Expresion, letras: number): string =>
  maneras(expresion).find((una) => una.length <= letras) ?? PUNTOS;

interface Pieza {
  readonly como: Como | null;
  readonly maneras: readonly string[];
}

const HUECO: Pieza = { como: 'hueco', maneras: [' '] };
const conValor = (valor: Valor): Pieza => ({ como: 'valor', maneras: maneras(comoExpresion(valor)) });
const sinHacer = (expresion: Expresion): Pieza => ({ como: null, maneras: maneras(expresion) });
const sobra = (expresion: Expresion): Pieza => ({ como: 'sobra', maneras: maneras(expresion) });

type Parte = Pieza | string;

/** Los casos de un COND o los valores de una llamada, cada uno con sus trozos, y por cuál va. */
interface Cuerpo {
  readonly abre: readonly Parte[];
  readonly dentro: readonly (readonly Parte[])[];
  readonly ahora: number;
  readonly cierra: readonly Parte[];
}

/** Junta los trozos acortando siempre el más largo. Si ni así caben, devuelve `null`. */
function acortar(partes: readonly Parte[], letras: number): readonly Trozo[] | null {
  const cual = partes.map(() => 0);
  for (;;) {
    const ahora = partes.map((parte, i) =>
      typeof parte === 'string' ? parte : (parte.maneras[cual[i] ?? 0] ?? PUNTOS),
    );
    if (ahora.reduce((suma, { length }) => suma + length, 0) <= letras)
      return partes.map((parte, i) => ({
        texto: ahora[i] ?? '',
        como: typeof parte === 'string' ? null : parte.como,
      }));
    const largo = partes.reduce<number | null>((mejor, parte, i) => {
      if (typeof parte === 'string' || (cual[i] ?? 0) >= parte.maneras.length - 1) return mejor;
      return mejor === null || (ahora[i]?.length ?? 0) > (ahora[mejor]?.length ?? 0) ? i : mejor;
    }, null);
    if (largo === null) return null;
    cual[largo] = (cual[largo] ?? 0) + 1;
  }
}

/** Entera si cabe, y si no, solo la parte por la que va, con puntos donde están las demás. */
function encajar({ abre, dentro, ahora, cierra }: Cuerpo, letras: number): readonly Trozo[] {
  const soloEsa = [
    ...abre,
    ...(ahora > 0 ? [` ${PUNTOS}`] : []),
    ...(dentro[ahora] ?? []),
    ...(ahora < dentro.length - 1 ? [` ${PUNTOS}`] : []),
    ...cierra,
  ];
  return (
    acortar([...abre, ...dentro.flat(), ...cierra], letras) ??
    acortar(soloEsa, letras) ?? [{ texto: PUNTOS, como: null }]
  );
}

/** Lo que ha ido llegando a un cálculo: los valores, en orden, y lo que han dicho sus condiciones. */
type Llegada = { readonly valor: Valor; readonly deBuscar: boolean } | { readonly cierta: boolean };

function llegadas(apuntes: readonly Apunte[], nivel: Nivel, lugar: number): readonly Llegada[] {
  const empieza = apuntes.findIndex(({ pila }) => pila[lugar] === nivel);
  return apuntes.slice(empieza + 1).flatMap(({ hecho, pila, ultimo }): readonly Llegada[] => {
    if (pila.length !== lugar + 1) return [];
    if (hecho.tipo === 'prueba') return [{ cierta: hecho.cierta }];
    const trae = hecho.tipo !== 'empieza' && hecho.tipo !== 'entra' && hecho.tipo !== 'falla';
    return trae && ultimo !== null ? [{ valor: ultimo, deBuscar: hecho.tipo === 'encuentra' }] : [];
  });
}

/** Los casos de un COND: los que ya no han valido, el que se mira y los que quedan. */
function losCasos(casos: readonly Expresion[], han: readonly Llegada[], espera: boolean): Cuerpo {
  let mirando = 0;
  let cumplida = false;
  const sabidos = new Map<string, Valor>();
  for (const una of han) {
    if ('valor' in una) sabidos.set(`${mirando}/${cumplida ? 1 : 0}`, una.valor);
    else if (una.cierta) cumplida = true;
    else mirando += 1;
  }
  const pieza = (caso: number, mitad: 0 | 1, expresion: Expresion): Pieza => {
    const valor = sabidos.get(`${caso}/${mitad}`);
    if (valor !== undefined) return conValor(valor);
    if (caso < mirando || (cumplida && caso > mirando)) return sobra(expresion);
    return espera && caso === mirando && mitad === (cumplida ? 1 : 0) ? HUECO : sinHacer(expresion);
  };
  return {
    abre: ['(COND'],
    dentro: casos.map((caso, i) => {
      const [condicion = 'NIL', resultado = 'NIL'] = elementos(caso);
      return [' (', pieza(i, 0, condicion), ' ', pieza(i, 1, resultado), ')'];
    }),
    ahora: Math.min(mirando, casos.length - 1),
    cierra: [')'],
  };
}

/** Una llamada con sus valores. Cuando ya los tiene todos, lo que falta es lo que dé la función. */
function laLlamada(
  orden: Expresion,
  valores: readonly Expresion[],
  han: readonly Llegada[],
  espera: boolean,
): Cuerpo {
  const suyos = han.flatMap((una) => ('valor' in una ? [una] : []));
  const [resultado] = suyos.slice(valores.length).filter(({ deBuscar }) => !deBuscar);
  const final =
    resultado === undefined
      ? espera && suyos.length >= valores.length
        ? HUECO
        : null
      : conValor(resultado.valor);
  return {
    abre: ['(', { como: null, maneras: maneras(orden) }],
    dentro: valores.map((uno, i) => {
      const suyo = suyos[i];
      return [
        ' ',
        suyo !== undefined ? conValor(suyo.valor) : espera && i === suyos.length ? HUECO : sinHacer(uno),
      ];
    }),
    ahora: Math.min(suyos.length, valores.length - 1),
    cierra: [')', ...(final === null ? [] : [' = ', final])],
  };
}

/** Cómo va el cálculo de ese nivel de la pila, en esas letras como mucho. */
export function aMedias({ historia, paso }: Estado, lugar: number, letras: number): readonly Trozo[] {
  const apuntes = historia.apuntes.slice(0, paso);
  const pila = apuntes.at(-1)?.pila ?? [];
  const nivel = pila[lugar];
  if (nivel === undefined) return [];
  const { expresion } = nivel;
  const han = llegadas(apuntes, nivel, lugar);
  const espera = lugar + 1 < pila.length;
  if (esAtomo(expresion) || expresion.car === 'QUOTE' || expresion.car === 'FUNCTION') {
    const [llega] = han;
    const suya = llega !== undefined && 'valor' in llega ? conValor(llega.valor) : sinHacer(expresion);
    return encajar({ abre: [suya], dentro: [], ahora: 0, cierra: [] }, letras);
  }
  const resto = elementos(expresion.cdr);
  return encajar(
    expresion.car === 'COND' ? losCasos(resto, han, espera) : laLlamada(expresion.car, resto, han, espera),
    letras,
  );
}
