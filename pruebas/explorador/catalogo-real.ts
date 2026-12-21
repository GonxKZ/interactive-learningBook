/**
 * Lee el catálogo real de la biblioteca para medir el explorador con datos de verdad mientras llega
 * `abrirBiblioteca()`. Es una traducción aproximada y solo sirve para medir y comprobar: no escribe
 * nada, no copia nada a la rama y, si la biblioteca no está en esta máquina, las pruebas que la usan
 * se saltan.
 *
 * La biblioteca se busca subiendo carpetas desde aquí, o en la que diga BIBLIOTECA_RAIZ.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Acceso, Nivel, Prerrequisito, Recurso, TipoDeRecurso } from '#dominio/catalogo/recurso.ts';
import { esIdCarpeta, esIdHito } from '#dominio/compartido/identificadores.ts';
import type { IdCarpeta, IdHiperarista, IdRuta } from '#dominio/compartido/identificadores.ts';
import type { Carpeta, Hiperarista, Hipergrafo, Ruta } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';

const CATALOGO = 'CATALOGO_MAESTRO.json';
const GRAFO = 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json';

export function raizDeLaBiblioteca(): string | null {
  const pedida = process.env['BIBLIOTECA_RAIZ'];
  if (pedida !== undefined && existsSync(join(pedida, CATALOGO))) return pedida;
  for (let carpeta = import.meta.dirname; ; carpeta = dirname(carpeta)) {
    if (existsSync(join(carpeta, CATALOGO)) && existsSync(join(carpeta, GRAFO))) return carpeta;
    if (dirname(carpeta) === carpeta) return null;
  }
}

type Datos = ReadonlyMap<string, unknown>;

function objeto(valor: unknown): Datos {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
    ? new Map<string, unknown>(Object.entries(valor))
    : new Map<string, unknown>();
}
const lista = (valor: unknown): readonly unknown[] => (Array.isArray(valor) ? valor : []);
const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');
const textos = (valor: unknown): readonly string[] =>
  lista(valor).filter((uno): uno is string => typeof uno === 'string');
const numero = (valor: unknown, otro: number): number =>
  typeof valor === 'number' && Number.isFinite(valor) ? valor : otro;
const esIdTema = (valor: string): valor is IdHiperarista => valor.startsWith('he-');
const esIdRuta = (valor: string): valor is IdRuta => valor.startsWith('track-');
const carpetas = (valor: unknown): readonly IdCarpeta[] => textos(valor).filter(esIdCarpeta);

const TIPOS = new Map<string, TipoDeRecurso>([
  ['libro', 'libro'],
  ['paper', 'articulo'],
  ['especificacion', 'especificacion'],
  ['guia_curso', 'curso'],
  ['referencia_comercial', 'comercial'],
]);
const NIVELES = new Map<string, Nivel>([
  ['intro', 'introductorio'],
  ['intermedio', 'intermedio'],
  ['avanzado', 'avanzado'],
  ['referencia', 'consulta'],
]);
const ACCESOS = new Map<string, Acceso>([
  ['open_licensed_book_or_work', 'obra-abierta'],
  ['author_or_institutional_repo', 'copia-autorizada'],
  ['official_spec_or_docs', 'documentacion-oficial'],
  ['commercial_reference', 'referencia-comercial'],
  ['free_authorized_full', 'copia-autorizada'],
  ['user_original_source', 'documento-de-origen'],
]);

function leerJson(ruta: string): unknown {
  const contenido: unknown = JSON.parse(readFileSync(ruta, 'utf8'));
  return contenido;
}

export function leerBibliotecaReal(raiz: string): Pick<Biblioteca, 'recursos' | 'hipergrafo'> {
  const entradas = lista(objeto(leerJson(join(raiz, CATALOGO))).get('items')).map(objeto);
  const grafo = objeto(leerJson(join(raiz, GRAFO)));
  const porId = new Map(entradas.map((entrada) => [texto(entrada.get('id')), entrada]));
  const esCopia = (entrada: Datos | undefined): boolean => entrada?.get('is_canonical_sha_copy') === false;

  const recursos: Recurso[] = entradas.flatMap((entrada): Recurso[] => {
    const id = texto(entrada.get('id'));
    const carpeta = texto(entrada.get('topic_folder'));
    if (!esIdCarpeta(carpeta)) return [];
    const anio = numero(entrada.get('year'), 0);
    const prerrequisitos = textos(entrada.get('prerequisites')).map((uno): Prerrequisito => {
      if (porId.has(uno)) return { clase: 'obra', id: uno };
      if (esIdCarpeta(uno)) return { clase: 'carpeta', id: uno };
      return { clase: 'saber', texto: uno };
    });
    return [
      {
        id,
        titulo: texto(entrada.get('title')),
        autores: textos(entrada.get('authors')),
        anio,
        anioOriginal: numero(entrada.get('first_year'), anio),
        tipo: TIPOS.get(texto(entrada.get('category'))) ?? 'articulo',
        carpeta,
        temas: textos(entrada.get('subtopics')),
        nivel: NIVELES.get(texto(entrada.get('level'))) ?? 'intermedio',
        idioma: entrada.get('language') === 'es' ? 'es' : 'en',
        url: '',
        archivo: null,
        copiaDe: esCopia(entrada)
          ? (textos(entrada.get('shared_sha256_ids')).find(
              (otro) => otro !== id && !esCopia(porId.get(otro)),
            ) ?? null)
          : null,
        acceso: ACCESOS.get(texto(entrada.get('access_group'))) ?? 'obra-abierta',
        licencia: texto(entrada.get('license')),
        familiaDeLicencia: texto(entrada.get('license_family')),
        porQueEsencial: texto(entrada.get('why_essential')),
        resumen: texto(entrada.get('web_ready_summary')),
        prerrequisitos,
        relacionados: textos(entrada.get('related_ids')),
        hiperaristas: textos(entrada.get('hyperedge_ids')).filter(esIdTema),
        hitos: textos(entrada.get('milestone_ids')).filter(esIdHito),
        rutas: textos(entrada.get('reading_tracks')).filter(esIdRuta),
      },
    ];
  });

  const hipergrafo: Hipergrafo = {
    hitos: [],
    aristas: [],
    carpetas: lista(grafo.get('folders'))
      .map(objeto)
      .flatMap((carpeta): Carpeta[] => {
        const id = texto(carpeta.get('id'));
        if (!esIdCarpeta(id)) return [];
        return [
          {
            id,
            titulo: texto(carpeta.get('title')),
            pilar: texto(carpeta.get('pillar')),
            descripcion: texto(carpeta.get('description')),
            bloques: 'todos',
            prerrequisitos: carpetas(carpeta.get('prerequisites')),
            continuaEn: carpetas(carpeta.get('downstream_folders')),
            hiperaristas: textos(carpeta.get('hyperedge_ids')).filter(esIdTema),
            entradas: textos(carpeta.get('entry_point_ids')),
          },
        ];
      }),
    hiperaristas: lista(grafo.get('hyperedges'))
      .map(objeto)
      .flatMap((tema): Hiperarista[] => {
        const id = texto(tema.get('id'));
        if (!esIdTema(id)) return [];
        const anios = lista(tema.get('year_span'));
        return [
          {
            id,
            titulo: texto(tema.get('title')),
            tema: texto(tema.get('theme')),
            aniosDeSusFuentes: { desde: numero(anios[0], 0), hasta: numero(anios[1], 0) },
            carpetas: carpetas(tema.get('folders')),
            recursos: textos(tema.get('landmark_resource_ids')),
            hitos: textos(tema.get('milestone_ids')).filter(esIdHito),
          },
        ];
      }),
    rutas: lista(grafo.get('reading_tracks'))
      .map(objeto)
      .flatMap((ruta): Ruta[] => {
        const id = texto(ruta.get('id'));
        if (!esIdRuta(id)) return [];
        const direccion = texto(ruta.get('direction'));
        return [
          {
            id,
            titulo: texto(ruta.get('title')),
            direccion:
              direccion === 'bottom_up'
                ? 'ascendente'
                : direccion === 'top_down'
                  ? 'descendente'
                  : 'tematica',
            nivel: texto(ruta.get('level')),
            descripcion: texto(ruta.get('description')),
            carpetas: carpetas(ruta.get('folders')),
            recursos: textos(ruta.get('resource_ids')),
          },
        ];
      }),
  };

  return { recursos: new Map(recursos.map((recurso) => [recurso.id, recurso])), hipergrafo };
}
