import { describe, expect, it } from 'vitest';
import { percentil, sinSalir, tarda } from './estado.ts';
import type { Cliente } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const BASE: Configuracion = { cliente: 'espera', cada: 10, servicio: 2, parada: 80, dura: 300 };

function hacer(configuracion: Configuracion, manda: (estado: Estado) => Accion | null = motor.siguiente) {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (;;) {
    const accion = manda(estado);
    if (accion === null) return { estado, textos };
    const tras = motor.reducir(estado, accion);
    estado = tras.estado;
    textos.push(...tras.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}

const medidas = (cliente: Cliente, cambios: Partial<Configuracion> = {}): readonly number[] =>
  hacer({ ...BASE, ...cambios, cliente }).estado.peticiones.map(tarda);

describe('una parada de 80 ms', () => {
  it('el que espera apunta una sola lenta y deja de hacer siete', () => {
    const { estado, textos } = hacer(BASE);
    expect(estado.peticiones.map(tarda).filter((ms) => ms > 2)).toEqual([82]);
    expect(estado.peticiones).toHaveLength(23);
    expect(sinSalir(estado)).toBe(7);
    expect(textos[0]).toBe('Sale en el ms 0. Vuelve en el 2, y el cliente apunta 2 ms.');
    expect(textos[10]).toBe(
      'Sale en el ms 100. El servidor está parado hasta el 180. Vuelve en el 182, y el cliente apunta 82 ms.',
    );
    expect(textos[11]).toBe(
      'Sale en el ms 182, cuando el cliente deja de esperar. En ese rato tocaban otras 8, que no se han hecho. Vuelve en el 184, y el cliente apunta 2 ms.',
    );
  });

  it('el que pide a su hora apunta diez', () => {
    expect(medidas('a-su-hora').filter((ms) => ms > 2)).toEqual([82, 74, 66, 58, 50, 42, 34, 26, 18, 10]);
    const { textos } = hacer({ ...BASE, cliente: 'a-su-hora' });
    expect(textos[11]).toBe(
      'Sale en el ms 110. El servidor está parado hasta el 180 y hay otra delante. Vuelve en el 184, y el cliente apunta 74 ms.',
    );
    expect(textos[18]).toBe(
      'Sale en el ms 180. En el servidor hay 8 delante. Vuelve en el 198, y el cliente apunta 18 ms.',
    );
  });

  it('contar desde la hora que tocaba da lo mismo que pedir a su hora', () => {
    for (const parada of [0, 5, 37, 80, 190])
      expect(medidas('corrige', { parada })).toEqual(medidas('a-su-hora', { parada }));
    const { textos } = hacer({ ...BASE, cliente: 'corrige' });
    expect(textos[11]).toBe(
      'Tocaba en el ms 110 y sale en el 182, cuando el cliente deja de esperar. Vuelve en el 184, y el cliente apunta 74 ms.',
    );
  });
});

describe('los percentiles', () => {
  it('son siempre una de las medidas', () => {
    expect(percentil([4, 1, 3, 2], 50)).toBe(2);
    expect(percentil([4, 1, 3, 2], 90)).toBe(4);
    expect(percentil([7], 1)).toBe(7);
    expect(percentil([], 90)).toBeNull();
    expect(percentil(medidas('espera'), 90)).toBe(2);
    expect(percentil(medidas('a-su-hora'), 90)).toBe(58);
  });
});

describe('sin dar abasto', () => {
  it('la cola crece para el que no espera', () => {
    expect(new Set(medidas('espera', { servicio: 12, parada: 0 }))).toEqual(new Set([12]));
    expect(medidas('a-su-hora', { servicio: 12, parada: 0 }).at(-1)).toBe(70);
  });
});

describe('lo que hace el lector', () => {
  it('para el servidor cuando acaba lo que tiene', () => {
    let paradas = 0;
    const { estado, textos } = hacer({ ...BASE, parada: 0, cliente: 'a-su-hora' }, (ahora) => {
      if (ahora.peticiones.length === 3 && paradas < 2) {
        paradas += 1;
        return { tipo: 'parar' };
      }
      return motor.siguiente(ahora);
    });
    expect(textos[3]).toBe('El servidor se para del ms 30 al 80.');
    expect(textos[4]).toBe('El servidor se para del ms 80 al 130.');
    expect(estado.peticiones[3]).toEqual({ desde: 30, sale: 30, empieza: 130, vuelve: 132 });
  });

  it('dos paradas que se solapan son una más larga', () => {
    let paradas = 0;
    const { estado } = hacer({ ...BASE, cliente: 'a-su-hora' }, (ahora) => {
      if (ahora.peticiones.length === 9 && paradas === 0) {
        paradas = 1;
        return { tipo: 'parar' };
      }
      return motor.siguiente(ahora);
    });
    expect(estado.paradas).toEqual([
      { desde: 90, hasta: 140 },
      { desde: 100, hasta: 180 },
    ]);
    expect(estado.peticiones[9]?.empieza).toBe(180);
  });

  it('cuatro paradas seguidas no mueven el p90 del que espera, y tres repartidas, sí', () => {
    const p90 = (antesDe: readonly number[]): number | null => {
      const quedan = [...antesDe];
      const { estado } = hacer({ ...BASE, parada: 0 }, (ahora) => {
        if (quedan[0] !== ahora.peticiones.length) return motor.siguiente(ahora);
        quedan.shift();
        return { tipo: 'parar' };
      });
      return percentil(estado.peticiones.map(tarda), 90);
    };
    expect(
      [
        [3, 8],
        [3, 8, 13],
        [3, 3, 3, 3],
        [3, 3, 3, 3, 3],
      ].map(p90),
    ).toEqual([2, 52, 2, 252]);
  });

  it('cuando se acaba, no hay nada que parar ni que pedir', () => {
    const { estado } = hacer(BASE);
    for (const tipo of ['seguir', 'parar'] as const) {
      const tras = motor.reducir(estado, { tipo });
      expect(tras.estado).toBe(estado);
      expect(tras.sucesos).toEqual([{ tipo: 'se-acabo' }]);
      expect(motor.describir({ tipo }, estado)).toMatch(/^(?:Hacer|Parar)/u);
    }
  });

  it('cada pieza dice lo suyo', () => {
    const inicial = motor.iniciar(BASE);
    expect(motor.examinar(inicial, 'medidas')?.valor).toBe('todavía nada');
    expect(motor.examinar(inicial, 'sin-salir')?.valor).toBe('0 peticiones');
    const { estado } = hacer(BASE);
    expect(motor.examinar(estado, 'servidor')?.valor).toBe('parado del ms 100 al 180');
    expect(motor.examinar(estado, 'peticiones')?.valor).toBe('23 peticiones');
    expect(motor.examinar(estado, 'peticiones/peticion-11')).toMatchObject({
      valor: '82 ms',
      explicacion: 'Sale en el ms 100. El servidor se pone con ella en el 180 y vuelve en el 182.',
    });
    expect(motor.examinar(estado, 'medidas')?.valor).toBe('p50, 2 ms; p90, 2 ms; la mayor, 82 ms');
    expect(motor.examinar(estado, 'peticiones/peticion-24')).toBeNull();
    expect(motor.examinar(motor.iniciar({ ...BASE, parada: 0 }), 'servidor')?.valor).toBe('no se para');
  });
});
