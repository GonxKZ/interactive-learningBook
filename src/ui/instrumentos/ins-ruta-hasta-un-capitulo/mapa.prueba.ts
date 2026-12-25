import { describe, expect, it } from 'vitest';
import { CAPITULOS } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/capitulos.ts';
import { motor } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import { CELDAS, COLUMNAS, FILAS, dibujarCamino, hilosDe, tramosDe } from './mapa.ts';

const antesDe = (id: string): readonly string[] => CAPITULOS.find((uno) => uno.id === id)?.antes ?? [];
const TODAS = CAPITULOS.flatMap(({ id, antes }) => antes.map((otro) => ({ de: id, a: otro })));

/** Los estados por los que pasa una búsqueda, del principio al final. */
function recorrer(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const estados = [estado];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    estados.push(estado);
  }
  return estados;
}
const tendidos = (configuracion: Configuracion, paso: number) => {
  const estado = recorrer(configuracion).at(paso);
  return estado === undefined ? [] : hilosDe(estado);
};

describe('el mapa', () => {
  it('tiene cada capítulo en su sitio, y en cada sitio uno', () => {
    expect(Object.keys(CELDAS).toSorted()).toEqual(CAPITULOS.map(({ id }) => id).toSorted());
    const sitios = Object.values(CELDAS).map(({ x, y }) => `${x} ${y}`);
    expect(new Set(sitios).size).toBe(sitios.length);
    for (const { x, y } of Object.values(CELDAS)) {
      expect(Number.isInteger(x) && x >= 1 && x <= COLUMNAS).toBe(true);
      expect(Number.isInteger(y) && y >= 1 && y <= FILAS).toBe(true);
    }
  });

  it('cada camino empieza en lo que se pide y acaba en quien lo pide', () => {
    for (const { de, a } of TODAS) {
      const puntos = tramosDe({ de, a });
      expect([puntos[0], puntos.at(-1)]).toEqual([CELDAS[a], CELDAS[de]]);
    }
  });

  it('ninguno pasa por encima de otro capítulo', () => {
    const LADO = 0.4;
    for (const { de, a } of TODAS) {
      const puntos = tramosDe({ de, a });
      for (const [otro, sitio] of Object.entries(CELDAS)) {
        if (otro === de || otro === a) continue;
        for (const [lugar, desde] of puntos.slice(0, -1).entries()) {
          const hasta = puntos[lugar + 1] ?? desde;
          const pisa = Array.from({ length: 41 }, (_, parte) => parte / 40).some(
            (parte) =>
              Math.abs(desde.x + (hasta.x - desde.x) * parte - sitio.x) < LADO &&
              Math.abs(desde.y + (hasta.y - desde.y) * parte - sitio.y) < LADO,
          );
          expect(pisa, `de ${de} a ${a}, sobre ${otro}`).toBe(false);
        }
      }
    }
  });

  it('un camino se escribe como un trazo, con las esquinas redondeadas', () => {
    expect(
      dibujarCamino([
        { x: 1, y: 1 },
        { x: 2, y: 1 },
      ]),
    ).toBe('M1 1L2 1');
    expect(
      dibujarCamino([
        { x: 1, y: 1 },
        { x: 1, y: 3 },
        { x: 3, y: 3 },
      ]),
    ).toBe('M1 1L1 2.7Q1 3 1.3 3L3 3');
  });
});

describe('los hilos', () => {
  it('salen del capítulo que ya se ha mirado y llegan a los que pide', () => {
    const hasta = { destino: 'enlazador', leidos: [] };
    expect(tendidos(hasta, 0)).toEqual([]);
    expect(tendidos(hasta, 1)).toEqual([{ de: 'enlazador', a: 'archivos-objeto' }]);
    expect(tendidos(hasta, 2)).toEqual([
      { de: 'enlazador', a: 'archivos-objeto' },
      { de: 'archivos-objeto', a: 'unidades-de-traduccion' },
    ]);
  });

  it('al acabar están todos los que se piden', () => {
    for (const { id } of CAPITULOS) {
      const ultimo = recorrer({ destino: id, leidos: [] }).at(-1);
      const mirados = [id, ...(ultimo?.ruta ?? [])];
      expect(new Set(hilosDe(ultimo ?? motor.iniciar({ destino: id, leidos: [] })))).toEqual(
        new Set(mirados.flatMap((de) => antesDe(de).map((a) => ({ de, a })))),
      );
    }
  });

  it('no llegan a lo que ya se ha leído', () => {
    const leidos = ['llamadas-y-pila', 'antes-de-los-lenguajes'];
    expect(tendidos({ destino: 'algol-y-bloques', leidos }, -1)).toEqual([]);
    expect(tendidos({ destino: 'algol-y-bloques', leidos: ['llamadas-y-pila'] }, 1)).toEqual([
      { de: 'algol-y-bloques', a: 'antes-de-los-lenguajes' },
    ]);
  });
});
