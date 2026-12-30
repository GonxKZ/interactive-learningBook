import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, IndiceDeAnatomia, Pieza } from './anatomia.ts';
import { defectosDeAnatomia } from './defectos.ts';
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

const relacion = (
  desde: string,
  tipo: Relacion['tipo'],
  hacia: string,
  extra: Partial<Relacion> = {},
): Relacion => ({ desde, tipo, hacia, explicacion: 'Porque sí', ...extra });

/** Lo que cae, sin las causas. */
const caen = (indice: IndiceDeAnatomia, quitadas: readonly string[]): readonly string[] => [
  ...caidasSin(indice, quitadas).keys(),
];

const memoria: Anatomia = {
  piezas: [
    pieza('nucleo'),
    pieza('l1d', 'nucleo'),
    pieza('linea', 'l1d'),
    pieza('tlb', 'nucleo'),
    pieza('l2'),
    pieza('dram'),
  ],
  relaciones: [
    relacion('l2', 'alimenta', 'l1d'),
    relacion('l1d', 'necesita', 'tlb'),
    relacion('l2', 'necesita', 'dram'),
    relacion('l1d', 'necesita', 'l2'),
    relacion('linea', 'copia', 'dram'),
  ],
  recorridos: [
    {
      id: 'fallo',
      titulo: 'Un fallo en L1',
      pasos: [
        { pieza: 'l1d', texto: 'No está' },
        { pieza: 'l2', texto: 'Aquí sí' },
      ],
    },
  ],
};

describe('¿y si no existiera?', () => {
  it('cae lo que la necesita, en cadena, con todas sus partes', () => {
    expect([...caen(indexarAnatomia(memoria), ['dram'])].sort()).toEqual(['l1d', 'l2', 'linea']);
  });

  it('recibir datos no es necesitar: quitar la L1 no tumba la L2', () => {
    expect([...caen(indexarAnatomia(memoria), ['l1d'])]).toEqual(['linea']);
  });

  it('termina aunque dos piezas se necesiten mutuamente', () => {
    const circular = {
      piezas: [pieza('a'), pieza('b')],
      relaciones: [relacion('a', 'necesita', 'b'), relacion('b', 'necesita', 'a')],
      recorridos: [],
    };
    expect([...caen(indexarAnatomia(circular), ['a'])]).toEqual(['b']);
  });

  describe('un líder de Raft que necesita tres de cinco réplicas', () => {
    const votantes = ['n1', 'n2', 'n3', 'n4', 'n5'];
    const mayoria = { grupo: 'mayoria', minimo: 3 };
    const raft: Anatomia = {
      piezas: [
        pieza('lider'),
        pieza('armario'),
        ...votantes.map((id) => pieza(id, id > 'n2' ? 'armario' : null)),
      ],
      relaciones: votantes.map((id) => relacion('lider', 'necesita', id, { quorum: mayoria })),
      recorridos: [],
    };

    it('sobrevive a una caída o a dos, pero no a tres', () => {
      const indice = indexarAnatomia(raft);
      expect(defectosDeAnatomia({ ...raft, recorridos: memoria.recorridos })).not.toContainEqual(
        expect.stringContaining('mayoria'),
      );
      for (const nodo of votantes) expect([...caen(indice, [nodo])]).toEqual([]);
      expect([...caen(indice, ['n1', 'n4'])]).toEqual([]);
      expect([...caen(indice, ['n1', 'n2', 'n4'])]).toEqual(['lider']);
      expect([...caen(indice, ['armario'])].sort()).toEqual(['lider', 'n3', 'n4', 'n5']);
    });

    it('las réplicas dibujadas en otra lámina siguen en pie y cuentan', () => {
      const enOtroCentro = new Set(['n4', 'n5']);
      const repartida: Anatomia = {
        piezas: raft.piezas.filter(({ id }) => !enOtroCentro.has(id)),
        relaciones: raft.relaciones.map((una) =>
          enOtroCentro.has(una.hacia) ? { ...una, enLamina: 'lam-otro-centro' } : una,
        ),
        recorridos: memoria.recorridos,
      };
      expect(defectosDeAnatomia(repartida)).not.toContainEqual(expect.stringContaining('mayoria'));
      const indice = indexarAnatomia(repartida);
      expect([...caen(indice, ['n1'])]).toEqual([]);
      expect([...caen(indice, ['n1', 'n2'])]).toEqual([]);
      expect([...caen(indice, ['n1', 'n2', 'n3'])]).toEqual(['lider']);
    });
  });

  it('quitar varias a la vez no es sumar lo que cae al quitar cada una', () => {
    const indice = indexarAnatomia(memoria);
    expect([...caen(indice, [])]).toEqual([]);
    expect([...caen(indice, ['l1d', 'dram'])].sort()).toEqual(['l2', 'linea']);
  });

  it('con los justos todavía se sostiene; con uno menos, ya no', () => {
    const conMinimo = (minimo: number) =>
      indexarAnatomia({
        piezas: ['cluster', 'a', 'b', 'c'].map((id) => pieza(id)),
        relaciones: ['a', 'b', 'c'].map((id) =>
          relacion('cluster', 'necesita', id, { quorum: { grupo: 'replicas', minimo } }),
        ),
        recorridos: [],
      });
    expect([...caen(conMinimo(2), ['a'])]).toEqual([]);
    expect([...caen(conMinimo(3), ['a'])]).toEqual(['cluster']);
  });

  it('lo que otra lámina necesite no se cuenta aquí', () => {
    const indice = indexarAnatomia({
      ...memoria,
      relaciones: [relacion('l2', 'necesita', 'dram', { enLamina: 'lam-placa' })],
    });
    expect([...caen(indice, ['dram'])]).toEqual([]);
  });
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

  it('las partes de lo que cae caen a la vez que él, antes que lo que venga detrás', () => {
    const conPartes = indexarAnatomia(
      anatomia(
        [pieza('fuente'), pieza('placa'), pieza('chip', 'placa'), pieza('banco', 'chip'), pieza('dato')],
        [necesita('dato', 'placa'), necesita('placa', 'fuente'), necesita('chip', 'fuente')],
      ),
    );
    expect([...caidasSin(conPartes, ['fuente'])]).toEqual([
      ['placa', { tipo: 'necesita', de: 'fuente', relacion: necesita('placa', 'fuente') }],
      ['chip', { tipo: 'parte', de: 'placa' }],
      ['banco', { tipo: 'parte', de: 'chip' }],
      ['dato', { tipo: 'necesita', de: 'placa', relacion: necesita('dato', 'placa') }],
    ]);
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

describe('lo que cuesta quitar', () => {
  const lineas = Array.from({ length: 16_384 }, (_, indice) => `linea-${indice}`);

  it('una caché de dieciséis mil líneas se apaga entera', () => {
    const indice = indexarAnatomia(
      anatomia(
        [pieza('l1'), pieza('l2'), ...lineas.map((id) => pieza(id, 'l1'))],
        lineas.map((id) => necesita(id, 'l2')),
      ),
    );
    expect(caidasSin(indice, ['l1']).size).toBe(16_384);
    expect(caidasSin(indice, ['l2']).size).toBe(16_384);
  });

  it('un grupo de dieciséis mil réplicas cae entero', () => {
    const indice = indexarAnatomia(
      anatomia(
        [pieza('cache'), pieza('l1'), ...lineas.map((id) => pieza(id, 'l1'))],
        lineas.map((id) => necesita('cache', id, { grupo: 'lineas', minimo: 8192 })),
      ),
    );
    const caidas = caidasSin(indice, ['l1']);
    expect(caidas.size).toBe(16_385);
    const causa = caidas.get('cache');
    expect(causa).toMatchObject({ tipo: 'quorum', minimo: 8192, miembros: 16_384 });
    // Las líneas caen todas a la vez, como partes de la L1: el grupo las ha perdido todas.
    expect(causa?.tipo === 'quorum' ? causa.perdidos : []).toEqual(lineas);
  });
});
