import { describe, expect, it } from 'vitest';
import { mesaDeAsignadores } from '#dominio/laboratorios/lab04/asignadores/mesa.ts';
import type {
  AccionDeAsignadores,
  EstadoDeAsignadores,
} from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mesaDeAsignadores;

const inicial = (escena: string): EstadoDeAsignadores => {
  const una = escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  return motor.iniciar(una.configuracion);
};

const al = (anterior: EstadoDeAsignadores, accion: AccionDeAsignadores) =>
  viajesDe({ anterior, ...motor.reducir(anterior, accion) });

describe('lo que se mueve', () => {
  it('lo pedido va de su orden al bloque, en cada asignador que lo ha conseguido', () => {
    expect(al(inicial('libre'), { tipo: 'avanzar' })).toEqual(
      ['arena', 'pool', 'slab', 'buddy', 'lista'].map((clave) => ({
        desde: 'programa/1',
        hacia: `${clave}/bloque/a`,
        que: '100',
      })),
    );
  });

  it('lo que pide el lector sale del programa, que todavía no tenía esa orden', () => {
    const viajes = al(inicial('rompelo-tu'), { tipo: 'pedir', bytes: 24 });
    expect(viajes).toEqual([{ desde: 'programa', hacia: 'lista/bloque/q', que: '24' }]);
  });

  it('buscar, liberar o no caber no mueve nada', () => {
    const uno = motor.reducir(inicial('libre'), { tipo: 'avanzar' }).estado;
    expect(al(uno, { tipo: 'liberar', id: 'a' })).toEqual([]);
    expect(al(inicial('un-hueco-que-no-sirve'), { tipo: 'avanzar' })).toEqual([]);
  });

  it('un bloque que cambia de sitio con «realloc» ya estaba: no lo trae el programa', () => {
    let estado = inicial('realloc-mueve-el-bloque');
    for (let paso = 0; paso < 8; paso += 1) {
      expect(al(estado, { tipo: 'avanzar' })).toEqual([]);
      estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
    }
  });
});
