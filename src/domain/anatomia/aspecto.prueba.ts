import { describe, expect, it } from 'vitest';
import { NUCLEO } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import { aspectoDe } from './aspecto.ts';
import type { Aspecto } from './aspecto.ts';
import { EXPLORACION_INICIAL, explorar } from './exploracion.ts';
import type { Gesto } from './exploracion.ts';

const indice = indexarAnatomia(NUCLEO);
const tras = (...gestos: readonly Gesto[]): Aspecto =>
  aspectoDe(
    gestos.reduce((estado, gesto) => explorar(estado, gesto, NUCLEO, indice), EXPLORACION_INICIAL),
    NUCLEO,
    indice,
  );

describe('lo que hay que enseñar', () => {
  it('al empezar, el dibujo entero y nada destacado', () => {
    expect(tras()).toEqual({
      vista: null,
      tocables: ['nucleo', 'l2'],
      elegida: null,
      senalada: null,
      foco: null,
      vistaDelFoco: null,
      vecinas: new Set(),
      vinculos: [],
      relacion: null,
      quitadas: new Set(),
      caidas: new Map(),
      paso: null,
    });
  });

  it('manda la elegida; si no hay ninguna, la señalada', () => {
    expect(tras({ tipo: 'senalar', pieza: 'l2' }).foco).toBe('l2');
    const con = tras({ tipo: 'elegir', pieza: 'nucleo' }, { tipo: 'senalar', pieza: 'l2' });
    expect(con).toMatchObject({ foco: 'nucleo', elegida: 'nucleo', senalada: 'l2' });
  });

  it('los vínculos del foco dicen qué relación son y hasta dónde llegan', () => {
    const aspecto = tras({ tipo: 'elegir', pieza: 'l1d' });
    expect(aspecto.vista).toBe('memoria');
    expect(aspecto.vinculos).toEqual([
      {
        relacion: 2,
        tipo: 'necesita',
        desde: { tipo: 'pieza', id: 'l1d' },
        hacia: { tipo: 'pieza', id: 'tlb' },
      },
      { relacion: 3, tipo: 'alimenta', desde: { tipo: 'fuera' }, hacia: { tipo: 'pieza', id: 'l1d' } },
      { relacion: 4, tipo: 'necesita', desde: { tipo: 'fuera' }, hacia: { tipo: 'pieza', id: 'l1d' } },
      { relacion: 5, tipo: 'posee', desde: { tipo: 'marco' }, hacia: { tipo: 'pieza', id: 'l1d' } },
    ]);
    // Lo que está fuera de la vista, o es su marco, no se ilumina.
    expect(aspecto.vecinas).toEqual(new Set(['tlb']));
  });

  it('una pieza escondida dentro de otra ilumina a la que la esconde', () => {
    const aspecto = tras(
      { tipo: 'abrir', pieza: 'nucleo' },
      { tipo: 'senalar', pieza: 'ejecucion' },
      {
        tipo: 'elegir',
        pieza: 'ejecucion',
      },
    );
    expect(aspecto.vecinas).toEqual(new Set(['frontal', 'memoria']));
  });

  it('una pieza honda señalada desde lejos traza sus vínculos como si se hubiera entrado', () => {
    const aspecto = tras({ tipo: 'senalar', pieza: 'tlb' });
    expect(aspecto.vista).toBeNull();
    expect(aspecto.vistaDelFoco).toBe('memoria');
    expect(aspecto.vecinas).toEqual(new Set(['l1d']));
  });

  it('con la propia vista en foco, los vínculos se trazan en ella', () => {
    expect(tras({ tipo: 'abrir', pieza: 'memoria' })).toMatchObject({
      vista: 'memoria',
      vistaDelFoco: 'memoria',
    });
  });
});

describe('la relación que se toca', () => {
  it('es una de las del foco', () => {
    const elegir: Gesto = { tipo: 'elegir', pieza: 'l1d' };
    expect(tras(elegir, { tipo: 'tocar-relacion', relacion: 3 }).relacion).toBe(3);
    expect(tras(elegir, { tipo: 'tocar-relacion', relacion: 0 }).relacion).toBeNull();
  });

  it('deja de estarlo si su verbo se apaga', () => {
    const aspecto = tras(
      { tipo: 'elegir', pieza: 'l1d' },
      { tipo: 'tocar-relacion', relacion: 3 },
      { tipo: 'mostrar', verbo: 'alimenta', visible: false },
    );
    expect(aspecto.relacion).toBeNull();
    expect(aspecto.vinculos.map(({ relacion }) => relacion)).toEqual([2, 4, 5]);
  });
});

describe('lo que se quita', () => {
  it('se distingue de lo que cae por ello', () => {
    const aspecto = tras({ tipo: 'quitar', pieza: 'tlb' });
    expect(aspecto.quitadas).toEqual(new Set(['tlb']));
    expect([...aspecto.caidas.keys()]).toEqual(['l1d', 'ejecucion']);
  });
});

describe('el paso de un recorrido', () => {
  const recorrer: Gesto = { tipo: 'recorrer', recorrido: 'carga' };

  it('en el primero no se viene de ninguna parte', () => {
    expect(tras(recorrer).paso).toEqual({
      recorrido: 'carga',
      numero: 0,
      pieza: 'ejecucion',
      anterior: null,
      por: null,
    });
  });

  it('dice por qué relación se llega, se lea en el sentido que se lea', () => {
    expect(tras(recorrer, { tipo: 'paso', paso: 1 }).paso).toMatchObject({ anterior: 'ejecucion', por: 4 });
    expect(tras(recorrer, { tipo: 'paso', paso: 2 }).paso).toMatchObject({ anterior: 'l1d', por: 2 });
  });

  it('si nada une a las dos piezas, lo dice', () => {
    expect(tras(recorrer, { tipo: 'paso', paso: 3 }).paso).toMatchObject({
      pieza: 'l2',
      anterior: 'tlb',
      por: null,
    });
  });

  it('una relación con otra lámina no une dos pasos, aunque la pieza se llame igual', () => {
    const anatomia = {
      ...NUCLEO,
      relaciones: [
        {
          ...NUCLEO.relaciones[6],
          tipo: 'copia',
          desde: 'ejecucion',
          hacia: 'l1d',
          enLamina: 'lam-x',
          explicacion: 'e',
        },
      ],
    } as const;
    const suyo = indexarAnatomia(anatomia);
    const estado = [recorrer, { tipo: 'paso', paso: 1 } as const].reduce(
      (actual, gesto: Gesto) => explorar(actual, gesto, anatomia, suyo),
      EXPLORACION_INICIAL,
    );
    expect(aspectoDe(estado, anatomia, suyo).paso?.por).toBeNull();
  });

  it('un estado que habla de un recorrido o de un paso que no existen no enseña ninguno', () => {
    const con = (recorrido: { id: string; paso: number }): Aspecto =>
      aspectoDe({ ...EXPLORACION_INICIAL, recorrido }, NUCLEO, indice);
    expect(con({ id: 'otro', paso: 0 }).paso).toBeNull();
    expect(con({ id: 'carga', paso: 9 }).paso).toBeNull();
  });
});
