import { describe, expect, it, vi } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { rastrearCambios, recordarPiezas, todasLasPiezas } from './piezas.ts';

/** Una caja con cosas dentro, cada una con su valor. */
type Caja = Readonly<Record<string, string>>;

const examinar = (caja: Caja, id: IdPieza): PiezaViva | null => {
  const dentro = Object.keys(caja);
  const valor = id === 'caja' ? 'caja' : caja[id];
  if (valor === undefined) return null;
  const esLaCaja = id === 'caja';
  return {
    id,
    padre: esLaCaja ? null : 'caja',
    nombre: id,
    valor,
    explicacion: '',
    partes: esLaCaja ? dentro : [],
    relaciones: [],
  };
};
const anatomia = { piezas: () => ['caja'], examinar };

describe('las piezas de un estado', () => {
  it('salen todas, cada una detrás de la que la contiene', () => {
    expect([...todasLasPiezas(anatomia, { a: '1', b: '2' }).keys()]).toEqual(['caja', 'a', 'b']);
  });

  it('se saltan las que no existen', () => {
    expect(todasLasPiezas({ ...anatomia, piezas: () => ['nada'] }, { a: '1' }).size).toBe(0);
  });
});

describe('las piezas ya examinadas', () => {
  const [uno, dos, tres, cuatro, cinco] = [{ a: '1' }, { a: '2' }, { a: '3' }, { a: '4' }, { a: '5' }];

  it('se recuerdan, también las que no existen', () => {
    const espia = vi.fn(examinar);
    const recordando = recordarPiezas(espia);
    expect([recordando(uno, 'a')?.valor, recordando(uno, 'a')?.valor]).toEqual(['1', '1']);
    expect([recordando(uno, 'b'), recordando(uno, 'b')]).toEqual([null, null]);
    expect(espia).toHaveBeenCalledTimes(2);
  });

  it('se recuerdan las de los cuatro últimos estados, cada uno con las suyas', () => {
    const espia = vi.fn(examinar);
    const recordando = recordarPiezas(espia);
    expect([uno, dos, tres, cuatro].map((estado) => recordando(estado, 'a')?.valor)).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
    expect([uno, dos, tres, cuatro].map((estado) => recordando(estado, 'a')?.valor)).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
    expect(espia).toHaveBeenCalledTimes(4);
    recordando(cinco, 'a');
    recordando(dos, 'a');
    expect(espia).toHaveBeenCalledTimes(5);
    recordando(uno, 'a');
    expect(espia).toHaveBeenCalledTimes(6);
  });
});

describe('lo que cambia de un estado a otro', () => {
  it('son las piezas que valen otra cosa, las nuevas y las que ya no están', () => {
    const queCambia = rastrearCambios(anatomia);
    expect(queCambia({ a: '1', b: '2' }, { a: '1', b: '3' })).toEqual(['b']);
    expect(queCambia({ a: '1', b: '2' }, { b: '2', c: '4' })).toEqual(['caja', 'a', 'c']);
    expect(queCambia({ a: '1' }, { a: '1' })).toEqual([]);
  });

  it('no examina otra vez el estado que acaba de ver', () => {
    const espia = vi.fn(examinar);
    const queCambia = rastrearCambios({ ...anatomia, examinar: espia });
    const [uno, dos, tres] = [{ a: '1' }, { a: '2' }, { a: '3' }];
    queCambia(uno, dos);
    espia.mockClear();
    expect(queCambia(dos, tres)).toEqual(['a']);
    expect(espia.mock.calls.every(([estado]) => estado === tres)).toBe(true);
  });

  it('no se confunde si se vuelve atrás', () => {
    const queCambia = rastrearCambios(anatomia);
    const [uno, dos] = [{ a: '1' }, { a: '2' }];
    queCambia(uno, dos);
    expect(queCambia(uno, dos)).toEqual(['a']);
    expect(queCambia(uno, uno)).toEqual([]);
  });

  it('reconoce el estado por la parte de la que salen las piezas', () => {
    const espia = vi.fn((estado: { readonly caja: Caja }, id: IdPieza) => examinar(estado.caja, id));
    const queCambia = rastrearCambios({ piezas: () => ['caja'], examinar: espia }, ({ caja }) => caja);
    const [vieja, nueva] = [{ a: '1' }, { a: '2' }];
    queCambia({ caja: vieja }, { caja: nueva });
    espia.mockClear();
    expect(queCambia({ caja: nueva }, { caja: vieja })).toEqual(['a']);
    expect(espia).toHaveBeenCalledTimes(2);
  });
});
