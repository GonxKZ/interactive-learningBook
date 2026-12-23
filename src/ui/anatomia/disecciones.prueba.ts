import { describe, expect, it } from 'vitest';
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import {
  disecciones,
  diseccionesPrevistas,
  lenguajeDe,
  lugarDe,
  previstasEn,
  trozosDe,
} from './disecciones.ts';
import { cortesDe, PALABRA_LARGA } from './listado.ts';

const bucle = disecciones.get('dis-bucle-de-euclides');
if (bucle === undefined) throw new Error('Falta dis-bucle-de-euclides');
const en = (linea: number, lineaFinal = linea): Tramo => ({ linea, columna: 1, lineaFinal, columnaFinal: 2 });
const conTramos = (...tramos: readonly [Tramo, ...Tramo[]]): Pick<Diseccion, 'tramos'> => ({
  tramos: { x: tramos },
});

describe('las disecciones del libro', () => {
  it.each([...disecciones.values()].map((una) => [una.id, una] as const))('%s está completa', (_, una) => {
    expect(trozosDe(una).length).toBeGreaterThan(0);
    expect(() => lenguajeDe(una)).not.toThrow();
  });

  it.each([...disecciones.values()].map((una) => [una.id, una] as const))(
    '%s cabe en un móvil: no tiene ningún trozo largo sin sitio por donde partirse',
    (_, { texto }) => {
      const cortes = cortesDe(texto);
      const partido = Array.from(texto, (letra, i) => (cortes.has(i) ? ` ${letra}` : letra)).join('');
      expect(partido.split(/\s+/u).filter(({ length }) => length > PALABRA_LARGA)).toEqual([]);
    },
  );

  // Una marca sin cerrar detiene la construcción del sitio en la primera, sin decir si hay más.
  it.each([...disecciones.values()].map((una) => [una.id, una] as const))(
    '%s no lleva ninguna marca sin cerrar',
    (_, una) => {
      const textos = (valor: unknown): readonly string[] => {
        if (typeof valor === 'string') return [valor];
        return typeof valor === 'object' && valor !== null ? Object.values(valor).flatMap(textos) : [];
      };
      // El programa y los lugares de las fuentes del pie se escriben tal cual.
      const { texto: _programa, fuentes: _fuentes, ...escrito } = una;
      expect(textos(escrito).flatMap((uno) => analizarMarcado(uno).errores)).toEqual([]);
    },
  );

  it('una con defectos detiene la construcción y los dice todos', () => {
    const { 'bucle/while': _, ...tramos } = bucle.tramos;
    expect(() => trozosDe({ ...bucle, tramos })).toThrow(
      'La disección «dis-bucle-de-euclides» tiene 1 problemas:\n- «bucle/while» no dice dónde está en el texto',
    );
  });
});

describe('las previstas', () => {
  it('salen de la lista de cada volumen, y de nada más', () => {
    const plan = {
      default: { otra: ['no'] },
      diseccionesDelVolumen9: { uno: ['dis-a', 'dis-b'], dos: ['dis-c'], tres: 4 },
      diseccionesDelVolumen10: null,
      diseccionesDelVolumen11: 'dis-no',
    };
    expect(previstasEn(plan)).toEqual(['dis-a', 'dis-b', 'dis-c']);
  });

  it('están las del plan de verdad', () => {
    expect(diseccionesPrevistas).toContain('dis-primer-programa');
    expect(diseccionesPrevistas).toContain('dis-static');
  });
});

describe('lenguajeDe', () => {
  it('una gramática que no hay dice cuáles hay', () => {
    expect(() => lenguajeDe({ id: 'dis-x', gramatica: 'cobol' })).toThrow(
      '«dis-x»: no sé colorear «cobol». Las gramáticas que hay: c, cpp, cuda, rust',
    );
  });
});

describe('lugarDe', () => {
  it.each([
    ['línea 3', conTramos(en(3))],
    ['líneas 1 a 6', conTramos(en(1, 6))],
    ['líneas 1 y 6', conTramos(en(1), en(6))],
    ['líneas 4, 5 y 6', conTramos(en(4), en(5), en(5), en(6))],
    ['línea 5', conTramos(en(5), en(5))],
  ])('%s', (texto, diseccion) => {
    expect(lugarDe(diseccion, 'x')).toBe(texto);
  });
});
