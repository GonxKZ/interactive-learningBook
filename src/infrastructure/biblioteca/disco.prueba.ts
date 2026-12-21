import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { leerCarpeta, leerCorrecciones, leerTexto } from './disco.ts';

let repositorio = '';

beforeEach(async () => {
  repositorio = await mkdtemp(join(tmpdir(), 'estratos-disco-'));
});

afterEach(async () => {
  await rm(repositorio, { recursive: true, force: true });
});

async function escribir(ruta: string, contenido: string): Promise<void> {
  await mkdir(dirname(join(repositorio, ruta)), { recursive: true });
  await writeFile(join(repositorio, ruta), contenido);
}

const TABLAS_VACIAS = async (): Promise<void> => {
  await escribir('datos/correcciones/accesos.json', '{}');
  await escribir('datos/correcciones/prerrequisitos.json', '{}');
  await escribir('datos/correcciones/grafo.json', '[]');
  await escribir('datos/correcciones/catalogo.json', '[]');
};

describe('leer del disco', () => {
  it('un archivo que no existe es null; otro error se propaga', async () => {
    expect(await leerTexto(join(repositorio, 'no-existe.json'))).toBeNull();
    expect(await leerTexto(join(repositorio, 'no-existe/dentro.json'))).toBeNull();
    await escribir('archivo', 'x');
    expect(await leerTexto(join(repositorio, 'archivo/dentro.json'))).toBeNull();
    await expect(leerTexto(repositorio)).rejects.toThrow();
  });

  it('una carpeta que no existe no tiene archivos, y las subcarpetas no cuentan', async () => {
    expect(await leerCarpeta(join(repositorio, 'nada'))).toEqual(new Map());
    await escribir('c/a.jsonl', 'uno');
    await escribir('c/sub/b.jsonl', 'dos');
    expect(await leerCarpeta(join(repositorio, 'c'))).toEqual(new Map([['a.jsonl', 'uno']]));
    await escribir('fichero', 'x');
    await expect(leerCarpeta(join(repositorio, 'fichero'))).resolves.toEqual(new Map());
  });
});

describe('las correcciones', () => {
  it('exigen las cuatro tablas escritas a mano', async () => {
    const { problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([
      'Falta datos/correcciones/accesos.json.',
      'Falta datos/correcciones/prerrequisitos.json.',
      'Falta datos/correcciones/grafo.json.',
      'Falta datos/correcciones/catalogo.json.',
    ]);
  });

  it('pasan cada tabla por su esquema', async () => {
    await escribir('datos/correcciones/accesos.json', '{"norma-c": {"acceso": "regalo", "motivo": "Sí"}}');
    await escribir('datos/correcciones/prerrequisitos.json', '{');
    await escribir('datos/correcciones/grafo.json', '{}');
    await escribir(
      'datos/correcciones/catalogo.json',
      JSON.stringify([
        { id: 'norma-c', campo: 'year', dice: '2011', debeDecir: 2012, motivo: 'Sí.', prueba: 'Portada.' },
        {
          id: 'norma-c',
          campo: 'local_path',
          dice: 'a.pdf',
          debeDecir: 'b.pdf',
          motivo: 'Sí.',
          prueba: 'Portada.',
        },
        {
          id: 'norma-c',
          campo: 'canonical_url',
          dice: '',
          debeDecir: 'ftp://x',
          motivo: 'Sí.',
          prueba: 'Portada.',
        },
        { id: 'norma-c', campo: 'title', dice: 'A', debeDecir: 'B', motivo: 'Sí.', prueba: '' },
        { id: 'norma-c', campo: 'decade', dice: 'A', debeDecir: 'B', motivo: 'Sí.', prueba: 'Portada.' },
      ]),
    );
    const { problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([
      'datos/correcciones/accesos.json › norma-c › acceso: «regalo» no es ninguno de los valores admitidos (obra-abierta, documentacion-oficial, borrador-de-norma, propuesta, copia-autorizada, parcialmente-gratuita).',
      'datos/correcciones/prerrequisitos.json: no es JSON.',
      'datos/correcciones/grafo.json: se esperaba una lista y hay un objeto.',
      'datos/correcciones/catalogo.json › [0] («norma-c») › dice: se esperaba un número y hay el texto «2011».',
      'datos/correcciones/catalogo.json › [1] («norma-c») › debeDecir: se esperaba null y hay el texto «b.pdf».',
      'datos/correcciones/catalogo.json › [2] («norma-c») › debeDecir: tiene que ser una dirección web o estar vacío.',
      'datos/correcciones/catalogo.json › [3] («norma-c») › prueba: no puede estar vacío.',
      'datos/correcciones/catalogo.json › [4] («norma-c») › campo: «decade» no encaja con ninguna de las formas admitidas.',
    ]);
  });

  it('la ortografía y las fichas son opcionales', async () => {
    await TABLAS_VACIAS();
    const { correcciones, problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([]);
    expect(correcciones.ortografia).toEqual(new Map());
    expect(correcciones.fichas).toEqual([]);
  });

  it('traen cada tabla a su forma', async () => {
    await escribir(
      'datos/correcciones/accesos.json',
      '{"norma-c": {"acceso": "borrador-de-norma", "motivo": "Lo dice la portada."}}',
    );
    await escribir(
      'datos/correcciones/prerrequisitos.json',
      '{"c_basico": {"saber": "C básico"}, "libro-abierto-c": {"obra": "libro-abierto"}}',
    );
    await escribir(
      'datos/correcciones/grafo.json',
      JSON.stringify([
        {
          id: 'ms-1990-abierto',
          campo: 'title',
          clase: 'errata',
          dice: 'Libro',
          debeDecir: 'Libros',
          motivo: 'Falta una letra.',
          fuentes: [],
        },
      ]),
    );
    const fila = {
      id: 'norma-c',
      campo: 'year',
      dice: 2011,
      debeDecir: 2012,
      motivo: 'La portada dice 2012.',
      prueba: 'Página 1.',
    };
    await escribir('datos/correcciones/catalogo.json', JSON.stringify([fila]));
    await escribir('datos/ortografia/grafo.es.json', '{"ms-1990-abierto": {"era": "Época"}}');
    const { correcciones, problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([]);
    expect(correcciones.accesos).toEqual(
      new Map([['norma-c', { acceso: 'borrador-de-norma', motivo: 'Lo dice la portada.' }]]),
    );
    expect(correcciones.prerrequisitos).toEqual(
      new Map([
        ['c_basico', { clase: 'saber', texto: 'C básico' }],
        ['libro-abierto-c', { clase: 'obra', id: 'libro-abierto' }],
      ]),
    );
    expect(correcciones.grafo).toHaveLength(1);
    expect(correcciones.catalogo).toEqual([fila]);
    expect(correcciones.ortografia).toEqual(new Map([['ms-1990-abierto', new Map([['era', 'Época']])]]));
  });

  it('leen las fichas de cada carpeta, saltando las líneas en blanco', async () => {
    await TABLAS_VACIAS();
    await escribir(
      'datos/textos/obras/01.jsonl',
      '{"id":"libro-abierto","resumen":"Un resumen.","porQueImporta":"Importa."}\n\n',
    );
    await escribir(
      'datos/textos/obras/07.jsonl',
      '{"id":"norma-c","resumen":"Otro.","porQueImporta":"También."}',
    );
    const { correcciones, problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([]);
    expect(correcciones.fichas).toEqual([
      { id: 'libro-abierto', carpeta: '01', resumen: 'Un resumen.', porQueImporta: 'Importa.' },
      { id: 'norma-c', carpeta: '07', resumen: 'Otro.', porQueImporta: 'También.' },
    ]);
  });

  it('señalan un archivo de fichas con otro nombre y cada línea rota', async () => {
    await TABLAS_VACIAS();
    await escribir('datos/textos/obras/obras.jsonl', '');
    await escribir(
      'datos/textos/obras/01.jsonl',
      '{"id":"libro-abierto","resumen":"Un resumen."}\nno es json\n{"id":"parcial-y","resumen":"R.","porQueImporta":"P.","extra":1}\n',
    );
    const { problemas } = await leerCorrecciones(repositorio);
    expect(problemas).toEqual([
      'datos/textos/obras/01.jsonl, línea 1 › porQueImporta: falta este campo.',
      'datos/textos/obras/01.jsonl, línea 2: no es JSON.',
      'datos/textos/obras/01.jsonl, línea 3: sobra el campo «extra».',
      'datos/textos/obras/obras.jsonl no es un archivo de fichas: se llaman como su carpeta, «07.jsonl».',
    ]);
  });
});
