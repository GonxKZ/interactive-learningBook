import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import { viajes } from './viajes.ts';

const mira = (estado: Parameters<typeof motor.reducir>[0]) => {
  const paso = motor.reducir(estado, { tipo: 'mira' });
  return { ...paso, van: viajes({ ...paso, anterior: estado }) };
};

describe('lo que se mueve al mirar un capítulo', () => {
  it('cada número que pide va por su camino hasta el capítulo', () => {
    const primero = mira(motor.iniciar({ destino: 'gramaticas', leidos: [] }));
    expect(primero.van).toEqual([
      { desde: 'destino', hacia: 'ruta/algol-y-bloques', que: '3·3' },
      { desde: 'destino', hacia: 'ruta/lenguaje-e-implementacion', que: '3·10' },
    ]);
    expect(mira(primero.estado).van[0]).toEqual({
      desde: 'ruta/algol-y-bloques',
      hacia: 'ruta/antes-de-los-lenguajes',
      que: '3·1',
    });
  });

  it('lo que ya estaba o se ha leído no se mueve', () => {
    expect(mira(motor.iniciar({ destino: 'algol-y-bloques', leidos: ['llamadas-y-pila'] })).van).toHaveLength(
      1,
    );
    expect(mira(motor.iniciar({ destino: 'rutas-y-especialidades', leidos: [] })).van).toEqual([]);
  });

  it('al elegir otra cosa tampoco', () => {
    const anterior = motor.iniciar({ destino: 'enlazador', leidos: [] });
    const paso = motor.reducir(anterior, { tipo: 'ya-leido', capitulo: 'archivos-objeto' });
    expect(viajes({ ...paso, anterior })).toEqual([]);
  });
});
