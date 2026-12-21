import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ABIERTO } from '#dominio/hipergrafo/_pruebas/datos.ts';
import { esquemaDeObra } from './esquemas.ts';
import { validar } from './problemas.ts';

const catalogo = z.strictObject({ items: z.array(esquemaDeObra) });

function problemasDe(datos: unknown): readonly string[] {
  const resultado = validar(catalogo, datos, 'CATALOGO_MAESTRO.json');
  return resultado.ok ? [] : resultado.problemas;
}

const conCambio = (cambios: Readonly<Record<string, unknown>>): unknown => ({
  items: [ABIERTO, { ...ABIERTO, id: 'otra', ...cambios }],
});

describe('los problemas de forma de un archivo', () => {
  it('no hay ninguno si el dato encaja', () => {
    const resultado = validar(catalogo, { items: [ABIERTO] }, 'CATALOGO_MAESTRO.json');
    expect(resultado).toEqual({ ok: true, valor: { items: [ABIERTO] } });
  });

  it('un campo ausente dice cuál y en qué obra', () => {
    const { sha256: _sha256, ...sinSha } = ABIERTO;
    expect(problemasDe({ items: [ABIERTO, { ...sinSha, id: 'otra' }] })).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra») › sha256: falta este campo.',
    ]);
  });

  it('un campo de más también', () => {
    expect(problemasDe(conCambio({ editorial: 'X', isbn: 'Y' }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra»): sobran los campos «editorial», «isbn».',
    ]);
    expect(problemasDe(conCambio({ editorial: 'X' }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra»): sobra el campo «editorial».',
    ]);
  });

  it('un tipo distinto dice qué esperaba y qué hay', () => {
    expect(problemasDe(conCambio({ year: '1990', pdf_pages: 2.5, verified: 'sí', authors: 'Ada' }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra») › year: se esperaba un número y hay el texto «1990».',
      'CATALOGO_MAESTRO.json › items[1] («otra») › authors: se esperaba una lista y hay el texto «Ada».',
      'CATALOGO_MAESTRO.json › items[1] («otra») › pdf_pages: se esperaba un número entero y hay el número 2.5.',
      'CATALOGO_MAESTRO.json › items[1] («otra») › verified: se esperaba true o false y hay el texto «sí».',
    ]);
  });

  it('un elemento de una lista con otro tipo dice su posición', () => {
    expect(problemasDe(conCambio({ authors: ['Ada', 7, null] }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra») › authors[1]: se esperaba texto y hay el número 7.',
      'CATALOGO_MAESTRO.json › items[1] («otra») › authors[2]: se esperaba texto y hay null.',
    ]);
  });

  it('un valor fuera de su lista dice cuáles valen', () => {
    expect(problemasDe(conCambio({ language: 'fr' }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra») › language: «fr» no es ninguno de los valores admitidos (en, es).',
    ]);
  });

  it('un texto vacío, un número negativo o una forma rara se señalan', () => {
    expect(problemasDe(conCambio({ title: '', size_bytes: -1, sha256: 'ABC' }))).toEqual([
      'CATALOGO_MAESTRO.json › items[1] («otra») › title: no puede estar vacío.',
      'CATALOGO_MAESTRO.json › items[1] («otra») › sha256: «ABC» no tiene la forma esperada (/^[0-9a-f]{64}$/u).',
      'CATALOGO_MAESTRO.json › items[1] («otra») › size_bytes: -1 tiene que ser mayor que 0.',
    ]);
  });

  it('sin identificador, la ruta solo lleva la posición', () => {
    expect(problemasDe({ items: [{ ...ABIERTO, id: 7 }] })).toEqual([
      'CATALOGO_MAESTRO.json › items[0] › id: se esperaba texto y hay el número 7.',
    ]);
  });

  it('un archivo que no es un objeto se dice entero', () => {
    expect(problemasDe([])).toEqual(['CATALOGO_MAESTRO.json: se esperaba un objeto y hay una lista.']);
    expect(problemasDe(null)).toEqual(['CATALOGO_MAESTRO.json: se esperaba un objeto y hay null.']);
  });

  it('las listas de tamaño fijo dicen cuántos elementos piden', () => {
    const esquema = z.strictObject({
      span: z.tuple([z.int(), z.int()]),
      bloques: z.array(z.string()).min(1),
    });
    const resultado = validar(esquema, { span: [1], bloques: [] }, 'grafo');
    expect(resultado.ok ? [] : resultado.problemas).toEqual([
      'grafo › span: la lista necesita al menos 2 elementos y tiene 1.',
      'grafo › bloques: la lista necesita al menos 1 elemento y está vacía.',
    ]);
  });

  it('una clave no válida y una forma que no encaja con ninguna de las admitidas', () => {
    const esquema = z.strictObject({
      tabla: z.record(z.string().regex(/^[a-z]+$/u), z.int()),
      destino: z.union([z.strictObject({ obra: z.string() }), z.strictObject({ saber: z.string() })]),
      version: z.literal('2.0'),
      grande: z.int().max(3),
    });
    const resultado = validar(
      esquema,
      { tabla: { Mal: 1 }, destino: { otra: 1 }, version: '3.0', grande: 4 },
      'x.json',
    );
    expect(resultado.ok ? [] : resultado.problemas).toEqual([
      'x.json › tabla: la clave «Mal» no es válida.',
      'x.json › destino: no encaja con ninguna de las formas admitidas.',
      'x.json › version: se esperaba «2.0» y hay el texto «3.0».',
      'x.json › grande: 4 es mayor que 3.',
    ]);
  });
});
