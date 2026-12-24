/**
 * La biblioteca de verdad: la instantánea versionada y las tablas de `datos/`. Corre siempre, también en
 * la integración continua, que no tiene la biblioteca. Las cifras son las que dan los datos; si cambian,
 * ha cambiado la instantánea o una tabla, y esta prueba obliga a decirlo.
 */
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { compactar, esDeLaBiblioteca } from '#aplicacion/biblioteca/catalogo.ts';
import { obrasAnadidas } from '#aplicacion/biblioteca/paginas.ts';
import { prepararCorte } from '#aplicacion/historia/corte.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { TipoDeArista } from '#dominio/hipergrafo/hipergrafo.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { cargarBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import type { BibliotecaAbierta } from '#infra/biblioteca/biblioteca.ts';
import { leerInstantanea } from '#infra/biblioteca/instantanea.ts';
import { localizarBiblioteca } from '#infra/biblioteca/localizar.ts';
import { instantanea } from '#herramientas/instantanea/instantanea.ts';
import { defectosDePublicacion } from '#herramientas/repo/reglas-publicacion.ts';
import { planPorCarpetas } from '../historia/grafo-real.ts';

const REPOSITORIO = fileURLToPath(new URL('../..', import.meta.url));
const CARPETA = fileURLToPath(new URL('../../datos/instantanea/', import.meta.url));

/** Los vínculos que dicen que un hito sale de otro. */
const CAUSALES: ReadonlySet<TipoDeArista> = new Set(['problem_to_solution', 'historical_influence']);

let biblioteca: BibliotecaAbierta;
let datos: DatosOriginales;
let archivos: ReadonlyMap<string, string>;

beforeAll(async () => {
  const nombres = await readdir(CARPETA);
  archivos = new Map(
    await Promise.all(
      nombres.map(async (nombre) => [nombre, await readFile(`${CARPETA}${nombre}`, 'utf8')] as const),
    ),
  );
  const leida = leerInstantanea(archivos);
  if (!leida.ok) throw new Error(leida.problemas.join('\n'));
  datos = leida.valor.datos;
  biblioteca = await cargarBiblioteca(REPOSITORIO);
});

function contar<T>(valores: Iterable<T>, clave: (valor: T) => string): Record<string, number> {
  const cuenta = new Map<string, number>();
  for (const valor of valores) cuenta.set(clave(valor), (cuenta.get(clave(valor)) ?? 0) + 1);
  return Object.fromEntries([...cuenta].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Las de la biblioteca, sin las añadidas. */
const recursos = (): readonly Recurso[] => [...biblioteca.recursos.values()].filter(esDeLaBiblioteca);

describe('la instantánea versionada', () => {
  it('guarda el catálogo y el grafo enteros', () => {
    expect(datos.obras).toHaveLength(1840);
    expect(datos.hitos).toHaveLength(187);
    expect(datos.aristas).toHaveLength(310);
    expect(datos.hiperaristas).toHaveLength(15);
    expect(datos.rutas).toHaveLength(10);
    expect(datos.carpetas).toHaveLength(18);
  });

  it('da las cifras del catálogo tal como son', () => {
    expect(contar(datos.obras, (obra) => obra.access_group)).toEqual({
      author_or_institutional_repo: 617,
      commercial_reference: 119,
      free_authorized_full: 46,
      official_spec_or_docs: 428,
      open_licensed_book_or_work: 628,
      user_original_source: 2,
    });
    const conArchivo = datos.obras.filter((obra) => obra.sha256 !== null);
    expect(conArchivo).toHaveLength(1721);
    expect(new Set(conArchivo.map((obra) => obra.sha256)).size).toBe(1636);
    const paginas = datos.obras.reduce((total, obra) => total + (obra.pdf_pages ?? 0), 0);
    const enZip = datos.obras.reduce((total, obra) => total + (obra.embedded_zip_pdf_pages ?? 0), 0);
    expect([paginas, enZip, paginas + enZip]).toEqual([96_395, 659, 97_054]);
  });

  it('no publica nada de los documentos de origen que identifique a una persona', () => {
    const origen = datos.obras.filter((obra) => obra.access_group === 'user_original_source');
    expect(origen.map((obra) => [obra.id, obra.authors, obra.canonical_url])).toEqual([
      ['00-2026-chatgpt-tipado-estatico-genericos-cpp', [], ''],
      ['00-2026-prompt-codex-atlas', [], ''],
    ]);
  });

  it('pasa las reglas de la guardia de publicación, archivo por archivo', () => {
    const codificador = new TextEncoder();
    const defectos = [...archivos].flatMap(([nombre, texto]) =>
      defectosDePublicacion({
        ruta: `datos/instantanea/${nombre}`,
        bytes: codificador.encode(texto).length,
        texto,
      }),
    );
    expect(defectos).toEqual([]);
  });
});

describe('abrir la biblioteca de verdad', () => {
  it('la abre desde la instantánea, sin la biblioteca en disco', () => {
    expect(biblioteca.modo).toBe('instantanea');
    expect(recursos()).toHaveLength(1840);
    expect(biblioteca.hipergrafo.hitos).toHaveLength(187);
    expect(biblioteca.hipergrafo.aristas).toHaveLength(310);
  });

  it('suma aparte las obras añadidas, que no traen documento y dicen qué edición son y qué día se abrieron', () => {
    const anadidas = obrasAnadidas(biblioteca);
    expect(anadidas).toHaveLength(biblioteca.recursos.size - 1840);
    for (const { id, archivo, url, licencia, anadida } of anadidas) {
      expect(archivo, id).toBeNull();
      expect(url, id).toMatch(/^https:/u);
      expect(licencia, id).not.toBe('');
      expect(anadida?.edicion, id).toBeTruthy();
      expect(anadida?.abierta, id).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
    }
    const enDisco = compactar(biblioteca);
    expect(enDisco.obras.ids.filter((id) => biblioteca.recursos.get(id)?.anadida !== undefined)).toEqual([]);
    expect(enDisco.obras.ids).toHaveLength(1753);
  });

  it('reparte las obras en las ocho clases de acceso, con las copias como su original', () => {
    expect(contar(recursos(), (recurso) => recurso.acceso)).toEqual({
      'borrador-de-norma': 62,
      'copia-autorizada': 863,
      'documentacion-oficial': 152,
      'documento-de-origen': 2,
      'obra-abierta': 526,
      'parcialmente-gratuita': 49,
      propuesta: 67,
      'referencia-comercial': 119,
    });
    const copias = recursos().filter((recurso) => recurso.copiaDe !== null);
    expect(copias).toHaveLength(85);
    for (const copia of copias) {
      const original = biblioteca.recursos.get(copia.copiaDe ?? copia.id);
      expect(original?.copiaDe).toBeNull();
      expect(copia.acceso).toBe(original?.acceso);
    }
  });

  /** Cómo nombra `licencia` cada una de las que permiten compartir la obra. */
  const ABIERTAS = new Map([
    ['Apache-2.0', /\bApache(?: License|-2\.0)/u],
    ['BSD / ISC', /\bBSD-\d-Clause\b/u],
    ['CC0 / Public Domain', /\bCC0\b|\bpublic domain\b|dominio público/iu],
    ['Creative Commons BY', /\bCC BY \d\.\d\b/u],
    ['Creative Commons BY-NC', /\bCC BY-NC\b|Attribution-NonCommercial/u],
    ['Creative Commons BY-ND', /\bCC BY-ND \d/u],
    ['Creative Commons BY-SA', /\bCC BY-SA \d/u],
    ['GNU GPL / GFDL', /\bGNU\b|\bGPL-/u],
    ['MIT', /\bMIT License\b|^MIT (?:\(|\/ AMD ROCm)/u],
    ['MIT / Apache-2.0 Dual', /^MIT \/ Apache-2\.0/u],
    [
      'Otra licencia abierta',
      /^(?:PSF License|MPL-2\.0|Boost Software License|W3C Software and Document License|Open Publication License)|con permiso para copiar y distribuir/u,
    ],
  ]);
  const ES_UNA_LICENCIA_ABIERTA =
    /^(?:Apache|Boost Software|BSD-|CC0|CC BY|Creative Commons|GNU|GPL-|MIT License|MPL-|Open Publication|PSF|W3C Software)/u;

  it('una obra solo es abierta si su licencia nombra una que lo permita', () => {
    const originales = recursos().filter((recurso) => recurso.copiaDe === null);
    const sinNombrarla = originales.filter(
      ({ acceso, licencia, familiaDeLicencia }) =>
        acceso === 'obra-abierta' && ABIERTAS.get(familiaDeLicencia)?.test(licencia) !== true,
    );
    expect(sinNombrarla.map(({ id, licencia }) => `${id}: ${licencia}`)).toEqual([]);
  });

  it('una licencia abierta no acaba en una familia que no lo es', () => {
    const malPuestas = recursos().filter(
      ({ copiaDe, licencia, familiaDeLicencia }) =>
        copiaDe === null && ES_UNA_LICENCIA_ABIERTA.test(licencia) && !ABIERTAS.has(familiaDeLicencia),
    );
    expect(malPuestas.map(({ id, licencia }) => `${id}: ${licencia}`)).toEqual([]);
  });

  it('resuelve los 1.584 prerrequisitos sin perder ninguno', () => {
    expect(
      contar(
        recursos().flatMap((recurso) => recurso.prerrequisitos),
        (p) => p.clase,
      ),
    ).toEqual({
      carpeta: 29,
      obra: 499,
      saber: 1056,
    });
  });

  it('enseña los textos del grafo corregidos y dice qué se corrigió', () => {
    const hito = (id: string) => biblioteca.hipergrafo.hitos.find((h) => h.id === id);
    const arista = (id: string) => biblioteca.hipergrafo.aristas.find((a) => a.id === id);
    expect(hito('ms-1973-hoare-hints-pl-design')?.titulo).not.toMatch(/bill[oó]n/u);
    expect(hito('ms-1973-hoare-hints-pl-design')?.problemaPrevio).not.toContain('nulos');
    expect(arista('e-239')?.porQue).not.toContain('LLVM');
    expect(hito('ms-1968-thompson-regex-nfa')?.nuevoLimite).toContain('retrorreferencias');
    expect(arista('e-058')?.porQue).toContain('a costa de tiempo');
    expect(biblioteca.correcciones.get('e-123')?.map((c) => c.clase)).toEqual(['contenido']);
    expect(biblioteca.correcciones.size).toBe(611);
    expect([...biblioteca.correcciones.values()].flat()).toHaveLength(842);
  });

  it('ir detrás en la lista de un tema no hace que un hito salga del anterior', () => {
    const deLista = new Set(datos.aristas.filter((a) => a.rationale.startsWith('[')).map((a) => a.id));
    const { aristas } = biblioteca.hipergrafo;
    const causas = aristas.filter(({ tipo }) => CAUSALES.has(tipo));
    const sinDemostrar = causas.filter(({ id, porQue }) => {
      const razon = biblioteca.correcciones.get(id)?.find(({ campo }) => campo === 'porQue');
      return deLista.has(id) && (porQue.startsWith('[') || (razon?.fuentes ?? []).length === 0);
    });
    expect(sinDemostrar.map(({ id, porQue }) => `${id}: ${porQue}`)).toEqual([]);
    expect(deLista.size).toBe(158);
    // Del Mars Pathfinder a un libro de controladores de Linux: van seguidos por año, y nada más.
    expect(aristas.find(({ id }) => id === 'e-170')).toMatchObject({
      tipo: 'related_topic',
      porQue: 'Van seguidos en la lista «Embebidos y tiempo real».',
    });
    expect(contar(aristas, ({ tipo }) => tipo)).toEqual({
      bottom_up_abstraction: 5,
      cross_language_contrast: 6,
      historical_influence: 35,
      memory_hardware_link: 18,
      prerequisite: 41,
      problem_to_solution: 46,
      related_topic: 151,
      top_down_lowering: 8,
    });
  });

  it('el corte de la historia no tiende hilos entre vecinos de lista', () => {
    const { hilos } = prepararCorte(
      { hipergrafo: biblioteca.hipergrafo, plan: planPorCarpetas },
      { separacion: 1 },
    );
    const tipos = new Map<string, TipoDeArista>(biblioteca.hipergrafo.aristas.map((a) => [a.id, a.tipo]));
    expect(hilos.filter(({ arista }) => tipos.get(arista) === 'related_topic')).toEqual([]);
    // Con los vínculos de lista como causas eran 89, y 83 de ellos no contaban ninguna.
    expect(hilos).toHaveLength(10);
  });

  it('no enlaza como suyo el archivo que es de otra obra y dice por qué', () => {
    for (const id of [
      '03-paper-2022-didona-iouring-2022',
      '03-paper-2022-weiner-tmo-2022',
      '03-paper-2019-panwar-hawkeye-2019',
      '17-2008-volkov-demmel-gpus-dense-la-sc08',
    ]) {
      const obra = biblioteca.recursos.get(id);
      expect(obra?.archivo).toBeNull();
      expect(obra?.url).toMatch(/^https:\/\/doi\.org\/10\.1(?:109|145)\//u);
      const archivo = biblioteca.correcciones.get(id)?.find((c) => c.campo === 'archivo');
      expect(archivo?.motivo).toMatch(/otro (?:artículo|trabajo)/u);
      expect(archivo?.decia).toMatch(/\.pdf$/u);
    }
    expect(biblioteca.recursos.get('03-paper-2019-amit-abis-2019')?.titulo).toMatch(/^JumpSwitches/u);
    expect(biblioteca.recursos.get('07-course-2014-mit-6s096-lec03a')?.autores).toEqual([
      'MIT OpenCourseWare (Daniel Kang)',
    ]);
  });
});

const raiz = localizarBiblioteca(process.env, REPOSITORIO);

describe.skipIf(raiz === null)('con la biblioteca en disco', () => {
  it('la instantánea coincide con los maestros', async () => {
    const { codigo, lineas } = await instantanea({
      repositorio: REPOSITORIO,
      entorno: process.env,
      comprobar: true,
    });
    expect(lineas.at(-1)).toBe('✓ La instantánea coincide con los maestros.');
    expect(codigo).toBe(0);
  });
});
