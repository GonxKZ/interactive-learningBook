import { describe, expect, it } from 'vitest';
import { DATOS } from '../hipergrafo/_pruebas/datos.ts';
import { comprobarAnadidas, marcarAnadidas } from './anadidas.ts';
import type { ObraAnadida } from './anadidas.ts';
import { traducirCatalogo } from './traducir.ts';

const TESIS: ObraAnadida = {
  id: 'tesis-2014',
  title: 'Una tesis',
  authors: ['Ada Pérez'],
  year: 2014,
  first_year: 2014,
  category: 'paper',
  topic_folder: '01_fundamentos_calculo_y_maquina',
  subtopics: ['prueba'],
  level: 'avanzado',
  language: 'en',
  canonical_url: 'https://example.org/tesis',
  access_group: 'open_licensed_book_or_work',
  access_type: 'Tesis abierta',
  license: 'CC BY 4.0',
  license_family: 'Creative Commons BY',
  related_ids: ['libro-abierto'],
  why_essential: 'Lo cuenta `todo`.',
  web_ready_summary: 'Un resumen.',
  edition: 'la de 2014',
  opened: '2026-12-22',
  chapters: ['raft'],
};

const problemasDe = (cambios: Partial<ObraAnadida>): readonly string[] =>
  comprobarAnadidas([{ ...TESIS, ...cambios }], DATOS.obras).problemas;

describe('las obras añadidas', () => {
  it('se traducen como las demás, sin documento y con lo que las distingue', () => {
    const { obras, problemas } = comprobarAnadidas([TESIS], DATOS.obras);
    expect(problemas).toEqual([]);
    const traducidas = traducirCatalogo(obras, {
      accesos: new Map(),
      prerrequisitos: new Map(),
      fichas: [],
    });
    expect(traducidas.problemas).toEqual([]);
    const recursos = marcarAnadidas(traducidas.recursos, [TESIS]);
    expect(recursos.get('tesis-2014')).toMatchObject({
      titulo: 'Una tesis',
      anio: 2014,
      tipo: 'articulo',
      acceso: 'obra-abierta',
      archivo: null,
      copiaDe: null,
      relacionados: ['libro-abierto'],
      porQueEsencial: 'Lo cuenta `todo`.',
      anadida: { edicion: 'la de 2014', abierta: '2026-12-22', capitulos: ['raft'] },
    });
  });

  it('no pueden llamarse como una obra de la biblioteca, y la que ya estaba se queda', () => {
    const { obras, problemas } = comprobarAnadidas([{ ...TESIS, id: 'libro-abierto' }], DATOS.obras);
    expect(problemas).toEqual(['La añadida «libro-abierto» se llama como una obra de la biblioteca.']);
    expect(obras).toEqual([]);
  });

  describe('no repiten un documento que ya está, se escriba como se escriba su dirección', () => {
    const [primera, ...resto] = DATOS.obras;
    const entra = (enLaBiblioteca: string, canonical_url: string): readonly string[] =>
      comprobarAnadidas(
        [{ ...TESIS, canonical_url, related_ids: [] }],
        primera === undefined ? resto : [{ ...primera, id: 'la-otra', canonical_url: enLaBiblioteca }],
      ).problemas;
    const REPETIDA = ['La añadida «tesis-2014»: ya está, como «la-otra».'];

    it.each([
      ['idéntica', 'https://raft.github.io/raft.pdf', 'https://raft.github.io/raft.pdf'],
      [
        'con una página al final',
        'https://raft.github.io/raft.pdf',
        'https://raft.github.io/raft.pdf#page=2',
      ],
      ['con el servidor en mayúsculas', 'https://raft.github.io/raft.pdf', 'https://RAFT.github.io/raft.pdf'],
      ['con https en lugar de http', 'http://cfbolz.de/tesis.pdf', 'https://cfbolz.de/tesis.pdf'],
      ['con el puerto de siempre', 'https://ejemplo.org/obra', 'https://ejemplo.org:443/obra'],
      ['con www y una barra final', 'https://ejemplo.org/obra', 'https://www.ejemplo.org/obra/'],
      ['de arXiv, con versión', 'https://arxiv.org/pdf/1901.07257', 'https://arxiv.org/abs/1901.07257v1'],
      ['de arXiv, con .pdf', 'https://arxiv.org/pdf/1901.07257.pdf', 'https://arxiv.org/html/1901.07257v2'],
    ])('%s', (_, enLaBiblioteca, direccion) => {
      expect(entra(enLaBiblioteca, direccion)).toEqual(REPETIDA);
    });

    it.each([
      ['otro artículo de arXiv', 'https://arxiv.org/pdf/1901.07257', 'https://arxiv.org/abs/1901.07258v1'],
      ['otra consulta', 'https://ejemplo.org/leer?id=1', 'https://ejemplo.org/leer?id=2'],
      ['otro servidor', 'https://ejemplo.org/obra.pdf', 'https://example.com/obra.pdf'],
    ])('%s no es la misma', (_, enLaBiblioteca, direccion) => {
      expect(entra(enLaBiblioteca, direccion)).toEqual([]);
    });

    it('tampoco dos añadidas entre sí', () => {
      const otra = { ...TESIS, id: 'otra', canonical_url: `${TESIS.canonical_url}#fin` };
      expect(comprobarAnadidas([TESIS, otra], DATOS.obras).problemas).toEqual([
        'La añadida «otra»: ya está, como «tesis-2014».',
      ]);
    });
  });

  it.each([
    'https://docs.python.org/3/c-api/long.html',
    'https://docs.python.org/3.15/c-api/long.html',
    'https://DOCS.python.org/3/c-api/long.html',
    'https://docs.python.org:443/3/',
    'https://www.arxiv.org/abs/1812.07527',
    'https://es.m.wikipedia.org/wiki/C',
    'https://github.com/nodejs/node/blob/v20.x/README.md',
    'https://github.com/nodejs/node/blob/v0.10/README.md',
    'https://github.com/python/cpython/blob/v3.15.3/Objects/object.c',
    'https://github.com/python/cpython/blob/0a1b2c3d/Objects/object.c',
    'https://github.com/fmtlib/fmt',
    'https://github.com/fmtlib/fmt/releases/latest',
    'https://github.com/fmtlib/fmt/wiki/Inicio',
    'https://github.com/python/cpython/blob/3.15/Objects/object.c',
    'https://github.com/fmtlib/fmt/blob/develop/README.md',
    'https://en.cppreference.com/w/cpp/language/lifetime',
    'https://es.wikipedia.org/wiki/C%2B%2B',
    'https://eel.is/c++draft/basic.life',
    'https://docs.python.org/c-api/long.html',
    'https://docs.kernel.org/admin-guide/cgroup-v2.html',
    'https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html',
    'https://arxiv.org/abs/1812.07527',
    'https://github.com/python/cpython/blob/main/Objects/object.c',
    'https://cassandra.apache.org/doc/stable/cassandra/index.html',
    'https://raw.githubusercontent.com/python/cpython/refs/heads/3.15/Objects/object.c',
  ])('no se admite %s, porque lo que hay allí cambia', (canonical_url) => {
    expect(problemasDe({ canonical_url })).toContainEqual(
      expect.stringContaining('su dirección cambia de contenido con el tiempo'),
    );
  });

  it.each([
    'https://docs.python.org/release/3.15.3/c-api/long.html',
    'https://www.kernel.org/doc/html/v6.18/admin-guide/cgroup-v2.html',
    'https://arxiv.org/abs/1812.07527v3',
    'https://github.com/python/cpython/blob/refs/tags/v3.15.0a1/Misc/NEWS.d/3.15.0a1.rst',
    'https://cassandra.apache.org/doc/4.1/cassandra/operating/compaction/index.html',
    'https://example.org/maintenance/latest-news.html',
    'https://github.com/torvalds/linux/tree/refs/tags/v6.18',
    'https://raw.githubusercontent.com/python/cpython/refs/tags/v3.15.3/Doc/c-api/long.rst',
    'https://github.com/bminor/glibc/blob/refs/tags/glibc-2.42/malloc/malloc.c',
    'https://github.com/apache/kafka/blob/refs/tags/3.9.0/clients/src/main/java/org/apache/kafka/',
    `https://github.com/python/cpython/blob/${'0a1b2c3d'.repeat(5)}/Objects/object.c`,
    'https://es.wikipedia.org/w/index.php?title=C&oldid=123456',
  ])('se admite %s', (canonical_url) => {
    expect(problemasDe({ canonical_url })).toEqual([]);
  });

  it.each<[string, Partial<ObraAnadida>, string]>([
    [
      'sin https',
      { canonical_url: 'http://example.org/' },
      'su dirección tiene que ser una dirección web que empiece por «https://».',
    ],
    [
      'con la dirección a medias',
      { canonical_url: 'https://' },
      'su dirección tiene que ser una dirección web que empiece por «https://».',
    ],
    [
      'con un espacio en la dirección',
      { canonical_url: 'https://example.org/dos palabras' },
      'su dirección tiene que ser una dirección web que empiece por «https://».',
    ],
    ['con un capítulo repetido', { chapters: ['raft', 'raft'] }, 'nombra dos veces el mismo capítulo.'],
    ['relacionada consigo misma', { related_ids: ['tesis-2014'] }, 'dice que tiene relación consigo misma.'],
    [
      'con las fechas al revés',
      { first_year: 2015 },
      'se publicó por primera vez en 2015, después de esta edición (2014).',
    ],
    [
      'abierta antes de publicarse',
      { opened: '2013-12-31' },
      'se abrió en 2013-12-31, antes de publicarse (2014).',
    ],
    ['que nadie pide', { chapters: [] }, 'falta decir qué capítulo la pide.'],
    ['de origen', { access_group: 'user_original_source' }, 'un documento de origen no se puede citar.'],
    [
      'con una relación rota',
      { related_ids: ['no-existe'] },
      'dice que tiene relación con «no-existe», que no existe.',
    ],
  ])('una %s no entra', (_, cambios, defecto) => {
    expect(problemasDe(cambios)).toEqual([`La añadida «tesis-2014»: ${defecto}`]);
  });

  it('avisa de una marca mal escrita en sus dos textos', () => {
    expect(problemasDe({ why_essential: 'Un *asterisco.', web_ready_summary: 'Un `código.' })).toHaveLength(
      2,
    );
  });

  it('puede tener relación con otra añadida', () => {
    const otra = {
      ...TESIS,
      id: 'otra',
      canonical_url: 'https://example.org/otra',
      related_ids: ['tesis-2014'],
    };
    expect(comprobarAnadidas([TESIS, otra], DATOS.obras).problemas).toEqual([]);
  });
});
