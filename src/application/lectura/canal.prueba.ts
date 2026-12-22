import { describe, expect, it, vi } from 'vitest';
import { crearCanal } from './canal.ts';
import { esLecturaActual, LECTURA_INICIAL } from './lectura-actual.ts';
import type { SucesoDeLectura } from './lectura-actual.ts';

const llegar = (seccion: `${string}#${string}`): SucesoDeLectura => ({ tipo: 'llegar', seccion });

/** En estas pruebas nadie debería fallar. */
const sinFallos = (error: unknown): never => {
  throw error;
};

describe('canal de lectura', () => {
  it('avisa a todos con la lectura ya cambiada', () => {
    const canal = crearCanal(sinFallos);
    expect(canal.actual()).toBe(LECTURA_INICIAL);
    const vistos: (string | null)[] = [];
    canal.escuchar((lectura) => vistos.push(lectura.seccion));
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    canal.enviar(llegar('tlb#fallo'));
    expect(vistos).toEqual(['tlb#fallo', 'llegar']);
    expect(canal.actual().seccion).toBe('tlb#fallo');
  });

  it('quien se da de baja deja de oír, aunque sea a mitad de un reparto', () => {
    const canal = crearCanal(sinFallos);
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
    const canal = crearCanal(sinFallos);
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

  it('si un oyente falla, los demás se enteran y quien envió el suceso sigue a lo suyo', () => {
    const alFallar = vi.fn();
    const canal = crearCanal(alFallar);
    const vistos: string[] = [];
    const averia = new Error('avería');
    const baja = canal.escuchar(() => {
      throw averia;
    });
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    canal.enviar({ tipo: 'volver' });
    expect(alFallar.mock.calls).toEqual([[averia]]);
    baja();
    canal.enviar({ tipo: 'cerrar' });
    expect(vistos).toEqual(['volver', 'cerrar']);
    expect(alFallar).toHaveBeenCalledOnce();
  });

  it('un suceso que no existe se rechaza, y el canal no se queda mudo', () => {
    const alFallar = vi.fn();
    const canal = crearCanal(alFallar);
    const vistos: string[] = [];
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    // Con eñe, la errata más fácil. Así se le escapa al compilador, como si llegara de fuera.
    canal.enviar(Object.assign({ tipo: 'cerrar' as const }, { tipo: 'señalar' }));
    canal.enviar({ tipo: 'abrir', elemento: 'termino:tlb' });
    expect(vistos).toEqual(['abrir']);
    expect(canal.actual().abiertos).toEqual(['termino:tlb']);
    expect(String(alFallar.mock.calls[0]?.[0])).toContain('Suceso de lectura desconocido: {"tipo":"señalar"');
  });

  it('si quien recibe los errores también falla, el error llega a quien envió y el canal sigue vivo', () => {
    const canal = crearCanal(() => {
      throw new Error('tampoco');
    });
    const vistos: string[] = [];
    const baja = canal.escuchar(() => {
      throw new Error('avería');
    });
    canal.escuchar((_, suceso) => vistos.push(suceso.tipo));
    expect(() => {
      canal.enviar({ tipo: 'volver' });
    }).toThrow('tampoco');
    baja();
    canal.enviar({ tipo: 'cambiar-sentido' });
    // El reparto de «volver» se quedó a medias; los siguientes llegan a todos.
    expect(vistos).toEqual(['cambiar-sentido']);
    expect(canal.actual().sentido).toBe('descendente');
  });

  it('un estado inicial mal formado, como uno guardado por otra versión, se cambia por el de siempre', () => {
    const alFallar = vi.fn();
    const guardado: unknown = JSON.parse('{"seccion":null,"sentido":"descendente","senalado":null}');
    const canal = crearCanal(alFallar, esLecturaActual(guardado) ? guardado : undefined);
    canal.enviar({ tipo: 'abrir', elemento: 'termino:tlb' });
    expect(canal.actual().abiertos).toEqual(['termino:tlb']);
    expect(alFallar).not.toHaveBeenCalled();
  });

  it('dos oyentes que se contestan sin fin no cuelgan la página', () => {
    const alFallar = vi.fn();
    const canal = crearCanal(alFallar);
    let repartidos = 0;
    const baja = canal.escuchar(() => {
      repartidos += 1;
      canal.enviar({ tipo: 'cambiar-sentido' });
      canal.enviar({ tipo: 'cambiar-sentido' });
    });
    canal.enviar({ tipo: 'cambiar-sentido' });
    expect(repartidos).toBe(100);
    expect(alFallar).toHaveBeenCalledOnce();
    expect(String(alFallar.mock.calls[0]?.[0])).toContain('se contestan sin fin con «cambiar-sentido»');
    baja();
    canal.enviar(llegar('tlb#fallo'));
    expect(canal.actual().seccion).toBe('tlb#fallo');
  });
});
