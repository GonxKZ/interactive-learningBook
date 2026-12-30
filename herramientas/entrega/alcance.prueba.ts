import { describe, expect, it } from 'vitest';
import { alcanceDe, escritas, recorridos } from './alcance.ts';
import type { Archivo } from './alcance.ts';

const archivo = (ruta: string, usa: Partial<Omit<Archivo, 'ruta'>> = {}): Archivo => ({
  ruta,
  importa: [],
  recorre: [],
  lee: [],
  nombra: [],
  ...usa,
});

const LEGIBLE = 'src/domain/libro/legible.ts';
const LETRA = 'pruebas/laminas/letra.ts';
const SE_LEE = 'pruebas/laminas/se-lee.prueba.ts';
const MONTAJE = 'contenido/laminas/lam-fila/montaje.ts';
const REGISTRO = 'src/ui/anatomia/registro.ts';
const DEL_REGISTRO = 'src/ui/anatomia/registro.prueba.ts';
const alcance = alcanceDe([
  archivo(LEGIBLE),
  archivo(LETRA, { importa: [LEGIBLE] }),
  archivo(SE_LEE, { importa: [LETRA], recorre: ['contenido/laminas/*/montaje.ts'] }),
  archivo(MONTAJE),
  archivo(REGISTRO, { recorre: ['contenido/laminas/*/lamina.ts'] }),
  archivo(DEL_REGISTRO, { importa: [REGISTRO] }),
  archivo('pruebas/tarifa.prueba.ts', { lee: ['ejemplos/objetos/tarifa'] }),
  archivo('pruebas/todos.prueba.ts', { lee: ['ejemplos/*/*/manifiesto.json'] }),
  archivo('pruebas/documentacion.prueba.ts', { nombra: ['src'] }),
  archivo('uno.ts', { importa: ['otro.ts'] }),
  archivo('otro.ts', { importa: ['uno.ts'] }),
]);

describe('a quién llega un cambio', () => {
  it('a quien lo importa, y a quien importa a ese, hasta las pruebas', () => {
    expect([...alcance([LETRA])]).toEqual([LETRA, SE_LEE]);
  });

  it('a quien recorre su carpeta, aunque no lo nombre', () => {
    expect([...alcance([MONTAJE])]).toEqual([MONTAJE, SE_LEE]);
    expect([...alcance(['contenido/laminas/lam-fila/lamina.ts'])]).toContain(DEL_REGISTRO);
  });

  it('a quien lo lee del disco por su nombre, por el de su carpeta o con comodines', () => {
    const programa = 'ejemplos/objetos/tarifa/tarifa.cpp';
    expect([...alcance([programa])]).toEqual([programa, 'pruebas/tarifa.prueba.ts']);
    expect([...alcance(['ejemplos/objetos/tarifa/manifiesto.json'])]).toContain('pruebas/todos.prueba.ts');
    expect([...alcance(['ejemplos/objetos/tarifas/tarifas.cpp'])]).toHaveLength(1);
  });

  it('a quien nombra la carpeta entera, si lo que cambia está en ella', () => {
    expect([...alcance([LEGIBLE])]).toEqual([LEGIBLE, LETRA, 'pruebas/documentacion.prueba.ts', SE_LEE]);
    // `REGISTRO` está en `src` y usa la lámina, pero él no ha cambiado.
    expect([...alcance(['contenido/laminas/lam-fila/lamina.ts'])]).not.toContain(
      'pruebas/documentacion.prueba.ts',
    );
  });

  it('se le puede decir que un uso no cuenta', () => {
    expect([...alcance([MONTAJE, LETRA], (_, uso) => uso !== 'recorre')]).toEqual([MONTAJE, LETRA, SE_LEE]);
    expect([...alcance([MONTAJE], (_, uso) => uso !== 'recorre')]).toEqual([MONTAJE]);
  });

  it('dos que se importan el uno al otro no lo dejan dando vueltas', () => {
    expect([...alcance(['uno.ts'])]).toEqual(['uno.ts', 'otro.ts']);
  });
});

describe('lo que recorre un archivo', () => {
  it('de una expresión o de varias, con sus tipos, y sin las que quitan algo', () => {
    const texto = `
      const guiones = import.meta.glob<{ guion: Guion }>('/contenido/laminas/*/guion.ts');
      const datos = import.meta.glob<Readonly<Record<string, Relato>>>(['../a/*.ts', '!../a/no.ts'], { eager: true });
      const paginas = import.meta.glob('/src/pages/**/*.astro');`;
    expect(recorridos('pruebas/laminas/planos.prueba.ts', texto)).toEqual([
      'contenido/laminas/*/guion.ts',
      'pruebas/a/*.ts',
      'src/pages/**/*.astro',
    ]);
  });
});

describe('las rutas que lleva escritas una prueba', () => {
  const RAICES = ['contenido', 'docs', 'ejemplos', 'package.json', 'src'];
  const enLaPrueba = (texto: string) => escritas('pruebas/editorial/tablas.prueba.ts', texto, RAICES);

  it('desde la raíz o desde donde está ella, y lo que se rellena vale por cualquier cosa', () => {
    expect(
      enLaPrueba(
        "abrir(`ejemplos/${grupo}/tarifa/ejecucion.json`); new URL('../../contenido/ontologia/', aqui)",
      ),
    ).toEqual({ lee: ['ejemplos/*/tarifa/ejecucion.json', 'contenido/ontologia'], nombra: [] });
  });

  it('un nombre sin nada delante es el de algo que está al lado', () => {
    const { lee } = enLaPrueba(
      "leer('medidas.json'); toMatchFileSnapshot(`relatos/${id}.txt`); new URL('muestras', import.meta.url)",
    );
    expect(lee).toEqual([
      'pruebas/editorial/medidas.json',
      'pruebas/editorial/relatos/*.txt',
      'pruebas/editorial/muestras',
    ]);
  });

  it('lo que se abre con su URL está al lado aunque se llame como algo de la raíz', () => {
    const { lee } = enLaPrueba("new URL('ejemplos/tarifa.json', import.meta.url)");
    expect(lee).toContain('pruebas/editorial/ejemplos/tarifa.json');
  });

  it('una ruta escrita a trozos se lee entera, y una lista de nombres no es una ruta', () => {
    expect(enLaPrueba("join(process.cwd(), 'ejemplos', 'bits')").lee).toEqual(['ejemplos/bits']);
    expect(enLaPrueba("['ejemplos', 'bits'].includes(una)").lee).toEqual([]);
  });

  it('lo que se nombra en un comentario no se lee', () => {
    const texto = `/**
 * Lo compara con \`medidas.json\`.
 */
// El programa está en \`ejemplos/objetos/tarifa\`.
leer('ejemplos/*/*/manifiesto.json');`;
    expect(enLaPrueba(texto).lee).toEqual(['ejemplos/*/*/manifiesto.json']);
  });

  it('nombrar una carpeta entera de la raíz no es leer algo de ella', () => {
    expect(enLaPrueba("documentosEn('docs'); leer('package.json'); globSync('src/**/*.ts')")).toEqual({
      lee: ['package.json'],
      nombra: ['src/**/*.ts', 'docs'],
    });
  });

  it('una palabra que se llama como una carpeta no cuenta', () => {
    expect(enLaPrueba("it('los docs de contenido y sus ejemplos')")).toEqual({ lee: [], nombra: [] });
  });

  it('lo que importa o recorre no se cuenta otra vez', () => {
    expect(
      enLaPrueba(
        "import a from '#contenido/plan/volumen-1.ts'; import.meta.glob('../../contenido/tablas/*.ts')",
      ),
    ).toEqual({ lee: [], nombra: [] });
  });
});
