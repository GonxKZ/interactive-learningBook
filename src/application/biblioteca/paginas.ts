/**
 * Lo que enseñan las páginas de una obra (`/biblioteca/<obra>/`) y de una carpeta
 * (`/biblioteca/carpetas/<carpeta>/`). Todo sale del puerto `Biblioteca` (y, si existe, del índice
 * de conexiones del libro), así que las páginas `.astro` solo dibujan.
 */
import { FICHAS_DE_ACCESO } from '#dominio/catalogo/recurso.ts';
import type { ArchivoLocal, FichaDeAcceso, Recurso } from '#dominio/catalogo/recurso.ts';
import type {
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRecurso,
  IdRuta,
} from '#dominio/compartido/identificadores.ts';
import type { Elemento, IndiceDeConexiones } from '#dominio/conexiones/conexiones.ts';
import type { Carpeta } from '#dominio/hipergrafo/hipergrafo.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import type { Biblioteca } from '../libro/libro.ts';
import type { Rotulo } from '../libro/rotulos.ts';
import { esDeLaBiblioteca, sePublica } from './catalogo.ts';
import { autoresBreves } from './fila.ts';
import type { Fila } from './fila.ts';
import { ordenDeLectura } from './lectura.ts';
import { cifra, NOMBRE_DE_NIVEL, NOMBRE_DE_TIPO, nombreDeLicencia, nombreDeRuta } from './nombres.ts';

export interface EnlaceDeObra {
  readonly id: IdRecurso;
  readonly titulo: string;
  readonly anio: number;
  readonly dePago: boolean;
}

export interface EnlaceDeCarpeta {
  readonly id: IdCarpeta;
  readonly titulo: string;
}

export interface EnlaceDeHito {
  readonly id: IdHito;
  readonly titulo: string;
  readonly anio: number;
}

export interface EnlaceDeTema {
  readonly id: IdHiperarista;
  readonly titulo: string;
}

export interface EnlaceDeRuta {
  readonly id: IdRuta;
  readonly titulo: string;
}

export interface CitaEnLibro {
  readonly elemento: Elemento;
  readonly titulo: string;
  readonly contexto: string;
}

export type PrerrequisitoDePagina =
  | { readonly clase: 'obra'; readonly id: IdRecurso; readonly titulo: string }
  | { readonly clase: 'carpeta'; readonly id: IdCarpeta; readonly titulo: string }
  | { readonly clase: 'saber'; readonly texto: string };

export interface OpcionesDeObra {
  readonly base?: string;
  readonly conexiones?: IndiceDeConexiones;
  readonly rotular?: (elemento: Elemento) => Rotulo | null;
}

export interface PaginaDeObra {
  readonly recurso: Recurso;
  readonly dePago: boolean;
  readonly tipo: string;
  readonly nivel: string;
  readonly idioma: string;
  readonly familiaDeLicencia: string;
  readonly acceso: FichaDeAcceso;
  readonly carpeta: EnlaceDeCarpeta;
  readonly original: { readonly id: IdRecurso; readonly titulo: string } | null;
  /** Solo si la obra no es comercial y su documento está en la máquina en la que se construye. */
  readonly enlaceLocal: string | null;
  readonly enlaceOficial: string | null;
  readonly formato: string | null;
  readonly paginas: number | null;
  readonly tamano: string | null;
  readonly prerrequisitos: readonly PrerrequisitoDePagina[];
  readonly relacionadas: readonly EnlaceDeObra[];
  readonly hitos: readonly EnlaceDeHito[];
  readonly temas: readonly EnlaceDeTema[];
  readonly rutas: readonly EnlaceDeRuta[];
  readonly citas: readonly CitaEnLibro[];
}

export interface PaginaDeCarpeta {
  readonly carpeta: Carpeta;
  readonly filas: readonly Fila[];
  readonly total: number;
  readonly dePago: number;
  readonly entradas: readonly EnlaceDeObra[];
  readonly prerrequisitos: readonly EnlaceDeCarpeta[];
  readonly continuaEn: readonly EnlaceDeCarpeta[];
  readonly temas: readonly EnlaceDeTema[];
}

const IDIOMAS: Readonly<Record<Recurso['idioma'], string>> = {
  en: 'Inglés',
  es: 'Español',
};

const FORMATOS: Readonly<Record<string, string>> = {
  pdf: 'PDF',
  html: 'HTML',
  txt: 'Texto',
  epub: 'EPUB',
  ps: 'PostScript',
  zip: 'ZIP',
  md: 'Markdown',
};

const nombreDeFormato = (formato: string): string =>
  FORMATOS[formato.trim().toLowerCase()] ?? formato.trim().toUpperCase();

const esDePago = (recurso: Pick<Recurso, 'acceso' | 'tipo'>): boolean =>
  recurso.acceso === 'referencia-comercial' || recurso.tipo === 'comercial';

const conUnDecimal = escritor({ maximumFractionDigits: 1 });

/** Un tamaño en bytes, legible y en potencias de 1024: «840 B», «12,5 KiB», «2,5 MiB». */
export function tamanoLegible(bytes: number): string {
  if (bytes < 1024) return `${cifra(bytes)} B`;
  if (bytes < 1024 * 1024) return `${conUnDecimal(bytes / 1024)} KiB`;
  return `${conUnDecimal(bytes / (1024 * 1024))} MiB`;
}

/** Ruta local segura bajo `/documentos/`, o `null` en obras comerciales o sin copia. */
function enlaceDeArchivo(archivo: ArchivoLocal | null, dePago: boolean, base: string): string | null {
  if (dePago || archivo === null) return null;
  const raiz = base.endsWith('/') ? base : `${base}/`;
  return `${raiz}documentos/${archivo.ruta
    .split('/')
    .map((tramo) => encodeURIComponent(tramo))
    .join('/')}`;
}

/** Las obras de la biblioteca que tienen página pública en `/biblioteca/<obra>/`. */
export function obrasPublicables(biblioteca: Pick<Biblioteca, 'recursos'>): readonly Recurso[] {
  return [...biblioteca.recursos.values()].filter((obra) => sePublica(obra) && esDeLaBiblioteca(obra));
}

const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** Las que el libro cita y no están descargadas, por título. También tienen página, y se cuentan aparte. */
export function obrasAnadidas(biblioteca: Pick<Biblioteca, 'recursos'>): readonly Recurso[] {
  return [...biblioteca.recursos.values()]
    .filter((obra) => !esDeLaBiblioteca(obra))
    .sort((una, otra) => colacion.compare(una.titulo, otra.titulo));
}

/** Todas las carpetas que tienen obras publicables, en orden numérico. */
export function carpetasPublicables(
  biblioteca: Pick<Biblioteca, 'recursos' | 'hipergrafo'>,
): readonly Carpeta[] {
  const conObras = new Set(obrasPublicables(biblioteca).map(({ carpeta }) => carpeta));
  return biblioteca.hipergrafo.carpetas
    .filter(({ id }) => conObras.has(id))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

function citasDeObra(id: IdRecurso, opciones?: OpcionesDeObra): readonly CitaEnLibro[] {
  const conexiones = opciones?.conexiones;
  const rotular = opciones?.rotular;
  if (conexiones === undefined || rotular === undefined) return [];
  // El índice guarda cada conexión una sola vez, aunque el apartado cite la obra en varios párrafos.
  return conexiones.llegan(`recurso:${id}`).flatMap(({ desde, motivo }) => {
    const rotulo = motivo === 'cita' ? rotular(desde) : null;
    return rotulo === null ? [] : [{ elemento: desde, titulo: rotulo.titulo, contexto: rotulo.contexto }];
  });
}

export function prepararObra(
  biblioteca: Pick<Biblioteca, 'modo' | 'recursos' | 'hipergrafo'>,
  id: IdRecurso,
  opciones?: OpcionesDeObra,
): PaginaDeObra | null {
  const recurso = biblioteca.recursos.get(id);
  if (recurso === undefined || !sePublica(recurso)) return null;

  const carpetas = new Map(biblioteca.hipergrafo.carpetas.map((c) => [c.id, c]));
  const hitos = new Map(biblioteca.hipergrafo.hitos.map((h) => [h.id, h]));
  const temas = new Map(biblioteca.hipergrafo.hiperaristas.map((t) => [t.id, t]));
  const rutas = new Map(biblioteca.hipergrafo.rutas.map((r) => [r.id, r]));

  const dePago = esDePago(recurso);
  const copiaOriginal = recurso.copiaDe === null ? undefined : biblioteca.recursos.get(recurso.copiaDe);
  const carpeta = carpetas.get(recurso.carpeta);
  const archivoLocal = dePago ? null : recurso.archivo;

  return {
    recurso,
    dePago,
    tipo: NOMBRE_DE_TIPO[recurso.tipo],
    nivel: NOMBRE_DE_NIVEL[recurso.nivel],
    idioma: IDIOMAS[recurso.idioma],
    familiaDeLicencia: nombreDeLicencia(recurso.familiaDeLicencia),
    acceso: FICHAS_DE_ACCESO[recurso.acceso],
    carpeta: { id: recurso.carpeta, titulo: carpeta?.titulo ?? recurso.carpeta },
    original:
      copiaOriginal === undefined || !sePublica(copiaOriginal)
        ? null
        : { id: copiaOriginal.id, titulo: copiaOriginal.titulo },
    // En las demás máquinas el documento no está, y el enlace no llevaría a ninguna parte.
    enlaceLocal:
      biblioteca.modo === 'completa' ? enlaceDeArchivo(archivoLocal, dePago, opciones?.base ?? '/') : null,
    enlaceOficial: recurso.url.trim() === '' ? null : recurso.url,
    formato: archivoLocal === null ? null : nombreDeFormato(archivoLocal.formato),
    paginas: archivoLocal?.paginas ?? null,
    tamano: archivoLocal === null ? null : tamanoLegible(archivoLocal.bytes),
    prerrequisitos: recurso.prerrequisitos.flatMap((requisito): readonly PrerrequisitoDePagina[] => {
      if (requisito.clase === 'saber') return [requisito];
      if (requisito.clase === 'carpeta') {
        const destino = carpetas.get(requisito.id);
        return destino === undefined ? [] : [{ clase: 'carpeta', id: destino.id, titulo: destino.titulo }];
      }
      const destino = biblioteca.recursos.get(requisito.id);
      return destino === undefined || !sePublica(destino)
        ? []
        : [{ clase: 'obra', id: destino.id, titulo: destino.titulo }];
    }),
    relacionadas: recurso.relacionados.flatMap((otroId) => {
      const otra = biblioteca.recursos.get(otroId);
      return otra === undefined || !sePublica(otra)
        ? []
        : [{ id: otra.id, titulo: otra.titulo, anio: otra.anioOriginal, dePago: esDePago(otra) }];
    }),
    hitos: recurso.hitos.flatMap((hitoId) => {
      const hito = hitos.get(hitoId);
      return hito === undefined ? [] : [{ id: hito.id, titulo: hito.titulo, anio: hito.anio }];
    }),
    temas: recurso.hiperaristas.flatMap((temaId) => {
      const tema = temas.get(temaId);
      return tema === undefined ? [] : [{ id: tema.id, titulo: tema.titulo }];
    }),
    rutas: recurso.rutas.flatMap((rutaId) => {
      const ruta = rutas.get(rutaId);
      return ruta === undefined ? [] : [{ id: ruta.id, titulo: nombreDeRuta(ruta.titulo) }];
    }),
    citas: citasDeObra(id, opciones),
  };
}

export function prepararCarpeta(
  biblioteca: Pick<Biblioteca, 'recursos' | 'hipergrafo'>,
  id: IdCarpeta,
): PaginaDeCarpeta | null {
  const carpeta = biblioteca.hipergrafo.carpetas.find((una) => una.id === id);
  if (carpeta === undefined) return null;
  const suyas = obrasPublicables(biblioteca).filter((recurso) => recurso.carpeta === id);
  if (suyas.length === 0) return null;

  const porId = new Map(suyas.map((recurso) => [recurso.id, recurso]));
  const orden = ordenDeLectura(
    suyas,
    (recursoId) => biblioteca.recursos.get(recursoId)?.copiaDe ?? recursoId,
  );
  const ordenadas = orden.flatMap((recursoId) => porId.get(recursoId) ?? []);
  const filas: readonly Fila[] = ordenadas.map((recurso, posicion) => ({
    posicion,
    id: recurso.id,
    titulo: recurso.titulo,
    autores: autoresBreves(recurso.autores),
    anio: recurso.anioOriginal,
    edicion: recurso.anio === recurso.anioOriginal ? null : recurso.anio,
    tipo: recurso.tipo === 'comercial' ? null : NOMBRE_DE_TIPO[recurso.tipo],
    carpeta: carpeta.titulo,
    dePago: esDePago(recurso),
  }));

  const carpetas = new Map(biblioteca.hipergrafo.carpetas.map((c) => [c.id, c]));
  const conObras = new Set(carpetasPublicables(biblioteca).map((c) => c.id));
  const enlazarCarpeta = (destinoId: IdCarpeta): readonly EnlaceDeCarpeta[] => {
    const destino = carpetas.get(destinoId);
    return destino === undefined || !conObras.has(destinoId)
      ? []
      : [{ id: destino.id, titulo: destino.titulo }];
  };
  const temas = new Map(biblioteca.hipergrafo.hiperaristas.map((t) => [t.id, t]));

  return {
    carpeta,
    filas,
    total: filas.length,
    dePago: filas.filter(({ dePago }) => dePago).length,
    entradas: carpeta.entradas.flatMap((entradaId) => {
      const entrada = porId.get(entradaId);
      return entrada === undefined
        ? []
        : [{ id: entrada.id, titulo: entrada.titulo, anio: entrada.anioOriginal, dePago: esDePago(entrada) }];
    }),
    prerrequisitos: carpeta.prerrequisitos.flatMap(enlazarCarpeta),
    continuaEn: carpeta.continuaEn.flatMap(enlazarCarpeta),
    temas: carpeta.hiperaristas.flatMap((temaId) => {
      const tema = temas.get(temaId);
      return tema === undefined ? [] : [{ id: tema.id, titulo: tema.titulo }];
    }),
  };
}
