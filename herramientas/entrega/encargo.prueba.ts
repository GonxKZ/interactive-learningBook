import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { Archivo } from './alcance.ts';
import { cuantasMaquinas, encargar, MAS_MAQUINAS, parteDe, titulosDe } from './encargo.ts';
import type { Encargo, Tanda } from './encargo.ts';

const archivo = (ruta: string, usa: Partial<Omit<Archivo, 'ruta'>> = {}): Archivo => ({
  ruta,
  importa: [],
  recorre: [],
  lee: [],
  nombra: [],
  ...usa,
});

const LEGIBLE = 'src/domain/libro/legible.ts';
const NUMEROS = 'src/domain/texto/numeros.ts';
const SE_LEE = 'pruebas/laminas/se-lee.prueba.ts';
const CONTRATO = 'pruebas/laminas/contrato.prueba.ts';
const LA_FILA = 'pruebas/laminas/una-fila.prueba.ts';
const MESAS = 'pruebas/laboratorio/mesas.propiedades.ts';
const DEL_MOTOR = 'src/domain/instrumentos/ins-uno/motor.propiedades.ts';
const DEL_REGISTRO = 'src/ui/laboratorio/registro.prueba.ts';
const DE_LAMINAS = { recorre: ['contenido/laminas/*/montaje.ts'] };
const lamina = (nombre: string, importa: readonly string[] = []): readonly Archivo[] => [
  archivo(`contenido/laminas/${nombre}/lamina.ts`),
  archivo(`contenido/laminas/${nombre}/montaje.ts`, { importa }),
];
const simulador = (id: string): readonly Archivo[] => [
  archivo(`src/domain/instrumentos/${id}/motor.ts`, { importa: [NUMEROS] }),
  archivo(`src/domain/instrumentos/${id}/instrumento.ts`, {
    importa: [`src/domain/instrumentos/${id}/motor.ts`],
  }),
];

const LIBRO: readonly Archivo[] = [
  archivo(LEGIBLE),
  archivo(NUMEROS),
  archivo(SE_LEE, { importa: [LEGIBLE], ...DE_LAMINAS }),
  archivo(CONTRATO, DE_LAMINAS),
  archivo(LA_FILA, { importa: ['contenido/laminas/lam-fila/montaje.ts'] }),
  ...lamina('lam-fila', ['contenido/laminas/lam-fila/casos.ts']),
  archivo('contenido/laminas/lam-fila/casos.ts'),
  ...lamina('lam-fila-de-bytes'),
  ...lamina('lam-pila', [NUMEROS]),
  archivo('contenido/laminas/lam-plana/lamina.ts'),
  archivo(MESAS, { importa: ['src/ui/laboratorio/registro.ts'] }),
  archivo('src/ui/laboratorio/registro.ts', { recorre: ['src/domain/instrumentos/*/instrumento.ts'] }),
  archivo(DEL_REGISTRO, { importa: ['src/ui/laboratorio/registro.ts'] }),
  ...simulador('ins-uno'),
  ...simulador('ins-dos'),
  archivo(DEL_MOTOR, { importa: ['src/domain/instrumentos/ins-uno/motor.ts'] }),
  archivo('src/ui/instrumentos/ins-uno/vista.css'),
  archivo('pruebas/navegador/ins-uno.navegador.ts'),
  archivo('pruebas/estampa.prueba.ts', { lee: ['src/ui/**/*.css'] }),
  archivo('pruebas/documentacion.prueba.ts', {
    lee: ['.github/workflows/*', 'src/domain/*.ts'],
    nombra: ['docs', 'guiones', 'pruebas'],
  }),
];
const encargo = (...cambian: readonly string[]): Encargo =>
  encargar(cambian, LIBRO, (ruta) => !ruta.includes('viejo'));
const resumen = ({ tandas }: Encargo): readonly unknown[] =>
  tandas.map(({ pruebas, cosas, cambian, conMilCasos }) => ({
    pruebas,
    ...(cosas.length > 0 ? { cosas, cambian } : {}),
    ...(conMilCasos ? { conMilCasos } : {}),
  }));

describe('qué pruebas pide lo que cambia', () => {
  it('de una lámina, las comunes con ella sola, y enteras las que son suyas', () => {
    expect(resumen(encargo('contenido/laminas/lam-fila/casos.ts'))).toEqual([
      { pruebas: [SE_LEE, CONTRATO], cosas: ['lam-fila'], cambian: ['lam-fila'] },
      { pruebas: [LA_FILA] },
    ]);
  });

  it('de lo que usa una prueba para mirarlas todas, todas, pero solo en esa', () => {
    const TODAS = ['lam-fila', 'lam-fila-de-bytes', 'lam-pila'];
    expect(resumen(encargo(LEGIBLE))).toEqual([{ pruebas: [SE_LEE], cosas: TODAS, cambian: [] }]);
    expect(resumen(encargo(LEGIBLE, 'contenido/laminas/lam-pila/montaje.ts'))).toEqual([
      { pruebas: [SE_LEE], cosas: TODAS, cambian: ['lam-pila'] },
      { pruebas: [CONTRATO], cosas: ['lam-pila'], cambian: ['lam-pila'] },
    ]);
  });

  it('si cambia la propia prueba, también pasa por todas', () => {
    expect(resumen(encargo(CONTRATO))[0]).toMatchObject({ pruebas: [CONTRATO], cosas: { length: 3 } });
  });

  it('de lo que usan algunas, esas: una lámina y los dos simuladores', () => {
    expect(resumen(encargo(NUMEROS))).toEqual([
      { pruebas: [SE_LEE, CONTRATO], cosas: ['lam-pila'], cambian: ['lam-pila'] },
      { pruebas: [MESAS], cosas: ['ins-dos', 'ins-uno'], cambian: ['ins-dos', 'ins-uno'] },
      { pruebas: [DEL_MOTOR, DEL_REGISTRO] },
    ]);
  });

  it('un motor que cambia se prueba con mil casos, y los que no, con cien', () => {
    expect(resumen(encargo('src/domain/instrumentos/ins-uno/motor.ts'))).toEqual([
      { pruebas: [MESAS], cosas: ['ins-uno'], cambian: ['ins-uno'], conMilCasos: true },
      { pruebas: [DEL_MOTOR], conMilCasos: true },
      { pruebas: [DEL_REGISTRO] },
    ]);
  });
});

describe('lo que se queda sin mirar', () => {
  const sinMirar = (...cambian: readonly string[]): readonly string[] =>
    encargo(...cambian).sinMirar.map(({ que, porque }) => `${que}: ${porque}`);

  it('una lámina sin montaje ni relatos no la prueba nadie', () => {
    expect(encargo('contenido/laminas/lam-plana/lamina.ts').sinNada).toEqual(['lam-plana']);
    expect(encargo('contenido/laminas/lam-fila/lamina.ts').sinNada).toEqual([]);
    expect(encargo('contenido/laminas/lam-viejo/lamina.ts').sinNada).toEqual([]);
  });

  it('un guion y un trabajo de GitHub, aunque una prueba lea cómo se llaman', () => {
    const TRABAJO = '.github/workflows/entrega.yml';
    expect(sinMirar('guiones/subir.sh', TRABAJO)).toEqual([
      'guiones/subir.sh: no llega a él ninguna prueba',
      `${TRABAJO}: solo se sabe si va bien lanzándolo en GitHub`,
    ]);
    expect(resumen(encargo('guiones/subir.sh'))).toEqual([{ pruebas: ['pruebas/documentacion.prueba.ts'] }]);
  });

  it('lo que se quita, aunque una prueba lea la carpeta en la que estaba', () => {
    expect(sinMirar('src/domain/viejo.ts', 'pruebas/viejo.prueba.ts')).toEqual([
      'src/domain/viejo.ts: se ha quitado, y ya no lo usa nadie',
      'pruebas/viejo.prueba.ts: es una prueba, y se ha quitado',
    ]);
  });

  it('lo que se ve en Chrome se dice siempre', () => {
    expect(
      sinMirar('src/ui/instrumentos/ins-uno/vista.css', 'pruebas/navegador/ins-uno.navegador.ts'),
    ).toEqual([
      'src/ui/instrumentos/ins-uno/vista.css: se ve en Chrome, con medir.yml',
      'pruebas/navegador/ins-uno.navegador.ts: se ve en Chrome, con medir.yml',
    ]);
  });

  it('si no se mira nada de lo que cambia, la rama no se da por buena', () => {
    expect(encargo('guiones/subir.sh', '.github/workflows/entrega.yml').seMiraAlgo).toBe(false);
    expect(encargo('src/domain/viejo.ts', 'src/domain/viejo.prueba.ts').seMiraAlgo).toBe(false);
    expect(encargo('guiones/subir.sh', LEGIBLE).seMiraAlgo).toBe(true);
  });

  it('las páginas, los programas y los documentos los miran otras comprobaciones', () => {
    const paginas = encargo(
      'contenido/v3/lisp.mdx',
      'ejemplos/objetos/tarifa/tarifa.cpp',
      'docs/guias/pruebas.md',
    );
    expect(paginas).toMatchObject({ sinMirar: [], seMiraAlgo: true });
  });

  it('de cada archivo se sabe qué pruebas lo miran', () => {
    expect(encargo(LEGIBLE, DEL_MOTOR).soloPor).toEqual(
      new Map([
        [LEGIBLE, [SE_LEE]],
        [DEL_MOTOR, [DEL_MOTOR]],
      ]),
    );
  });
});

const nombres = fc.uniqueArray(
  fc.stringMatching(/^[a-z]{1,4}(?:-[a-z]{1,4}){0,2}$/u).map((resto) => `lam-${resto}`),
  { minLength: 2, maxLength: 9 },
);

describe('en cuántas máquinas', () => {
  const [enSeLee] = encargo(LEGIBLE).tandas;
  if (enSeLee === undefined) throw new Error('Falta la tanda de todas las láminas');
  const NOMBRE = 'pruebas/laminas/nombre-a-la-vista.prueba.ts';
  const deNombre = (cuantas: number): Tanda => ({
    ...enSeLee,
    pruebas: [NOMBRE],
    cosas: Array.from({ length: cuantas }, (_, i) => `lam-${String(i)}`),
    todas: 311,
  });

  it('una lámina cabe en una, y todas en la prueba que más tarda, en tres', () => {
    expect(cuantasMaquinas([])).toBe(1);
    expect(cuantasMaquinas([deNombre(1)])).toBe(1);
    expect(cuantasMaquinas([deNombre(311)])).toBe(3);
  });

  it('nunca se piden más de las que tocan', () => {
    expect(cuantasMaquinas(Array.from({ length: 40 }, () => deNombre(311)))).toBe(MAS_MAQUINAS);
  });

  test.prop([nombres, fc.array(fc.string({ minLength: 1 })), fc.integer({ min: 1, max: MAS_MAQUINAS })])(
    'entre todas pasan todo una vez, y cada lámina va siempre a la misma',
    (cosas, enteras, maquinas) => {
      const tandas: readonly Tanda[] = [
        { ...enSeLee, cosas, cambian: cosas.slice(0, 1) },
        { ...enSeLee, que: 'otra', cosas: cosas.slice(1) },
        { ...enSeLee, familia: null, cosas: [], cambian: [], pruebas: enteras },
      ];
      const partes = Array.from({ length: maquinas }, (_, i) => parteDe(tandas, i + 1, maquinas));
      const juntas = partes.flat();
      const de = (que: string) => juntas.filter((una) => una.que === que && una.familia !== null);
      expect(de(enSeLee.que).flatMap((una) => una.cosas)).toHaveLength(cosas.length);
      expect(de(enSeLee.que).flatMap((una) => una.cambian)).toEqual(cosas.slice(0, 1));
      expect(new Set(de('otra').flatMap((una) => una.cosas))).toEqual(new Set(cosas.slice(1)));
      const lasEnteras = juntas.filter(({ familia }) => familia === null).flatMap(({ pruebas }) => pruebas);
      expect(lasEnteras.toSorted()).toEqual(enteras.toSorted());
      for (const una of cosas) {
        const donde = partes.filter((parte) => parte.some((tanda) => tanda.cosas.includes(una)));
        expect(donde).toHaveLength(1);
      }
    },
  );
});

describe('los títulos que se piden', () => {
  test.prop([nombres, fc.nat()])(
    'los de esas láminas, aunque el nombre de una empiece como el de otra',
    (todas, n) => {
      const elegidas = todas.slice(0, 1 + (n % (todas.length - 1)));
      const patron = new RegExp(titulosDe(elegidas, 'lam-', false));
      for (const una of todas) {
        for (const titulo of [`${una} cumple su contrato`, `en ${una}, cada paso`, `«${una}»`, una])
          expect(patron.test(titulo), titulo).toBe(elegidas.includes(una));
      }
      expect(patron.test('ninguna calla un paso')).toBe(false);
    },
  );

  it('y los que no son de ninguna, si se piden', () => {
    const patron = new RegExp(titulosDe(['lam-fila'], 'lam-', true));
    expect(patron.test('todas las láminas montadas cumplen su contrato ninguna calla un paso')).toBe(true);
    expect(patron.test('en lam-fila, cada paso')).toBe(true);
    expect(patron.test('en lam-fila-de-bytes, cada paso')).toBe(false);
  });
});
