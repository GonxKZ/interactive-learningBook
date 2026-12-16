import { describe, expect, it } from 'vitest';
import { conObra, DATOS, SHA_B, SHA_C } from '../hipergrafo/_pruebas/datos.ts';
import { defectosDeLasObras, esRutaSegura } from './coherencia.ts';
import type { ObraOriginal } from './original.ts';

const defectos = (obras: readonly ObraOriginal[]): readonly string[] => defectosDeLasObras(obras);
const con = (id: string, cambios: Partial<ObraOriginal>): readonly string[] =>
  defectos(conObra(id, cambios).obras);

describe('la coherencia de las obras del catálogo', () => {
  it('no encuentra nada en datos coherentes', () => {
    expect(defectos(DATOS.obras)).toEqual([]);
  });

  it('no admite dos obras con el mismo identificador', () => {
    const [primera] = DATOS.obras;
    expect(primera).toBeDefined();
    if (primera === undefined) return;
    expect(defectos([...DATOS.obras, primera])).toEqual(['«comercial-x» aparece 2 veces en el catálogo.']);
  });

  describe('estatuto contradictorio', () => {
    it('una referencia comercial no puede tener archivo', () => {
      expect(con('comercial-x', { pdf_pages: 12, format: 'commercial_book' })).toEqual([
        '«comercial-x»: es una referencia comercial y tiene archivo.',
      ]);
      expect(
        con('comercial-x', { shared_in_folders: ['07_c_y_cpp_estandares_y_modelo_de_objetos'] }),
      ).toEqual(['«comercial-x»: es una referencia comercial y tiene archivo.']);
      expect(con('comercial-x', { is_canonical_sha_copy: false })).toEqual([
        '«comercial-x»: es una referencia comercial y tiene archivo.',
      ]);
    });

    it('las tres marcas de lo que está a la venta tienen que coincidir', () => {
      expect(con('comercial-x', { category: 'libro' })).toEqual([
        '«comercial-x»: el catálogo no aclara si está a la venta (access_group «commercial_reference», category «libro», format «commercial_book»).',
      ]);
      expect(
        con('parcial-y', {
          format: 'external',
          local_path: '01_fundamentos_calculo_y_maquina/cursos/parcial.external',
        }),
      ).toEqual([
        '«parcial-y»: el catálogo no aclara si está a la venta (access_group «author_or_institutional_repo», category «guia_curso», format «external»).',
      ]);
    });

    it('lo que no está a la venta tiene archivo completo', () => {
      expect(con('parcial-y', { sha256: null })).toEqual([
        '«parcial-y»: no está a la venta y le falta el archivo (local_path, sha256 o size_bytes).',
      ]);
      expect(con('parcial-y', { size_bytes: null })).toEqual([
        '«parcial-y»: no está a la venta y le falta el archivo (local_path, sha256 o size_bytes).',
      ]);
    });

    it('solo un PDF cuenta páginas, y todo PDF las cuenta', () => {
      expect(con('parcial-y', { pdf_pages: 3 })).toEqual([
        '«parcial-y»: dice que tiene 3 páginas de PDF y su formato es «html».',
      ]);
      expect(con('norma-c', { pdf_pages: null })).toEqual([
        '«norma-c»: es un PDF y no dice cuántas páginas tiene.',
      ]);
    });

    it('los documentos de origen están en 00_fuentes_origen, y solo ellos', () => {
      expect(
        con('origen-a', {
          topic_folder: '01_fundamentos_calculo_y_maquina',
          local_path: '01_fundamentos_calculo_y_maquina/encargo.md',
          shared_in_folders: ['01_fundamentos_calculo_y_maquina'],
        }),
      ).toEqual(['«origen-a»: es un documento de origen y está fuera de 00_fuentes_origen.']);
      expect(
        con('parcial-y', {
          topic_folder: '00_fuentes_origen',
          local_path: '00_fuentes_origen/parcial.html',
          shared_in_folders: ['00_fuentes_origen'],
        }),
      ).toEqual(['«parcial-y»: está en 00_fuentes_origen y no es un documento de origen.']);
    });

    it('un documento de origen se publica sin autores ni dirección', () => {
      expect(con('origen-a', { authors: ['Alguien'] })).toEqual([
        '«origen-a»: un documento de origen se publica sin autores ni dirección.',
      ]);
      expect(con('origen-a', { canonical_url: 'file:///tmp/encargo.md' })).toEqual([
        '«origen-a»: un documento de origen se publica sin autores ni dirección.',
      ]);
    });

    it('las demás obras tienen una dirección web', () => {
      expect(con('norma-c', { canonical_url: 'ftp://example.org/n1570' })).toEqual([
        '«norma-c»: «ftp://example.org/n1570» no es una dirección web.',
      ]);
      expect(con('norma-c', { canonical_url: 'https://example.org/con espacio' })).toEqual([
        '«norma-c»: «https://example.org/con espacio» no es una dirección web.',
      ]);
    });

    it('todo está verificado', () => {
      expect(con('norma-c', { verified: false })).toEqual([
        '«norma-c»: el catálogo no la da por verificada.',
      ]);
    });
  });

  describe('fechas', () => {
    it('la década es la del año', () => {
      expect(con('norma-c', { decade: '2000s' })).toEqual(['«norma-c»: «2000s» no es la década de 2011.']);
    });

    it('la primera edición no es posterior a la catalogada', () => {
      expect(con('norma-c', { first_year: 2012 })).toEqual([
        '«norma-c»: dice que se publicó por primera vez en 2012, después que esta edición, de 2011.',
      ]);
    });
  });

  describe('rutas', () => {
    it('cada archivo está dentro de su carpeta y acaba en su formato', () => {
      expect(con('norma-c', { local_path: '01_fundamentos_calculo_y_maquina/n1570.pdf' })).toEqual([
        '«norma-c»: la ruta «01_fundamentos_calculo_y_maquina/n1570.pdf» no está en su carpeta o no acaba en «.pdf».',
      ]);
      expect(con('norma-c', { local_path: '07_c_y_cpp_estandares_y_modelo_de_objetos/n1570.txt' })).toEqual([
        '«norma-c»: la ruta «07_c_y_cpp_estandares_y_modelo_de_objetos/n1570.txt» no está en su carpeta o no acaba en «.pdf».',
      ]);
    });

    it('ninguna ruta puede salir de la biblioteca', () => {
      const ruta = '07_c_y_cpp_estandares_y_modelo_de_objetos/../../secreto.pdf';
      expect(con('norma-c', { local_path: ruta })).toEqual([`«norma-c»: la ruta «${ruta}» no es segura.`]);
    });
  });

  describe('referencias a sí misma y repeticiones', () => {
    it('una obra no se nombra a sí misma', () => {
      expect(con('norma-c', { related_ids: ['norma-c'] })).toEqual([
        '«norma-c»: se nombra a sí misma en related_ids.',
      ]);
      expect(con('norma-c', { prerequisites: ['norma-c'] })).toEqual([
        '«norma-c»: se nombra a sí misma en prerequisites.',
      ]);
    });

    it('ni repite su carpeta entre las relacionadas', () => {
      expect(con('norma-c', { related_folders: ['07_c_y_cpp_estandares_y_modelo_de_objetos'] })).toEqual([
        '«norma-c»: related_folders repite su propia carpeta.',
      ]);
    });

    it.each([
      ['authors', { authors: ['Ana', 'Ana'] }, 'Ana'],
      ['related_ids', { related_ids: ['libro-abierto', 'libro-abierto'] }, 'libro-abierto'],
      ['subtopics', { subtopics: ['c', 'c'] }, 'c'],
      ['prerequisites', { prerequisites: ['x y', 'x y'] }, 'x y'],
      ['hyperedge_ids', { hyperedge_ids: ['he-a', 'he-a'] }, 'he-a'],
      ['milestone_ids', { milestone_ids: ['ms-a', 'ms-a'] }, 'ms-a'],
      ['reading_tracks', { reading_tracks: ['track-a', 'track-a'] }, 'track-a'],
      [
        'related_folders',
        { related_folders: ['01_fundamentos_calculo_y_maquina', '01_fundamentos_calculo_y_maquina'] },
        '01_fundamentos_calculo_y_maquina',
      ],
    ] as const)('ninguna lista repite un valor: %s', (campo, cambios, valor) => {
      expect(con('norma-c', cambios)).toEqual([`«norma-c»: ${campo} repite «${valor}».`]);
    });
  });

  describe('archivos compartidos entre carpetas', () => {
    it('las fichas que se dicen compañeras tienen el mismo archivo', () => {
      expect(con('libro-abierto-copia', { size_bytes: 1999 })).toEqual([
        '«libro-abierto» y «libro-abierto-copia» dicen compartir archivo y no tienen el mismo SHA-256 y tamaño.',
      ]);
    });

    it('y se nombran la una a la otra', () => {
      expect(
        con('libro-abierto', {
          shared_sha256_ids: [],
          shared_in_folders: ['01_fundamentos_calculo_y_maquina'],
        }),
      ).toEqual([
        '«libro-abierto-copia» nombra a «libro-abierto» en shared_sha256_ids y «libro-abierto» no la nombra a ella.',
        `El archivo ${SHA_B.slice(0, 12)}… lo tienen «libro-abierto» y «libro-abierto-copia», y no todas se nombran entre sí.`,
      ]);
    });

    it('dos fichas con el mismo SHA-256 tienen que saberlo', () => {
      expect(con('parcial-y', { sha256: SHA_C, size_bytes: 3000 })).toEqual([
        `El archivo ${SHA_C.slice(0, 12)}… lo tienen «norma-c» y «parcial-y», y no todas se nombran entre sí.`,
        `El archivo ${SHA_C.slice(0, 12)}… tiene 2 fichas originales y debe tener una: «norma-c», «parcial-y».`,
      ]);
    });

    it('cada archivo tiene una sola ficha original', () => {
      expect(con('libro-abierto-copia', { is_canonical_sha_copy: true })).toEqual([
        `El archivo ${SHA_B.slice(0, 12)}… tiene 2 fichas originales y debe tener una: «libro-abierto», «libro-abierto-copia».`,
      ]);
      expect(con('libro-abierto', { is_canonical_sha_copy: false })).toEqual([
        `El archivo ${SHA_B.slice(0, 12)}… tiene 0 fichas originales y debe tener una: ninguna.`,
      ]);
    });

    it('shared_in_folders son las carpetas de todas sus fichas', () => {
      expect(con('libro-abierto', { shared_in_folders: ['01_fundamentos_calculo_y_maquina'] })).toEqual([
        '«libro-abierto»: shared_in_folders debería ser 01_fundamentos_calculo_y_maquina, 07_c_y_cpp_estandares_y_modelo_de_objetos.',
      ]);
    });
  });
});

describe('una ruta segura', () => {
  it.each(['07_c/n1570.pdf', '00_fuentes_origen/Tipado estático y genéricos en C++.html', 'a/b/c.d.e'])(
    'admite «%s»',
    (ruta) => {
      expect(esRutaSegura(ruta)).toBe(true);
    },
  );

  it.each([
    '',
    '/etc/passwd',
    'a/../b',
    '..',
    'a/./b',
    'a//b',
    'a/',
    'a\\b',
    'a/%2e%2e/b',
    'C:/x',
    'a/b\u0000.pdf',
    'a/\u001fb',
  ])('rechaza «%s»', (ruta) => {
    expect(esRutaSegura(ruta)).toBe(false);
  });
});
