/** Dónde cae cada bloque sobre la tira, qué arco une a los que se esperan y la cuenta que da la pareja. */
import { KIB_POR_PAGINA, kibDe, paginasDe, pareja } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import type { Bloque } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { ORDEN_MAXIMO, empiezaEn, idDeBloque } from '#dominio/instrumentos/ins-sistema-buddy/palabras.ts';

export const PAGINAS = paginasDe(ORDEN_MAXIMO);

/**
 * La tira se dibuja entera en un renglón o partida en dos, como una frase larga. Lo que mide cada parte de un renglón
 * está en la misma unidad que en la hoja de estilos, y a lo ancho todo se cuenta en páginas.
 */
export interface Tirada {
  readonly porRenglon: number;
  /** El aire de encima, por donde van los arcos. */
  readonly aire: number;
  readonly papel: number;
  readonly regla: number;
}

export const DE_UNA_VEZ: Tirada = { porRenglon: PAGINAS, aire: 2, papel: 2, regla: 1 };
export const EN_DOS: Tirada = { porRenglon: PAGINAS / 2, aire: 1, papel: 2, regla: 1 };

const altoDe = ({ aire, papel, regla }: Tirada): number => aire + papel + regla;

/** El lienzo de los trazos: tantas páginas de ancho como caben en un renglón. */
export const lienzoDe = (tirada: Tirada): string =>
  `0 0 ${tirada.porRenglon} ${(PAGINAS / tirada.porRenglon) * altoDe(tirada)}`;

const redondear = (numero: number): number => Math.round(numero * 1000) / 1000;

/** La punta de una flecha que llega a un sitio, hacia abajo o hacia arriba. */
function punta(x: number, y: number, haciaAbajo: boolean, { porRenglon }: Tirada): string {
  const [ancho, alto] = porRenglon === PAGINAS ? [0.14, 0.2] : [0.16, 0.3];
  const atras = redondear(haciaAbajo ? y - alto : y + alto);
  return `M${redondear(x - ancho)} ${atras}L${x} ${y}L${redondear(x + ancho)} ${atras}`;
}

/** Un sitio debajo de un bloque en el que la regla no lleva nada escrito: los números van en las páginas pares. */
function entreNumeros({ inicio, orden }: Bloque, { porRenglon }: Tirada): number {
  const lugar = inicio % porRenglon;
  if (orden === 0) return lugar + (lugar % 2 === 0 ? 0.85 : 0.5);
  return lugar + 2 * Math.floor(paginasDe(orden) / 4) + 1.5;
}

/** El camino de un bloque que espera hasta el que le hace esperar, por encima de la tira. */
export function arcoEntre(espera: Bloque, esperado: Bloque, tirada: Tirada): string {
  const { porRenglon, aire, papel } = tirada;
  const renglonDe = ({ inicio }: Bloque): number => Math.floor(inicio / porRenglon);
  const centroDe = ({ inicio, orden }: Bloque): number => (inicio % porRenglon) + paginasDe(orden) / 2;
  const cimaDe = (bloque: Bloque): number => renglonDe(bloque) * altoDe(tirada) + aire;
  const [sale, desde, hasta] = [centroDe(espera), cimaDe(espera), cimaDe(esperado)];
  if (desde !== hasta) {
    // En el otro renglón: cruza la regla recto y sin pisar ningún número, y se tuerce en el aire que hay debajo.
    const baja = desde < hasta;
    const frontera = altoDe(tirada);
    const medio = frontera + aire / 2;
    const [arriba, abajo] = baja ? [espera, esperado] : [esperado, espera];
    const [porArriba, porAbajo] = [entreNumeros(arriba, tirada), centroDe(abajo)];
    const [cima, fondo] = [cimaDe(arriba) + papel, cimaDe(abajo)];
    return baja
      ? `M${porArriba} ${cima}V${frontera}C${porArriba} ${medio} ${porAbajo} ${medio} ${porAbajo} ${fondo}${punta(porAbajo, fondo, true, tirada)}`
      : `M${porAbajo} ${fondo}C${porAbajo} ${medio} ${porArriba} ${medio} ${porArriba} ${frontera}L${porArriba} ${cima}${punta(porArriba, cima, false, tirada)}`;
  }
  const lado = Math.sign(espera.inicio - esperado.inicio);
  // Los que vienen de más lejos llegan por fuera, y así no se cruzan.
  const llega = redondear(
    centroDe(esperado) + lado * paginasDe(esperado.orden) * (0.18 - 0.13 * espera.orden),
  );
  // Un arco sube tres cuartos de lo que se separan sus asas.
  const asa = redondear(desde - (aire * (0.45 + 0.17 * espera.orden)) / 0.75);
  return `M${sale} ${desde}C${sale} ${asa} ${llega} ${asa} ${llega} ${desde}${punta(llega, desde, true, tirada)}`;
}

export interface Espera {
  readonly espera: Bloque;
  readonly esperado: Bloque;
}

/** Cada hueco, con el bloque que le impide juntarse. Si se esperan los dos, la flecha sale del segundo. */
export function esperasDe(
  bloques: readonly Bloque[],
  hacia: (bloque: Bloque) => string | undefined,
): readonly Espera[] {
  const todas = bloques.flatMap((espera) => {
    const esperado = bloques.find((otro) => idDeBloque(otro) === hacia(espera));
    return esperado === undefined ? [] : [{ espera, esperado }];
  });
  return todas.filter(
    ({ espera, esperado }) =>
      espera.inicio > esperado.inicio ||
      !todas.some((otra) => otra.espera === esperado && otra.esperado === espera),
  );
}

/** Cuántas veces se puede doblar la tira hasta llegar a esa raya: la del medio es la más larga. */
export function rayaEn(pagina: number): number {
  if (pagina % PAGINAS === 0) return ORDEN_MAXIMO;
  let orden = 0;
  while (pagina % paginasDe(orden + 1) === 0) orden += 1;
  return orden;
}

/** La regla de debajo: una raya por página, más larga cuanto mayor es el bloque que puede empezar en ella. */
export function reglaDe(tirada: Tirada): string {
  const { porRenglon, aire, papel, regla } = tirada;
  const rayas: string[] = [];
  for (let renglon = 0; renglon < PAGINAS / porRenglon; renglon += 1) {
    const cima = renglon * altoDe(tirada) + aire + papel;
    for (let lugar = 0; lugar <= porRenglon; lugar += 1) {
      const largo = regla * (0.18 + 0.2 * rayaEn(renglon * porRenglon + lugar));
      rayas.push(`M${lugar} ${cima}V${redondear(cima + Math.min(regla, largo))}`);
    }
  }
  return rayas.join('');
}

/** La cuenta de la pareja: dónde empieza cada una, en binario, y el bit que las distingue. */
export interface Cuenta {
  readonly bloque: Bloque;
  readonly mide: number;
  readonly empieza: number;
  readonly suya: number;
  /** El lugar del bit que cambia, contando desde la izquierda. */
  readonly cambia: number;
}

const BITS = Math.log2(kibDe(ORDEN_MAXIMO));

export const enBinario = (kib: number): string => kib.toString(2).padStart(BITS, '0');

export function cuentaDe(bloque: Bloque): Cuenta | null {
  if (bloque.orden === ORDEN_MAXIMO) return null;
  const mide = kibDe(bloque.orden);
  return {
    bloque,
    mide,
    empieza: empiezaEn(bloque.inicio),
    suya: empiezaEn(pareja(bloque.inicio, bloque.orden)),
    cambia: BITS - 1 - Math.log2(mide),
  };
}

/** De qué bloque se hace la cuenta: del que se mira y, si no, del que se está juntando o del último que ha cambiado. */
export function deQuien(
  { bloques, tarea }: Estado,
  sucesos: readonly Suceso[],
  mirado: Bloque | undefined,
): Bloque | undefined {
  if (mirado !== undefined) return mirado;
  const enElSitio = (inicio: number | undefined): Bloque | undefined =>
    bloques.find((bloque) => bloque.inicio === inicio);
  if (tarea?.tipo === 'juntar') return enElSitio(tarea.inicio);
  const ultimo = sucesos.findLast((suceso) => 'bloque' in suceso);
  return enElSitio(ultimo?.bloque.inicio ?? 0);
}

/** Qué parte de lo que mide usa quien lo tiene, en tanto por ciento. */
export const usado = ({ orden, dueno }: Bloque): number =>
  dueno === null ? 0 : (dueno.kib / kibDe(orden)) * 100;

/** Dónde empiezan los huecos de un orden, en KiB. */
export const huecosDe = (bloques: readonly Bloque[], orden: number): readonly number[] =>
  bloques
    .filter((bloque) => bloque.dueno === null && bloque.orden === orden)
    .map(({ inicio }) => empiezaEn(inicio));

/** Los números de la regla, cada dos páginas. */
export const NUMEROS: readonly { readonly pagina: number; readonly kib: number }[] = Array.from(
  { length: PAGINAS / 2 },
  (_, lugar) => ({ pagina: lugar * 2, kib: lugar * 2 * KIB_POR_PAGINA }),
);
