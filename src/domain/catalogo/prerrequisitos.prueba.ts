import { describe, expect, it } from 'vitest';
import { DATOS } from '../hipergrafo/_pruebas/datos.ts';
import { resolverPrerrequisitos } from './prerrequisitos.ts';
import type { ObraOriginal } from './original.ts';
import type { Prerrequisito } from './recurso.ts';

const TABLA = new Map<string, Prerrequisito>([
  ['c_basico', { clase: 'saber', texto: 'C básico' }],
  ['libro-abierto-c', { clase: 'obra', id: 'norma-c' }],
]);

function conPrerrequisitos(id: string, prerequisites: readonly string[]): readonly ObraOriginal[] {
  return DATOS.obras.map((obra) => (obra.id === id ? { ...obra, prerequisites } : obra));
}

describe('los prerrequisitos de cada obra', () => {
  it('distinguen obras, carpetas y saberes, y la tabla corrige los dudosos', () => {
    const { prerrequisitos, problemas } = resolverPrerrequisitos(DATOS.obras, TABLA);
    expect(problemas).toEqual([]);
    expect(prerrequisitos.get('libro-abierto')).toEqual([
      { clase: 'saber', texto: 'C básico' },
      { clase: 'saber', texto: 'Algo de aritmética' },
    ]);
    expect(prerrequisitos.get('norma-c')).toEqual([
      { clase: 'obra', id: 'libro-abierto' },
      { clase: 'carpeta', id: '01_fundamentos_calculo_y_maquina' },
    ]);
    expect(prerrequisitos.get('libro-abierto-copia')).toEqual([{ clase: 'obra', id: 'norma-c' }]);
    expect(prerrequisitos.get('comercial-x')).toEqual([]);
  });

  it('dejan un texto libre tal cual, aunque lleve mayúsculas, espacios o signos', () => {
    const obras = conPrerrequisitos('parcial-y', ['C++ básico', 'Lamport 1978', 'MIT 6.172 Lec 1']);
    expect(resolverPrerrequisitos(obras, TABLA).prerrequisitos.get('parcial-y')).toEqual([
      { clase: 'saber', texto: 'C++ básico' },
      { clase: 'saber', texto: 'Lamport 1978' },
      { clase: 'saber', texto: 'MIT 6.172 Lec 1' },
    ]);
  });

  it.each(['beej-c', 'caches', 'memory-barriers.txt', 'kdoc-mm_slab', 'c23-n3096', 'riscv_isa'])(
    'piden a la tabla qué es «%s», porque parece un identificador que no existe',
    (texto) => {
      const obras = conPrerrequisitos('parcial-y', [texto]);
      expect(resolverPrerrequisitos(obras, TABLA).problemas).toEqual([
        `«parcial-y»: el prerrequisito «${texto}» parece el identificador de una obra que no existe; la tabla de prerrequisitos tiene que decir qué es.`,
      ]);
    },
  );

  it('no repiten un mismo destino', () => {
    const obras = conPrerrequisitos('parcial-y', ['norma-c', 'libro-abierto-c', 'c_basico', 'c_basico']);
    expect(resolverPrerrequisitos(obras, TABLA).prerrequisitos.get('parcial-y')).toEqual([
      { clase: 'obra', id: 'norma-c' },
      { clase: 'saber', texto: 'C básico' },
    ]);
  });

  it('no llevan una obra a sí misma ni a su original', () => {
    const tabla = new Map<string, Prerrequisito>([
      ['c_basico', { clase: 'saber', texto: 'C básico' }],
      ['abierto', { clase: 'obra', id: 'libro-abierto' }],
    ]);
    const obras = conPrerrequisitos('libro-abierto-copia', ['abierto']);
    expect(resolverPrerrequisitos(obras, tabla).problemas).toEqual([
      '«libro-abierto-copia»: el prerrequisito «abierto» lleva a la propia obra.',
    ]);
  });
});

describe('la tabla de prerrequisitos', () => {
  it('no puede llevar a una obra que no existe', () => {
    const tabla = new Map<string, Prerrequisito>([
      ...TABLA,
      ['c_basico', { clase: 'obra', id: 'no-existe' }],
    ]);
    expect(resolverPrerrequisitos(DATOS.obras, tabla).problemas).toEqual([
      'La tabla de prerrequisitos lleva «c_basico» a «no-existe», que no está en el catálogo.',
    ]);
  });

  it('no corrige lo que ya es una obra o una carpeta', () => {
    const tabla = new Map<string, Prerrequisito>([
      ...TABLA,
      ['libro-abierto', { clase: 'saber', texto: 'Un libro' }],
      ['01_fundamentos_calculo_y_maquina', { clase: 'saber', texto: 'Fundamentos' }],
    ]);
    expect(resolverPrerrequisitos(DATOS.obras, tabla).problemas).toEqual([
      'La tabla de prerrequisitos corrige «libro-abierto», que ya es una obra o una carpeta.',
      'La tabla de prerrequisitos corrige «01_fundamentos_calculo_y_maquina», que ya es una obra o una carpeta.',
    ]);
  });

  it('no guarda filas que ninguna obra usa', () => {
    const tabla = new Map<string, Prerrequisito>([...TABLA, ['sobra', { clase: 'saber', texto: 'Nada' }]]);
    expect(resolverPrerrequisitos(DATOS.obras, tabla).problemas).toEqual([
      'La tabla de prerrequisitos corrige «sobra», que ninguna obra pide.',
    ]);
  });
});
