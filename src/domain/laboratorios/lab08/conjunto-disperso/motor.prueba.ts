/** Los invariantes de la mesa se cumplen en un conjunto bien hecho y fallan si alguien toca su memoria. */
import { describe, expect, it } from 'vitest';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { VACIA, casillaIdeal } from './modelo.ts';
import type { Memoria, Operacion } from './modelo.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './tipos.ts';

const meter = (...valores: readonly number[]): readonly Operacion[] =>
  valores.map((valor) => ({ tipo: 'meter', valor }));

const base: Configuracion = {
  estructura: 'disperso',
  universo: 16,
  sinLimpiar: false,
  semilla: 1,
  handles: false,
  generacion: 0,
  casillas: 16,
  inicial: meter(5, 1, 4),
  programa: [],
  geometria: L1D_ZEN4,
};

function tras(configuracion: Configuracion, veces = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let vez = 0; vez < veces; vez += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

const conMemoria = (estado: Estado, cambios: Partial<Memoria>): Estado => ({
  ...estado,
  datos: { ...estado.datos, memoria: { ...estado.datos.memoria, ...cambios } },
});

/** Los invariantes que se exigen en un estado y no se cumplen. */
const rotos = (estado: Estado): readonly string[] =>
  motor.invariantes
    .filter(({ seCumple, exigible }) => (exigible?.(estado) ?? true) && !seCumple(estado))
    .map(({ nombre }) => nombre);
const incumplidos = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

const SE_SENALAN = 'cada elemento de denso y su casilla de disperso se señalan';
const SE_ENCUENTRAN = 'la tabla hash encuentra todo lo que guarda';
const SIN_REPETIR = 'n cuenta los elementos y ninguno está repetido';
const HANDLE = 'el handle de un objeto destruido no abre ninguno';
const PARES = 'después de quitar los pares no queda ninguno';

describe('el conjunto disperso', () => {
  it('bien hecho, los cumple todos', () => {
    expect(rotos(tras(base))).toEqual([]);
  });

  it('falla si una casilla de disperso apunta a otra', () => {
    expect(rotos(conMemoria(tras(base), { disperso: { 5: 0, 1: 2, 4: 2 } }))).toEqual([SE_SENALAN]);
  });

  it('falla si un elemento está dos veces', () => {
    const repetido = conMemoria(tras(base), { denso: { 0: 5, 1: 5, 2: 4 }, disperso: { 5: 0, 4: 2 } });
    expect(rotos(repetido)).toEqual([SE_SENALAN, SIN_REPETIR]);
  });

  it('con una operación a medias no se le exige', () => {
    const aMedias = tras({ ...base, programa: meter(9) }, 1);
    expect(aMedias.enCurso).not.toBeNull();
    expect(rotos(conMemoria(aMedias, { disperso: { 5: 3 } }))).toEqual([]);
  });
});

describe('la tabla hash', () => {
  const enTabla = tras({ ...base, estructura: 'hash', inicial: meter(5) });
  const ideal = casillaIdeal(5, 16);
  const vacia = Object.fromEntries(Array.from({ length: 16 }, (_, casilla) => [casilla, VACIA]));
  const con = (casillas: Readonly<Record<string, number>>, n: number): Estado =>
    conMemoria(enTabla, { casillas: { ...vacia, ...casillas }, n });

  it('encuentra una clave que ha quedado más allá si no hay vacías por medio', () => {
    expect(rotos(con({ [ideal]: 5 }, 1))).toEqual([]);
    expect(rotos(con({ [(ideal + 2) % 16]: 5 }, 1))).toEqual([SE_ENCUENTRAN]);
  });

  it('falla si `n` no cuenta bien', () => {
    expect(rotos(con({ [ideal]: 5 }, 2))).toEqual([SIN_REPETIR]);
  });

  it('sigue buscando si la tabla está llena, y para al dar la vuelta', () => {
    const otro = Array.from({ length: 16 }, (_, valor) => valor).filter((valor) => valor !== 5);
    const llena = Object.fromEntries(
      Array.from({ length: 16 }, (_, orden) => [(ideal + orden) % 16, orden === 15 ? 5 : (otro[orden] ?? 0)]),
    );
    expect(incumplidos(con(llena, 16))).not.toContain(SIN_REPETIR);
  });
});

describe('el mapa de bits', () => {
  it('no lleva la cuenta en `n`, y no se le pide', () => {
    expect(rotos(tras({ ...base, estructura: 'bits' }))).toEqual([]);
  });
});

describe('los handles', () => {
  const crear: Operacion = { tipo: 'crear', ranura: 3 };
  const reciclar = (generacion: number): Operacion => ({
    tipo: 'destruir',
    handle: { ranura: 3, generacion },
  });
  const conHandles = (generacion: number, programa: readonly Operacion[]): Estado =>
    tras({ ...base, handles: true, generacion, inicial: [], programa });

  it('con generaciones de sobra, un handle viejo no abre nada', () => {
    expect(rotos(conHandles(1, [crear, reciclar(0), crear]))).toEqual([]);
    expect(incumplidos(conHandles(1, [crear, reciclar(0), crear]))).toEqual([]);
  });

  it('con un bit, el tercer objeto de la ranura repite generación: se rompe y ya no se exige', () => {
    const vuelta = conHandles(1, [crear, reciclar(0), crear, reciclar(1), crear]);
    expect(incumplidos(vuelta)).toEqual([HANDLE]);
    expect(rotos(vuelta)).toEqual([]);
  });

  it('cada ranura gasta sus propias generaciones', () => {
    const varias = conHandles(1, [crear, { tipo: 'crear', ranura: 4 }, { tipo: 'crear', ranura: 5 }]);
    const viejo = conMemoria(varias, { generaciones: { 3: 0 } });
    const exigible = motor.invariantes.find(({ nombre }) => nombre === HANDLE)?.exigible;
    expect(exigible?.(viejo)).toBe(true);
  });
});

describe('quitar los pares', () => {
  const limpiar = (sentido: 'adelante' | 'atras', ...antes: readonly Operacion[]): Estado =>
    tras({ ...base, inicial: meter(4, 8, 3), programa: [...antes, { tipo: 'quitar-pares', sentido }] });

  it('hacia atrás no deja ninguno', () => {
    expect(incumplidos(limpiar('atras', { tipo: 'recorrer' }))).toEqual([]);
  });

  it('hacia delante deja alguno, y no se le exige lo contrario', () => {
    const estado = tras({
      ...base,
      inicial: meter(4, 8),
      programa: [{ tipo: 'recorrer' }, { tipo: 'quitar-pares', sentido: 'adelante' }],
    });
    expect(incumplidos(estado)).toEqual([PARES]);
    expect(rotos(estado)).toEqual([]);
  });
});
