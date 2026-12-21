import { describe, expect, it } from 'vitest';
import { declaraciones, problemasDe, problemasDeLosTipos } from '../validacion.ts';
import { generarCasos } from './generador.ts';
import type { Caso } from './generador.ts';

const CASOS = generarCasos(4425, 1000);

const cuantos = (que: (caso: Caso) => boolean): number => CASOS.filter(que).length;
const miembros = ({ tipos, agregado }: Caso) => [...tipos, agregado].flatMap(({ miembros: suyos }) => suyos);

describe('el generador de declaraciones al azar', () => {
  it('da siempre los mismos casos con la misma semilla', () => {
    expect(generarCasos(4425, 50)).toEqual(CASOS.slice(0, 50));
    expect(generarCasos(1, 50)).not.toEqual(CASOS.slice(0, 50));
  });

  it('solo da declaraciones que el modelo acepta', () => {
    const rechazados = CASOS.filter(
      ({ lenguaje, tipos, agregado }) =>
        problemasDeLosTipos(tipos).length > 0 ||
        problemasDe(agregado, declaraciones(tipos, lenguaje)).length > 0,
    );
    expect(rechazados).toEqual([]);
  });

  it('reparte los casos entre C y C++, structs y uniones', () => {
    expect(cuantos(({ lenguaje }) => lenguaje === 'c')).toBeGreaterThan(300);
    expect(cuantos(({ lenguaje }) => lenguaje === 'c++')).toBeGreaterThan(300);
    expect(cuantos(({ agregado }) => agregado.clase === 'union')).toBeGreaterThan(50);
  });

  it('prueba cada cosa que el modelo sabe colocar, al menos cuarenta veces', () => {
    const conMiembro = (que: (miembro: ReturnType<typeof miembros>[number]) => boolean) =>
      cuantos((caso) => miembros(caso).some(que));
    const veces = {
      campos: conMiembro(({ bits }) => bits !== undefined && bits > 0),
      anchoCero: conMiembro(({ bits }) => bits === 0),
      sinNombre: conMiembro(({ anonimo, bits }) => anonimo === true && bits !== 0),
      arrays: conMiembro(({ cuantos: elementos }) => elementos !== undefined),
      flexibles: conMiembro(({ flexible }) => flexible === true),
      alineados: conMiembro(({ alinear }) => alinear !== undefined),
      solapables: conMiembro(({ solapable }) => solapable === true),
      anidados: conMiembro(({ tipo }) => /^[A-Z]/u.test(tipo)),
      empaquetados: cuantos(({ tipos, agregado }) =>
        [...tipos, agregado].some(({ empaquetado }) => empaquetado),
      ),
      alineadas: cuantos(({ tipos, agregado }) =>
        [...tipos, agregado].some(({ alinear }) => alinear !== undefined),
      ),
      conBases: cuantos(({ tipos, agregado }) =>
        [...tipos, agregado].some(({ bases }) => (bases ?? []).length > 0),
      ),
      vacias: cuantos(({ tipos }) => tipos.some(({ miembros: suyos }) => suyos.length === 0)),
    };
    expect(Object.entries(veces).filter(([, cuenta]) => cuenta < 40)).toEqual([]);
  });
});
