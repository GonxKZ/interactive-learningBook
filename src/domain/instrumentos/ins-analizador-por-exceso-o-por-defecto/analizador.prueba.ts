import { describe, expect, it } from 'vitest';
import type { IdPolitica } from './analizador.ts';
import { avisa, evaluar, IDS_DE_POLITICA, POLITICAS } from './analizador.ts';
import { BATERIA } from './bateria.ts';
import type { Condicion, Funcion, Sentencia } from './funcion.ts';

/** Una función con una entrada, `n`, que va de `desde` a 40. */
const inventar = (cuerpo: readonly Sentencia[], desde = 0): Funcion => ({
  id: 'inventada',
  nombre: 'inventada',
  variable: 'x',
  entradas: [{ nombre: 'n', desde, hasta: 40, prueba: 0 }],
  cuerpo,
});
const usa: Sentencia = { tipo: 'usa' };
const devuelve: Sentencia = { tipo: 'devuelve', valor: 0 };
const si = (signo: Condicion['signo'], valor: number, entonces: readonly Sentencia[]): Sentencia => ({
  tipo: 'si',
  condicion: { variable: 'n', signo, valor },
  entonces,
  sino: [],
});

const BUENAS = ['abrigo', 'abrigo-con-funcion', 'billete', 'turno', 'termometro', 'puntos'];
const MALAS = ['abrigo-hasta-veinte', 'descuento', 'turno-con-hueco', 'termometro-roto', 'propina', 'tarifa'];

/** De qué se queja sin motivo cada una y qué se le escapa. */
const EQUIVOCACIONES: Readonly<
  Record<IdPolitica, { readonly sobran: readonly string[]; readonly faltan: readonly string[] }>
> = {
  'avisa-siempre': { sobran: BUENAS, faltan: [] },
  'todos-los-caminos': { sobran: ['abrigo', 'abrigo-con-funcion', 'turno', 'termometro'], faltan: [] },
  'compara-condiciones': { sobran: ['abrigo-con-funcion', 'termometro'], faltan: [] },
  'se-fia-de-las-llamadas': {
    sobran: ['abrigo', 'abrigo-con-funcion', 'turno'],
    faltan: ['termometro-roto'],
  },
  // Solo una falla por todos los caminos.
  'solo-seguro': { sobran: [], faltan: MALAS.filter((id) => id !== 'propina') },
  'una-ejecucion': { sobran: [], faltan: ['abrigo-hasta-veinte', 'descuento', 'turno-con-hueco', 'tarifa'] },
  'calla-siempre': { sobran: [], faltan: MALAS },
  'respuestas-apuntadas': { sobran: [], faltan: [] },
};

describe('cada manera de decidir', () => {
  it.each(IDS_DE_POLITICA)('%s se equivoca en las que se esperan y en ninguna más', (politica) => {
    const { sobran, faltan } = EQUIVOCACIONES[politica];
    expect(evaluar(politica, BATERIA)).toEqual({
      aciertos: 12 - sobran.length - faltan.length,
      falsosPositivos: sobran,
      falsosNegativos: faltan,
    });
  });

  it('salvo ella, ninguna llega a cero y cero', () => {
    for (const politica of IDS_DE_POLITICA) {
      if (politica === 'respuestas-apuntadas') continue;
      expect(evaluar(politica, BATERIA).aciertos, politica).toBeLessThan(12);
    }
  });
});

describe('avisar solo con seguridad pide que no quede otra salida', () => {
  it('lo que hay detrás de usarla no cuenta, porque no se llega', () => {
    expect(avisa('solo-seguro', inventar([usa]))).toBe(true);
    expect(avisa('solo-seguro', inventar([usa, devuelve]))).toBe(true);
  });

  it('basta un camino que acabe bien para que calle', () => {
    expect(avisa('solo-seguro', inventar([si('<', 1, [usa]), devuelve]))).toBe(false);
    expect(avisa('solo-seguro', inventar([si('<', 1, [usa])]))).toBe(false);
  });
});

it('comparar condiciones tiene en cuenta todos los valores de la entrada, del primero al último', () => {
  expect(avisa('compara-condiciones', inventar([si('>=', 40, [usa])], -10))).toBe(true);
  expect(avisa('compara-condiciones', inventar([si('<', -9, [usa])], -10))).toBe(true);
  expect(avisa('compara-condiciones', inventar([si('>=', 41, [usa])], -10))).toBe(false);
  expect(avisa('compara-condiciones', inventar([si('<', -10, [usa])], -10))).toBe(false);
});

it('cada una tiene su nombre y se explica con una frase', () => {
  const politicas = IDS_DE_POLITICA.map((id) => POLITICAS[id]);
  expect(new Set(politicas.map(({ nombre }) => nombre)).size).toBe(IDS_DE_POLITICA.length);
  expect(new Set(politicas.map(({ explicacion }) => explicacion)).size).toBe(IDS_DE_POLITICA.length);
  for (const { nombre, explicacion } of politicas) {
    expect(nombre).toMatch(/^\p{Lu}.*[^.]$/u);
    expect(explicacion).toMatch(/^\p{Lu}.*\.$/u);
  }
});
