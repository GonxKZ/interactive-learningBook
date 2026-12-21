/**
 * Leyes de la traducción del catálogo: ninguna obra se pierde ni aparece otra, lo que dice cada ficha
 * llega a su recurso y cada prerrequisito llega a su obra o queda explicado en un problema.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { esIdCarpeta } from '../compartido/identificadores.ts';
import { CORRECCIONES } from '../hipergrafo/_pruebas/correcciones.ts';
import { ABIERTO, DATOS } from '../hipergrafo/_pruebas/datos.ts';
import { CATEGORIAS, GRUPOS_DE_ACCESO, IDIOMAS, NIVELES_DEL_CATALOGO } from './original.ts';
import type { ObraOriginal } from './original.ts';
import type { Prerrequisito } from './recurso.ts';
import { traducirCatalogo } from './traducir.ts';

const texto = fc.string({ unit: 'grapheme', maxLength: 20 });
const sufijo = fc.stringMatching(/^[a-z0-9]{1,8}$/u);

/** Obras, carpetas, textos de la tabla, identificadores que no existen y texto libre. */
const prerrequisito = fc.oneof(
  fc.constantFrom(...DATOS.obras.map((obra) => obra.id)),
  fc.constantFrom(...DATOS.carpetas.map((carpeta) => carpeta.id)),
  fc.constantFrom(...CORRECCIONES.prerrequisitos.keys()),
  sufijo.map((s) => `falta-${s}`),
  texto.filter((t) => t !== ''),
);

const ficha = fc.record({
  sufijo,
  copia: fc.boolean(),
  title: texto,
  authors: fc.array(texto, { maxLength: 3 }),
  canonical_url: texto,
  access_group: fc.constantFrom(...GRUPOS_DE_ACCESO),
  category: fc.constantFrom(...CATEGORIAS),
  level: fc.constantFrom(...NIVELES_DEL_CATALOGO),
  language: fc.constantFrom(...IDIOMAS),
  license: texto,
  subtopics: fc.array(texto, { maxLength: 3 }),
  prerequisites: fc.array(prerrequisito, { maxLength: 5 }),
  why_essential: texto,
  web_ready_summary: texto,
});

const huellaDe = (n: number): string => n.toString(16).padStart(64, '0');

/**
 * Obras nuevas junto a las de juguete. Cada una tiene su archivo, salvo las que se marcan como copia de
 * la primera, que comparten el suyo.
 */
const catalogo = fc.uniqueArray(ficha, { selector: (f) => f.sufijo, maxLength: 8 }).map((fichas) => {
  const primera = fichas[0] === undefined ? null : `g-${fichas[0].sufijo}`;
  const nuevas = fichas.map(({ sufijo: s, copia, ...campos }, i): ObraOriginal => {
    const esCopia = copia && i > 0 && primera !== null;
    return {
      ...ABIERTO,
      ...campos,
      id: `g-${s}`,
      source_id: `g-${s}`,
      sha256: huellaDe(esCopia ? 1 : i + 1),
      is_canonical_sha_copy: !esCopia,
      shared_sha256_ids: esCopia ? [primera] : [],
      shared_in_folders: [],
      milestone_ids: [],
      hyperedge_ids: [],
      reading_tracks: [],
      related_ids: [],
      related_folders: [],
    };
  });
  return { obras: [...DATOS.obras, ...nuevas], primera };
});

describe('leyes de la traducción del catálogo', () => {
  test.prop([catalogo])('ninguna obra se pierde ni aparece otra, y salen en el mismo orden', ({ obras }) => {
    const { recursos } = traducirCatalogo(obras, CORRECCIONES);
    expect([...recursos.keys()]).toEqual(obras.map((obra) => obra.id));
  });

  test.prop([catalogo])('lo que dice cada ficha llega a su recurso', ({ obras }) => {
    const { recursos } = traducirCatalogo(obras, CORRECCIONES);
    for (const obra of obras) {
      const recurso = recursos.get(obra.id);
      expect(recurso).toMatchObject({
        titulo: obra.title,
        autores: obra.authors,
        anio: obra.year,
        url: obra.canonical_url,
        carpeta: obra.topic_folder,
        temas: obra.subtopics,
        idioma: obra.language,
        porQueEsencial: obra.why_essential,
        resumen: obra.web_ready_summary,
      });
      expect(recurso?.archivo?.sha256 ?? null).toBe(obra.sha256);
    }
  });

  test.prop([catalogo])(
    'una copia apunta a su original y toma su acceso y su licencia',
    ({ obras, primera }) => {
      const { recursos } = traducirCatalogo(obras, CORRECCIONES);
      const original = recursos.get(primera ?? '');
      for (const obra of obras.filter((o) => o.id.startsWith('g-') && !o.is_canonical_sha_copy)) {
        const copia = recursos.get(obra.id);
        expect(copia?.copiaDe).toBe(primera);
        expect(copia?.acceso).toBe(original?.acceso);
        expect(copia?.licencia).toBe(original?.licencia);
      }
    },
  );

  test.prop([catalogo])(
    'cada prerrequisito llega a su obra o queda explicado en un problema',
    ({ obras }) => {
      const { recursos, problemas } = traducirCatalogo(obras, CORRECCIONES);
      const existe = new Set(obras.map((obra) => obra.id));
      const destino = (pedido: string): Prerrequisito => {
        const corregido = CORRECCIONES.prerrequisitos.get(pedido);
        if (corregido !== undefined) return corregido;
        if (existe.has(pedido)) return { clase: 'obra', id: pedido };
        if (esIdCarpeta(pedido)) return { clase: 'carpeta', id: pedido };
        return { clase: 'saber', texto: pedido };
      };
      for (const obra of obras) {
        const lista = recursos.get(obra.id)?.prerrequisitos ?? [];
        for (const pedido of obra.prerequisites) {
          const llega = lista.some((p) => JSON.stringify(p) === JSON.stringify(destino(pedido)));
          const explicado = problemas.some(
            (problema) => problema.includes(`«${obra.id}»`) && problema.includes(`«${pedido}»`),
          );
          expect(llega || explicado, `«${obra.id}» pide «${pedido}»`).toBe(true);
        }
      }
    },
  );
});
