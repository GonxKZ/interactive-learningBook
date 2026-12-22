/**
 * La anatomía de una lámina, leída de la leyenda que ya está en la página: las fichas, los vínculos y
 * los recorridos. Así los datos no viajan dos veces, y lo que se explora es lo mismo que se lee.
 */
import type {
  Anatomia,
  Cuantos,
  Lugar,
  PasoDeRecorrido,
  Pieza,
  Recorrido,
} from '#dominio/anatomia/anatomia.ts';
import { TIPOS_DE_RELACION } from '#dominio/anatomia/relacion.ts';
import type { Relacion, TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import type { IdLamina } from '#dominio/compartido/identificadores.ts';
import { CATEGORIAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';

export const esTipo = (texto: string | undefined): texto is TipoDeRelacion =>
  TIPOS_DE_RELACION.some((tipo) => tipo === texto);
const esIdLamina = (texto: string | undefined): texto is IdLamina => texto?.startsWith('lam-') === true;
const esCategoria = (texto: string | undefined): texto is CategoriaEpistemica =>
  CATEGORIAS_EPISTEMICAS.some((categoria) => categoria === texto);

const textoDe = (raiz: Element, selector: string): string =>
  raiz.querySelector(selector)?.textContent.trim() ?? '';

const esHexadecimal = (texto: string): texto is `0x${string}` => texto.startsWith('0x');
const leerLugar = (texto: string): Lugar => (esHexadecimal(texto) ? texto : Number(texto));

/** «64 conjuntos|8 vías». */
function leerCabida(texto: string): Pick<Pieza, 'cabida'> {
  const [primero, ...resto] = texto.split('|').map((uno): Cuantos => {
    const [cuantos = '', ...de] = uno.split(' ');
    return { cuantos: Number(cuantos), de: de.join(' ') };
  });
  return primero === undefined ? {} : { cabida: [primero, ...resto] };
}

/** Cuántas hay, cuánto les cabe y qué trozo ocupan: lo que un dibujo enseña a escala. */
function leerMedidas(ficha: HTMLElement): Partial<Pieza> {
  const { cuantas, cabida, regla, desde, hasta } = ficha.dataset;
  const seDistinguenPor = textoDe(ficha, '.ficha__se-distinguen');
  return {
    ...(cuantas === undefined ? {} : { familia: { cuantas: Number(cuantas), seDistinguenPor } }),
    ...(cabida === undefined ? {} : leerCabida(cabida)),
    ...(regla === undefined || desde === undefined || hasta === undefined
      ? {}
      : { ocupa: { regla, desde: leerLugar(desde), hasta: leerLugar(hasta) } }),
  };
}

function leerPieza(ficha: HTMLElement): readonly Pieza[] {
  const { pieza: id, padre = '' } = ficha.dataset;
  const categoria = ficha.querySelector<HTMLElement>('.ficha__clase')?.dataset['categoria'];
  if (id === undefined || !esCategoria(categoria)) return [];
  return [
    {
      id,
      padre: padre === '' ? null : padre,
      nombre: textoDe(ficha, '.ficha__nombre'),
      categoria,
      queEs: textoDe(ficha, '.ficha__que-es'),
      porQue: textoDe(ficha, '.ficha__por-que'),
      ...leerMedidas(ficha),
    },
  ];
}

function leerRelacion(elemento: HTMLElement): Relacion | null {
  const { tipo, desde, hacia, enLamina, matiz, grupo, minimo } = elemento.dataset;
  if (!esTipo(tipo) || desde === undefined || hacia === undefined) return null;
  return {
    tipo,
    desde,
    hacia,
    explicacion: textoDe(elemento, '.vinculo-en-ficha__explicacion'),
    ...(esIdLamina(enLamina) ? { enLamina } : {}),
    ...(matiz === undefined ? {} : { matiz }),
    ...(grupo === undefined ? {} : { quorum: { grupo, minimo: Number(minimo) } }),
  };
}

function leerRecorrido(recorrido: HTMLElement): readonly Recorrido[] {
  const [primero, segundo, ...resto] = [...recorrido.querySelectorAll<HTMLElement>('li[data-pieza]')].map(
    (paso): PasoDeRecorrido => ({ pieza: paso.dataset['pieza'] ?? '', texto: paso.textContent.trim() }),
  );
  const id = recorrido.dataset['recorrido'];
  if (id === undefined || primero === undefined || segundo === undefined) return [];
  return [{ id, titulo: textoDe(recorrido, '.recorrido__titulo'), pasos: [primero, segundo, ...resto] }];
}

export function leerAnatomia(raiz: Element): Anatomia {
  // Una relación sale en las fichas de sus dos piezas, siempre con el mismo número.
  const relaciones = new Map<number, Relacion>();
  for (const elemento of raiz.querySelectorAll<HTMLElement>('.vinculo-en-ficha[data-relacion]')) {
    const relacion = leerRelacion(elemento);
    if (relacion !== null) relaciones.set(Number(elemento.dataset['relacion']), relacion);
  }
  return {
    piezas: [...raiz.querySelectorAll<HTMLElement>('.ficha[data-pieza]')].flatMap(leerPieza),
    relaciones: [...relaciones].sort(([a], [b]) => a - b).map(([, relacion]) => relacion),
    recorridos: [...raiz.querySelectorAll<HTMLElement>('.recorrido[data-recorrido]')].flatMap(leerRecorrido),
  };
}
