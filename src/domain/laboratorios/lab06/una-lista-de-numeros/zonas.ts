/** Las zonas en las que hay números, partidas en líneas de caché de 64 bytes. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Franja } from './estado.ts';
import { direccionDeElemento, yaEstabaHecha } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import type { Lista, Numero } from './tipos.ts';

/** El arreglo, los números sueltos que ha creado el programa y las cajas que Java ya tenía hechas. */
export const ZONAS = ['arreglo', 'sueltos', 'hechas'] as const;
export type Zona = (typeof ZONAS)[number];

export interface EnLinea {
  readonly id: IdPieza;
  /** El primer puesto que lleva a él. */
  readonly puesto: number;
}

const LINEA = 64;

/** Dónde empieza la línea de caché en la que cae una dirección. */
export const lineaDe = (direccion: number): number => LINEA * Math.floor(direccion / LINEA);

/** Las cajas que ya existían son una por número, así que se llaman por su número y no por su puesto. */
export const estaEntreLasHechas = ({ lenguaje }: Lista, numero: Numero): numero is number =>
  lenguaje === 'java' && numero !== null && yaEstabaHecha(numero);

/** Un identificador no puede llevar un signo delante de una cifra. */
const PREFIJO_NEGATIVO = 'menos-';
const escribirClave = (numero: number): string =>
  numero < 0 ? `${PREFIJO_NEGATIVO}${-numero}` : String(numero);

/** El número que hay en un identificador, o nulo si no está escrito como lo escribe la mesa. */
export function leerClave(texto: string): number | null {
  const valor = Number(texto.replace(PREFIJO_NEGATIVO, '-'));
  return Number.isSafeInteger(valor) && escribirClave(valor) === texto ? valor : null;
}

export const idDeSuelto = (franja: IdPieza, lista: Lista, puesto: number, numero: Numero): IdPieza =>
  estaEntreLasHechas(lista, numero)
    ? `${franja}/hecha/${escribirClave(numero)}`
    : `${franja}/suelto/${puesto}`;

export const idDeLinea = (franja: IdPieza, zona: Zona, direccion: number): IdPieza =>
  `${franja}/${zona}/${lineaDe(direccion).toString(16)}`;

type Reparto = Readonly<Record<Zona, ReadonlyMap<number, readonly EnLinea[]>>>;

function repartir({ id, lista, memoria }: Franja, numeros: readonly Numero[]): Reparto {
  const enSitio = (puestos: readonly { readonly puesto: number; readonly sitio: number }[], zona: Zona) =>
    new Map(
      [
        ...Map.groupBy(
          puestos.toSorted((uno, otro) => uno.sitio - otro.sitio),
          ({ sitio }) => lineaDe(sitio),
        ),
      ].map(([linea, dentro]): [number, readonly EnLinea[]] => [
        linea,
        dentro.map(({ puesto }) => ({
          id:
            zona === 'arreglo'
              ? `${id}/elemento/${puesto}`
              : idDeSuelto(id, lista, puesto, numeros[puesto] ?? null),
          puesto,
        })),
      ]),
    );
  // Dos puestos con el mismo número pequeño comparten caja: solo cuenta el primero.
  const sueltos = memoria.sitios.flatMap((sitio, puesto) =>
    sitio === null || memoria.sitios.indexOf(sitio) !== puesto ? [] : [{ puesto, sitio }],
  );
  const { hechas = [], nuevas = [] } = Object.groupBy(sueltos, ({ puesto }) =>
    estaEntreLasHechas(lista, numeros[puesto] ?? null) ? 'hechas' : 'nuevas',
  );
  const elementos = numeros.map((_, puesto) => ({ puesto, sitio: direccionDeElemento(memoria, puesto) }));
  return {
    arreglo: enSitio(elementos, 'arreglo'),
    sueltos: enSitio(nuevas, 'sueltos'),
    hechas: enSitio(hechas, 'hechas'),
  };
}

/**
 * El reparto no cambia mientras no cambie la memoria, y al mirar mil números se pregunta por él mil veces.
 * Guardarlo aquí evita llevarlo en el estado, que tendría que copiarlo en cada paso.
 */
const YA_REPARTIDAS = new WeakMap<Memoria, Reparto>();

/** Lo que hay en cada línea de una zona, por orden de dirección. */
export function lineasDe(franja: Franja, numeros: readonly Numero[], zona: Zona): Reparto[Zona] {
  const guardado = YA_REPARTIDAS.get(franja.memoria);
  if (guardado !== undefined) return guardado[zona];
  const reparto = repartir(franja, numeros);
  YA_REPARTIDAS.set(franja.memoria, reparto);
  return reparto[zona];
}
