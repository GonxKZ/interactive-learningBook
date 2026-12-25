/** A qué altura va cada página y cada marco, qué se marca de lo que acaba de pasar y qué viaja en cada paso. */
import type { Estado, Quien, Suceso } from '#dominio/instrumentos/ins-contador-de-fallos/motor.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export const idDePagina = (quien: Quien, pagina: number): string => `${quien}/pagina-${pagina}`;
export const idDeMarco = (marco: number): string => `ram/marco-${marco}`;

/** El marco de los ceros va debajo de los demás y un poco aparte, porque no se reparte. */
const APARTE = 0.5;

/** Lo que mide la columna de marcos, contando en renglones. */
export const altoDe = (marcos: number): number => marcos + APARTE;

/** El centro de la entrada de una página, en renglones desde arriba. La 0 queda enfrente del marco 1. */
export const alturaDePagina = (pagina: number): number => pagina + 0.5;

export const alturaDeMarco = (marco: number, marcos: number): number =>
  marco === 0 ? altoDe(marcos) - 0.5 : marco - 0.5;

/** De un lado a otro, saliendo y llegando en horizontal. */
export const curva = (de: number, a: number, ancho: number): string =>
  `M0 ${de}C${ancho / 2} ${de} ${ancho / 2} ${a} ${ancho} ${a}`;

/** Los palotes de una cuenta hecha a mano, de cinco en cinco. */
export function palotes(cuantos: number): readonly number[] {
  const enteros = Math.floor(cuantos / 5);
  return [...Array.from({ length: enteros }, () => 5), ...(cuantos % 5 === 0 ? [] : [cuantos % 5])];
}

export interface Ahora {
  /** La entrada con la que se ha hecho algo. */
  readonly pagina: string | null;
  readonly conFallo: boolean;
  /** Los dos marcos de una copia. */
  readonly copia: { readonly quien: Quien; readonly de: number; readonly a: number } | null;
}

/** Lo que ha pasado en el paso que se está viendo. */
export function loDeAhora(sucesos: readonly Suceso[]): Ahora {
  const acceso = sucesos.find((suceso) => suceso.tipo === 'acceso');
  const copia = sucesos.find((suceso) => suceso.tipo === 'copia');
  return {
    pagina: acceso === undefined ? null : idDePagina(acceso.proceso, acceso.pagina),
    conFallo: sucesos.some(({ tipo }) => tipo === 'fallo'),
    copia: copia === undefined ? null : { quien: copia.proceso, de: copia.de, a: copia.a },
  };
}

/** La tabla va del padre al hijo, la copia, de un marco a otro, y el dato, entre la página y su marco. */
export function viajesDe({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  const hayCopia = sucesos.some(({ tipo }) => tipo === 'copia');
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'comparte' || suceso.tipo === 'copia-todo') {
      return [{ desde: 'padre', hacia: 'hijo', que: 'su tabla' }];
    }
    if (suceso.tipo === 'copia') {
      const [desde, hacia] = [idDeMarco(suceso.de), idDeMarco(suceso.a)];
      return [{ desde, hacia, que: '4096 bytes', tramo: [0, 0.55] }];
    }
    if (suceso.tipo !== 'acceso') return [];
    const [pagina, marco] = [idDePagina(suceso.proceso, suceso.pagina), idDeMarco(suceso.marco)];
    const [desde, hacia] = suceso.acceso === 'leer' ? [marco, pagina] : [pagina, marco];
    return [{ desde, hacia, que: String(suceso.valor), tramo: [hayCopia ? 0.55 : 0.1, 0.95] }];
  });
}

/** Quién escribió lo que hay en un marco: el padre pone siempre un 1 y el hijo, un 2. */
export const deQuienEs = (valor: number): Quien | null =>
  valor === 1 ? 'padre' : valor === 2 ? 'hijo' : null;

export const marcosOcupados = ({ marcos }: Estado): number =>
  marcos.filter(({ usos }, marco) => marco > 0 && usos > 0).length;
