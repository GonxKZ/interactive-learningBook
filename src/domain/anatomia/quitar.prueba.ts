import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { caidasSin } from './quitar.ts';
import type { Relacion } from './relacion.ts';

const pieza = (id: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
});

const necesita = (desde: string, hacia: string, quorum?: Relacion['quorum']): Relacion => ({
  tipo: 'necesita',
  desde,
  hacia,
  explicacion: `${desde} usa ${hacia}`,
  ...(quorum === undefined ? {} : { quorum }),
});

const anatomia = (piezas: readonly Pieza[], relaciones: readonly Relacion[]): Anatomia => ({
  piezas,
  relaciones,
  recorridos: [],
});

describe('quitar varias piezas a la vez', () => {
  const cadena = indexarAnatomia(
    anatomia(
      [pieza('carga'), pieza('tlb'), pieza('tabla'), pieza('nucleo'), pieza('l1', 'nucleo'), pieza('l2')],
      [necesita('carga', 'tlb'), necesita('tlb', 'tabla'), { ...necesita('l1', 'l2'), tipo: 'alimenta' }],
    ),
  );

  it('cae lo que necesita lo quitado, en cadena, y se dice por qué cae cada una', () => {
    const caidas = caidasSin(cadena, ['tabla']);
    expect([...caidas.keys()]).toEqual(['tlb', 'carga']);
    expect(caidas.get('tlb')).toEqual({ tipo: 'necesita', de: 'tabla', relacion: necesita('tlb', 'tabla') });
    expect(caidas.get('carga')).toEqual({ tipo: 'necesita', de: 'tlb', relacion: necesita('carga', 'tlb') });
  });

  it('las partes caen con su contenedor', () => {
    expect(caidasSin(cadena, ['nucleo'])).toEqual(new Map([['l1', { tipo: 'parte', de: 'nucleo' }]]));
  });

  it('recibir datos de algo no es necesitarlo', () => {
    expect(caidasSin(cadena, ['l2']).size).toBe(0);
  });

  it('lo quitado no se cuenta entre lo que cae, aunque lo necesite otra quitada', () => {
    expect([...caidasSin(cadena, ['tlb', 'tabla']).keys()]).toEqual(['carga']);
  });

  it('sin nada quitado no cae nada, y una pieza desconocida no tumba nada', () => {
    expect(caidasSin(cadena, []).size).toBe(0);
    expect(caidasSin(cadena, ['no-existe']).size).toBe(0);
  });

  const raft = indexarAnatomia(
    anatomia(
      ['lider', 'r1', 'r2', 'r3', 'r4', 'r5'].map((id) => pieza(id)),
      ['r1', 'r2', 'r3', 'r4', 'r5'].map((r) => necesita('lider', r, { grupo: 'mayoria', minimo: 3 })),
    ),
  );

  it('con quórum, aguanta mientras queden las justas y cae con una menos', () => {
    expect(caidasSin(raft, ['r1', 'r2']).size).toBe(0);
    expect(caidasSin(raft, ['r1', 'r2', 'r4'])).toEqual(
      new Map([
        ['lider', { tipo: 'quorum', grupo: 'mayoria', minimo: 3, miembros: 5, perdidos: ['r1', 'r2', 'r4'] }],
      ]),
    );
  });

  it('el orden en que se quitan no cambia el resultado', () => {
    expect(caidasSin(raft, ['r4', 'r2', 'r1'])).toEqual(caidasSin(raft, ['r1', 'r2', 'r4']));
  });

  it('cuenta como perdida una réplica que cae por otra causa', () => {
    const conRack = indexarAnatomia(
      anatomia(
        [pieza('lider'), pieza('rack'), pieza('r1', 'rack'), pieza('r2', 'rack'), pieza('r3')],
        ['r1', 'r2', 'r3'].map((r) => necesita('lider', r, { grupo: 'mayoria', minimo: 2 })),
      ),
    );
    expect(caidasSin(conRack, ['rack']).get('lider')).toEqual({
      tipo: 'quorum',
      grupo: 'mayoria',
      minimo: 2,
      miembros: 3,
      perdidos: ['r1', 'r2'],
    });
  });

  describe('con miembros del grupo dibujados en otra lámina', () => {
    // El líder necesita tres de cinco réplicas; dos están en el otro centro de datos, en otra lámina.
    const repartido = indexarAnatomia(
      anatomia(
        ['lider', 'r1', 'r2', 'r3'].map((id) => pieza(id)),
        [
          ...['r1', 'r2', 'r3'].map((r) => necesita('lider', r, { grupo: 'mayoria', minimo: 3 })),
          ...['r4', 'r5'].map((r): Relacion => ({
            ...necesita('lider', r, { grupo: 'mayoria', minimo: 3 }),
            enLamina: 'lam-otro-centro',
          })),
        ],
      ),
    );

    it('cuentan como miembros que siguen en pie: quitar una de aquí no tumba al líder', () => {
      expect(caidasSin(repartido, ['r1']).size).toBe(0);
      expect(caidasSin(repartido, ['r1', 'r2']).size).toBe(0);
    });

    it('al quitar las tres de aquí cae, con cinco miembros y solo tres perdidos', () => {
      expect(caidasSin(repartido, ['r1', 'r2', 'r3']).get('lider')).toEqual({
        tipo: 'quorum',
        grupo: 'mayoria',
        minimo: 3,
        miembros: 5,
        perdidos: ['r1', 'r2', 'r3'],
      });
    });

    it('una pieza de aquí que se llama como una de allí no es la de allí', () => {
      const homonimas = indexarAnatomia(
        anatomia(
          ['lider', 'r1', 'r2', 'r4'].map((id) => pieza(id)),
          [
            ...['r1', 'r2'].map((r) => necesita('lider', r, { grupo: 'g', minimo: 2 })),
            { ...necesita('lider', 'r4', { grupo: 'g', minimo: 2 }), enLamina: 'lam-otro-centro' },
          ],
        ),
      );
      expect(caidasSin(homonimas, ['r4', 'r1']).size).toBe(0);
    });
  });
});
