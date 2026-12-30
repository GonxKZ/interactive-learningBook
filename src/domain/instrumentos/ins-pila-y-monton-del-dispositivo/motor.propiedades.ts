import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPilaYElMonton } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';
import { HILOS_A_LA_VEZ, KIB, MEMORIA, MIB, apartadoPara, marcosQueCaben, memoria } from './medidas.ts';

const { motor, escenarios } = mesaDeLaPilaYElMonton;

probarAccionesDelLector(
  mesaDeLaPilaYElMonton,
  fc.record({ tipo: fc.constantFrom('apartar' as const, 'bajar' as const, 'lanzar' as const) }),
);

const [{ configuracion: base }] = escenarios;

/** Deja que la historia llegue a su final. */
function acabar(cambios: Partial<Configuracion>): Estado {
  let estado = motor.iniciar({ ...base, ...cambios } as const satisfies Configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

describe('la pila de cada hilo', () => {
  // Lo que ha salido en la tarjeta, en `ejemplos/cpp-en-la-gpu/pila`.
  it.each([
    [KIB, 10, 'fondo', 10],
    [KIB, 31, 'fondo', 31],
    [KIB, 32, 'fuera-de-la-pila', 31],
    [KIB, 1000, 'fuera-de-la-pila', 31],
    [64 * KIB, 1000, 'fondo', 1000],
  ] as const)('con %i bytes y %i niveles, %s', (pila, niveles, final, dentro) => {
    expect(acabar({ pila, niveles })).toMatchObject({ final, dentro });
  });

  it('aparta lo que se ha medido, contando lo que ya estaba apartado', () => {
    expect(HILOS_A_LA_VEZ).toBe(55_296);
    const deMas = (pila: number): number => (apartadoPara(pila) - apartadoPara(KIB)) / MIB;
    expect([4, 32, 64, 128].map((kib) => deMas(kib * KIB))).toEqual([162, 1674, 3402, 6858]);
    expect(acabar({ pila: 256 * KIB })).toMatchObject({
      final: 'no-hay-tarjeta',
      apartada: false,
      dentro: 0,
    });
  });

  test.prop([
    fc.integer({ min: 1, max: 64 }),
    fc.integer({ min: 1, max: 32 }),
    fc.integer({ min: 1, max: 1200 }),
  ])(
    'llega al fondo cuando los marcos no llenan la pila, y si no se para en el último que cabe',
    (kib, dieciseis, niveles) => {
      const [pila, marco] = [kib * KIB, dieciseis * 16];
      const { final, dentro } = acabar({ pila, marco, niveles });
      const caben = marcosQueCaben(pila, marco);
      expect(caben * marco).toBeLessThan(pila);
      expect((caben + 1) * marco).toBeGreaterThanOrEqual(pila);
      expect(final).toBe(niveles * marco < pila ? 'fondo' : 'fuera-de-la-pila');
      expect(dentro).toBe(Math.min(niveles, caben));
    },
  );
});

describe('el montón de todos', () => {
  const pedido = fc.record({
    monton: fc.integer({ min: 1, max: 512 }).map((mib) => mib * MIB),
    pide: fc.integer({ min: 1, max: 64 }).map((veces) => veces * 64),
    hilos: fc.constantFrom(1, 1024, 16_384, 65_536),
  });

  test.prop([pedido])('sin soltar nada, entre todos reciben lo que cabe y ni un trozo más', (con) => {
    const { kernels, ocupado } = acabar({ que: 'monton', ...con });
    const servidos = kernels.reduce((suma, { conSitio }) => suma + conSitio, 0);
    expect(ocupado).toBe(servidos * con.pide);
    expect(servidos).toBe(Math.min(con.hilos * kernels.length, Math.floor(con.monton / con.pide)));
    // Quien viene detrás nunca encuentra más que quien ha ido delante.
    expect(
      kernels.every(({ conSitio }, lugar) => conSitio <= (kernels[lugar - 1]?.conSitio ?? Infinity)),
    ).toBe(true);
  });

  test.prop([pedido])('si todos sueltan, los kernels van iguales', (con) => {
    const { kernels, ocupado } = acabar({ que: 'monton', suelta: true, ...con });
    expect(ocupado).toBe(0);
    expect(new Set(kernels.map(({ conSitio }) => conSitio)).size).toBe(1);
  });
});

describe('cómo se escribe', () => {
  it.each([
    [1, '1 byte'],
    [992, '992 bytes'],
    [KIB, '1 KiB'],
    [1536, '1536 bytes'],
    [19_456, '19 KiB'],
    [apartadoPara(KIB), '54 MiB'],
    [1.25 * MIB, '1,3 MiB'],
    [MEMORIA, '8 GiB'],
  ])('%i es %s', (bytes, texto) => {
    expect(memoria(bytes)).toBe(texto);
  });

  it('al bajar dice cuántos niveles, y al pasarse, qué llamada no cabe', () => {
    let estado = motor.iniciar({ ...base, niveles: 32 });
    const dichos: string[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      dichos.push(motor.describir(accion, estado));
      const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
      dichos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
      estado = nuevo;
    }
    expect(dichos.slice(0, 4)).toMatchInlineSnapshot(`
      [
        "Apartar la pila de todos los hilos",
        "Antes de empezar se aparta una pila de 1 KiB para cada hilo que pueda estar en marcha. Son 54 MiB.",
        "Bajar 2 niveles más",
        "2 llamadas más, y en la pila hay 2 marcos.",
      ]
    `);
    expect(dichos.slice(-2)).toMatchInlineSnapshot(`
      [
        "Bajar 2 niveles más",
        "La llamada 32 no cabe en una pila de 1 KiB. Quedan 32 bytes, justo lo que mide un marco, pero el kernel también usa pila. El kernel se para, y el error habla de un acceso a la memoria que no se podía hacer.",
      ]
    `);
  });
});

describe('cada pieza dice su causa', () => {
  const explica = (estado: Estado, id: string): string => motor.examinar(estado, id)?.explicacion ?? '';

  it('sin soltar, el tercer kernel no recibe nada por culpa de los de antes', () => {
    const estado = acabar({ que: 'monton' });
    expect(explica(estado, 'monton/kernel-2')).toContain('sigue ocupado');
    expect(explica(estado, 'monton/kernel-3')).toBe(
      'Ninguno de sus hilos ha encontrado sitio, porque lo que pidieron los kernels de antes sigue ocupado.',
    );
  });

  it('el primero solo puede quedarse corto porque el montón es pequeño', () => {
    const estado = acabar({ que: 'monton', pide: 1024 });
    expect(explica(estado, 'monton/kernel-1')).toContain(
      'porque entre todos piden 16 MiB, y el montón mide 8 MiB. El kernel ha acabado',
    );
    expect(explica(estado, 'monton/kernel-2')).toContain('kernels de antes');
    expect(explica(acabar({ que: 'monton', pide: 1024, suelta: true }), 'monton/kernel-2')).toContain(
      'entre todos piden 16 MiB',
    );
  });

  it('un marco que cabría justo no cabe porque el kernel también usa pila', () => {
    expect(explica(acabar({ niveles: 32 }), 'hilo/no-cabe')).toContain('el kernel también usa pila');
    expect(explica(acabar({ pila: 18 * KIB, marco: 96, niveles: 200 }), 'hilo/no-cabe')).toContain(
      'Quedan 96 bytes, justo',
    );
    expect(explica(acabar({ marco: 48, niveles: 32 }), 'hilo/no-cabe')).toContain(
      'Quedan 16 bytes y cada marco gasta 48 bytes.',
    );
  });

  it('si las pilas no caben en la tarjeta, dice cuánta memoria haría falta', () => {
    expect(explica(acabar({ pila: 192 * KIB }), 'tarjeta/pilas')).toContain('Harían falta 10\u202f368 MiB');
  });
});
