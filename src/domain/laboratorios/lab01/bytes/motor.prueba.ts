import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { guionDeLaMesa } from '../comun/_pruebas/guion.ts';
import type { Acceso, AccionDeBytes, AMano, EstadoDeBytes, Linea, Orden } from './estado.ts';
import { mesaDeBytes } from './mesa.ts';
import { motorDeBytes as motor } from './motor.ts';
import {
  estaDefinido,
  huellaAlEscribir,
  reglaAlEscribir,
  reglaAlLeer,
  tipoQueHabia,
  type Huella,
  type Suelto,
} from './norma.ts';
import { darLaVuelta, juntar, pesoDelLugar } from './programa.ts';
import {
  bytesDe,
  esEnteroSinSigno,
  patronEscrito,
  soloCambiaElSigno,
  TIPOS,
  valorEscrito,
  type Tipo,
} from './tipos.ts';

const PASO: AccionDeBytes = { tipo: 'paso' };

const con = (orden: Orden, ...lineas: readonly Linea[]): EstadoDeBytes =>
  motor.iniciar({ direccion: 0x1000, orden, lineas, mirando: 0 });

const x = (tipo: Tipo, texto: string): Linea => ({ clase: 'declara', nombre: 'x', tipo, texto });
const guarda = (en: number, como: Acceso = 'memcpy'): Linea => ({ clase: 'guarda', nombre: 'x', en, como });
const lee = (tipo: Tipo, en: number, como: Acceso | AMano = 'memcpy'): Linea => ({
  clase: 'lee',
  nombre: 'y',
  tipo,
  en,
  como,
});
const copia = (en: number, ...bytes: readonly number[]): Linea => ({ clase: 'copia', en, bytes });

const hacer = (estado: EstadoDeBytes, ...acciones: readonly AccionDeBytes[]): EstadoDeBytes =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

function acabar(estado: EstadoDeBytes): EstadoDeBytes {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual))
    actual = motor.reducir(actual, accion).estado;
  return actual;
}

const narracion = (estado: EstadoDeBytes, accion: AccionDeBytes): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const valor = (estado: EstadoDeBytes, id: string): string => motor.examinar(estado, id)?.valor ?? 'no existe';
const tira = ({ memoria }: EstadoDeBytes, cuantos: number): readonly number[] =>
  memoria.slice(0, cuantos).map((celda) => celda.valor);

describe('los tipos', () => {
  it('leen el mismo patrón cada uno a su manera', () => {
    const leidos = TIPOS.map((tipo) => valorEscrito(tipo, (1n << BigInt(8 * bytesDe(tipo))) - 1n));
    expect(leidos).toEqual([
      '255',
      '−1',
      '65\u202F535',
      '−1',
      '4\u202F294\u202F967\u202F295',
      '−1',
      '18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F615',
      '−1',
      '`NaN`',
      '`NaN`',
    ]);
  });

  it('en decimal se escribe un valor, y en hexadecimal o en binario, unos bits', () => {
    expect(patronEscrito('int8_t', '-1')).toBe(0xffn);
    expect(patronEscrito('int8_t', '200')).toBeNull();
    expect(patronEscrito('int8_t', '0xc8')).toBe(0xc8n);
    expect(patronEscrito('int8_t', ' 0b1111 0000 ')).toBe(0xf0n);
    expect(patronEscrito('int8_t', '0x100')).toBeNull();
    expect(patronEscrito('uint8_t', '-1')).toBeNull();
    expect(patronEscrito('uint8_t', '255')).toBe(255n);
    expect(patronEscrito('uint8_t', '256')).toBeNull();
    expect(patronEscrito('int8_t', '-128')).toBe(0x80n);
    expect(patronEscrito('int8_t', '-129')).toBeNull();
    expect(patronEscrito('uint8_t', 'hola')).toBeNull();
    expect(patronEscrito('float', '1')).toBe(0x3f80_0000n);
    expect(patronEscrito('double', '1')).toBe(0x3ff0_0000_0000_0000n);
  });

  it('solo los enteros sin signo de más de un byte tienen orden de red', () => {
    expect(TIPOS.filter(esEnteroSinSigno)).toEqual(['uint16_t', 'uint32_t', 'uint64_t']);
    expect(soloCambiaElSigno('int32_t', 'uint32_t')).toBe(true);
    expect(soloCambiaElSigno('uint16_t', 'uint32_t')).toBe(false);
    expect(soloCambiaElSigno('float', 'uint32_t')).toBe(false);
  });
});

describe('a dónde va cada byte', () => {
  it('juntar y dar la vuelta', () => {
    expect(juntar([0x67, 0x45, 0x23, 0x01], 'little')).toBe(0x0123_4567n);
    expect(juntar([0x67, 0x45, 0x23, 0x01], 'big')).toBe(0x6745_2301n);
    expect(darLaVuelta(0x0050n, 2)).toBe(0x5000n);
    expect(darLaVuelta(0x01n, 1)).toBe(0x01n);
    expect([0, 1, 2, 3].map((lugar) => pesoDelLugar('big', 4, lugar))).toEqual([3, 2, 1, 0]);
  });

  it('cada máquina empieza por un extremo, y va byte a byte', () => {
    const programa = [x('uint32_t', '0x01234567'), guarda(0)];
    const pasos = (orden: Orden): readonly (readonly number[])[] => {
      let estado = hacer(con(orden, ...programa), PASO);
      return Array.from({ length: 4 }, () => tira((estado = hacer(estado, PASO)), 4));
    };
    expect(pasos('little')).toEqual([
      [0x67, 0, 0, 0],
      [0x67, 0x45, 0, 0],
      [0x67, 0x45, 0x23, 0],
      [0x67, 0x45, 0x23, 0x01],
    ]);
    expect(pasos('big')[0]).toEqual([0x01, 0, 0, 0]);
    expect(pasos('big')[3]).toEqual([0x01, 0x23, 0x45, 0x67]);
  });

  it('un `float` también se guarda del revés: 1,0 es 00 00 80 3f', () => {
    expect(tira(acabar(con('little', x('float', '1'), guarda(0))), 4)).toEqual([0, 0, 0x80, 0x3f]);
  });

  it('un texto se copia igual en las dos máquinas', () => {
    for (const orden of ['little', 'big'] as const)
      expect(tira(acabar(con(orden, copia(0, 0x48, 0x4f, 0x4c, 0x41))), 4)).toEqual([0x48, 0x4f, 0x4c, 0x41]);
  });

  it('juntar los bytes a mano no depende de la máquina, ni en un sentido ni en el otro', () => {
    for (const orden of ['little', 'big'] as const) {
      const leido = (como: AMano): string =>
        valor(acabar(con(orden, copia(0, 0, 0, 1, 0xbb), lee('uint32_t', 0, como))), 'var-y');
      expect(leido('primero-el-mas')).toBe('`0x0000 01bb`, que como `uint32_t` vale 443');
      expect(leido('primero-el-menos')).toBe(
        '`0xbb01 0000`, que como `uint32_t` vale 3\u202F137\u202F404\u202F928',
      );
    }
  });

  it('`htons` da la vuelta en una little-endian y no hace nada en una big-endian', () => {
    const red: Linea = { clase: 'a-red', nombre: 'x' };
    const trasRed = (orden: Orden, tipo: Tipo, texto: string): string =>
      valor(acabar(con(orden, x(tipo, texto), red)), 'var-x');
    expect(trasRed('little', 'uint16_t', '80')).toBe('`0x5000`, que como `uint16_t` vale 20\u202F480');
    expect(trasRed('big', 'uint16_t', '80')).toBe('`0x0050`, que como `uint16_t` vale 80');
    expect(trasRed('little', 'uint64_t', '1')).toContain('`0x0100 0000 0000 0000`');
    expect(narracion(hacer(con('little', x('uint16_t', '80'), red), PASO), PASO)).toMatch(
      /^Los bytes de `x` se dan la vuelta: `0x0050` pasa a ser `0x5000`/u,
    );
    expect(narracion(hacer(con('big', x('uint16_t', '80'), red), PASO), PASO)).toMatch(
      /^En una máquina big-endian no hay nada que hacer/u,
    );
  });

  it('volver a leer sobre la misma variable empieza de cero', () => {
    const estado = con('little', copia(0, 0xff, 0xff), lee('uint16_t', 0), lee('uint16_t', 4));
    expect(valor(acabar(estado), 'var-y')).toBe('`0x0000`, que como `uint16_t` vale 0');
  });
});

describe('lo que dice C de leer con un puntero', () => {
  const huellas = (tipo: Tipo | Suelto, desde: number, cuantos: number): readonly Huella[] =>
    Array.from({ length: cuantos }, () => ({ tipo, desde }));

  it('cada caso', () => {
    expect(reglaAlLeer('uint32_t', 0x1000, 0, huellas('uint32_t', 0, 4))).toBe('su-tipo');
    expect(reglaAlLeer('int32_t', 0x1000, 0, huellas('uint32_t', 0, 4))).toBe('su-tipo');
    expect(reglaAlLeer('float', 0x1000, 0, huellas('uint32_t', 0, 4))).toBe('otro-tipo');
    expect(reglaAlLeer('uint32_t', 0x1000, 0, huellas('texto', 0, 4))).toBe('otro-tipo');
    expect(reglaAlLeer('uint32_t', 0x1000, 0, huellas('bytes', 0, 4))).toBe('otro-tipo');
    expect(reglaAlLeer('uint32_t', 0x1000, 0, [null, null, null, null])).toBe('sin-tipo');
    expect(reglaAlLeer('uint32_t', 0x1002, 2, huellas('uint32_t', 2, 4))).toBe('desalineado');
    expect(reglaAlLeer('uint8_t', 0x1003, 3, huellas('float', 0, 1))).toBe('byte-a-byte');
  });

  it('una parte de un objeto, o dos objetos juntos, no son ese tipo', () => {
    expect(reglaAlLeer('uint16_t', 0x1002, 2, huellas('uint32_t', 0, 2))).toBe('otro-tipo');
    expect(
      reglaAlLeer('uint32_t', 0x1000, 0, [...huellas('uint16_t', 0, 2), ...huellas('uint16_t', 2, 2)]),
    ).toBe('otro-tipo');
    expect(reglaAlLeer('uint32_t', 0x1000, 0, [null, null, ...huellas('uint16_t', 2, 2)])).toBe('otro-tipo');
  });

  it('un trozo de un número del mismo tipo que empieza en otro sitio no está claro', () => {
    expect(reglaAlLeer('uint16_t', 0x1000, 0, [null, { tipo: 'uint16_t', desde: 1 }])).toBe('a-caballo');
    expect(reglaAlLeer('int16_t', 0x1002, 2, [{ tipo: 'uint16_t', desde: 1 }, null])).toBe('a-caballo');
    expect(reglaAlLeer('uint32_t', 0x1004, 4, huellas('uint32_t', 2, 4))).toBe('a-caballo');
  });

  it('se nombra el tipo que da el problema', () => {
    const mezcla: readonly Huella[] = [
      null,
      { tipo: 'int32_t', desde: 0 },
      { tipo: 'uint32_t', desde: 2 },
      { tipo: 'float', desde: 3 },
    ];
    expect(tipoQueHabia('uint32_t', 0, mezcla)).toBe('float');
    expect(tipoQueHabia('uint32_t', 0, mezcla.slice(0, 3))).toBe('uint32_t');
    expect(tipoQueHabia('uint32_t', 0, mezcla.slice(0, 2))).toBe('int32_t');
    expect(tipoQueHabia('uint32_t', 0, [null])).toBeNull();
  });

  it('un puntero de caracteres escribe en cualquier sitio, y no da un tipo', () => {
    expect(reglaAlEscribir('int8_t', 0x1003)).toBe('byte-a-byte');
    expect(reglaAlEscribir('uint16_t', 0x1002)).toBe('su-tipo');
    expect(reglaAlEscribir('uint16_t', 0x1003)).toBe('desalineado');
    const antes: Huella = { tipo: 'float', desde: 4 };
    expect(huellaAlEscribir('uint8_t', 5, true, antes)).toBe(antes);
    expect(huellaAlEscribir('uint8_t', 5, true, null)).toBeNull();
    expect(huellaAlEscribir('uint8_t', 5, false, antes)).toEqual({ tipo: 'uint8_t', desde: 5 });
    expect(huellaAlEscribir('uint16_t', 4, true, antes)).toEqual({ tipo: 'uint16_t', desde: 4 });
  });

  it('las tres últimas no prometen nada', () => {
    const firmes = ['copia', 'byte-a-byte', 'su-tipo', 'sin-tipo'] as const;
    const sueltas = ['desalineado', 'otro-tipo', 'a-caballo'] as const;
    expect([...firmes, ...sueltas].map(estaDefinido)).toEqual([true, true, true, true, false, false, false]);
  });

  it('cada regla se cuenta, con lo que había y con la dirección', () => {
    const final = (...lineas: readonly Linea[]): string => {
      let estado = con('little', ...lineas);
      while (estado.linea < lineas.length - 1) estado = hacer(estado, { tipo: 'terminar-linea' });
      return narracion(estado, { tipo: 'terminar-linea' });
    };
    const u32 = x('uint32_t', '7');
    expect(final(u32, guarda(0), lee('int32_t', 0, 'puntero'))).toBe(
      '`y` es `0x0000 0007`, y como `int32_t` vale 7. C lo define: ahí se había escrito un `uint32_t`, y con `int32_t` se puede leer.',
    );
    expect(final(u32, guarda(4, 'puntero'))).toBe(
      'C lo define, porque `0x1004` es múltiplo de 4. Desde ahora esos bytes son un `uint32_t`.',
    );
    expect(final(u32, guarda(2, 'puntero'))).toMatch(
      /^Para C es comportamiento indefinido\. Un puntero a `uint32_t` tiene que apuntar a un múltiplo de 4, y `0x1002` no lo es\./u,
    );
    expect(final(copia(0, 72, 79, 76, 65), lee('float', 0, 'puntero'))).toContain(
      'Ahí se había escrito un texto, un array de `char`, y no se puede leer con `float` a través de un puntero.',
    );
    const u8 = x('uint8_t', '7');
    expect(final(u8, guarda(1, 'puntero'))).toBe(
      'C lo define siempre, porque un byte se puede escribir suelto en cualquier sitio. Escribirlo así no le da un tipo a la memoria.',
    );
    expect(final(u8, guarda(1, 'puntero'), lee('uint16_t', 0, 'puntero'))).toContain(
      'nadie le ha dado un tipo todavía, y se puede leer como `uint16_t`',
    );
    expect(final(u8, guarda(1), lee('uint16_t', 0, 'puntero'))).toContain(
      'Ahí se había escrito un `uint8_t`, y no se puede leer con `uint16_t`',
    );
    // Con dos tipos en los mismos bytes se nombra el que estorba, aunque no sea el primero.
    const u16: Linea = { clase: 'declara', nombre: 'z', tipo: 'uint16_t', texto: '1' };
    const encima: Linea = { clase: 'guarda', nombre: 'z', en: 2, como: 'memcpy' };
    expect(final(u32, u16, guarda(0), encima, lee('uint32_t', 0, 'puntero'))).toContain(
      'Ahí se había escrito un `uint16_t`, y no se puede leer con `uint32_t` a través de un puntero.',
    );
    expect(final(x('int32_t', '7'), guarda(0), guarda(2), lee('uint32_t', 0, 'puntero'))).toContain(
      'C no lo deja claro. Ahí hay trozos de un `int32_t` que empieza en otra dirección',
    );
    expect(final(lee('uint32_t', 0, 'puntero'))).toContain(
      'C lo define: es memoria pedida con `calloc`, nadie le ha dado un tipo todavía, y se puede leer como `uint32_t`.',
    );
    expect(final(u32, guarda(0), lee('uint32_t', 0))).toContain('`memcpy` copia los bytes de uno en uno');
    expect(final(u32, guarda(0), lee('uint32_t', 0, 'primero-el-mas'))).toContain(
      'los bytes se leen de uno en uno',
    );
  });
});

describe('el motor de la mesa `bytes`', () => {
  const programa: readonly Linea[] = [x('uint32_t', '0x01234567'), guarda(0), lee('uint16_t', 0)];

  it('ir byte a byte o línea a línea deja lo mismo', () => {
    for (const { configuracion } of mesaDeBytes.escenarios) {
      let porLineas = motor.iniciar(configuracion);
      for (const _ of configuracion.lineas) porLineas = hacer(porLineas, { tipo: 'terminar-linea' });
      expect(porLineas).toEqual(acabar(motor.iniciar(configuracion)));
      expect(motor.siguiente(porLineas)).toBeNull();
    }
  });

  it('terminar una línea cuenta el final y no repite los bytes', () => {
    const estado = hacer(con('little', ...programa), PASO, { tipo: 'terminar-linea' });
    expect(motor.reducir(estado, { tipo: 'terminar-linea' }).sucesos.map(({ tipo }) => tipo)).toEqual([
      'leida',
      'norma',
    ]);
    expect(
      motor
        .reducir(con('little', copia(0, 1, 2)), { tipo: 'terminar-linea' })
        .sucesos.map(({ tipo }) => tipo),
    ).toEqual(['byte-copiado']);
  });

  it('al acabar no hay más pasos', () => {
    const estado = acabar(con('little', ...programa));
    for (const accion of [PASO, { tipo: 'terminar-linea' }] as const) {
      expect(motor.reducir(estado, accion).estado).toBe(estado);
      expect(narracion(estado, accion)).toMatch(/^El programa ha terminado\. Cambia/u);
      expect(motor.describir(accion, estado)).toBe('El programa ha terminado');
    }
  });

  it('cambiar el programa o la máquina lo devuelve al principio', () => {
    const inicio = con('little', ...programa);
    const estado = acabar(inicio);
    const [primera, segunda, tercera] = programa;
    if (primera === undefined || segunda === undefined || tercera === undefined)
      throw new Error('faltan líneas');
    expect(hacer(estado, { tipo: 'reiniciar' })).toEqual(inicio);
    expect(hacer(estado, { tipo: 'cambiar-orden', orden: 'big' })).toEqual(con('big', ...programa));
    expect(hacer(estado, { tipo: 'escribir', linea: 0, texto: '9' })).toEqual(
      con('little', x('uint32_t', '9'), segunda, tercera),
    );
    expect(hacer(estado, { tipo: 'mover', linea: 1, en: 12 })).toEqual(
      con('little', primera, guarda(12), tercera),
    );
    expect(hacer(estado, { tipo: 'mover', linea: 2, en: 14 })).toEqual(
      con('little', primera, segunda, lee('uint16_t', 14)),
    );
    expect(hacer(estado, { tipo: 'cambiar-tipo', linea: 0, nuevo: 'uint64_t' })).toEqual(
      con('little', x('uint64_t', '0x01234567'), segunda, tercera),
    );
    expect(hacer(estado, { tipo: 'cambiar-tipo', linea: 2, nuevo: 'double' })).toEqual(
      con('little', primera, segunda, lee('double', 0)),
    );
    expect(hacer(estado, { tipo: 'cambiar-acceso', linea: 1, como: 'puntero' })).toEqual(
      con('little', primera, guarda(0, 'puntero'), tercera),
    );
    expect(hacer(estado, { tipo: 'cambiar-acceso', linea: 2, como: 'primero-el-mas' })).toEqual(
      con('little', primera, segunda, lee('uint16_t', 0, 'primero-el-mas')),
    );
    expect(narracion(estado, { tipo: 'mover', linea: 1, en: 12 })).toBe(
      'La línea queda cambiada. El programa vuelve al principio.',
    );
  });

  it('pulsar un bit de la tira lo cambia en el sitio, sin volver al principio', () => {
    const estado = hacer(con('little', ...programa), PASO, { tipo: 'terminar-linea' });
    const cambiado = hacer(estado, { tipo: 'alternar-bit', byte: 0, bit: 3 });
    expect(tira(cambiado, 4)).toEqual([0x6f, 0x45, 0x23, 0x01]);
    expect([cambiado.linea, cambiado.memoria[0]?.huella]).toEqual([2, { tipo: 'uint32_t', desde: 0 }]);
    expect(valor(cambiado, 'lecturas/uint8-t')).toBe('111');
    expect(valor(cambiado, 'lecturas/uint32-t')).toBe('19\u202F088\u202F751');
    expect(hacer(cambiado, { tipo: 'alternar-bit', byte: 0, bit: 3 })).toEqual(estado);
    expect(narracion(estado, { tipo: 'alternar-bit', byte: 0, bit: 3 })).toBe(
      'Cambia el bit 3 del byte `0x1000`, que ahora vale `0x6f`.',
    );
    expect(tira(hacer(estado, { tipo: 'alternar-bit', byte: 15, bit: 7 }), 16)[15]).toBe(0x80);
  });

  it('las lecturas empiezan donde se diga, y solo salen los tipos que caben', () => {
    const estado = acabar(con('little', copia(8, 0x48, 0x4f, 0x4c, 0x41)));
    const mirando = (en: number): EstadoDeBytes => hacer(estado, { tipo: 'mirar', en });
    expect(valor(mirando(8), 'lecturas/uint32-t')).toBe('1\u202F095\u202F520\u202F072');
    expect(valor(mirando(8), 'lecturas/texto')).toBe('`HOLA....`');
    expect(motor.examinar(mirando(8), 'lecturas/uint16-t')?.cifras?.map((cifra) => cifra.valor)).toEqual([
      '20\u202F296',
      '18\u202F511',
    ]);
    expect(motor.examinar(mirando(13), 'lecturas')?.partes).toEqual([
      'lecturas/uint8-t',
      'lecturas/int8-t',
      'lecturas/uint16-t',
      'lecturas/int16-t',
      'lecturas/texto',
    ]);
    expect(valor(mirando(13), 'lecturas/uint32-t')).toBe('no existe');
    expect(valor(mirando(12), 'lecturas/uint32-t')).toBe('0');
    expect(narracion(estado, { tipo: 'mirar', en: 15 })).toBe('Las lecturas empiezan ahora en `0x100f`.');
  });

  it('lo que no se puede hacer se explica y no cambia nada', () => {
    const estado = con('little', ...programa, { clase: 'a-red', nombre: 'x' }, copia(0, 1));
    const inutiles: readonly [AccionDeBytes, string][] = [
      [{ tipo: 'escribir', linea: 1, texto: '9' }, 'Esa línea no tiene eso que quieres cambiar.'],
      [{ tipo: 'escribir', linea: 9, texto: '9' }, 'Esa línea no tiene eso'],
      [{ tipo: 'escribir', linea: 0, texto: '  ' }, 'No hay ningún valor escrito.'],
      [{ tipo: 'escribir', linea: 0, texto: '`hola`' }, '`hola` no es un número que quepa en un `uint32_t`.'],
      [{ tipo: 'escribir', linea: 0, texto: '-1' }, '`-1` no es un número que quepa'],
      [{ tipo: 'mover', linea: 1, en: 13 }, 'Se saldría de la tira, que tiene 16 bytes.'],
      [{ tipo: 'mover', linea: 1, en: -1 }, 'Se saldría de la tira'],
      [{ tipo: 'mover', linea: 1, en: 0.5 }, 'Se saldría de la tira'],
      [{ tipo: 'mover', linea: 0, en: 1 }, 'Esa línea no tiene eso'],
      [{ tipo: 'mover', linea: 9, en: 1 }, 'Esa línea no tiene eso'],
      [{ tipo: 'cambiar-tipo', linea: 1, nuevo: 'float' }, 'Esa línea no tiene eso'],
      [{ tipo: 'cambiar-tipo', linea: 0, nuevo: 'uint8_t' }, 'no es un número que quepa en un `uint8_t`'],
      [{ tipo: 'cambiar-tipo', linea: 0, nuevo: 'float' }, 'son para enteros sin signo, y `x` es un `float`'],
      [{ tipo: 'cambiar-acceso', linea: 1, como: 'primero-el-mas' }, 'Esa línea no tiene eso'],
      [{ tipo: 'cambiar-acceso', linea: 0, como: 'memcpy' }, 'Esa línea no tiene eso'],
      [{ tipo: 'alternar-bit', byte: 16, bit: 0 }, 'van del 0 al 15: no hay un byte 16.'],
      [{ tipo: 'alternar-bit', byte: -1, bit: 0 }, 'no hay un byte -1.'],
      [{ tipo: 'alternar-bit', byte: 0.5, bit: 0 }, 'no hay un byte 0.5.'],
      [{ tipo: 'alternar-bit', byte: 0, bit: 8 }, 'Un byte tiene ocho bits, del 0 al 7: no hay un bit 8.'],
      [{ tipo: 'alternar-bit', byte: 0, bit: -1 }, 'no hay un bit -1.'],
      [{ tipo: 'alternar-bit', byte: 0, bit: 0.5 }, 'no hay un bit 0.5.'],
      [{ tipo: 'mirar', en: 16 }, 'no hay un byte 16.'],
      [{ tipo: 'mirar', en: -1 }, 'no hay un byte -1.'],
      [{ tipo: 'mirar', en: 0.5 }, 'no hay un byte 0.5.'],
    ];
    for (const [accion, motivo] of inutiles) {
      expect(motor.reducir(estado, accion).estado, motivo).toBe(estado);
      expect(narracion(estado, accion)).toContain(motivo);
    }
    const aMano = con('little', copia(0, 1), lee('float', 0));
    expect(narracion(aMano, { tipo: 'cambiar-acceso', linea: 1, como: 'primero-el-menos' })).toContain(
      'Armar un `float` byte a byte pide un paso más.',
    );
    const justa = con('little', x('uint32_t', '1'), guarda(12));
    expect(narracion(justa, { tipo: 'cambiar-tipo', linea: 0, nuevo: 'uint64_t' })).toContain(
      'Se saldría de la tira',
    );
  });

  it('un programa mal escrito no rompe el motor: la línea que no se puede hacer se salta', () => {
    const suelto = con('little', guarda(0), { clase: 'a-red', nombre: 'x' }, copia(0), x('uint8_t', 'hola'));
    const estado = acabar(suelto);
    expect(tira(estado, 4)).toEqual([0, 0, 0, 0]);
    expect(valor(estado, 'var-x')).toBe('`0x00`, que como `uint8_t` vale 0');
  });
});

describe('las piezas', () => {
  it('cada byte de una variable dice en qué dirección está', () => {
    const estado = acabar(con('little', x('uint32_t', '0x01234567'), guarda(4)));
    const donde = (id: string): readonly string[] =>
      (motor.examinar(estado, id)?.relaciones ?? []).map(({ hacia }) => hacia);
    expect(['var-x/byte-0', 'var-x/byte-3'].map(donde)).toEqual([['memoria/byte-4'], ['memoria/byte-7']]);
    const alReves = acabar(con('big', x('uint32_t', '0x01234567'), guarda(4)));
    expect(motor.examinar(alReves, 'var-x/byte-0')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'memoria/byte-7',
    ]);
    const aMedias = hacer(con('little', x('uint32_t', '0x01234567'), guarda(4)), PASO, PASO);
    expect(motor.examinar(aMedias, 'var-x/byte-0')?.relaciones).toHaveLength(1);
    expect(motor.examinar(aMedias, 'var-x/byte-1')?.relaciones).toHaveLength(0);
  });

  it('una variable a medio leer dice cuántos bytes han llegado', () => {
    const inicio = con('big', copia(0, 1, 2), lee('uint16_t', 0));
    const aMedias = hacer(inicio, PASO, PASO, PASO);
    expect(valor(inicio, 'var-y')).toBe('sin valor todavía');
    expect(valor(aMedias, 'var-y')).toBe('han llegado 1 de sus 2 bytes');
    expect([valor(aMedias, 'var-y/byte-1'), valor(aMedias, 'var-y/byte-0')]).toEqual([
      '`0x01`',
      'sin llegar',
    ]);
    expect(valor(aMedias, 'programa/linea-2')).toContain(': 1 de 2 bytes');
  });

  it('un byte multiplica en un entero, resta en uno con signo y en coma flotante solo lleva bits', () => {
    const explica = (tipo: Tipo, ...pesos: readonly number[]): readonly string[] =>
      pesos.map(
        (peso) => motor.examinar(con('little', x(tipo, '1')), `var-x/byte-${peso}`)?.explicacion ?? '',
      );
    expect(explica('uint32_t', 3, 2, 0)).toEqual([
      'Es el más importante: se multiplica por 2²⁴.',
      'Está en medio: se multiplica por 2¹⁶.',
      'Es el menos importante: se multiplica por 2⁰.',
    ]);
    expect(explica('int32_t', 3, 2)).toEqual([
      'Es el más importante: se multiplica por 2²⁴, y su primer bit resta en vez de sumar.',
      'Está en medio: se multiplica por 2¹⁶.',
    ]);
    expect(explica('float', 3, 1)).toEqual([
      'Es el más importante: lleva los bits 24 a 31 del patrón.',
      'Está en medio: lleva los bits 8 a 15 del patrón.',
    ]);
    expect(explica('int8_t', 0)).toEqual(['Es todo el número.']);
    const float = hacer(con('little', x('float', '1'), guarda(0)), PASO, PASO);
    expect(narracion(float, PASO)).toContain('el que lleva los bits 8 a 15 de `x`');
  });

  it('una línea indefinida manda sobre las que vienen detrás', () => {
    const conPunteros = (...lineas: readonly Linea[]): PiezaViva | null =>
      motor.examinar(acabar(con('little', x('float', '1'), guarda(0), ...lineas)), 'norma');
    const z: Linea = { clase: 'lee', nombre: 'z', tipo: 'uint32_t', en: 0, como: 'memcpy' };
    const mala = conPunteros(lee('uint32_t', 0, 'puntero'), z);
    expect(mala?.valor).toBe('línea 3: comportamiento indefinido');
    expect(mala?.explicacion).toBe(
      'Los bytes se escribieron con un tipo y se leen con otro (§6.5.1 ¶7). Con una línea así, C no promete nada de lo que haga el programa entero.',
    );
    expect(mala?.relaciones.map(({ hacia }) => hacia)).toEqual(['programa/linea-3']);
    expect(conPunteros(lee('float', 0, 'puntero'), z)?.valor).toBe('línea 4: definido');
    expect(conPunteros(guarda(2), lee('float', 0, 'puntero'), z)?.valor).toBe('línea 4: no está claro');
    expect(conPunteros(guarda(2), lee('float', 0, 'puntero'), { ...z, en: 1, como: 'puntero' })?.valor).toBe(
      'línea 5: comportamiento indefinido',
    );
  });

  it('unos bytes que no son un texto no se llaman texto', () => {
    const suelto = (...bytes: readonly number[]): EstadoDeBytes =>
      acabar(con('little', copia(0, ...bytes), lee('uint16_t', 0, 'puntero')));
    expect(motor.examinar(suelto(0x48, 0x4f), 'memoria/byte-1')?.explicacion).toBe(
      'Se copió como parte de un texto que empieza en `0x1000`.',
    );
    expect(motor.examinar(suelto(0, 1), 'memoria/byte-1')?.explicacion).toBe(
      'Se copió como parte de unos bytes sueltos que empiezan en `0x1000`.',
    );
    const antes = hacer(con('little', copia(0, 0, 1), lee('uint16_t', 0, 'puntero')), PASO, PASO, PASO);
    expect(narracion(antes, PASO)).toContain(
      'Ahí se habían escrito unos bytes sueltos, un array de `uint8_t`, y no se puede leer con `uint16_t`',
    );
  });

  it('no inventa piezas', () => {
    const estado = con('little', x('uint16_t', '1'), guarda(0));
    const inventadas = [
      'var-z',
      'var-x/byte-2',
      'var-x/byte-8',
      'memoria/byte-16',
      'memoria/byte-00',
      'memoria/byte-0/bit-8',
      'memoria/x',
      'programa/linea-0',
      'programa/linea-3',
      'lecturas/otra',
      'otra',
    ];
    for (const id of inventadas) expect(motor.examinar(estado, id), id).toBeNull();
  });
});

describe('los invariantes', () => {
  it('cambiar un bit a mitad de guardar no rompe ninguno, y el byte dice que se ha tocado', () => {
    const aMedias = hacer(con('little', x('uint32_t', '0x12ab34cd'), guarda(0)), PASO, PASO, PASO);
    const tocado = hacer(aMedias, { tipo: 'alternar-bit', byte: 0, bit: 0 });
    expect(tira(tocado, 3)).toEqual([0xcc, 0x34, 0]);
    for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(tocado), nombre).toBe(true);
    expect(motor.examinar(tocado, 'memoria/byte-0')?.explicacion).toBe(
      'Es parte de un `uint32_t` que empieza en `0x1000`. Después le has cambiado algún bit.',
    );
    expect(motor.examinar(tocado, 'memoria/byte-1')?.explicacion).not.toContain('cambiado');
  });

  const fallan = (estado: EstadoDeBytes): readonly number[] =>
    motor.invariantes.flatMap(({ seCumple }, cual) => (seCumple(estado) ? [] : [cual]));

  it('avisan si se estropea un estado bueno', () => {
    const estado = hacer(con('big', x('uint16_t', '0x1234'), guarda(0), lee('uint16_t', 0)), PASO, PASO);
    expect(fallan(estado)).toEqual([]);
    const con0 = (cual: number): EstadoDeBytes => ({
      ...estado,
      memoria: estado.memoria.with(9, { valor: cual, escrito: cual, huella: null }),
    });
    expect([256, -1, 1.5].map((cual) => fallan(con0(cual)))).toEqual([[0], [0], [0]]);
    expect(fallan(con0(255))).toEqual([]);
    expect(fallan({ ...estado, memoria: estado.memoria.slice(1) })).toContain(0);
    const variable = (nombre: string, patron: bigint): EstadoDeBytes => ({
      ...estado,
      variables: estado.variables.map((una) => (una.nombre === nombre ? { ...una, patron } : una)),
    });
    expect(fallan(variable('x', 0x1_1234n))).toEqual([1]);
    expect(fallan(variable('x', -1n))).toContain(1);
    expect(fallan(variable('y', 1n))).toEqual([2]);
    expect(fallan(variable('x', 0x5634n))).toEqual([3]);
    expect(fallan({ ...estado, orden: 'little' })).toEqual([3]);
    expect(fallan(acabar(estado))).toEqual([]);
  });
});

describe('lo que se cuenta', () => {
  it('las escenas se leen de corrido', async () => {
    const mostrar = (id: string): boolean => !id.includes('/bit-') || /byte-0\/bit-[07]$/u.test(id);
    await expect(guionDeLaMesa(mesaDeBytes, { mostrar })).toMatchFileSnapshot('./_pruebas/guion.txt');
  });

  it('cada línea se escribe en C', () => {
    const escrita = (tipo: Tipo, linea: Linea): string =>
      valor(con('little', x(tipo, '1'), linea), 'programa/linea-2').split('`')[1] ?? '';
    expect(escrita('uint16_t', guarda(2))).toBe('memcpy(p + 2, &x, sizeof x);');
    expect(escrita('uint16_t', guarda(2, 'puntero'))).toBe('*(uint16_t *)(p + 2) = x;');
    expect(escrita('uint16_t', guarda(0, 'puntero'))).toBe('*(uint16_t *)p = x;');
    expect(escrita('uint16_t', lee('float', 4))).toBe('float y; memcpy(&y, p + 4, sizeof y);');
    expect(escrita('uint16_t', lee('float', 4, 'puntero'))).toBe('float y = *(float *)(p + 4);');
    expect(escrita('uint16_t', lee('uint16_t', 2, 'primero-el-mas'))).toBe('uint16_t y = p[2] << 8 | p[3];');
    expect(escrita('uint16_t', lee('uint32_t', 0, 'primero-el-menos'))).toBe(
      'uint32_t y = p[0] | p[1] << 8 | p[2] << 16 | (uint32_t)p[3] << 24;',
    );
    expect(escrita('uint16_t', copia(1, 72, 73))).toBe('memcpy(p + 1, "HI", 2);');
    expect(escrita('uint16_t', copia(0, 0, 34))).toBe('memcpy(p, (uint8_t[]){0x00, 0x22}, 2);');
    const red: Linea = { clase: 'a-red', nombre: 'x' };
    expect((['uint16_t', 'uint32_t', 'uint64_t'] as const).map((tipo) => escrita(tipo, red))).toEqual([
      'x = htons(x);',
      'x = htonl(x);',
      'x = htobe64(x);',
    ]);
    expect(valor(con('little', x('float', '0,5')), 'programa/linea-1')).toBe(
      '`float x = 0.5f;`: es la que toca',
    );
  });

  it('cada acción dice lo que hace antes de hacerlo', () => {
    const estado = con('little', x('uint16_t', '1'), guarda(0), copia(2, 65), lee('uint16_t', 0), {
      clase: 'a-red',
      nombre: 'x',
    });
    const alSaltar = (cuantas: number): string => {
      let actual = estado;
      for (let i = 0; i < cuantas; i += 1) actual = hacer(actual, { tipo: 'terminar-linea' });
      return motor.describir(PASO, actual);
    };
    expect([0, 1, 2, 3, 4].map(alSaltar)).toEqual([
      'Dar su valor a `x`',
      'Guardar el byte 1 de 2 de `x`',
      'Copiar el byte',
      'Leer el byte 1 de 2 de `y`',
      'Pasar `x` al orden de la red',
    ]);
    const acciones: readonly [AccionDeBytes, string][] = [
      [{ tipo: 'terminar-linea' }, 'Acabar la línea 1 de una vez'],
      [{ tipo: 'reiniciar' }, 'Volver al principio del programa'],
      [{ tipo: 'cambiar-orden', orden: 'big' }, 'Ejecutarlo en una máquina big-endian'],
      [{ tipo: 'escribir', linea: 0, texto: '1' }, 'Escribir otro valor en la línea 1'],
      [{ tipo: 'cambiar-tipo', linea: 0, nuevo: 'float' }, 'Usar `float` en la línea 1'],
      [{ tipo: 'mover', linea: 1, en: 3 }, 'Mover la línea 2 al byte 3 de la tira'],
      [{ tipo: 'cambiar-acceso', linea: 1, como: 'puntero' }, 'Hacer la línea 2 con un puntero de su tipo'],
      [{ tipo: 'alternar-bit', byte: 2, bit: 5 }, 'Cambiar el bit 5 del byte 2 de la tira'],
      [{ tipo: 'mirar', en: 4 }, 'Leer desde el byte 4 de la tira'],
    ];
    for (const [accion, texto] of acciones) expect(motor.describir(accion, estado)).toBe(texto);
    expect(narracion(estado, { tipo: 'reiniciar' })).toBe(
      'El programa vuelve al principio, con la tira a cero.',
    );
    expect(narracion(estado, { tipo: 'cambiar-orden', orden: 'big' })).toBe(
      'Ahora el programa se ejecuta en una máquina big-endian. Vuelve al principio.',
    );
  });
});
