import { describe, expect, it } from 'vitest';
import type { Familia, Tanda } from './encargo.ts';
import { leerInforme, loQueFalta, miradoEnBalde, sinPasar } from './informe.ts';
import type { Pasada, Vuelta } from './informe.ts';

type Prueba = readonly [titulo: string, estado: string];
const pasadas = (archivos: Readonly<Record<string, readonly Prueba[]>>): readonly Pasada[] =>
  leerInforme(
    {
      numTotalTests: 1,
      testResults: Object.entries(archivos).map(([ruta, titulos]) => ({
        name: `/copia/${ruta}`,
        status: 'passed',
        assertionResults: titulos.map(([fullName, status]) => ({ fullName, status, title: fullName })),
      })),
    },
    '/copia',
  );

const CONTRATO = 'pruebas/laminas/contrato.prueba.ts';
const SE_LEE = 'pruebas/laminas/se-lee.prueba.ts';
const DEL_CATALOGO = 'pruebas/explorador/catalogo-real.prueba.ts';

describe('de qué no ha pasado ninguna prueba', () => {
  it('de lo que solo se ha saltado, aunque Vitest salga con 0', () => {
    const uno = pasadas({
      [CONTRATO]: [
        ['el contrato lam-celda-dram', 'passed'],
        ['el contrato lam-fila', 'skipped'],
      ],
    });
    expect(sinPasar(uno, 'lam-celda-dram')).toBeNull();
    expect(sinPasar(uno, 'lam-fila')).toBe(`no ha pasado ninguna de las suyas en ${CONTRATO}`);
  });

  it('un archivo que se la salta se nombra aunque haya pasado en otro', () => {
    const dos = pasadas({
      [CONTRATO]: [['lam-fila cumple su contrato', 'passed']],
      [SE_LEE]: [
        ['en lam-fila, cada paso', 'skipped'],
        ['en lam-celda-dram, cada paso', 'passed'],
      ],
    });
    expect(sinPasar(dos, 'lam-fila')).toBe(`no ha pasado ninguna de las suyas en ${SE_LEE}`);
    expect(sinPasar(dos, 'lam-celda-dram')).toBeNull();
  });

  it('de un nombre no responde otro que lo lleva dentro', () => {
    const uno = pasadas({ [CONTRATO]: [['en lam-celda-dram, cada paso lleva su nombre', 'passed']] });
    for (const otro of ['lam-celda', 'celda-dram', 'lam-celda-dra'])
      expect(sinPasar(uno, otro)).toBe('ninguna prueba lleva su nombre');
  });

  it('un informe que no es de Vitest no se da por bueno', () => {
    expect(() => leerInforme({}, '/copia')).toThrow();
  });
});

const LAMINAS: Familia = {
  que: 'las láminas',
  esSuya: () => true,
  cosa: /lam/u,
  nombre: 'lam-',
  porVariable: false,
};
const tanda = (que: string, pruebas: readonly string[], cambian: readonly string[] | null = null): Tanda => ({
  que,
  pruebas,
  cosas: cambian ?? [],
  todas: 311,
  cambian: cambian ?? [],
  familia: cambian === null ? null : LAMINAS,
  conMilCasos: false,
});

describe('lo que falta para dar la rama por acabada', () => {
  it('nada, si todo lo que cambia ha pasado en alguna de sus tandas', () => {
    const vueltas: readonly Vuelta[] = [
      {
        tanda: tanda('las láminas, todas', [SE_LEE], ['lam-fila']),
        bien: true,
        pasadas: pasadas({ [SE_LEE]: [['en lam-fila, cada paso', 'passed']] }),
      },
      {
        tanda: tanda('las láminas', [CONTRATO], ['lam-fila']),
        bien: true,
        pasadas: pasadas({ [CONTRATO]: [['ninguna calla un paso', 'passed']] }),
      },
    ];
    expect(loQueFalta(vueltas)).toEqual([]);
  });

  it('lo que está en rojo, lo que Vitest no encuentra y la lámina por la que no pasa nadie', () => {
    const vueltas: readonly Vuelta[] = [
      {
        tanda: tanda('las láminas', [CONTRATO], ['lam-fila', 'lam-pila']),
        bien: false,
        pasadas: pasadas({
          [CONTRATO]: [
            ['lam-fila cumple su contrato', 'failed'],
            ['lam-pila cumple su contrato', 'passed'],
          ],
        }),
      },
      { tanda: tanda('las demás', ['pruebas/una.prueba.ts']), bien: true, pasadas: [] },
    ];
    expect(loQueFalta(vueltas)).toEqual([
      'las láminas',
      'pruebas/una.prueba.ts: Vitest no la ha encontrado',
      `lam-fila: no ha pasado ninguna de las suyas en ${CONTRATO}`,
    ]);
  });
});

describe('lo que solo miran pruebas que aquí se saltan', () => {
  const enDos: readonly Vuelta[] = [
    {
      tanda: tanda('las demás', [DEL_CATALOGO, 'pruebas/una.prueba.ts']),
      bien: true,
      pasadas: pasadas({
        [DEL_CATALOGO]: [['el catálogo de verdad', 'skipped']],
        'pruebas/una.prueba.ts': [['una', 'passed']],
      }),
    },
  ];

  it('se dice, y lo que mira también otra no', () => {
    const soloPor = new Map([
      ['src/infrastructure/catalogo.ts', [DEL_CATALOGO]],
      ['src/domain/catalogo.ts', [DEL_CATALOGO, 'pruebas/una.prueba.ts']],
      ['guiones/subir.sh', []],
    ]);
    expect(miradoEnBalde(soloPor, enDos)).toEqual([
      {
        que: 'src/infrastructure/catalogo.ts',
        porque: `se ha saltado entera ${DEL_CATALOGO}, que necesita algo que aquí no hay`,
      },
    ]);
  });

  it('una prueba común que no encuentra a una lámina no cuenta como saltada: de eso se queja lo otro', () => {
    const vueltas: readonly Vuelta[] = [
      {
        tanda: tanda('las láminas', [CONTRATO], ['lam-fila']),
        bien: true,
        pasadas: pasadas({ [CONTRATO]: [['lam-pila cumple su contrato', 'skipped']] }),
      },
    ];
    expect(miradoEnBalde(new Map([['src/domain/montaje/contrato.ts', [CONTRATO]]]), vueltas)).toEqual([]);
    expect(loQueFalta(vueltas)).toEqual(['lam-fila: ninguna prueba lleva su nombre']);
  });
});
