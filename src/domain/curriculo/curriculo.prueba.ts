import { describe, expect, it } from 'vitest';
import { BLOQUES, CARPETAS, LABORATORIOS, MITOS } from '../compartido/identificadores.ts';
import { planificar } from './capitulo.ts';
import type { BorradorDeCapitulo, PlanDeCapitulo, PlanDeVolumen } from './capitulo.ts';
import { huecosDelPlan, incoherenciasDelPlan } from './cobertura.ts';
import { huecosDeLectura } from './lectura.ts';

const capitulo = (id: PlanDeCapitulo['id'], extra: Partial<BorradorDeCapitulo> = {}): PlanDeCapitulo =>
  planificar({
    id,
    slug: id,
    titulo: id,
    pregunta: '¿Por qué?',
    promesa: 'Sabrás',
    bloques: ['A'],
    temas: [{ id: 'unico', compromiso: 'Todo' }],
    prerrequisitos: [],
    terminos: [],
    fuentes: ['r1', 'r2'],
    laminas: [`lam-${id}`],
    ...extra,
  });

const volumen = (
  numero: PlanDeVolumen['numero'],
  ...capitulos: readonly PlanDeCapitulo[]
): PlanDeVolumen => ({
  numero,
  nombre: 'Silicio',
  titulo: 'T',
  resumen: 'R',
  carpetas: CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen'),
  capitulos,
});

const completo = [
  volumen(
    1,
    capitulo('v1-c01', {
      bloques: BLOQUES,
      seccionesOrigen: Array.from({ length: 49 }, (_, i) => i + 1),
      mitos: MITOS,
      laboratorios: LABORATORIOS,
      hitos: ['ms-1'],
      terminos: ['bit'],
    }),
    capitulo('v1-c02', {
      prerrequisitos: ['v1-c01'],
      dialogaCon: ['v1-c01'],
      terminos: ['byte'],
      lecturas: ['r3'],
    }),
  ),
];
const exigencias = { hitos: ['ms-1'], recursos: ['r1', 'r2', 'r3'] } as const;

describe('borrador de capítulo', () => {
  it('lo que no se declara queda vacío, y lo declarado se respeta', () => {
    const { laminas, hitos, ...resto } = capitulo('v1-c01', { hitos: ['ms-1'] });
    expect([laminas, hitos]).toEqual([['lam-v1-c01'], ['ms-1']]);
    const { dialogaCon, seccionesOrigen, mitos, laboratorios, instrumentos, rayosx, lecturas, hilos } = resto;
    expect(
      [dialogaCon, seccionesOrigen, mitos, laboratorios, instrumentos, rayosx, lecturas, hilos].flat(),
    ).toEqual([]);
  });
});

describe('cobertura del plan', () => {
  it('un plan que lo cubre todo no tiene huecos ni incoherencias', () => {
    expect(huecosDelPlan(completo, exigencias)).toEqual([]);
    expect(incoherenciasDelPlan(completo)).toEqual([]);
  });

  it('nombra cada cosa que nadie se compromete a explicar', () => {
    const escaso = [{ ...volumen(1, capitulo('v1-c01', { bloques: BLOQUES.slice(1) })), carpetas: [] }];
    const huecos = huecosDelPlan(escaso, { hitos: ['ms-x'], recursos: ['r1', 'r9'] });
    expect(huecos).toContain('El bloque A no tiene capítulo responsable');
    expect(huecos).toContain('La sección de origen 49 no tiene capítulo responsable');
    expect(huecos).toContain('El mito 21 no tiene capítulo responsable');
    expect(huecos).toContain('El laboratorio lab12 no tiene capítulo responsable');
    expect(huecos).toContain('El hito ms-x no tiene capítulo responsable');
    expect(huecos).toContain('La obra r9 no tiene capítulo responsable');
    expect(huecos).toContain('La carpeta 17_gpu_cuda_y_computacion_heterogenea no tiene volumen responsable');
    expect(huecos).not.toContain('La obra r1 no tiene capítulo responsable');
    expect(huecos).not.toContain('La carpeta 00_fuentes_origen no tiene volumen responsable');
    expect(huecos).toHaveLength(1 + 49 + 21 + 12 + 1 + 1 + 17);
  });

  it('un mito, un término, una lámina, unos rayos X o un instrumento tienen un solo responsable', () => {
    const doble = {
      mitos: [3],
      terminos: ['t'],
      laminas: ['lam-x'],
      rayosx: ['rx-x'],
      instrumentos: ['ins-x'],
    } as const;
    const huecos = huecosDelPlan(
      [volumen(1, capitulo('v1-c01', doble), capitulo('v1-c02', doble))],
      exigencias,
    );
    expect(huecos.filter((hueco) => hueco.includes('más de un'))).toEqual([
      'El mito 3 tiene más de un capítulo responsable',
      'El término t tiene más de un capítulo responsable',
      'La lámina lam-x tiene más de un capítulo responsable',
      'La vista de rayos X rx-x tiene más de un capítulo responsable',
      'El instrumento ins-x tiene más de un capítulo responsable',
    ]);
  });
});

describe('coherencia del plan', () => {
  it('detecta numeración, prerrequisitos imposibles, rutas repetidas y capítulos sin nada que tocar', () => {
    const plan = [
      volumen(
        1,
        capitulo('v1-c01', { prerrequisitos: ['v1-c03', 'v8-c09'], dialogaCon: ['v7-c07'], slug: 'igual' }),
        capitulo('v1-c03', {
          slug: 'igual',
          laminas: [],
          temas: [
            { id: 'a', compromiso: '1' },
            { id: 'a', compromiso: '2' },
          ],
        }),
      ),
    ];
    expect(incoherenciasDelPlan(plan)).toEqual([
      'La ruta 1/igual está repetida',
      'v1-c03 ocupa el lugar de v1-c02',
      'v1-c01 exige v1-c03, que se lee después',
      'v1-c01 exige v8-c09, que no existe',
      'v1-c01 dialoga con v7-c07, que no existe',
      'v1-c03 compromete dos veces el tema «a»',
      'v1-c03 no tiene nada que tocar: ni lámina, ni rayos X, ni laboratorio, ni instrumento',
    ]);
    expect(incoherenciasDelPlan([volumen(1, capitulo('v1-c01'), capitulo('v1-c01'))])).toContain(
      'El capítulo v1-c01 está repetido',
    );
  });

  it('basta una lámina, unos rayos X, un laboratorio o un instrumento para que haya algo que tocar', () => {
    const solo = (extra: Partial<BorradorDeCapitulo>) =>
      incoherenciasDelPlan([volumen(1, capitulo('v1-c01', { laminas: [], ...extra }))]);
    expect(solo({ rayosx: ['rx-a'] })).toEqual([]);
    expect(solo({ laboratorios: ['lab01'] })).toEqual([]);
    expect(solo({ laminas: ['lam-a'] })).toEqual([]);
    expect(solo({ instrumentos: ['ins-a'] })).toEqual([]);
    expect(solo({ rayosx: ['rx-a'], laboratorios: ['lab01'] })).toEqual([]);
    expect(solo({})).toHaveLength(1);
  });

  it('un capítulo no puede exigirse a sí mismo', () => {
    expect(incoherenciasDelPlan([volumen(1, capitulo('v1-c01', { prerrequisitos: ['v1-c01'] }))])).toEqual([
      'v1-c01 exige v1-c01, que se lee después',
    ]);
  });
});

describe('lectura sin huecos', () => {
  const primero = { capitulo: 'v1-c01', desarrolla: ['unico'] } as const;
  const segundo = { capitulo: 'v1-c02', desarrolla: ['unico'] } as const;

  it('definir, y después usar, en el mismo capítulo o en otro posterior', () => {
    const textos = [
      {
        ...primero,
        usos: [
          { clase: 'adelanta', termino: 'byte' },
          { clase: 'define', termino: 'bit' },
          { clase: 'usa', termino: 'bit' },
        ],
      },
      {
        ...segundo,
        usos: [
          { clase: 'usa', termino: 'bit' },
          { clase: 'define', termino: 'byte' },
          { clase: 'usa', termino: 'byte' },
        ],
      },
    ] as const;
    expect(huecosDeLectura(completo, textos)).toEqual([]);
  });

  it('dar algo por sabido antes de construirlo es un error, también dentro del mismo capítulo', () => {
    const textos = [
      {
        ...primero,
        usos: [
          { clase: 'usa', termino: 'bit' },
          { clase: 'define', termino: 'bit' },
          { clase: 'usa', termino: 'byte' },
          { clase: 'usa', termino: 'qubit' },
        ],
      },
    ] as const;
    expect(huecosDeLectura(completo, textos)).toEqual([
      'v1-c01 da por sabido «bit» antes de construirlo (v1-c01)',
      'v1-c01 da por sabido «byte» antes de construirlo (v1-c02)',
      'v1-c01 nombra «qubit», que ningún capítulo construye',
    ]);
  });

  it('cada promesa se cumple una vez, en su sitio', () => {
    const textos = [
      { capitulo: 'v1-c01', desarrolla: ['otro'], usos: [{ clase: 'define', termino: 'byte' }] },
      {
        ...segundo,
        usos: [
          { clase: 'define', termino: 'byte' },
          { clase: 'define', termino: 'byte' },
          { clase: 'adelanta', termino: 'bit' },
          { clase: 'define', termino: 'nada' },
        ],
      },
      { capitulo: 'v2-c01', desarrolla: [], usos: [] },
    ] as const;
    expect(huecosDeLectura(completo, textos)).toEqual([
      'v1-c01 define «byte», que corresponde a v1-c02',
      'v1-c01 no construye «bit», como prometía',
      'v1-c01 no desarrolla el tema «unico»',
      'v1-c01 dice desarrollar «otro», que no está en su plan',
      'v1-c02 define «byte» dos veces',
      'v1-c02 adelanta «bit», que el lector ya conoce de v1-c01',
      'v1-c02 define «nada», que corresponde a ningún capítulo',
      'v2-c01 tiene texto pero no figura en el plan',
    ]);
  });
});
