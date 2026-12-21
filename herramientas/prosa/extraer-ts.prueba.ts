import type { Bloque, Documento } from '#dominio/prosa/documento.ts';
import { describe, expect, it } from 'vitest';
import { extraerJsonl, extraerTs, terminosDe } from './extraer-ts.ts';

const leer = (fuente: string): Documento => extraerTs(fuente, 'datos.ts');
const textoDe = (bloque: Bloque): string => bloque.piezas.map((pieza) => pieza.texto).join('');
const resumen = (documento: Documento): string[] =>
  documento.bloques.map((bloque) => `${bloque.clase} | ${textoDe(bloque)}`);

function comprobarPosiciones(fuente: string, documento: Documento): void {
  for (const bloque of documento.bloques) {
    for (const pieza of bloque.piezas.filter(({ clase }) => clase === 'texto')) {
      expect(fuente.slice(pieza.inicio, pieza.inicio + pieza.texto.length)).toBe(pieza.texto);
    }
  }
}

describe('datos escritos en TypeScript', () => {
  it('lee los campos que se ven en la página y deja los demás', () => {
    const fuente = [
      'export const pieza = {',
      "  id: 'pila-de-llamadas',",
      "  nombre: 'Pila de llamadas',",
      "  titulo: 'Dónde vive cada llamada',",
      '  queEs: "La zona donde cada llamada guarda lo suyo.",',
      '  porQue: `Sin ella no se podría volver.`,',
      "  ruta: 'contenido/v2/pila.mdx',",
      "  codigo: 'int x;',",
      '};',
    ].join('\n');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'rotulo | Pila de llamadas',
      'titulo | Dónde vive cada llamada',
      'dato | La zona donde cada llamada guarda lo suyo.',
      'dato | Sin ella no se podría volver.',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('lee cada texto de una lista, y las opciones solo si son una lista', () => {
    const fuente = [
      'const a = {',
      "  detalle: ['Primero.', 'Segundo.'] as const,",
      "  opciones: ['Sí', 'No'],",
      '};',
      "const b = { opciones: '-O2 -g' };",
    ].join('\n');
    expect(resumen(leer(fuente))).toEqual([
      'dato | Primero.',
      'dato | Segundo.',
      'rotulo | Sí',
      'rotulo | No',
    ]);
  });

  it('entiende el marcado de los datos y los escapes de la cadena', () => {
    const fuente = "const x = { explicacion: 'Usa `malloc` y **nunca** *free*, dijo L\\'Hôpital.' };";
    const leido = leer(fuente);
    const [bloque] = leido.bloques;
    expect(bloque === undefined ? '' : textoDe(bloque)).toBe("Usa malloc y nunca free, dijo L'Hôpital.");
    expect(
      bloque?.piezas.map(({ clase, negrita, cursiva }) => [clase, negrita ?? false, cursiva ?? false]),
    ).toEqual([
      ['texto', false, false],
      ['codigo', false, false],
      ['texto', false, false],
      ['texto', true, false],
      ['texto', false, false],
      ['texto', false, true],
      ['texto', false, false],
      ['texto', false, false],
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('lee lo que una lámina o un laboratorio dice que deja fuera y lo que reproduce', () => {
    const fuente = [
      'export const lamina = {',
      "  titulo: 'La línea de caché',",
      "  omite: ['No dibuja el TLB.', 'Dibuja una sola vía.'],",
      "  representa: ['El orden de las fases.'],",
      '};',
    ].join('\n');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'titulo | La línea de caché',
      'dato | No dibuja el TLB.',
      'dato | Dibuja una sola vía.',
      'dato | El orden de las fases.',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('se salta las plantillas con huecos y las cadenas que no son de un campo', () => {
    expect(
      resumen(leer("const n = 3;\nconst x = { resumen: `Hay ${n} zonas.` };\nconst y = 'Suelta.';")),
    ).toEqual([]);
  });

  it('un comentario delante de un campo es una excepción para ese campo', () => {
    const fuente =
      "const x = {\n  // prosa-permite triada: es la definición de la norma\n  queEs: 'Rápido, seguro y fiable.',\n};";
    const { comentarios } = leer(fuente);
    const inicio = fuente.indexOf('queEs');
    expect(comentarios).toEqual([
      {
        texto: ' prosa-permite triada: es la definición de la norma',
        inicio: fuente.indexOf('//'),
        fin: fuente.indexOf('\n  queEs'),
        alcance: { inicio, fin: fuente.indexOf(',\n};') },
      },
    ]);
  });

  it('un comentario de bloque delante de un texto de una lista vale para ese texto', () => {
    const fuente = "const x = { detalle: [/* prosa-permite triada: cita */ 'Uno, dos y tres.', 'Otro.'] };";
    const [comentario] = leer(fuente).comentarios;
    expect(comentario?.texto).toBe(' prosa-permite triada: cita ');
    expect(comentario?.alcance).toEqual({ inicio: fuente.indexOf("'Uno"), fin: fuente.indexOf(", 'Otro") });
  });
});

describe('fichas de las obras, una por línea en JSON', () => {
  it('lee lo que se ve de cada ficha, en su sitio del archivo, y se salta las líneas en blanco', () => {
    const fuente = [
      '{"id":"una-obra","resumen":"Usa `malloc` y dice \\"no\\".","porQueImporta":"Enseña a *leer*."}',
      '',
      '{"id": "otra-obra", "resumen": "Son dos páginas.", "porQueImporta": "Es corta."}',
      '',
    ].join('\n');
    const leido = extraerJsonl(fuente, '05.jsonl');
    expect(resumen(leido)).toEqual([
      'dato | Usa malloc y dice "no".',
      'dato | Enseña a leer.',
      'dato | Son dos páginas.',
      'dato | Es corta.',
    ]);
    comprobarPosiciones(fuente, leido);
    expect(leido.bloques.map(({ inicio, fin }) => fuente.slice(inicio, fin))).toEqual([
      '"Usa `malloc` y dice \\"no\\"."',
      '"Enseña a *leer*."',
      '"Son dos páginas."',
      '"Es corta."',
    ]);
  });

  it('dice en qué línea está lo que no es JSON', () => {
    const fuente = '{"id":"a","resumen":"Bien."}\n{"id":"b","resumen":"Falta la llave."\n';
    expect(() => extraerJsonl(fuente, '05.jsonl')).toThrow(
      expect.objectContaining({ message: 'La línea 2 no es JSON.', place: { offset: 29 } }),
    );
  });
});

describe('palabras de la ontología', () => {
  it('reúne el nombre, el nombre en inglés y las variantes de cada término, en minúsculas', () => {
    const fuente = [
      'export const cache = definirTermino({',
      "  id: 'cache',",
      "  nombre: 'Memoria caché',",
      "  ingles: 'cache',",
      "  variantes: ['caché', 'Cachés'],",
      "  definicion: 'Una copia pequeña y cercana.',",
      '});',
      "const otra = { nombre: 'No es un término' };",
    ].join('\n');
    expect(terminosDe(fuente, 'cache.ts')).toEqual(['memoria caché', 'cache', 'caché', 'cachés']);
  });
});
