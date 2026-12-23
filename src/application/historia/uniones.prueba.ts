import { describe, expect, it } from 'vitest';
import { arista, grafo, hito, HISTORIA } from '#dominio/hipergrafo/_pruebas/historia.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import { vecinos } from '#dominio/hipergrafo/textos.ts';
import { esCausa, unionesDe, vecinosDeAsunto, vinculosContados } from './uniones.ts';

const historia = indexarHistoria(HISTORIA);
const resumen = (id: string): readonly string[] =>
  unionesDe(historia, id).map(
    ({ clase, uniones }) => `${clase}: ${uniones.map(({ hito: otro }) => otro.id).join(' ')}`,
  );

describe('con qué está unido un hito', () => {
  it('un mismo vínculo dice una cosa en el hito del que sale y otra en el hito al que llega', () => {
    expect(resumen('ms-1950-a')).toEqual(['lo-resuelve: ms-1960-b']);
    expect(resumen('ms-1960-b')).toEqual(['resuelve: ms-1950-a', 'lo-resuelve: ms-1970-c']);
    expect(resumen('ms-1955-d')).toEqual(['influye-en: ms-1970-c']);
    expect(resumen('ms-1970-c')).toEqual([
      'resuelve: ms-1960-b',
      'parte-de: ms-1955-d',
      'memoria-y-maquina: ms-1965-e',
    ]);
  });

  it('los que comparan dicen lo mismo por los dos lados', () => {
    expect(resumen('ms-1990-g')).toEqual(['resuelve: ms-1990-h', 'comparar: ms-1990-h']);
    expect(resumen('ms-1990-h')).toEqual(['lo-resuelve: ms-1990-g', 'comparar: ms-1990-g']);
  });

  it('dentro de cada clase van por años, y cada una lleva su porqué', () => {
    const otra = indexarHistoria(
      grafo(
        [hito('ms-1980-x', 1980), hito('ms-1960-y', 1960), hito('ms-1970-z', 1970)],
        [arista('e-001', 'ms-1970-z', 'ms-1980-x'), arista('e-002', 'ms-1960-y', 'ms-1980-x')],
      ),
    );
    expect(unionesDe(otra, 'ms-1980-x')).toEqual([
      {
        clase: 'resuelve',
        uniones: [
          { arista: 'e-002', hito: otra.hito('ms-1960-y'), porQue: 'Por qué ms-1960-y lleva a ms-1980-x' },
          { arista: 'e-001', hito: otra.hito('ms-1970-z'), porQue: 'Por qué ms-1970-z lleva a ms-1980-x' },
        ],
      },
    ]);
  });

  it('ir detrás en la lista del asunto no es una unión, salvo que el vínculo cuente algo', () => {
    const unidos = (porQue: string) =>
      indexarHistoria(
        grafo(
          [hito('ms-1960-y', 1960, 'Motores'), hito('ms-1970-z', 1970, 'Motores')],
          [arista('e-001', 'ms-1960-y', 'ms-1970-z', 'related_topic', porQue)],
        ),
      );
    expect(unionesDe(unidos(vecinos('Motores')), 'ms-1960-y')).toEqual([]);
    expect(vinculosContados(unidos(vecinos('Motores')))).toEqual([]);
    const contado = unidos('Los dos dibujan.');
    expect(unionesDe(contado, 'ms-1960-y').map(({ clase }) => clase)).toEqual(['mismo-asunto']);
    expect(vinculosContados(contado)).toHaveLength(1);
  });

  it('un hito suelto no tiene uniones', () => {
    expect(resumen('ms-1980-f')).toEqual([]);
  });

  it('solo son causa la solución y la influencia', () => {
    expect(HISTORIA.aristas.filter(esCausa).map(({ id }) => id)).toEqual([
      'e-001',
      'e-002',
      'e-003',
      'e-006',
    ]);
  });
});

describe('los vecinos de un hito en su asunto', () => {
  it('son el anterior y el siguiente por años, aunque no haya vínculo', () => {
    const de = (id: string) => {
      const suyo = historia.hito(id);
      if (suyo === null) throw new Error(`Falta ${id}`);
      const { antes, despues } = vecinosDeAsunto(historia, suyo);
      return [antes?.id ?? null, despues?.id ?? null];
    };
    expect(de('ms-1950-a')).toEqual([null, 'ms-1960-b']);
    expect(de('ms-1960-b')).toEqual(['ms-1950-a', 'ms-1970-c']);
    expect(de('ms-1965-e')).toEqual(['ms-1955-d', null]);
  });
});
