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
import type { Anatomia, Caso, Cifra, IndiceDeAnatomia, Pieza } from './anatomia.ts';
import { juntarVinculos, nombreEntre } from './juntos.ts';
import type { Juntos } from './juntos.ts';
import type { Matiz } from './relacion.ts';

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

function deUnaCifra({ nombre, valor, matiz, cita }: Cifra): string {
  return `${conPunto(`${nombre}: ${valor}${matiz === undefined ? '' : `, ${matiz}`}`)}${citar(cita)}`;
}

/** «a», «a y b», «a, b y c»; delante de una i se dice «e», y detrás de otra enumeración va una coma. */
function enSerie(partes: readonly string[], conComa = false): string {
  const ultima = partes.at(-1) ?? '';
  if (partes.length < 2) return ultima;
  const union = /^[[`]*h?i(?![aeou])/iu.test(ultima) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')}${conComa ? ',' : ''} ${union} ${ultima}`;
}

/** Una pieza de otra lámina se cuenta en la suya: aquí solo se dice qué las une. */
function deUnosVinculos(
  { vinculo: { relacion, lamina }, lecturas }: Juntos,
  deQuien: Pieza,
  indice: IndiceDeAnatomia,
): string {
  const porQue = `${conPunto(relacion.explicacion)}${citar(relacion.cita)}`;
  if (lamina !== null) return porQue;
  const nombradas = [deQuien.id, ...lecturas.flatMap(({ otras }) => otras)];
  const enlace = (otra: IdPieza): readonly string[] => {
    const pieza = indice.pieza(otra);
    return pieza === null ? [] : [`[${sinMarcas(nombreEntre(pieza, nombradas, indice))}](${otra})`];
  };
  const frases = lecturas.map(({ verbo, otras }) => `${verbo} ${enSerie(otras.flatMap(enlace))}`);
  const conComa = lecturas.slice(0, -1).some(({ otras }) => otras.length > 1);
  return `${conMayuscula(enSerie(frases, conComa))}. ${porQue}`;
}

/** El relato de una pieza, compuesto con lo que dicen sus datos. Los matices son los que declara su lámina. */
export function relatoDe(pieza: Pieza, indice: IndiceDeAnatomia, matices: readonly Matiz[] = []): Relato {
  const { id, queEs, porQue, familia, detalle = [], casos = [], cifras = [], sinElla, cita } = pieza;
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
      ...apartado(
        'Con qué está unida',
        juntarVinculos(indice.vinculos(id), matices).map((grupo) => deUnosVinculos(grupo, pieza, indice)),
      ),
      ...apartado('En cifras', cifras.map(deUnaCifra)),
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
