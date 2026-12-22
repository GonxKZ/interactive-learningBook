import { afterEach, describe, expect, it, vi } from 'vitest';
import { conObra, DATOS } from '#dominio/hipergrafo/_pruebas/datos.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { repositorioDePrueba } from './_pruebas/repositorio.ts';
import type { RepositorioDePrueba } from './_pruebas/repositorio.ts';
import { abrirBiblioteca, cargarBiblioteca, ErrorDeBiblioteca } from './biblioteca.ts';

let repositorio: RepositorioDePrueba | undefined;

afterEach(async () => {
  await repositorio?.borrar();
  repositorio = undefined;
});

async function preparar(datos: DatosOriginales | null): Promise<RepositorioDePrueba> {
  repositorio = await repositorioDePrueba(datos);
  return repositorio;
}

async function problemasAlCargar(ruta: string): Promise<readonly string[]> {
  try {
    await cargarBiblioteca(ruta);
  } catch (error) {
    if (error instanceof ErrorDeBiblioteca) return error.problemas;
    throw error;
  }
  return [];
}

describe('cargar la biblioteca desde la instantánea', () => {
  it('da las obras y el grafo traducidos, y dice que viene de la instantánea', async () => {
    const { ruta } = await preparar(DATOS);
    const biblioteca = await cargarBiblioteca(ruta);
    expect(biblioteca.modo).toBe('instantanea');
    expect([...biblioteca.recursos.keys()]).toEqual(DATOS.obras.map((obra) => obra.id));
    expect(biblioteca.hipergrafo.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-2026-origen']);
    expect(biblioteca.recursos.get('norma-c')?.acceso).toBe('borrador-de-norma');
    expect(biblioteca.sinFicha).toHaveLength(DATOS.obras.length);
    expect(biblioteca.correcciones.size).toBe(0);
  });

  it('dice que está completa si se le indica que ya se ha comprobado', async () => {
    const { ruta } = await preparar(DATOS);
    expect((await cargarBiblioteca(ruta, 'completa')).modo).toBe('completa');
  });

  it('aplica la ortografía, las correcciones y las fichas que encuentra', async () => {
    const { ruta, escribir } = await preparar(DATOS);
    await escribir(
      'datos/ortografia/grafo.es.json',
      JSON.stringify({ 'ms-1990-abierto': { title: 'Un libro que se puede compartír' } }),
    );
    await escribir(
      'datos/textos/obras/01.jsonl',
      `${JSON.stringify({ id: 'parcial-y', resumen: 'Un curso.', porQueImporta: 'Tiene muestras.' })}\n`,
    );
    const biblioteca = await cargarBiblioteca(ruta);
    expect(biblioteca.hipergrafo.hitos[0]?.titulo).toBe('Un libro que se puede compartír');
    expect(biblioteca.recursos.get('parcial-y')?.resumen).toBe('Un curso.');
    expect(biblioteca.sinFicha).not.toContain('parcial-y');
  });

  const PARA_DOS_HITOS = {
    id: ['ms-1990-abierto', 'ms-2026-origen'],
    campo: 'era',
    clase: 'errata',
    dice: 'La misma era',
    debeDecir: 'Otra era',
    motivo: 'La era se llama así.',
    fuentes: [],
  };

  it('una fila de correcciones vale para varios elementos que se corrigen por lo mismo', async () => {
    const hitos = DATOS.hitos.map((hito) => ({ ...hito, era: PARA_DOS_HITOS.dice }));
    const { ruta, escribir } = await preparar({ ...DATOS, hitos });
    await escribir('datos/correcciones/grafo.json', JSON.stringify([PARA_DOS_HITOS]));
    const { hipergrafo, correcciones } = await cargarBiblioteca(ruta);
    expect(hipergrafo.hitos.map((hito) => hito.era)).toEqual(['Otra era', 'Otra era']);
    expect([...correcciones.keys()]).toEqual(PARA_DOS_HITOS.id);
  });

  it('para un solo elemento no hace falta una lista', async () => {
    const { ruta, escribir } = await preparar(DATOS);
    const fila = { ...PARA_DOS_HITOS, id: ['ms-1990-abierto'] };
    await escribir('datos/correcciones/grafo.json', JSON.stringify([fila]));
    expect((await problemasAlCargar(ruta)).join()).toContain('datos/correcciones/grafo.json');
  });

  it('sin instantánea no abre', async () => {
    const { ruta } = await preparar(null);
    expect(await problemasAlCargar(ruta)).toEqual(['Falta datos/instantanea/sello.json.']);
  });

  it('no abre si las tablas de datos/ tienen problemas', async () => {
    const { ruta, escribir } = await preparar(DATOS);
    await escribir('datos/correcciones/grafo.json', '{}');
    expect(await problemasAlCargar(ruta)).toEqual([
      'datos/correcciones/grafo.json: se esperaba una lista y hay un objeto.',
    ]);
  });

  it('no abre si los datos tienen defectos, y los dice todos', async () => {
    const { ruta } = await preparar(conObra('parcial-y', { verified: false, decade: '1980s' }));
    expect(await problemasAlCargar(ruta)).toEqual([
      '«parcial-y»: el catálogo no la da por verificada.',
      '«parcial-y»: «1980s» no es la década de 2005.',
    ]);
  });
});

describe('el error de una biblioteca que no abre', () => {
  it('enumera los problemas y dice cuántos hay', () => {
    expect(new ErrorDeBiblioteca(['Uno.']).message).toBe(
      'La biblioteca no se puede abrir. Hay un problema:\n  · Uno.',
    );
    expect(new ErrorDeBiblioteca(['Uno.', 'Dos.']).message).toBe(
      'La biblioteca no se puede abrir. Hay 2 problemas:\n  · Uno.\n  · Dos.',
    );
  });

  it('no enseña más de cuarenta, pero los guarda todos', () => {
    const problemas = Array.from({ length: 45 }, (_, i) => `Problema ${i + 1}.`);
    const error = new ErrorDeBiblioteca(problemas);
    expect(error.problemas).toHaveLength(45);
    expect(error.name).toBe('ErrorDeBiblioteca');
    expect(error.message.split('\n')).toHaveLength(42);
    expect(error.message.endsWith('  · Problema 40.\n  … y 5 más.')).toBe(true);
  });
});

describe('abrir la biblioteca', () => {
  it('la abre una sola vez por proceso', () => {
    const primera = abrirBiblioteca();
    const segunda = abrirBiblioteca();
    expect(segunda).toBe(primera);
    primera.catch(() => undefined);
  });

  it.each([
    ['completa', 'completa'],
    ['instantanea', 'instantanea'],
    ['otra cosa', 'instantanea'],
  ])('si la integración ha dejado dicho «%s», el modo es «%s»', async (dicho, modo) => {
    vi.resetModules();
    vi.stubEnv('ESTRATOS_BIBLIOTECA', dicho);
    try {
      const modulo = await import('./biblioteca.ts');
      expect((await modulo.abrirBiblioteca()).modo).toBe(modo);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
