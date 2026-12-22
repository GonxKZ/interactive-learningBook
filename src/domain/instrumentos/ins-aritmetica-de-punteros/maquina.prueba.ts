import { describe, expect, it } from 'vitest';
import { aplicar, empezar } from './maquina.ts';
import type { Accion, Configuracion, Estado, PunteroDePartida } from './maquina.ts';

const DOS_ARRAYS: Configuracion = {
  arrays: [
    { nombre: 'a', tipo: 'int', base: 0, valores: ['10', '11', '12', '13', '14'] },
    { nombre: 'b', tipo: 'int', base: 20, valores: ['20', '21', '22'] },
    { nombre: 'x', tipo: 'double', base: 40, valores: ['0,5', '1,5'] },
  ],
  punteros: [
    { nombre: 'p', sobre: 'a', indice: 0 },
    { nombre: 'q', sobre: 'b', indice: 0 },
    { nombre: 'd', sobre: 'x', indice: 0 },
  ],
  guion: [],
};

const mover = (puntero: string, cuanto: number): Accion => ({ tipo: 'mover', puntero, cuanto });
const leer = (puntero: string): Accion => ({ tipo: 'leer', puntero });
const comparar = (izquierdo: string, operador: '==' | '<', derecho: string): Accion => ({
  tipo: 'comparar',
  operador,
  izquierdo,
  derecho,
});
const restar = (izquierdo: string, derecho: string): Accion => ({ tipo: 'restar', izquierdo, derecho });

const tras = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => aplicar(estado, accion).estado, empezar(configuracion));

const sitioDe = (estado: Estado, nombre: string): readonly [number, number] | undefined => {
  const puntero = estado.punteros.find((otro) => otro.nombre === nombre);
  return puntero && [puntero.indice, puntero.direccion];
};

describe('al empezar', () => {
  it('cada puntero está en la dirección de su elemento', () => {
    const estado = empezar({ ...DOS_ARRAYS, punteros: [{ nombre: 'p', sobre: 'b', indice: 2 }] });
    expect(sitioDe(estado, 'p')).toEqual([2, 28]);
    expect(estado.parada).toBeNull();
    expect(estado.cuenta).toBeNull();
  });

  it('no admite un puntero sobre un array que no existe', () => {
    const sinArray: Configuracion = { ...DOS_ARRAYS, punteros: [{ nombre: 'p', sobre: 'z', indice: 0 }] };
    expect(() => empezar(sinArray)).toThrow('«p» apunta a «z», y ese array no existe');
  });

  it('no admite un puntero que nazca fuera de su array', () => {
    const conIndice = (indice: number): Configuracion => ({
      ...DOS_ARRAYS,
      punteros: [{ nombre: 'p', sobre: 'a', indice }],
    });
    expect(() => empezar(conIndice(6))).toThrow('«p» nace fuera de «a»');
    expect(() => empezar(conIndice(-1))).toThrow('«p» nace fuera de «a»');
    expect(sitioDe(empezar(conIndice(5)), 'p')).toEqual([5, 20]);
  });
});

describe('mover', () => {
  it('avanza elementos, y los bytes dependen del tipo', () => {
    const estado = tras(DOS_ARRAYS, mover('p', 2), mover('d', 2));
    expect(sitioDe(estado, 'p')).toEqual([2, 8]);
    expect(sitioDe(estado, 'd')).toEqual([2, 56]);
  });

  it('deja anotado lo calculado', () => {
    expect(tras(DOS_ARRAYS, mover('p', 2)).cuenta).toEqual({ expresion: 'p += 2', valor: 'byte 8' });
    expect(tras(DOS_ARRAYS, mover('p', 2), mover('p', -1)).cuenta).toEqual({
      expresion: 'p -= 1',
      valor: 'byte 4',
    });
  });

  it('llega hasta una posición más allá del final y puede volver', () => {
    expect(sitioDe(tras(DOS_ARRAYS, mover('p', 5)), 'p')).toEqual([5, 20]);
    expect(sitioDe(tras(DOS_ARRAYS, mover('p', 5), mover('p', -1)), 'p')).toEqual([4, 16]);
  });

  it.each([
    ['por detrás', 6],
    ['por delante', -1],
  ])('se detiene si sale %s, y el puntero se queda donde estaba', (_, cuanto) => {
    const { estado, sucesos } = aplicar(empezar(DOS_ARRAYS), mover('p', cuanto));
    expect(estado.parada).toEqual({
      motivo: 'calcular-fuera',
      expresion: cuanto > 0 ? 'p += 6' : 'p -= 1',
      punteros: ['p'],
    });
    expect(sitioDe(estado, 'p')).toEqual([0, 0]);
    expect(sucesos).toEqual([{ tipo: 'se-detiene', ...estado.parada }]);
  });

  it('mueve todos a la vez, cada uno con su paso', () => {
    const { estado, sucesos } = aplicar(empezar(DOS_ARRAYS), { tipo: 'mover-todos', cuanto: 2 });
    expect(estado.punteros.map(({ direccion }) => direccion)).toEqual([8, 28, 56]);
    expect(estado.cuenta).toBeNull();
    expect(sucesos.map((suceso) => suceso.tipo)).toEqual(['mueve', 'mueve', 'mueve']);
  });

  it('al mover todos, el primero que se sale detiene a los demás', () => {
    const { estado, sucesos } = aplicar(empezar(DOS_ARRAYS), { tipo: 'mover-todos', cuanto: 4 });
    expect(estado.punteros.map(({ indice }) => indice)).toEqual([4, 0, 0]);
    expect(estado.parada?.punteros).toEqual(['q']);
    expect(sucesos.map((suceso) => suceso.tipo)).toEqual(['mueve', 'se-detiene']);
  });
});

describe('leer', () => {
  it('da el valor del elemento', () => {
    const { estado, sucesos } = aplicar(tras(DOS_ARRAYS, mover('p', 4)), leer('p'));
    expect(estado.cuenta).toEqual({ expresion: '*p', valor: '14' });
    expect(sucesos).toEqual([{ tipo: 'lee', puntero: 'p', array: 'a', indice: 4, valor: '14' }]);
  });

  it('se detiene en la posición que sigue al último, aunque allí empiece otro array', () => {
    const { parada } = tras(DOS_ARRAYS, mover('p', 5), leer('p'));
    expect(parada).toEqual({ motivo: 'leer-el-final', expresion: '*p', punteros: ['p'] });
  });
});

describe('comparar', () => {
  it('con == mira dónde están', () => {
    expect(tras(DOS_ARRAYS, comparar('p', '==', 'q')).cuenta).toEqual({ expresion: 'p == q', valor: '0' });
    expect(tras(DOS_ARRAYS, comparar('p', '==', 'p')).cuenta).toEqual({ expresion: 'p == p', valor: '1' });
  });

  it('el que está más allá del final es igual al principio del array pegado', () => {
    const { estado, sucesos } = aplicar(tras(DOS_ARRAYS, mover('p', 5)), comparar('p', '==', 'q'));
    expect(estado.cuenta).toEqual({ expresion: 'p == q', valor: '1' });
    expect(sucesos).toEqual([
      {
        tipo: 'compara',
        izquierdo: 'p',
        operador: '==',
        derecho: 'q',
        cierto: true,
        mismoArray: false,
        array: 'a',
      },
    ]);
  });

  it('con < ordena dos del mismo array', () => {
    const punteros: [PunteroDePartida, PunteroDePartida] = [
      { nombre: 'p', sobre: 'a', indice: 1 },
      { nombre: 'fin', sobre: 'a', indice: 5 },
    ];
    const conFin = { ...DOS_ARRAYS, punteros };
    expect(tras(conFin, comparar('p', '<', 'fin')).cuenta).toEqual({ expresion: 'p < fin', valor: '1' });
    expect(tras(conFin, comparar('fin', '<', 'p')).cuenta).toEqual({ expresion: 'fin < p', valor: '0' });
    expect(tras(conFin, comparar('p', '<', 'p')).cuenta).toEqual({ expresion: 'p < p', valor: '0' });
  });

  it('con < se detiene si son de arrays distintos', () => {
    expect(tras(DOS_ARRAYS, comparar('p', '<', 'q')).parada).toEqual({
      motivo: 'ordenar-dos-arrays',
      expresion: 'p < q',
      punteros: ['p', 'q'],
    });
  });
});

describe('restar', () => {
  it('cuenta elementos, con signo', () => {
    const punteros: [PunteroDePartida, PunteroDePartida] = [
      { nombre: 'p', sobre: 'x', indice: 0 },
      { nombre: 'fin', sobre: 'x', indice: 2 },
    ];
    const { estado, sucesos } = aplicar(empezar({ ...DOS_ARRAYS, punteros }), restar('fin', 'p'));
    expect(estado.cuenta).toEqual({ expresion: 'fin - p', valor: '2' });
    expect(sucesos).toEqual([{ tipo: 'resta', izquierdo: 'fin', derecho: 'p', elementos: 2, bytes: 16 }]);
    expect(aplicar(estado, restar('p', 'fin')).estado.cuenta?.valor).toBe('-2');
  });

  it('se detiene si son de arrays distintos, aunque estén pegados', () => {
    expect(tras(DOS_ARRAYS, mover('p', 5), restar('q', 'p')).parada).toEqual({
      motivo: 'restar-dos-arrays',
      expresion: 'q - p',
      punteros: ['q', 'p'],
    });
  });
});

describe('lo que no procede deja todo igual y dice por qué', () => {
  const inicial = empezar(DOS_ARRAYS);
  it.each<[string, Accion, object]>([
    ['un puntero desconocido', leer('z'), { razon: 'puntero-desconocido', punteros: ['z'] }],
    ['moverlo', mover('z', 1), { razon: 'puntero-desconocido', punteros: ['z'] }],
    ['compararlo', comparar('p', '==', 'z'), { razon: 'puntero-desconocido', punteros: ['z'] }],
    ['restarlo', restar('z', 'p'), { razon: 'puntero-desconocido', punteros: ['z'] }],
    ['medio elemento', mover('p', 0.5), { razon: 'no-es-un-entero', punteros: ['p'] }],
    ['medio elemento a todos', { tipo: 'mover-todos', cuanto: 0.5 }, { razon: 'no-es-un-entero' }],
    [
      'comparar tipos distintos',
      comparar('p', '==', 'd'),
      { razon: 'tipos-distintos', punteros: ['p', 'd'] },
    ],
    ['ordenar tipos distintos', comparar('p', '<', 'd'), { razon: 'tipos-distintos', punteros: ['p', 'd'] }],
    ['restar tipos distintos', restar('d', 'p'), { razon: 'tipos-distintos', punteros: ['d', 'p'] }],
  ])('%s', (_, accion, esperado) => {
    const { estado, sucesos } = aplicar(inicial, accion);
    expect(estado).toBe(inicial);
    expect(sucesos).toHaveLength(1);
    expect(sucesos[0]).toMatchObject({ tipo: 'no-procede', ...esperado });
  });

  it('después de detenerse ya no se hace nada', () => {
    const parado = tras(DOS_ARRAYS, mover('p', -1));
    expect(aplicar(parado, leer('q'))).toEqual({
      estado: parado,
      sucesos: [{ tipo: 'no-procede', razon: 'detenido', punteros: [] }],
    });
  });
});

it('un estado guardado como texto y recuperado se comporta igual', () => {
  const punteros: [PunteroDePartida, PunteroDePartida] = [
    { nombre: 'p', sobre: 'a', indice: 1 },
    { nombre: 'fin', sobre: 'a', indice: 5 },
  ];
  const guardado = empezar({ ...DOS_ARRAYS, punteros });
  const recuperado: Estado = {
    ...guardado,
    punteros: guardado.punteros.map((puntero) => ({ ...puntero, sobre: { ...puntero.sobre } })),
  };
  for (const accion of [comparar('p', '<', 'fin'), restar('fin', 'p')]) {
    expect(aplicar(recuperado, accion)).toEqual(aplicar(guardado, accion));
  }
});

describe('el guion', () => {
  const guion = [mover('p', 1), leer('p')];

  it('se va gastando al seguirlo', () => {
    const conGuion = { ...DOS_ARRAYS, guion };
    expect(empezar(conGuion).guion).toEqual(guion);
    expect(tras(conGuion, mover('p', 1)).guion).toEqual([leer('p')]);
    expect(tras(conGuion, mover('p', 1), leer('p')).guion).toEqual([]);
  });

  it('espera si el lector hace otra cosa', () => {
    expect(tras({ ...DOS_ARRAYS, guion }, mover('q', 1)).guion).toEqual(guion);
  });
});
