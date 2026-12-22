import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { IdSeccion } from '../compartido/identificadores.ts';
import { aportaCapitulo } from './capitulo.ts';
import type { Aparicion } from './capitulo.ts';
import { CLASES_DE_ELEMENTO, MOTIVOS } from './conexiones.ts';
import type { Conexion, Elemento } from './conexiones.ts';
import { aportaLamina } from './datos.ts';
import { reunir } from './reunir.ts';
import { lamina, pieza } from './_pruebas/datos.ts';
import type { Seccion } from './sentidos.ts';

const nombre = fc.stringMatching(/^[a-z][a-z0-9]{0,6}$/u);
const elemento = fc
  .tuple(fc.constantFrom(...CLASES_DE_ELEMENTO), nombre)
  .map(([clase, id]): Elemento => `${clase}:${id}`);
const conexion = fc.record({ desde: elemento, hacia: elemento, motivo: fc.constantFrom(...MOTIVOS) });
const aportaciones = fc.array(
  fc.record({
    elementos: fc.array(elemento, { maxLength: 6 }),
    conexiones: fc.array(conexion, { maxLength: 8 }),
  }),
  { maxLength: 5 },
);
const clave = ({ desde, motivo, hacia }: Conexion): string => `${desde} ${motivo} ${hacia}`;

describe('reunir', () => {
  test.prop([aportaciones])('toda conexión indexada une dos elementos que existen', (todas) => {
    const { indice } = reunir(todas);
    for (const uno of indice.elementos) {
      for (const { desde, hacia } of [...indice.salen(uno), ...indice.llegan(uno)]) {
        expect(indice.elementos.has(desde) && indice.elementos.has(hacia)).toBe(true);
      }
    }
  });

  test.prop([aportaciones])(
    'ninguna conexión se pierde: o está en el índice o está entre las rotas',
    (todas) => {
      const { indice, rotas } = reunir(todas);
      const indexadas = new Set([...indice.elementos].flatMap((uno) => indice.salen(uno).map(clave)));
      const apartadas = new Set(rotas.map(clave));
      for (const una of todas.flatMap((parte) => parte.conexiones)) {
        expect(indexadas.has(clave(una)) !== apartadas.has(clave(una))).toBe(true);
      }
      expect(apartadas.size).toBe(rotas.length);
    },
  );
});

const seccionesDe = (titulos: readonly string[]): readonly Seccion[] =>
  [...new Set(titulos)].map((titulo): Seccion => ({ id: `cap#${titulo}`, titulo, nivel: 2 }));

const aparicionEn = (secciones: readonly Seccion[]) =>
  fc.record({
    componente: fc.constantFrom(
      'Define',
      'T',
      'F',
      'Lamina',
      'Predice',
      'Ejercicio',
      'Mito',
      'Hito',
      'nota',
      'Otro',
    ),
    atributos: fc.dictionary(
      fc.constantFrom('id', 'en', 'pregunta', 'titulo', 'tipo', 'n', 'pieza', 'raro'),
      fc.oneof(nombre, fc.nat({ max: 30 }), fc.boolean(), fc.constant(null)),
    ),
    seccion: fc.constantFrom<IdSeccion | null>(null, ...secciones.map((una) => una.id)),
    linea: fc.nat({ max: 900 }),
    dentro: fc.constant([]),
  });

const capitulos = fc.array(nombre, { maxLength: 5 }).chain((titulos) => {
  const secciones = seccionesDe(titulos);
  return fc.tuple(fc.constant(secciones), fc.array(aparicionEn(secciones), { maxLength: 12 }));
});

describe('aportaCapitulo', () => {
  test.prop([capitulos])(
    'todo sale del capítulo, de uno de sus apartados o de algo que va dentro',
    ([secciones, apariciones]) => {
      const { conexiones, elementos } = aportaCapitulo('cap', null, secciones, apariciones);
      for (const seccion of secciones) expect(elementos).toContain(`seccion:${seccion.id}`);
      for (const { desde } of conexiones) {
        expect(['capitulo:cap', ...elementos]).toContain(desde);
      }
    },
  );

  test.prop([capitulos])(
    'las etiquetas en minúscula no aportan nada ni tienen defectos',
    ([secciones, apariciones]) => {
      const html = apariciones.map((una): Aparicion => ({ ...una, componente: 'nota' }));
      const { conexiones, defectos, elementos } = aportaCapitulo('cap', null, secciones, html);
      expect(defectos).toEqual([]);
      expect(elementos).toEqual(['capitulo:cap', ...secciones.map(({ id }) => `seccion:${id}`)]);
      expect(conexiones).toHaveLength(secciones.length);
    },
  );

  test.prop([capitulos])(
    'cada defecto señala la línea de un componente escrito',
    ([secciones, apariciones]) => {
      const lineas = new Set(apariciones.map((una) => una.linea));
      for (const { linea } of aportaCapitulo('cap', null, secciones, apariciones).defectos) {
        expect(lineas.has(linea)).toBe(true);
      }
    },
  );
});

describe('aportaLamina', () => {
  test.prop([fc.uniqueArray(nombre, { minLength: 1, maxLength: 8 })])(
    'la lámina contiene exactamente sus piezas, y cada una es un elemento',
    (ids) => {
      const { elementos, conexiones } = aportaLamina(lamina({ piezas: ids.map((id) => pieza(id)) }));
      const piezas = ids.map((id): Elemento => `pieza:lam-cpu#${id}`);
      expect(elementos).toEqual(['lamina:lam-cpu', ...piezas]);
      expect(
        conexiones
          .filter((una) => una.motivo === 'contiene')
          .map((una) => una.hacia)
          .sort(),
      ).toEqual([...piezas].sort());
    },
  );
});
