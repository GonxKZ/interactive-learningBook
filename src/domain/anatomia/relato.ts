/**
 * Lo que se lee de una pieza al llegar a ella. Lo escribe una persona, apartado por apartado, con cinco marcas:
 *
 *   [palabras](pieza)       lleva a otra pieza de la lámina
 *   [palabras](caso:nombre) hace ocurrir un caso
 *   {obra §2.1, p. 3}       de dónde sale lo que se acaba de decir
 *   *word*                  una palabra en inglés
 *   `código`                lo que se escribe tal cual
 *
 * Las palabras de un enlace pueden llevar código, y entonces los corchetes de dentro son del código.
 *
 * De la pieza que no tiene un relato escrito se encarga `relatoDe`, que lo compone con sus datos.
 */
import type { Cita, IdPieza } from '../compartido/identificadores.ts';
import { numeroEscrito } from '../texto/numeros.ts';
import type { Anatomia, Caso, Cifra, Cuantos, IndiceDeAnatomia, Pieza, Tramo, Vinculo } from './anatomia.ts';
import { LECTURAS } from './relacion.ts';
import { LECTURAS_DE_UNION } from './union.ts';

export interface Apartado {
  /** El primero no lo lleva. */
  readonly titulo?: string;
  readonly parrafos: readonly string[];
}

export interface Relato {
  readonly apartados: readonly Apartado[];
  /** Una pieza que no está dibujada se cuenta mirando esta otra. */
  readonly seVeEn?: IdPieza;
}

export type Trozo =
  | { readonly clase: 'texto' | 'ingles' | 'codigo'; readonly texto: string }
  | { readonly clase: 'pieza' | 'caso'; readonly texto: string; readonly id: string }
  | { readonly clase: 'cita'; readonly obra: string; readonly lugar: string };

const MARCA =
  /\[(?<palabras>(?:`[^`]+`|[^\]`])+)\]\((?<caso>caso:)?(?<id>[^)]+)\)|\{(?<obra>[\w.-]+) (?<lugar>[^}]+)\}|\*(?<ingles>[^*]+)\*|`(?<codigo>[^`]+)`/gu;

export function partir(parrafo: string): readonly Trozo[] {
  const trozos: Trozo[] = [];
  let desde = 0;
  const seguido = (hasta: number): void => {
    const texto = parrafo.slice(desde, hasta);
    const suelta = /[[\]{}*`].{0,40}/u.exec(texto);
    if (suelta !== null) throw new Error(`Hay una marca sin cerrar en «${suelta[0]}»`);
    if (texto !== '') trozos.push({ clase: 'texto', texto });
  };
  for (const hallada of parrafo.matchAll(MARCA)) {
    seguido(hallada.index);
    desde = hallada.index + hallada[0].length;
    const { palabras, caso, id, obra, lugar, ingles, codigo } = hallada.groups ?? {};
    if (palabras !== undefined && id !== undefined) {
      trozos.push({ clase: caso === undefined ? 'pieza' : 'caso', texto: palabras.replaceAll('`', ''), id });
    } else if (obra !== undefined && lugar !== undefined) trozos.push({ clase: 'cita', obra, lugar });
    else if (ingles !== undefined) trozos.push({ clase: 'ingles', texto: ingles });
    else if (codigo !== undefined) trozos.push({ clase: 'codigo', texto: codigo });
  }
  seguido(parrafo.length);
  return trozos;
}

/** A dónde se puede ir desde un relato, sin repetir. */
export function destinosDe({ apartados }: Relato): {
  readonly piezas: readonly IdPieza[];
  readonly casos: readonly string[];
} {
  const trozos = apartados.flatMap(({ parrafos }) => parrafos.flatMap(partir));
  const de = (clase: 'pieza' | 'caso'): readonly string[] => [
    ...new Set(trozos.flatMap((trozo) => (trozo.clase === clase ? [trozo.id] : []))),
  ];
  return { piezas: de('pieza'), casos: de('caso') };
}

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
const conPunto = (texto: string): string => (/[.?!…]$/u.test(texto) ? texto : `${texto}.`);
const citar = (cita: Cita | undefined): string =>
  cita === undefined ? '' : `{${cita.recurso} ${cita.lugar}}`;

/** Dentro de las palabras de un enlace, de todas las marcas solo cabe el código. */
const sinMarcas = (nombre: string): string =>
  nombre.replaceAll(/(`[^`]+`)|[`*[\]]/gu, (_, codigo: string | undefined) => codigo ?? '');

function deUnCaso({ cuando, pasa, cita, recorrido }: Caso): string {
  const situacion = recorrido === undefined ? cuando : `[${sinMarcas(cuando)}](caso:${recorrido})`;
  return `${conPunto(situacion)} ${pasa}${citar(cita)}`;
}

/** «64 conjuntos × 8 vías × 64 bytes». */
export const escribirCabida = (cabida: readonly Cuantos[]): string =>
  cabida.map(({ cuantos, de }) => `${numeroEscrito(cuantos)} ${de}`).join(' × ');

/** «6 a 11», o «3» si ocupa un solo sitio. */
export const escribirTramo = ({ desde, hasta }: Tramo): string =>
  desde === hasta ? String(desde) : `${String(desde)} a ${String(hasta)}`;

function deUnaCifra({ nombre, valor, matiz, cita }: Cifra): string {
  return `${conPunto(`${nombre}: ${valor}${matiz === undefined ? '' : `, ${matiz}`}`)}${citar(cita)}`;
}

/** Una pieza de otra lámina se cuenta en la suya: aquí solo se dice qué las une. */
function deUnVinculo({ relacion, otra, lamina, sentido }: Vinculo, indice: IndiceDeAnatomia): string {
  const vecina = lamina === null ? indice.pieza(otra) : null;
  if (vecina === null) return `${conPunto(relacion.explicacion)}${citar(relacion.cita)}`;
  const { directa, inversa } = LECTURAS[relacion.tipo];
  const verbo = conMayuscula(sentido === 'sale' ? directa : inversa);
  const nombre = `[${sinMarcas(vecina.nombre)}](${vecina.id})`;
  return `${verbo} ${nombre}. ${conPunto(relacion.explicacion)}${citar(relacion.cita)}`;
}

function deSuUnion({ union }: Pieza, indice: IndiceDeAnatomia): readonly string[] {
  const vecina = union === undefined ? null : indice.pieza(union.a);
  if (union === undefined || vecina === null) return [];
  const nombre = `[${sinMarcas(vecina.nombre)}](${vecina.id})`;
  return [`${LECTURAS_DE_UNION[union.con]} ${nombre}. ${conPunto(union.explicacion)}`];
}

/** El relato de una pieza, compuesto con lo que dicen sus datos. */
export function relatoDe(pieza: Pieza, indice: IndiceDeAnatomia): Relato {
  const { id, queEs, porQue, familia, detalle = [], casos = [], cifras = [], sinElla, cita } = pieza;
  const { ocupa, cabida } = pieza;
  const iguales =
    familia === undefined
      ? []
      : [`Hay ${familia.cuantas} iguales, que se distinguen por ${conPunto(familia.seDistinguenPor)}`];
  const apartado = (titulo: string, parrafos: readonly string[]): readonly Apartado[] =>
    parrafos.length === 0 ? [] : [{ titulo, parrafos }];
  return {
    apartados: [
      { parrafos: [`${queEs}${citar(cita)}`, ...iguales] },
      ...apartado('Por qué está', [porQue, ...detalle]),
      ...apartado('Según lo que pase', casos.map(deUnCaso)),
      ...apartado('Con qué está unida', [
        ...deSuUnion(pieza, indice),
        ...indice.vinculos(id).map((vinculo) => deUnVinculo(vinculo, indice)),
      ]),
      ...apartado('En cifras', [
        ...(ocupa === undefined ? [] : [`${conMayuscula(ocupa.regla)}: ${escribirTramo(ocupa)}.`]),
        ...(cabida === undefined ? [] : [`Dentro caben: ${escribirCabida(cabida)}.`]),
        ...cifras.map(deUnaCifra),
      ]),
      ...apartado('Si faltara', sinElla === undefined ? [] : [sinElla]),
    ],
  };
}

/** Lo que está mal en un relato: una marca a medias, o un enlace a una pieza o a un caso que no existen. */
export function defectosDeRelato(
  relato: Relato,
  { piezas, recorridos }: Pick<Anatomia, 'piezas' | 'recorridos'>,
): readonly string[] {
  const destinos = destinosDe(relato);
  return [
    ...destinos.piezas
      .filter((destino) => !piezas.some(({ id }) => id === destino))
      .map((destino) => `Lleva a la pieza «${destino}», que no existe`),
    ...destinos.casos
      .filter((destino) => !recorridos.some(({ id }) => id === destino))
      .map((destino) => `Hace ocurrir «${destino}», que no es ningún recorrido`),
  ];
}
