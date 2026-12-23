import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Pedido } from './estado.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };

const con = (accesos: readonly Pedido[], palabras: Configuracion['palabras'] = []): Estado =>
  motor.iniciar({ accesos, palabras });

function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

const unico = (pedido: Pedido, palabras: Configuracion['palabras'] = []) =>
  hastaElFinal(con([pedido], palabras)).hechos[0];

const lee = (direccion: number): Pedido => ({ clase: 'leer', direccion, valor: 0 });
const escribe = (direccion: number, valor: number): Pedido => ({ clase: 'escribir', direccion, valor });
const ejecuta = (direccion: number): Pedido => ({ clase: 'ejecutar', direccion, valor: 0 });

describe('un acceso paso a paso', () => {
  it('primero dice en qué región cae y después quién contesta', () => {
    const inicial = con([escribe(0x20000000, 42)]);
    expect(inicial.enCurso).toBeNull();
    const enRegion = motor.reducir(inicial, AVANZAR);
    expect(enRegion.estado.enCurso).toEqual({ pedido: escribe(0x20000000, 42), region: 'sram', bit: null });
    expect(enRegion.sucesos).toEqual([{ tipo: 'cae', pedido: escribe(0x20000000, 42), region: 'sram' }]);
    const hecho = motor.reducir(enRegion.estado, AVANZAR);
    expect(hecho.estado.enCurso).toBeNull();
    expect(hecho.estado.pendientes).toEqual([]);
    expect(hecho.estado.palabras).toEqual([{ direccion: 0x20000000, valor: 42, conocidos: 0xffffffff }]);
    expect(motor.siguiente(hecho.estado)).toBeNull();
  });

  it('en un alias hay un paso más, el de averiguar de qué bit es', () => {
    let { estado } = motor.reducir(con([escribe(0x22002014, 1)]), AVANZAR);
    const traducido = motor.reducir(estado, AVANZAR);
    expect(traducido.sucesos).toEqual([{ tipo: 'es-un-alias', direccion: 0x20000100, bit: 5 }]);
    ({ estado } = traducido);
    expect(estado.enCurso?.bit).toBe(5);
    ({ estado } = motor.reducir(estado, AVANZAR));
    expect(estado.hechos[0]).toMatchObject({ palabra: 0x20000100, bit: 5, fallo: null });
  });

  it('sin accesos por hacer, avanzar no cambia nada y lo dice', () => {
    const vacio = con([]);
    expect(motor.reducir(vacio, AVANZAR)).toEqual({ estado: vacio, sucesos: [{ tipo: 'no-queda-nada' }] });
  });
});

describe('quién contesta', () => {
  it('la SRAM guarda lo que se escribe y lo da al leer', () => {
    const final = hastaElFinal(con([escribe(0x20000010, 7), lee(0x20000010)]));
    expect(final.hechos.map(({ leido }) => leido)).toEqual([null, 7]);
  });

  it('una palabra de la SRAM en la que nadie ha escrito tiene ruido', () => {
    expect(unico(lee(0x20000010))).toMatchObject({ contesta: 'memoria-sram', leido: null, fallo: null });
  });

  it('escribir en la flash no la cambia', () => {
    const final = hastaElFinal(con([escribe(0x08000100, 7)]));
    expect(final.hechos[0]).toMatchObject({ contesta: 'flash', fallo: null, antes: null, despues: null });
    expect(final.palabras).toEqual([]);
  });

  it('un registro del puerto A guarda lo que se escribe', () => {
    const final = hastaElFinal(con([lee(0x40020014), escribe(0x40020014, 32), lee(0x40020014)]));
    expect(final.hechos.map(({ leido }) => leido)).toEqual([null, null, 32]);
  });

  it('donde no hay nada, el procesador da un fallo', () => {
    expect(unico(lee(0x30000000))).toMatchObject({ contesta: null, fallo: 'nadie-contesta' });
    expect(unico(escribe(0x20030000, 1))).toMatchObject({ contesta: null, fallo: 'nadie-contesta' });
  });

  it('ejecutar desde un periférico es un fallo aunque haya alguien allí', () => {
    expect(unico(ejecuta(0x40020000))).toMatchObject({ contesta: null, fallo: 'no-ejecutable' });
    expect(unico(ejecuta(0x08000100))).toMatchObject({ contesta: 'flash', fallo: null });
    expect(unico(ejecuta(0x20000100))).toMatchObject({ contesta: 'memoria-sram', fallo: null });
  });
});

describe('el alias de un bit', () => {
  const banderas = [{ direccion: 0x20000100, valor: 0x21 }];

  it('dice qué bits de la palabra son otros', () => {
    expect(unico(escribe(0x22002014, 0), banderas)?.cambian).toEqual([5]);
    expect(unico(escribe(0x22002014, 1), banderas)?.cambian).toEqual([]);
    expect(unico(escribe(0x20000100, 0x12), banderas)?.cambian).toEqual([0, 1, 4, 5]);
    expect(unico(escribe(0x22002014, 1))?.cambian).toEqual([5]);
    expect(unico(escribe(0x20000100, 0))?.cambian).toHaveLength(32);
    expect(unico(lee(0x20000100), banderas)?.cambian).toEqual([]);
  });

  it('solo mira el bit 0 de lo que se escribe', () => {
    expect(unico(escribe(0x22002014, 0x0e), banderas)).toMatchObject({ antes: 0x21, despues: 0x01 });
    expect(unico(escribe(0x22002014, 0xff), banderas)).toMatchObject({ antes: 0x21, despues: 0x21 });
    expect(unico(escribe(0x22002018, 0xff), banderas)).toMatchObject({ antes: 0x21, despues: 0x61 });
  });

  it('al leerlo da 0 o 1', () => {
    expect(unico(lee(0x22002014), banderas)?.leido).toBe(1);
    expect(unico(lee(0x22002018), banderas)?.leido).toBe(0);
  });

  it('llega a los cuatro bytes de la palabra, también al bit de más peso', () => {
    const alias = 0x22000000 + 0x103 * 32 + 7 * 4;
    expect(unico(escribe(alias, 1), banderas)).toMatchObject({ bit: 31, despues: 0x80000021 });
  });

  it('si la palabra tenía ruido, a partir de ahí se sabe lo que vale ese bit y no los demás', () => {
    const final = hastaElFinal(
      con([escribe(0x22000004, 1), lee(0x22000004), lee(0x22000008), lee(0x20000000)]),
    );
    expect(final.hechos[0]).toMatchObject({ antes: null, despues: null, fallo: null });
    expect(final.hechos.map(({ leido }) => leido)).toEqual([null, 1, null, null]);
    expect(final.palabras).toEqual([{ direccion: 0x20000000, valor: 2, conocidos: 2 }]);
    expect(motor.examinar(final, 'palabra-20000000/bit-1')?.valor).toBe('1');
    expect(motor.examinar(final, 'palabra-20000000/bit-0')?.valor).toBe('no se sabe');
    expect(motor.examinar(final, 'palabra-20000000')?.valor).toBe('se conoce 1 bit de 32');
  });

  it('dos escrituras en dos bits de la misma palabra se suman', () => {
    const final = hastaElFinal(con([escribe(0x22000004, 1), escribe(0x22000008, 1), escribe(0x22000004, 0)]));
    expect(final.palabras).toEqual([{ direccion: 0x20000000, valor: 4, conocidos: 6 }]);
    expect(motor.examinar(final, 'palabra-20000000')?.valor).toBe('se conocen 2 bits de 32');
  });

  it('sirve también para los periféricos', () => {
    expect(unico(escribe(0x42400294, 1))).toMatchObject({
      contesta: 'puerto-a',
      palabra: 0x40020014,
      bit: 5,
    });
  });

  it('un alias de un trozo de SRAM que este chip no tiene da un fallo', () => {
    expect(unico(escribe(0x23fffffc, 1))).toMatchObject({ contesta: null, fallo: 'nadie-contesta' });
  });

  it('no se puede ejecutar', () => {
    const final = hastaElFinal(con([ejecuta(0x22000000)]));
    expect(final.hechos[0]).toMatchObject({ bit: null, fallo: 'nadie-contesta' });
  });
});

describe('lo que pide el lector', () => {
  it('se pone a la cola', () => {
    const { estado, sucesos } = motor.reducir(con([]), { tipo: 'pedir', pedido: lee(0x20000001) });
    expect(estado.pendientes).toEqual([lee(0x20000001)]);
    expect(sucesos).toEqual([{ tipo: 'pedido', pedido: lee(0x20000001) }]);
    expect(motor.siguiente(estado)).toEqual(AVANZAR);
  });

  it.each([-4, 2 ** 32, 0.5, Number.NaN])('se rechaza si %d no es una dirección', (direccion) => {
    const estado = con([]);
    const pedido = lee(direccion);
    expect(motor.reducir(estado, { tipo: 'pedir', pedido })).toEqual({
      estado,
      sucesos: [{ tipo: 'no-es-una-direccion' }],
    });
  });

  it('se rechaza si el valor no cabe en una palabra', () => {
    const estado = con([]);
    for (const valor of [-1, 2 ** 32, 1.5]) {
      expect(motor.reducir(estado, { tipo: 'pedir', pedido: escribe(0x20000000, valor) }).sucesos).toEqual([
        { tipo: 'no-cabe' },
      ]);
    }
  });
});

describe('las piezas', () => {
  const estado = hastaElFinal(con([escribe(0x22002014, 1)], [{ direccion: 0x20000100, valor: 1 }]));

  it('son las siete regiones y el acceso', () => {
    expect(motor.piezas(estado)).toEqual([
      'acceso',
      'codigo',
      'sram',
      'perifericos',
      'ram-externa',
      'dispositivos-externos',
      'bus-privado',
      'fabricante',
    ]);
  });

  it('una palabra conocida se abre en sus 32 bits', () => {
    const palabra = motor.examinar(estado, 'palabra-20000100');
    expect(palabra?.padre).toBe('memoria-sram');
    expect(palabra?.valor).toBe('0x00000021');
    expect(palabra?.partes).toHaveLength(32);
    expect(motor.examinar(estado, 'palabra-20000100/bit-5')).toMatchObject({
      valor: '1',
      padre: 'palabra-20000100',
    });
    expect(motor.examinar(estado, 'palabra-20000100/bit-6')?.valor).toBe('0');
    expect(motor.examinar(estado, 'palabra-20000100/bit-32')).toBeNull();
    expect(motor.examinar(estado, 'palabra-20000104')).toBeNull();
  });

  it('cada bit dice su alias', () => {
    expect(motor.examinar(estado, 'palabra-20000100/bit-5')?.cifras?.[0]?.valor).toBe('0x22002014');
  });

  it('lo que no existe es null', () => {
    expect(motor.examinar(estado, 'nada')).toBeNull();
  });
});
