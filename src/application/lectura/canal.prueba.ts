import { describe, expect, it } from 'vitest';
import { crearCanal } from './canal.ts';
import { LECTURA_INICIAL } from './lectura-actual.ts';
import type { SucesoDeLectura } from './lectura-actual.ts';

const llegar = (seccion: `${string}#${string}`): SucesoDeLectura => ({ tipo: 'llegar', seccion });

describe('canal de lectura', () => {
  it('avisa a todos con la lectura ya cambiada', () => {
    const canal = crearCanal();
    expect(canal.actual()).toBe(LECTURA_INICIAL);
    const vistos: (string | null)[] = [];
    canal.escuchar((lectura) => vistos.push(lectura.seccion));
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    canal.enviar(llegar('tlb#fallo'));
    expect(vistos).toEqual(['tlb#fallo', 'llegar']);
    expect(canal.actual().seccion).toBe('tlb#fallo');
  });

  it('quien se da de baja deja de oír, aunque sea a mitad de un reparto', () => {
    const canal = crearCanal();
    const vistos: string[] = [];
    const bajas: (() => void)[] = [];
    canal.escuchar(() => {
      vistos.push('primero');
      for (const baja of bajas) baja();
    });
    const oyente = (): void => void vistos.push('segundo');
    bajas.push(canal.escuchar(oyente));
    const otra = canal.escuchar(oyente);
    canal.enviar({ tipo: 'cerrar' });
    expect(vistos).toEqual(['primero', 'segundo']);
    otra();
    canal.enviar({ tipo: 'cerrar' });
    expect(vistos).toEqual(['primero', 'segundo', 'primero']);
  });

  it('un suceso enviado desde un oyente espera su turno, y todos ven el mismo orden', () => {
    const canal = crearCanal();
    const historias: string[][] = [[], []];
    canal.escuchar((lectura, suceso) => {
      historias[0]?.push(`${suceso.tipo} ${lectura.sentido}`);
      if (suceso.tipo === 'llegar') canal.enviar({ tipo: 'cambiar-sentido' });
    });
    canal.escuchar((lectura, suceso) => historias[1]?.push(`${suceso.tipo} ${lectura.sentido}`));
    canal.enviar(llegar('tlb#a'));
    expect(historias[0]).toEqual(['llegar ascendente', 'cambiar-sentido descendente']);
    expect(historias[1]).toEqual(historias[0]);
  });

  it('si un oyente falla, los demás se enteran, el error sale y el canal sigue vivo', () => {
    const canal = crearCanal();
    const vistos: string[] = [];
    const averia = new Error('avería');
    const baja = canal.escuchar(() => {
      throw averia;
    });
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    let recibido: unknown;
    try {
      canal.enviar({ tipo: 'volver' });
    } catch (error) {
      recibido = error;
    }
    expect(recibido).toBeInstanceOf(AggregateError);
    expect(recibido).toHaveProperty('errors', [averia]);
    expect(recibido).toHaveProperty('message', 'Han fallado oyentes del canal de lectura');
    baja();
    canal.enviar({ tipo: 'cerrar' });
    expect(vistos).toEqual(['volver', 'cerrar']);
  });
});
