import { describe, expect, it } from 'vitest';
import {
  ARISTA_COMPUESTA,
  CARPETA_07,
  conArista,
  conCarpeta,
  conHiperarista,
  conHito,
  conObra,
  conRuta,
  DATOS,
  HIPERARISTA,
  HITO_ABIERTO,
  NORMA,
  RUTA,
} from './_pruebas/datos.ts';
import { defectosDeIntegridad } from './integridad.ts';
import type { DatosOriginales } from './original.ts';

const C01 = '01_fundamentos_calculo_y_maquina';
const C02 = '02_cpu_caches_y_transferencia';
const C07 = '07_c_y_cpp_estandares_y_modelo_de_objetos';
const C00 = '00_fuentes_origen';

const casos: readonly (readonly [string, DatosOriginales, readonly string[]])[] = [
  // Identificadores colgantes, en todos los sentidos.
  [
    'obra → obra',
    conObra('norma-c', { related_ids: ['libro-abierto', 'no-existe'] }),
    ['«norma-c»: related_ids nombra «no-existe», que no existe.'],
  ],
  [
    'obra → copia',
    conObra('libro-abierto', { shared_sha256_ids: ['libro-abierto-copia', 'otra'] }),
    ['«libro-abierto»: shared_sha256_ids nombra «otra», que no existe.'],
  ],
  [
    'obra → hito',
    conObra('norma-c', { milestone_ids: ['ms-0000-nada'] }),
    ['«norma-c»: milestone_ids nombra «ms-0000-nada», que no existe.'],
  ],
  [
    'obra → hiperarista',
    conObra('norma-c', { hyperedge_ids: ['he-nada'] }),
    ['«norma-c»: hyperedge_ids nombra «he-nada», que no existe.'],
  ],
  [
    'obra → ruta',
    conObra('norma-c', { reading_tracks: ['track-nada'] }),
    ['«norma-c»: reading_tracks nombra «track-nada», que no existe.'],
  ],
  [
    'obra → carpeta',
    conObra('norma-c', { related_folders: [C02] }),
    [`«norma-c»: related_folders nombra «${C02}», que no existe.`],
  ],
  [
    'hito → obra',
    conHito('ms-1990-abierto', { resource_ids: ['libro-abierto', 'no-existe'] }),
    ['«ms-1990-abierto»: resource_ids nombra «no-existe», que no existe.'],
  ],
  [
    'hito → carpeta',
    conHito('ms-1990-abierto', { domain_folders: [C01, C02] }),
    [`«ms-1990-abierto»: domain_folders nombra «${C02}», que no existe.`],
  ],
  [
    'arista → hito',
    conArista('e-001', { source: 'ms-0000-nada' }),
    ['«e-001»: source nombra el hito «ms-0000-nada», que no existe.'],
  ],
  [
    'arista → carpeta',
    conArista('e-002', { source: C02 }),
    [`«e-002»: source nombra la carpeta «${C02}», que no existe.`],
  ],
  [
    'arista con la clase cambiada',
    conArista('e-001', { target_type: 'folder' }),
    ['«e-001»: target nombra la carpeta «ms-2026-origen», que no existe.'],
  ],
  [
    'hiperarista → hito',
    conHiperarista({ milestone_ids: ['ms-1990-abierto', 'ms-0000-nada'] }),
    ['«he-tema»: milestone_ids nombra «ms-0000-nada», que no existe.'],
  ],
  [
    'ruta → carpeta',
    conRuta({ folders: [C01, C02] }),
    [`«track-01-prueba»: folders nombra «${C02}», que no existe.`],
  ],
  [
    'carpeta → carpeta',
    conCarpeta(C07, { prerequisites: [C01, C02] }),
    [`«${C07}»: prerequisites nombra «${C02}», que no existe.`],
  ],
  [
    'carpeta → carpeta siguiente',
    conCarpeta(C07, { downstream_folders: [C02] }),
    [`«${C07}»: downstream_folders nombra «${C02}», que no existe.`],
  ],
  [
    'carpeta → obra',
    conCarpeta(C07, { entry_point_ids: ['norma-c', 'no-existe'] }),
    [`«${C07}»: entry_point_ids nombra «no-existe», que no existe.`],
  ],
  [
    'carpeta → hiperarista',
    conCarpeta(C07, { hyperedge_ids: ['he-nada'] }),
    [`«${C07}»: hyperedge_ids nombra «he-nada», que no existe.`],
  ],

  // Lo que se nombra en un sentido se nombra en el otro.
  [
    'obra ↔ hito',
    conObra('norma-c', { milestone_ids: ['ms-2026-origen'] }),
    [
      '«norma-c» nombra a «ms-2026-origen» en milestone_ids, pero «ms-2026-origen» no nombra a «norma-c» en resource_ids.',
    ],
  ],
  [
    'obra ↔ hiperarista',
    conObra('norma-c', { hyperedge_ids: ['he-tema'] }),
    [
      '«norma-c» nombra a «he-tema» en hyperedge_ids, pero «he-tema» no nombra a «norma-c» en landmark_resource_ids.',
    ],
  ],
  [
    'obra ↔ ruta',
    conObra('norma-c', { reading_tracks: ['track-01-prueba'] }),
    [
      '«norma-c» nombra a «track-01-prueba» en reading_tracks, pero «track-01-prueba» no nombra a «norma-c» en resource_ids.',
    ],
  ],
  [
    'hito ↔ obra',
    conHito('ms-1990-abierto', { resource_ids: ['libro-abierto', 'norma-c'] }),
    [
      '«ms-1990-abierto» nombra a «norma-c» en resource_ids, pero «norma-c» no nombra a «ms-1990-abierto» en milestone_ids.',
      '«ms-1990-abierto»: local_paths no coincide con las rutas de sus obras.',
      '«ms-1990-abierto»: year_span debería ser [1990, 2011], los años de sus obras.',
    ],
  ],
  [
    'hiperarista ↔ obra',
    conHiperarista({ landmark_resource_ids: ['libro-abierto', 'norma-c'] }),
    [
      '«he-tema» nombra a «norma-c» en landmark_resource_ids, pero «norma-c» no nombra a «he-tema» en hyperedge_ids.',
      '«he-tema»: landmark_count dice 1 y landmark_resource_ids tiene 2.',
      '«he-tema»: landmark_local_paths no coincide con las rutas de sus obras.',
      '«he-tema»: year_span debería ser [1990, 2011], los años de sus obras.',
    ],
  ],
  [
    'hiperarista ↔ carpeta',
    conHiperarista({ folders: [C01, C07] }),
    [
      `«he-tema» nombra a «${C07}» en folders, pero «${C07}» no nombra a «he-tema» en hyperedge_ids.`,
      '«he-tema»: folder_count dice 1 y folders tiene 2.',
    ],
  ],
  [
    'ruta ↔ obra',
    conRuta({ resource_ids: ['libro-abierto', 'norma-c'] }),
    [
      '«track-01-prueba» nombra a «norma-c» en resource_ids, pero «norma-c» no nombra a «track-01-prueba» en reading_tracks.',
      '«track-01-prueba»: resource_count dice 1 y resource_ids tiene 2.',
      '«track-01-prueba»: local_paths no coincide con las rutas de sus obras.',
    ],
  ],
  [
    'carpeta ↔ hiperarista',
    conCarpeta(C07, { hyperedge_ids: ['he-tema'] }),
    [`«${C07}» nombra a «he-tema» en hyperedge_ids, pero «he-tema» no nombra a «${C07}» en folders.`],
  ],
  [
    'carpeta → la que la sigue',
    conCarpeta(C07, { prerequisites: [C01, C00] }),
    [
      `«${C07}» nombra a «${C00}» en prerequisites, pero «${C00}» no nombra a «${C07}» en downstream_folders.`,
    ],
  ],
  [
    'puerta de entrada de otra carpeta',
    conCarpeta(C07, { entry_point_ids: ['norma-c', 'parcial-y'] }),
    [`«${C07}»: entry_point_ids nombra «parcial-y», que es de la carpeta «${C01}».`],
  ],

  // Lo que el grafo calcula a partir de sus obras.
  [
    'hito sin obras',
    conHito('ms-1990-abierto', { resource_ids: [], local_paths: [] }),
    [
      '«libro-abierto» nombra a «ms-1990-abierto» en milestone_ids, pero «ms-1990-abierto» no nombra a «libro-abierto» en resource_ids.',
      '«ms-1990-abierto»: no nombra ninguna obra.',
    ],
  ],
  [
    'ruta sin obras',
    conRuta({ resource_ids: [], resource_count: 0, local_paths: [] }),
    [
      '«libro-abierto» nombra a «track-01-prueba» en reading_tracks, pero «track-01-prueba» no nombra a «libro-abierto» en resource_ids.',
      '«track-01-prueba»: no nombra ninguna obra.',
    ],
  ],
  [
    'hiperarista sin obras',
    conHiperarista({ landmark_resource_ids: [], landmark_count: 0, landmark_local_paths: [] }),
    [
      '«libro-abierto» nombra a «he-tema» en hyperedge_ids, pero «he-tema» no nombra a «libro-abierto» en landmark_resource_ids.',
      '«he-tema»: no nombra ninguna obra.',
    ],
  ],
  [
    'rutas de un hito',
    conHito('ms-1990-abierto', { local_paths: ['otra/ruta.pdf'] }),
    ['«ms-1990-abierto»: local_paths no coincide con las rutas de sus obras.'],
  ],
  [
    'años de un hito',
    conHito('ms-1990-abierto', { year_span: [1989, 1990] }),
    ['«ms-1990-abierto»: year_span debería ser [1990, 1990], los años de sus obras.'],
  ],
  [
    'años de una hiperarista',
    conHiperarista({ year_span: [1990, 1991] }),
    ['«he-tema»: year_span debería ser [1990, 1990], los años de sus obras.'],
  ],

  // Aristas.
  [
    'arista que vuelve a su origen',
    conArista('e-001', { target: 'ms-1990-abierto' }),
    ['«e-001» une «ms-1990-abierto» consigo mismo.'],
  ],
  [
    'arista repetida',
    { ...DATOS, aristas: [...DATOS.aristas, { ...ARISTA_COMPUESTA, id: 'e-003' }] },
    ['«e-003» repite la arista «e-001».'],
  ],

  // Identificadores repetidos.
  [
    'hito repetido',
    { ...DATOS, hitos: [...DATOS.hitos, HITO_ABIERTO] },
    ['«ms-1990-abierto» aparece 2 veces en el grafo.'],
  ],
  [
    'hiperarista repetida',
    { ...DATOS, hiperaristas: [HIPERARISTA, HIPERARISTA] },
    ['«he-tema» aparece 2 veces en el grafo.'],
  ],
  ['ruta repetida', { ...DATOS, rutas: [RUTA, RUTA] }, ['«track-01-prueba» aparece 2 veces en el grafo.']],
  [
    'carpeta repetida',
    { ...DATOS, carpetas: [...DATOS.carpetas, CARPETA_07] },
    [`«${C07}» aparece 2 veces en el grafo.`],
  ],
  [
    'arista con el identificador de otra',
    { ...DATOS, aristas: [...DATOS.aristas, { ...ARISTA_COMPUESTA, type: 'prerequisite' }] },
    ['«e-001» aparece 2 veces en el grafo.'],
  ],
];

describe('la integridad referencial del grafo y el catálogo', () => {
  it('no encuentra nada en datos íntegros', () => {
    expect(defectosDeIntegridad(DATOS)).toEqual([]);
  });

  it.each(casos)('%s', (_caso, datos, esperados) => {
    expect(defectosDeIntegridad(datos)).toEqual(esperados);
  });

  it('una obra en una carpeta que no existe', () => {
    const datos = conObra('norma-c', { topic_folder: C02 });
    expect(defectosDeIntegridad(datos)).toContain(`«norma-c»: topic_folder nombra «${C02}», que no existe.`);
  });
});

describe('las cifras de cada carpeta', () => {
  const stats = CARPETA_07.stats;
  it.each([
    ['total_entries', { total_entries: 4 }, '4', '3'],
    ['downloaded_files', { downloaded_files: 3 }, '3', '2'],
    ['commercial_references', { commercial_references: 0 }, '0', '1'],
    ['size_bytes', { size_bytes: 1 }, '1', '5000'],
    ['standalone_pdf_count', { standalone_pdf_count: 1 }, '1', '2'],
    ['standalone_pdf_pages', { standalone_pdf_pages: 700 }, '700', '710'],
    ['embedded_zip_pdf_pages', { embedded_zip_pdf_pages: 5 }, '5', '0'],
    ['total_verified_pdf_pages', { total_verified_pdf_pages: 711 }, '711', '710'],
    ['year_span', { year_span: [1990, 2021] as const }, '[1990, 2021]', '[1990, 2020]'],
    [
      'by_category',
      { by_category: { especificacion: 1, libro: 2 } },
      'especificacion 1, libro 2',
      'especificacion 1, libro 1, referencia_comercial 1',
    ],
  ] as const)('%s', (campo, cambio, dice, dan) => {
    const datos = conCarpeta(C07, { stats: { ...stats, ...cambio } });
    expect(defectosDeIntegridad(datos)).toEqual([
      `«${C07}»: stats.${campo} dice ${dice} y sus obras dan ${dan}.`,
    ]);
  });

  it('cuentan las páginas de los PDF que van dentro de un comprimido', () => {
    const datos = conObra('norma-c', { embedded_zip_pdf_pages: 9 });
    expect(defectosDeIntegridad(datos)).toEqual([
      `«${C07}»: stats.embedded_zip_pdf_pages dice 0 y sus obras dan 9.`,
      `«${C07}»: stats.total_verified_pdf_pages dice 710 y sus obras dan 719.`,
    ]);
  });

  it('no dependen del orden de las categorías', () => {
    const datos = conCarpeta(C07, {
      stats: { ...stats, by_category: { referencia_comercial: 1, libro: 1, especificacion: 1 } },
    });
    expect(defectosDeIntegridad(datos)).toEqual([]);
  });

  it('se calculan con las obras de cada carpeta', () => {
    expect(NORMA.topic_folder).toBe(C07);
    expect(defectosDeIntegridad(conObra('norma-c', { size_bytes: 3001 }))).toEqual([
      `«${C07}»: stats.size_bytes dice 5000 y sus obras dan 5001.`,
    ]);
  });
});
