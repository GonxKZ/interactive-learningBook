import { describe, expect, it } from 'vitest';
import { BLOQUES, LABORATORIOS, MITOS } from '../compartido/identificadores.ts';
import { capitulo, volumen } from './_pruebas/plan.ts';
import type { BorradorDeCapitulo } from './capitulo.ts';
import { huecosDelPlan, incoherenciasDelPlan } from './cobertura.ts';
import type { Exigencias } from './cobertura.ts';

const completo = [
  volumen(
    1,
    capitulo('el-bit', {
      bloques: BLOQUES,
      seccionesOrigen: Array.from({ length: 49 }, (_, i) => i + 1),
      mitos: MITOS,
      laboratorios: LABORATORIOS,
      hitos: ['ms-1'],
      hiperaristas: ['he-memoria'],
      terminos: ['bit'],
    }),
    capitulo('el-byte', {
      prerrequisitos: ['el-bit'],
      dialogaCon: [],
      terminos: ['byte'],
      lecturas: ['r3'],
    }),
  ),
];
const exigencias: Exigencias = {
  hitos: ['ms-1'],
  recursos: ['r1', 'r2', 'r3'],
  hiperaristas: [{ id: 'he-memoria', carpetas: ['02_cpu_caches_y_transferencia'] }],
};

describe('cobertura del plan', () => {
  it('un plan que lo cubre todo no tiene huecos ni incoherencias', () => {
    expect(huecosDelPlan(completo, exigencias)).toEqual([]);
    expect(incoherenciasDelPlan(completo)).toEqual([]);
  });

  it('nombra cada cosa que nadie se compromete a explicar', () => {
    const escaso = [{ ...volumen(1, capitulo('el-bit', { bloques: BLOQUES.slice(1) })), carpetas: [] }];
    const huecos = huecosDelPlan(escaso, {
      hitos: ['ms-x'],
      recursos: ['r1', 'r2', 'r9'],
      hiperaristas: [{ id: 'he-x', carpetas: ['02_cpu_caches_y_transferencia'] }],
    });
    expect(huecos).toContain('El bloque A no tiene capítulo responsable');
    expect(huecos).toContain('La sección de origen 49 no tiene capítulo responsable');
    expect(huecos).toContain('El mito 21 no tiene capítulo responsable');
    expect(huecos).toContain('El laboratorio lab12 no tiene capítulo responsable');
    expect(huecos).toContain('El hito ms-x no tiene capítulo responsable');
    expect(huecos).toContain('La obra r9 no tiene capítulo responsable');
    expect(huecos).toContain('La hiperarista he-x no tiene capítulo responsable');
    expect(huecos).toContain('La carpeta 17_gpu_cuda_y_computacion_heterogenea no tiene volumen responsable');
    expect(huecos).not.toContain('La carpeta 00_fuentes_origen no tiene volumen responsable');
    expect(huecos).toHaveLength(1 + 49 + 21 + 12 + 1 + 1 + 1 + 17);
  });

  it('señala quién asume algo que no existe', () => {
    const inventor = capitulo('inventor', {
      hitos: ['ms-nunca'],
      lecturas: ['r-fantasma'],
      seccionesOrigen: [0, 50, 1.5],
      hiperaristas: ['he-nada'],
    });
    const huecos = huecosDelPlan([volumen(1, ...(completo[0]?.capitulos ?? []), inventor)], exigencias);
    expect(huecos).toEqual([
      'inventor asume algo que no existe: La sección de origen 0',
      'inventor asume algo que no existe: La sección de origen 50',
      'inventor asume algo que no existe: La sección de origen 1.5',
      'inventor asume algo que no existe: El hito ms-nunca',
      'inventor asume algo que no existe: La obra r-fantasma',
      'inventor asume algo que no existe: La hiperarista he-nada',
    ]);
  });

  it('una hiperarista continúa en cada volumen que toca alguna de sus carpetas', () => {
    const [primero] = completo;
    if (primero === undefined) throw new Error('falta el volumen de prueba');
    const ajeno = {
      ...volumen(2, capitulo('ajeno')),
      carpetas: ['05_historia_y_evolucion_de_lenguajes'] as const,
    };
    const suyo = { ...volumen(3, capitulo('suyo')), carpetas: ['02_cpu_caches_y_transferencia'] as const };
    const deDosCarpetas: Exigencias = {
      ...exigencias,
      hiperaristas: [
        { id: 'he-memoria', carpetas: ['02_cpu_caches_y_transferencia', '15_videojuegos_motores_dod_y_ecs'] },
      ],
    };
    for (const exigido of [exigencias, deDosCarpetas]) {
      expect(huecosDelPlan([primero, ajeno, suyo], exigido)).toEqual([
        'La hiperarista he-memoria no continúa en el volumen 3',
      ]);
    }
  });

  it('un hito, un mito, un término, una lámina, unos rayos X o un instrumento tienen un solo responsable', () => {
    const doble = {
      hitos: ['ms-1'],
      mitos: [3],
      terminos: ['t'],
      laminas: ['lam-x'],
      rayosx: ['rx-x'],
      instrumentos: ['ins-x'],
    } as const;
    const huecos = huecosDelPlan([volumen(1, capitulo('uno', doble), capitulo('otro', doble))], exigencias);
    expect(huecos.filter((hueco) => hueco.includes('más de un'))).toEqual([
      'El hito ms-1 tiene más de un capítulo responsable',
      'El mito 3 tiene más de un capítulo responsable',
      'El término t tiene más de un capítulo responsable',
      'La lámina lam-x tiene más de un capítulo responsable',
      'La vista de rayos X rx-x tiene más de un capítulo responsable',
      'El instrumento ins-x tiene más de un capítulo responsable',
    ]);
  });
});

describe('coherencia del plan', () => {
  it('los prerrequisitos se leen antes, y las referencias existen', () => {
    const plan = [
      volumen(
        1,
        capitulo('uno', { prerrequisitos: ['dos', 'nadie'], dialogaCon: ['tampoco', 'uno'] }),
        capitulo('dos', { prerrequisitos: ['dos'] }),
        capitulo('tres', { prerrequisitos: ['uno', 'uno'], dialogaCon: ['dos', 'dos'] }),
        capitulo('cuatro', { prerrequisitos: ['uno'], dialogaCon: ['uno'] }),
      ),
    ];
    expect(incoherenciasDelPlan(plan)).toEqual([
      'uno exige dos, que no se lee antes',
      'uno exige nadie, que no existe',
      'uno dialoga con tampoco, que no existe',
      'uno dialoga consigo mismo',
      'dos exige dos, que no se lee antes',
      'tres nombra dos veces a uno',
      'tres nombra dos veces a dos',
      'cuatro nombra dos veces a uno',
    ]);
  });

  it('los volúmenes van en orden y no se repiten', () => {
    const plan = [volumen(2, capitulo('a')), volumen(1, capitulo('b')), volumen(1, capitulo('c'))];
    expect(incoherenciasDelPlan(plan)).toEqual([
      'El volumen 1 está repetido o fuera de su orden',
      'El volumen 1 está repetido o fuera de su orden',
    ]);
    expect(incoherenciasDelPlan([volumen(1, capitulo('a')), volumen(8, capitulo('b'))])).toEqual([]);
  });

  it('un nombre de capítulo no se repite en todo el libro', () => {
    expect(incoherenciasDelPlan([volumen(1, capitulo('tlb')), volumen(2, capitulo('tlb'))])).toEqual([
      'El capítulo tlb está repetido',
    ]);
  });

  it('los nombres se pueden leer en una dirección web', () => {
    const limite = 'a'.repeat(40);
    expect(incoherenciasDelPlan([volumen(1, capitulo(limite))])).toEqual([]);
    const plan = [
      volumen(
        1,
        capitulo(`${limite}a`),
        capitulo('v2_c15', {
          terminos: ['Línea'],
          temas: [
            { id: 'dos niveles', compromiso: '1' },
            { id: 'a', compromiso: '2' },
            { id: 'a', compromiso: '3' },
          ],
        }),
      ),
    ];
    expect(incoherenciasDelPlan(plan)).toEqual([
      `${limite}a tiene 41 letras, y el máximo son 40`,
      '«v2_c15» no sirve como nombre de capítulo',
      'v2_c15: «dos niveles» no sirve como nombre de tema',
      'v2_c15: «Línea» no sirve como nombre de término',
      'v2_c15 compromete dos veces el tema «a»',
    ]);
  });

  it('basta una lámina, unos rayos X, un laboratorio o un instrumento para que haya algo que tocar', () => {
    const solo = (extra: Partial<BorradorDeCapitulo>) =>
      incoherenciasDelPlan([volumen(1, capitulo('tlb', { laminas: [], ...extra }))]);
    expect(solo({ rayosx: ['rx-a'] })).toEqual([]);
    expect(solo({ laboratorios: ['lab01'] })).toEqual([]);
    expect(solo({ laminas: ['lam-a'] })).toEqual([]);
    expect(solo({ instrumentos: ['ins-a'] })).toEqual([]);
    expect(solo({ rayosx: ['rx-a'], laboratorios: ['lab01'] })).toEqual([]);
    expect(solo({})).toEqual([
      'tlb no tiene nada que tocar: ni lámina, ni rayos X, ni laboratorio, ni instrumento',
    ]);
  });
});
