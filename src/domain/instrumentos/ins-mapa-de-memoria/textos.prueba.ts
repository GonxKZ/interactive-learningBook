import { describe, expect, it } from 'vitest';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Pedido, Resultado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { conArticulo } from './textos.ts';

const lee = (direccion: number): Pedido => ({ clase: 'leer', direccion, valor: 0 });
const escribe = (direccion: number, valor: number): Pedido => ({ clase: 'escribir', direccion, valor });
const ejecuta = (direccion: number): Pedido => ({ clase: 'ejecutar', direccion, valor: 0 });

const AVANZAR: Accion = { tipo: 'avanzar' };
const BANDERAS = [{ direccion: 0x20000100, valor: 0x21 }];

/** Lo que se cuenta de un acceso, paso a paso. */
function contar(pedido: Pedido, palabras: Configuracion['palabras'] = []): readonly Narracion[] {
  let estado = motor.iniciar({ accesos: [pedido], palabras });
  const contado: Narracion[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    contado.push(...paso.sucesos.map((suceso) => motor.narrar(suceso)));
  }
  return contado;
}

const elFinal = (pedido: Pedido, palabras: Configuracion['palabras'] = []): Narracion | undefined =>
  contar(pedido, palabras).at(-1);

describe('un acceso contado entero', () => {
  it('a un alias', () => {
    expect(contar(escribe(0x22002014, 0x0e), BANDERAS)).toEqual([
      {
        texto: '0x22002014 cae en la región «SRAM».',
        categoria: 'implementacion',
        piezas: ['acceso', 'sram'],
      },
      {
        texto: 'Es un alias. Corresponde al bit 5 de la palabra 0x20000100.',
        categoria: 'implementacion',
        piezas: ['acceso'],
      },
      {
        texto:
          'La SRAM de 192 KiB guarda 0 en el bit 5 de 0x20000100. La palabra pasa de 0x00000021 a 0x00000001, así que cambia 1 bit. De lo que se escribe en un alias solo cuenta el bit 0.',
        piezas: ['acceso', 'sram', 'memoria-sram', 'palabra-20000100', 'palabra-20000100/bit-5'],
      },
    ]);
  });

  it('a una dirección en la que no se sabe qué había', () => {
    const [cae, acaba] = contar(escribe(0x20000000, 42));
    expect(cae?.texto).toBe('0x20000000 cae en la región «SRAM».');
    expect(acaba?.texto).toBe('La SRAM de 192 KiB guarda 42 en la palabra 0x20000000.');
    expect(acaba?.piezas).toHaveLength(4 + 32);
  });
});

describe('cómo se cuenta lo que contesta cada uno', () => {
  it.each<[string, Pedido, string]>([
    [
      'escribir lo que ya había',
      escribe(0x22002014, 1),
      'La SRAM de 192 KiB guarda 1 en el bit 5 de 0x20000100. La palabra pasa de 0x00000021 a 0x00000021, así que no cambia ningún bit.',
    ],
    [
      'escribir una palabra entera',
      escribe(0x20000100, 0x12),
      'La SRAM de 192 KiB guarda 18 en la palabra 0x20000100. La palabra pasa de 0x00000021 a 0x00000012, así que cambian 4 bits.',
    ],
    [
      'leer una palabra conocida',
      lee(0x20000100),
      'Contesta la SRAM de 192 KiB: en la palabra 0x20000100 hay 0x00000021.',
    ],
    ['leer un bit', lee(0x22002014), 'Contesta la SRAM de 192 KiB: en el bit 5 de 0x20000100 hay 1.'],
    [
      'leer ruido',
      lee(0x20000010),
      'Contesta la SRAM de 192 KiB, pero nadie ha escrito todavía en la palabra 0x20000010 y no se puede saber qué hay.',
    ],
    [
      'ejecutar',
      ejecuta(0x08000100),
      'Contesta la flash de 2 MiB, y desde esa región se pueden ejecutar instrucciones.',
    ],
    [
      'leer la flash',
      lee(0x08000100),
      'Contesta la flash de 2 MiB con lo que haya grabado el programador del chip.',
    ],
    [
      'escribir en la flash',
      escribe(0x08000100, 7),
      'Contesta la flash de 2 MiB, y no cambia nada. Para grabar en ella hay que borrar antes un trozo entero siguiendo los pasos que diga el fabricante.',
    ],
    [
      'un registro del procesador',
      lee(0xe000ed08),
      'Contesta el bloque de control del sistema, que está dentro del procesador. Lo que pase allí depende de cada registro.',
    ],
    ['un periférico', escribe(0x40020014, 32), 'El puerto A guarda 32 en la palabra 0x40020014.'],
  ])('%s', (_, pedido, texto) => {
    expect(elFinal(pedido, BANDERAS)?.texto).toBe(texto);
  });

  it('si no cambia ningún bit, solo se señala a quien contesta', () => {
    expect(elFinal(lee(0x20000100), BANDERAS)?.piezas).toEqual(['acceso', 'sram', 'memoria-sram']);
  });

  it('pone el artículo de cada uno', () => {
    expect(['flash', 'memoria-sram', 'puerto-a', 'bloque-de-control'].map(conArticulo)).toEqual([
      'la flash de 2 MiB',
      'la SRAM de 192 KiB',
      'el puerto A',
      'el bloque de control del sistema',
    ]);
  });
});

describe('los fallos', () => {
  it('desde una región de la que no se puede ejecutar', () => {
    expect(elFinal(ejecuta(0x40020000))).toEqual({
      texto:
        'Fallo. Desde la región «Periféricos» no se pueden ejecutar instrucciones, haya lo que haya en 0x40020000.',
      categoria: 'implementacion',
      piezas: ['acceso', 'perifericos'],
    });
  });

  it('donde no contesta nadie', () => {
    expect(elFinal(lee(0x30000000))).toEqual({
      texto: 'Fallo. En 0x30000000 no hay nada que este modelo conozca, así que nadie contesta.',
      categoria: 'ilustracion',
      piezas: ['acceso', 'sram'],
    });
  });

  it('por un alias, dice la palabra a la que iba; al ejecutar no se traduce nada', () => {
    expect(elFinal(escribe(0x23fffffc, 1))?.texto).toMatch(/^Fallo\. En 0x200FFFFC no hay nada/u);
    expect(elFinal(ejecuta(0x22000000))?.texto).toMatch(/^Fallo\. En 0x22000000 no hay nada/u);
  });
});

describe('lo que hace el lector', () => {
  it.each<[Suceso, string]>([
    [{ tipo: 'pedido', pedido: lee(0x20000000) }, 'Queda pendiente leer en 0x20000000.'],
    [{ tipo: 'pedido', pedido: escribe(0x20000000, 5) }, 'Queda pendiente escribir 5 en 0x20000000.'],
    [{ tipo: 'pedido', pedido: ejecuta(0x20000000) }, 'Queda pendiente ejecutar lo que haya en 0x20000000.'],
    [{ tipo: 'no-queda-nada' }, 'No queda ningún acceso pendiente. Escribe otra dirección para seguir.'],
    [
      { tipo: 'no-es-una-direccion' },
      'Eso no es una dirección. Tiene que ser un número entero entre 0 y 0xFFFFFFFF.',
    ],
    [{ tipo: 'no-cabe' }, 'Ese valor no cabe en una palabra de 32 bits.'],
  ])('%j', (suceso, texto) => {
    expect(motor.narrar(suceso).texto).toBe(texto);
  });

  it('lo pendiente señala al acceso', () => {
    expect(motor.narrar({ tipo: 'pedido', pedido: lee(0) }).piezas).toEqual(['acceso']);
  });
});

describe('lo que va a pasar', () => {
  it('se dice antes de cada paso', () => {
    let estado = motor.iniciar({ accesos: [escribe(0x22002014, 1)], palabras: [] });
    const dichos: string[] = [];
    for (let paso = 0; paso < 4; paso++) {
      dichos.push(motor.describir(AVANZAR, estado));
      ({ estado } = motor.reducir(estado, AVANZAR));
    }
    expect(dichos).toEqual([
      'El procesador va a escribir 1 en 0x22002014',
      'El hardware averigua de qué bit es ese alias',
      'Contesta el circuito que haya en esa dirección',
      'No queda ningún acceso',
    ]);
    expect(motor.describir({ tipo: 'pedir', pedido: lee(0x20000000) }, estado)).toBe(
      'El programa pide leer en 0x20000000',
    );
  });

  it('una dirección sin alias no se traduce', () => {
    const { estado } = motor.reducir(motor.iniciar({ accesos: [lee(0x20000000)], palabras: [] }), AVANZAR);
    expect(motor.describir(AVANZAR, estado)).toBe('Contesta el circuito que haya en esa dirección');
  });
});

describe('las reglas que se vigilan', () => {
  const acceso: Resultado = {
    pedido: lee(0),
    region: 'codigo',
    contesta: null,
    fallo: null,
    palabra: 0,
    bit: null,
    leido: null,
    antes: null,
    despues: null,
    cambian: [],
  };
  const vacio = motor.iniciar({ accesos: [], palabras: [] });
  const seCumplen = (cambios: Partial<Resultado>): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple({ ...vacio, hechos: [{ ...acceso, ...cambios }] }));

  it('un alias no cambia dos bits, y un fallo ni lee ni escribe', () => {
    expect(seCumplen({})).toEqual([true, true]);
    expect(seCumplen({ cambian: [1, 2] })).toEqual([true, true]);
    expect(seCumplen({ bit: 1, cambian: [1] })).toEqual([true, true]);
    expect(seCumplen({ bit: 1, cambian: [1, 2] })).toEqual([false, true]);
    expect(seCumplen({ fallo: 'nadie-contesta' })).toEqual([true, true]);
    expect(seCumplen({ fallo: 'nadie-contesta', leido: 1 })).toEqual([true, false]);
    expect(seCumplen({ fallo: 'nadie-contesta', cambian: [1] })).toEqual([true, false]);
  });

  it('la última dirección también vale, las palabras quedan en orden y ejecutar no escribe', () => {
    const { sucesos } = motor.reducir(vacio, { tipo: 'pedir', pedido: lee(0xffffffff) });
    expect(sucesos).toEqual([{ tipo: 'pedido', pedido: lee(0xffffffff) }]);

    let estado = motor.iniciar({
      accesos: [escribe(0x20000008, 1), escribe(0x20000000, 2), escribe(0x20000004, 3), ejecuta(0x20000000)],
      palabras: [],
    });
    while (motor.siguiente(estado) !== null) ({ estado } = motor.reducir(estado, AVANZAR));
    expect(estado.palabras.map(({ direccion, valor }) => [direccion, valor])).toEqual([
      [0x20000000, 2],
      [0x20000004, 3],
      [0x20000008, 1],
    ]);
  });
});
