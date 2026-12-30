import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { piezasDe } from './puerto.ts';
import type { Arbol } from './puerto.ts';
import { deVerdad, iniciar, reducir, siguiente } from './simulacion.ts';
import type { Accion, Configuracion, Estado } from './simulacion.ts';

const PUERTO: Arbol = { tipo: 'puerto' };
const empezar = (cambios: Partial<Configuracion> = {}): Estado =>
  iniciar({ arbol: PUERTO, ocultas: 'ninguna', guion: [], ...cambios });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => reducir(actual, accion).estado, estado);
const mover = (pieza: string): Accion => ({ tipo: 'mover', pieza });
const pedir = (pieza: string): Accion => ({ tipo: 'pedir', pieza });
const PINTAR: Accion = { tipo: 'pintar' };
const cuentas = ({ cuentas: { alPintar, alMover, conBandera } }: Estado) => [alPintar, alMover, conBandera];
const conBandera = ({ nodos }: Estado): readonly string[] =>
  nodos.filter(({ sucia }) => sucia).map(({ id }) => id);

/** La tabla que se grabó con el programa del capítulo. */
const grabado = readFileSync(
  new URL('../../../../ejemplos/patrones-de-juegos/gruas/resultados.json', import.meta.url),
  'utf8',
);
const fila = (que: string): readonly number[] => {
  const [, ...numeros] = new RegExp(`${que} +(\\d+) +(\\d+) +(\\d+)`, 'u').exec(grabado) ?? [];
  return numeros.map(Number);
};

describe('las mismas cuentas que el programa en C++', () => {
  const GRUA = ['torre-1', 'brazo-1', 'carro-1', 'cable-1', 'gancho-1'];
  const TODAS = piezasDe(PUERTO).map(({ id }) => id);

  it('son las mismas 50 piezas', () => {
    expect(grabado).toContain(`${TODAS.length} piezas`);
  });

  it.each<[string, readonly string[]]>([
    ['nada se mueve', []],
    ['un gancho', ['gancho-1']],
    ['una grúa, por la torre', ['torre-1']],
    ['las cinco piezas de una grúa', GRUA],
    ['las mismas, del gancho arriba', GRUA.toReversed()],
    ['todas las piezas', TODAS],
  ])('%s', (que, seMueven) => {
    const numeros = fila(que);
    expect(numeros).toHaveLength(3);
    expect(cuentas(tras(empezar(), ...seMueven.map(mover), PINTAR))).toEqual(numeros);
  });
});

describe('lo que dicen los ejercicios del capítulo', () => {
  it('basta con mover el suelo para que la bandera haga los 49', () => {
    expect(cuentas(tras(empezar(), mover('suelo'), PINTAR))).toEqual([49, 49, 49]);
  });

  it('en una cadena de veinte son 210 contra 20', () => {
    const arbol: Arbol = { tipo: 'cadena', eslabones: 20 };
    const eslabones = piezasDe(arbol).flatMap(({ id, clase }) => (clase === 'eslabon' ? [mover(id)] : []));
    expect(cuentas(tras(empezar({ arbol }), ...eslabones, PINTAR))).toEqual([20, 210, 20]);
  });

  it('las que no se pintan se quedan con la bandera, y solo las calcula quien lo hace al mover', () => {
    const final = tras(empezar({ ocultas: 'mitad' }), mover('suelo'), PINTAR);
    expect(cuentas(final)).toEqual([24, 49, 24]);
    expect(conBandera(final)).toHaveLength(25);
  });
});

describe('la bandera', () => {
  it('se para al bajar en la primera que ya la tiene', () => {
    const estado = tras(empezar(), mover('cable-1'));
    expect(conBandera(estado)).toEqual(['cable-1', 'gancho-1', 'caja-1']);
    const { sucesos } = reducir(estado, mover('torre-1'));
    expect(sucesos).toMatchObject([
      { tipo: 'mueve', marcadas: ['torre-1', 'brazo-1', 'carro-1'], productos: 6 },
    ]);
  });

  it('se quita al preguntar, a la que se pregunta y a las que la llevan', () => {
    const estado = tras(empezar(), mover('suelo'), pedir('carro-1'));
    const quedan = conBandera(estado);
    expect(['suelo', 'torre-1', 'brazo-1', 'carro-1'].filter((id) => quedan.includes(id))).toEqual([]);
    expect(quedan).toHaveLength(46);
    expect(cuentas(estado)).toEqual([3, 49, 3]);
    expect(cuentas(tras(estado, pedir('carro-1')))).toEqual([6, 49, 3]);
  });

  it('en la pantalla nada se mueve hasta que se pinta', () => {
    const antes = empezar();
    const movido = tras(antes, mover('torre-1'), pedir('caja-1'));
    expect(movido.nodos.map(({ pintada }) => pintada)).toEqual(antes.nodos.map(({ pintada }) => pintada));
    const pintado = tras(movido, PINTAR);
    expect(pintado.nodos.map(({ pintada }) => pintada)).toEqual(deVerdad(pintado.nodos));
    expect(pintado.nodos[1]?.pintada.x).toBeGreaterThan(antes.nodos[1]?.pintada.x ?? Infinity);
  });
});

describe('los fotogramas', () => {
  it('después de pintar, las cuentas empiezan de cero y los totales siguen', () => {
    const uno = tras(empezar(), mover('gancho-1'), PINTAR);
    const dos = tras(uno, mover('caja-2'));
    expect([uno.fotograma, dos.fotograma]).toEqual([1, 2]);
    expect(cuentas(dos)).toEqual([0, 1, 0]);
    expect(dos.total).toEqual({ alPintar: 49, alMover: 3, conBandera: 2 });
    expect(dos.nodos.filter(({ alMover }) => alMover > 0).map(({ id }) => id)).toEqual(['caja-2']);
  });
});

describe('lo que no procede', () => {
  it('una pieza que no existe, o seguir cuando no queda nada', () => {
    const estado = empezar();
    expect(reducir(estado, mover('ancla'))).toEqual({
      estado,
      sucesos: [{ tipo: 'no-existe', pieza: 'ancla' }],
    });
    expect(reducir(estado, { tipo: 'seguir' })).toEqual({ estado, sucesos: [{ tipo: 'nada-que-hacer' }] });
    expect(siguiente(estado)).toBeNull();
  });

  it('una cadena se queda entre dos y veinte eslabones', () => {
    const cuantos = (eslabones: number): number => piezasDe({ tipo: 'cadena', eslabones }).length - 1;
    expect([NaN, -4, 2.4, 7, 900].map(cuantos)).toEqual([2, 2, 2, 7, 20]);
  });
});
