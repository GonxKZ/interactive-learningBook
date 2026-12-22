import { describe, expect, it } from 'vitest';
import { DDR3, iniciar } from './motor.ts';
import { comoSeLee, describir, miles, narrar } from './textos.ts';
import type { Atendida } from './tipos.ts';

const estado = iniciar({
  tiempos: DDR3,
  cola: [7, 12],
  bufer: 'uno-por-banco',
  refresco: null,
  golpeo: { filas: [100, 300], tanda: 10_000, repasos: 1 },
});

describe('los números', () => {
  it('separa los millares solo a partir de cinco cifras', () => {
    expect([0, 999, 8192, 10_000, 139_000, 1_310_720].map(miles)).toEqual([
      '0',
      '999',
      '8192',
      '10\u202f000',
      '139\u202f000',
      '1\u202f310\u202f720',
    ]);
  });

  it('cuenta los tiempos cortos en nanosegundos y los largos en milisegundos con un decimal', () => {
    expect([0, 45, 9999, 1_000_000, 8_200_000, 14_000_000].map(comoSeLee)).toEqual([
      '0 ns',
      '45 ns',
      '9999 ns',
      '1 ms',
      '8,2 ms',
      '14 ms',
    ]);
  });
});

describe('qué hace cada acción', () => {
  it.each([
    [{ tipo: 'cerrar', fila: 7 }, 'Cierra la fila 7'],
    [{ tipo: 'abrir', fila: 7 }, 'Abre la fila 7'],
    [{ tipo: 'leer' }, 'Lee la columna que quiere la petición 1'],
    [{ tipo: 'repasar' }, 'Repasa todas las filas'],
    [{ tipo: 'golpear' }, 'Abre por turnos las filas 100 y 300'],
    [{ tipo: 'adelantar', peticion: 2 }, 'Pone la primera a la petición 2'],
    [{ tipo: 'pedir', fila: 9 }, 'Pide una línea de la fila 9'],
  ] as const)('%o', (accion, texto) => {
    expect(describir(accion, estado)).toBe(texto);
  });

  it('también sin nada en la cola ni nadie que golpee', () => {
    const vacio = iniciar({ ...estado.configuracion, cola: [], golpeo: null });
    expect(describir({ tipo: 'leer' }, vacio)).toBe('Lee una columna');
    expect(describir({ tipo: 'golpear' }, vacio)).toBe('Abre por turnos dos filas');
  });
});

describe('qué ha pasado', () => {
  const atendida: Atendida = {
    numero: 2,
    fila: 12,
    llego: 0,
    caso: 'conflicto',
    espero: 0,
    tardo: 50,
  };

  it('cuenta por qué ha tardado lo que ha tardado', () => {
    expect(narrar({ tipo: 'leida', atendida }).texto).toBe(
      'La petición 2 ha encontrado abierta la fila de otra. Con el cierre y la apertura, su dato ha tardado 50 ns.',
    );
    expect(narrar({ tipo: 'leida', atendida: { ...atendida, caso: 'acierto', tardo: 15 } }).texto).toBe(
      'La fila 12 ya estaba abierta. La petición 2 tiene su dato en 15 ns.',
    );
    expect(narrar({ tipo: 'leida', atendida: { ...atendida, caso: 'vacio', tardo: 30 } }).texto).toBe(
      'No había ninguna fila que cerrar. Entre abrir la 12 y leerla, la petición 2 ha tardado 30 ns.',
    );
  });

  it('la espera hasta que le toca se cuenta aparte', () => {
    expect(
      narrar({ tipo: 'leida', atendida: { ...atendida, caso: 'vacio', espero: 14_000_000, tardo: 30 } })
        .texto,
    ).toBe(
      'No había ninguna fila que cerrar. Entre abrir la 12 y leerla, la petición 2 ha tardado 30 ns. Antes había esperado 14 ms a que le tocara.',
    );
    expect(
      narrar({ tipo: 'leida', atendida: { ...atendida, caso: 'acierto', espero: 30, tardo: 15 } }).texto,
    ).toBe(
      'La fila 12 ya estaba abierta. La petición 2 tiene su dato en 15 ns. Antes había esperado 30 ns a que le tocara.',
    );
  });

  it('al abrir una fila, sus celdas reparten la carga y no se quedan vacías', () => {
    expect(narrar({ tipo: 'abierta', fila: 7 }).texto).toBe(
      'Se abre la fila 7. Sus celdas reparten su carga con las líneas de bit, y los amplificadores deciden qué había en cada una.',
    );
  });

  it('dice la espera de una fila que aún se estaba rellenando, si la ha habido', () => {
    expect(narrar({ tipo: 'cerrada', fila: 7, espera: 5 }).texto).toBe(
      'Las celdas de la fila 7 todavía se estaban rellenando. Se cierra 5 ns después de lo que se quería.',
    );
    expect(narrar({ tipo: 'cerrada', fila: 7, espera: 0 }).texto).toBe(
      'Se cierra la fila 7, y las líneas de bit vuelven a media tensión.',
    );
  });

  it('cuenta los golpes que ha recibido la fila estropeada', () => {
    expect(narrar({ tipo: 'estropeada', fila: 99, golpes: 140_000 })).toEqual({
      texto:
        'La fila 99 lleva 140\u202f000 golpes sin que nadie la rellene. Alguna de sus celdas ha perdido el bit.',
      categoria: 'ilustracion',
      piezas: ['fila-99'],
    });
  });

  it('explica cada cosa que no se puede hacer', () => {
    const motivos = [
      'no-esta-abierta',
      'no-hay-tal-fila',
      'ya-esta-abierta',
      'bufer-ocupado',
      'cola-vacia',
      'fila-sin-abrir',
      'nadie-repasa',
      'nadie-golpea',
      'toca-repasar',
      'no-esta-en-la-cola',
      'ya-es-la-primera',
      'cola-llena',
    ] as const;
    const textos = motivos.map((motivo) => narrar({ tipo: 'no-procede', motivo, fila: 7 }).texto);
    expect(new Set(textos).size).toBe(motivos.length);
    for (const texto of textos) expect(texto).toMatch(/^[A-ZÁÉÍÓÚÑ].+\.$/u);
  });
});
