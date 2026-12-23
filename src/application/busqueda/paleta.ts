/**
 * Lo que pasa en el buscador mientras el lector lo tiene abierto: qué ha escrito, qué han contestado, qué
 * ficha tiene elegida. Es una función del estado y de lo que ocurre, sin navegador.
 *
 * Cada cambio de lo que se busca abre un turno. Las respuestas dicen de qué turno son, y la de un turno
 * pasado se tira: así una que llega tarde nunca pisa a una más nueva. Mientras contestan sigue a la vista lo
 * anterior, y la lista no parpadea.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Consulta, Hallazgo } from './buscador.ts';
import { NOMBRE_DEL_CAJON, cajonDe, clasesDe, fundir, repartir } from './cajones.ts';
import type { Cajon, Monton } from './cajones.ts';
import { buscarOrdenes, conArticulo, soloOrdenes } from './ordenes.ts';
import type { Orden } from './ordenes.ts';
import type { Reciente } from './recientes.ts';

export type Ficha =
  | { readonly tipo: 'hallazgo'; readonly clave: string; readonly hallazgo: Hallazgo }
  | { readonly tipo: 'orden'; readonly clave: string; readonly orden: Orden }
  /** Ver todo lo que hay en un cajón en el que no caben todas. */
  | { readonly tipo: 'mas'; readonly clave: string; readonly cajon: Cajon };

export interface Separador {
  readonly id: string;
  readonly nombre: string;
  readonly fichas: readonly Ficha[];
}

export interface Paleta {
  readonly ordenes: readonly Orden[];
  readonly recientes: readonly Reciente[];
  readonly texto: string;
  /** Si solo se busca en un cajón, cuál. */
  readonly cajon: Cajon | null;
  readonly turno: number;
  /** El último turno al que han contestado los nombres. */
  readonly contestado: number;
  readonly montones: readonly Monton[];
  readonly delTexto: readonly Hallazgo[];
  /** De qué turno es lo encontrado en el texto, que tarda más que los nombres. */
  readonly turnoDelTexto: number;
  readonly elegida: string | null;
  /** El lector ha elegido esa ficha: no es la primera porque sí. */
  readonly aMano: boolean;
}

export type SucesoDePaleta =
  | { readonly tipo: 'escribir'; readonly texto: string }
  | { readonly tipo: 'filtrar'; readonly cajon: Cajon | null }
  | { readonly tipo: 'nombres'; readonly turno: number; readonly hallazgos: readonly Hallazgo[] }
  | { readonly tipo: 'texto-completo'; readonly turno: number; readonly hallazgos: readonly Hallazgo[] }
  /** Fichas adelante o atrás. */
  | { readonly tipo: 'mover'; readonly pasos: number }
  /** Al principio del separador siguiente o del anterior. */
  | { readonly tipo: 'saltar'; readonly pasos: 1 | -1 }
  | { readonly tipo: 'elegir'; readonly clave: string };

/** Cuántas fichas se ven de cada cajón cuando se busca en todos. */
export const POR_CAJON = 5;
const MAXIMO = 60;

const comoFicha = (hallazgo: Hallazgo): Ficha => ({ tipo: 'hallazgo', clave: hallazgo.elemento, hallazgo });
const comoOrden = (orden: Orden): Ficha => ({ tipo: 'orden', clave: `orden:${orden.id}`, orden });
const deReciente = (reciente: Reciente): Ficha =>
  comoFicha({
    ...reciente,
    coincidencia: 'titulo',
    extracto: [{ texto: reciente.titulo, coincide: false }],
  });

/** Lo que hay que preguntar, o `null` si no se busca nada. */
export function consultaDe({ texto, cajon }: Paleta): Consulta | null {
  if (texto.trim() === '' || soloOrdenes(texto)) return null;
  return { texto, clases: cajon === null ? [] : clasesDe(cajon), maximo: MAXIMO };
}

/** Falta la respuesta a lo último que se ha escrito: lo que se ve es de antes. */
export function esperando(paleta: Paleta): boolean {
  return consultaDe(paleta) !== null && paleta.contestado < paleta.turno;
}

function enReposo({ cajon, ordenes, recientes }: Paleta): readonly Separador[] {
  if (cajon !== null) return [];
  // Debajo de «Buscar solo en» basta con decir dónde.
  const donde = ordenes.flatMap((orden) =>
    orden.cajon === undefined ? [] : [comoOrden({ ...orden, titulo: conArticulo(orden.cajon) })],
  );
  const demas = ordenes.filter(({ cajon: suyo }) => suyo === undefined);
  return [
    { id: 'recientes', nombre: 'Lo último que buscaste', fichas: recientes.map(deReciente) },
    { id: 'ordenes', nombre: 'También puedes', fichas: demas.map(comoOrden) },
    { id: 'cajones', nombre: 'Buscar solo en', fichas: donde },
  ];
}

/**
 * Las obras son la mitad de lo que ocupa el índice y casi nunca son lo que se busca, así que se traen cuando
 * alguien las pide. Al final de lo que se encuentra se dice que se puede seguir por ahí.
 */
function enLaBiblioteca(paleta: Paleta): readonly Separador[] {
  const yaSalen = paleta.montones.some(({ cajon }) => cajon === 'biblioteca');
  if (paleta.cajon !== null || yaSalen || consultaDe(paleta) === null || esperando(paleta)) return [];
  const seguir: Ficha = { tipo: 'mas', clave: 'mas:biblioteca', cajon: 'biblioteca' };
  return [{ id: 'biblioteca', nombre: NOMBRE_DEL_CAJON.biblioteca, fichas: [seguir] }];
}

/** Todo lo que se ve, en su orden. */
export function separadoresDe(paleta: Paleta): readonly Separador[] {
  const { texto, cajon, montones, delTexto, ordenes } = paleta;
  const pedidas = cajon === null ? buscarOrdenes(texto, ordenes) : [];
  const conOrdenes: Separador = { id: 'ordenes', nombre: 'Órdenes', fichas: pedidas.map(comoOrden) };
  const [primero, ...demas] = montones.map(({ cajon: suyo, hallazgos, hayMas }): Separador => ({
    id: suyo,
    nombre: NOMBRE_DEL_CAJON[suyo],
    fichas: [
      ...hallazgos.map(comoFicha),
      ...(hayMas ? [{ tipo: 'mas', clave: `mas:${suyo}`, cajon: suyo } as const] : []),
    ],
  }));
  const vistos = new Set(montones.flatMap(({ hallazgos }) => hallazgos.map(({ elemento }) => elemento)));
  const nuevos = delTexto.filter(({ elemento }) => !vistos.has(elemento));
  const todos =
    texto.trim() === ''
      ? enReposo(paleta)
      : [
          ...(primero === undefined ? [] : [primero]),
          conOrdenes,
          ...demas,
          { id: 'texto', nombre: 'En el texto', fichas: nuevos.map(comoFicha) },
          ...enLaBiblioteca(paleta),
        ];
  return todos.filter(({ fichas }) => fichas.length > 0);
}

const fichasDe = (paleta: Paleta): readonly Ficha[] => separadoresDe(paleta).flatMap(({ fichas }) => fichas);

export function fichaElegida(paleta: Paleta): Ficha | null {
  return fichasDe(paleta).find(({ clave }) => clave === paleta.elegida) ?? null;
}

export const SIN_RESULTADOS = 'Ningún resultado';

/** Cuántos resultados hay, para quien no ve la lista. Vacío mientras no se sabe. */
export function anuncioDe(paleta: Paleta): string {
  if (paleta.texto.trim() === '' || esperando(paleta)) return '';
  const cuantos = fichasDe(paleta).filter(({ tipo }) => tipo !== 'mas').length;
  if (cuantos === 0) return SIN_RESULTADOS;
  return cuantos === 1 ? '1 resultado' : `${cuantos} resultados`;
}

/** Deja elegida la que eligió el lector, si sigue ahí, y si no la primera. */
function asentar(paleta: Paleta): Paleta {
  const fichas = fichasDe(paleta);
  if (paleta.aMano && fichas.some(({ clave }) => clave === paleta.elegida)) return paleta;
  return { ...paleta, elegida: fichas[0]?.clave ?? null, aMano: false };
}

/** Empieza otro turno. Si ya no hay nada que buscar, no se guarda lo que se encontró antes. */
function buscarOtraCosa(paleta: Paleta): Paleta {
  const nueva = { ...paleta, turno: paleta.turno + 1, aMano: false };
  return asentar(consultaDe(nueva) === null ? { ...nueva, montones: [], delTexto: [] } : nueva);
}

const elegir = (paleta: Paleta, ficha: Ficha | undefined): Paleta =>
  ficha === undefined || ficha.clave === paleta.elegida
    ? paleta
    : { ...paleta, elegida: ficha.clave, aMano: true };

export function seguirPaleta(paleta: Paleta, suceso: SucesoDePaleta): Paleta {
  switch (suceso.tipo) {
    case 'escribir':
      return suceso.texto === paleta.texto ? paleta : buscarOtraCosa({ ...paleta, texto: suceso.texto });
    case 'filtrar':
      return suceso.cajon === paleta.cajon ? paleta : buscarOtraCosa({ ...paleta, cajon: suceso.cajon });
    case 'nombres': {
      if (suceso.turno !== paleta.turno) return paleta;
      const caben = paleta.cajon === null ? POR_CAJON : MAXIMO;
      const montones =
        paleta.contestado === suceso.turno
          ? fundir(paleta.montones, suceso.hallazgos, caben)
          : repartir(suceso.hallazgos, caben);
      // Lo del texto de un turno pasado se quita al llegar los nombres del nuevo, no antes.
      const delTexto = paleta.turnoDelTexto === suceso.turno ? paleta.delTexto : [];
      return asentar({ ...paleta, montones, delTexto, contestado: suceso.turno });
    }
    case 'texto-completo': {
      if (suceso.turno !== paleta.turno) return paleta;
      const { cajon } = paleta;
      const delTexto = suceso.hallazgos.filter(
        ({ elemento }) => cajon === null || cajonDe(claseDe(elemento)) === cajon,
      );
      return asentar({ ...paleta, delTexto, turnoDelTexto: suceso.turno });
    }
    case 'mover': {
      const fichas = fichasDe(paleta);
      const ahora = fichas.findIndex(({ clave }) => clave === paleta.elegida);
      return elegir(paleta, fichas.at((ahora + suceso.pasos) % fichas.length));
    }
    case 'saltar': {
      const separadores = separadoresDe(paleta);
      const ahora = separadores.findIndex(({ fichas }) =>
        fichas.some(({ clave }) => clave === paleta.elegida),
      );
      return elegir(paleta, separadores.at((ahora + suceso.pasos) % separadores.length)?.fichas[0]);
    }
    case 'elegir':
      return elegir(
        paleta,
        fichasDe(paleta).find(({ clave }) => clave === suceso.clave),
      );
    default:
      throw new TypeError(`Suceso de la paleta desconocido: ${JSON.stringify(suceso satisfies never)}`);
  }
}

export function abrirPaleta({ ordenes, recientes }: Pick<Paleta, 'ordenes' | 'recientes'>): Paleta {
  return asentar({
    ordenes,
    recientes,
    texto: '',
    cajon: null,
    turno: 0,
    contestado: 0,
    montones: [],
    delTexto: [],
    turnoDelTexto: 0,
    elegida: null,
    aMano: false,
  });
}
