import { describe, expect, it } from 'vitest';
import { mesaDelDecodificador } from '#dominio/instrumentos/ins-decodificador/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-decodificador/instrumento.ts';
import { bytesDe, lecturasDe, renglonesQueHaranFalta } from './geometria.ts';
import type { Celda, Renglon } from './geometria.ts';

const { motor } = mesaDelDecodificador;
function tras(configuracion: Configuracion, lecturas: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let hechas = 0; hechas < lecturas; hechas += 1)
    estado = motor.reducir(estado, { tipo: 'leer' }).estado;
  return estado;
}
const UN_BYTE_TARDE = { isa: 'x86-64', bytes: '48 03 04 cf c3', desde: 1 } as const;

describe('los bytes', () => {
  it('dicen si se han leído y dónde empieza y acaba cada instrucción', () => {
    const marcas = bytesDe(tras(UN_BYTE_TARDE, 1)).map(
      ({ escrito, como, empieza, acaba }) => `${empieza ? '[' : ''}${escrito}${acaba ? ']' : ''} ${como}`,
    );
    expect(marcas).toEqual(['48 fuera', '[03 leido', '04 leido', 'cf] leido', 'c3 pendiente']);
  });
});

describe('lo leído', () => {
  const escritos = (renglones: readonly Renglon[] = []): readonly string[] =>
    renglones.map((mitades) =>
      mitades.map((celdas) => celdas.map(({ escrito }) => escrito).join('|')).join(' / '),
    );

  it('en x86-64 cada byte tiene su renglón', () => {
    const [primera] = lecturasDe(tras(UN_BYTE_TARDE, 1));
    expect(primera).toMatchObject({ id: 'trozo-1', byte: 2, texto: 'addl (%rdi,%rcx,8), %eax' });
    expect(escritos(primera?.renglones)).toEqual(['00000011', '00|000|100', '11|001|111']);
    expect(primera?.renglones[0]?.[0]?.[0]).toMatchObject({
      campo: 'trozo-1/codigo',
      primera: true,
      bits: 8,
    });
  });
  it('un número de varios bytes va en hexadecimal, en el orden de la memoria', () => {
    const [unica] = lecturasDe(tras({ isa: 'x86-64', bytes: 'b8 2a 01 00 00', desde: 0 }, 1));
    expect(escritos(unica?.renglones)).toEqual(['10111|000', '2a 01 00 00']);
    expect(unica?.renglones[1]?.[0]?.[0]?.bits).toBe(32);
  });
  it('en AArch64 un campo que pasa de byte sigue en el renglón de abajo', () => {
    // `mov x0, #0`, con el número en los bits 20 a 5.
    const [unica] = lecturasDe(tras({ isa: 'aarch64', bytes: '00 00 80 d2', desde: 0 }, 1));
    const deBits = unica?.renglones.map((mitades) =>
      mitades.flat().reduce((suma, { bits }) => suma + bits, 0),
    );
    expect(deBits).toEqual([8, 8, 8, 8]);
    const celdas = unica?.renglones.flat(2) ?? [];
    const partido = Map.groupBy(celdas, ({ campo }) => campo);
    expect([...partido.values()].some((suyas) => suyas.length === 3)).toBe(true);
    for (const suyas of partido.values()) {
      expect(suyas.map(({ primera }) => primera)).toEqual(suyas.map((_, cual) => cual === 0));
    }
  });
  it('en RISC-V, rs1 está en la misma columna en los tres formatos que lo tienen', () => {
    const { configuracion } = mesaDelDecodificador.escenarios.find(({ id }) => id === 'campos-fijos') ?? {};
    if (configuracion === undefined) throw new Error('Falta la escena');
    const lecturas = lecturasDe(tras(configuracion, 4));
    const columna = (celdas: readonly Celda[], campo: string): number => {
      const cual = celdas.findIndex((celda) => celda.campo.endsWith(`/${campo}`));
      return cual === -1 ? -1 : celdas.slice(0, cual).reduce((suma, { bits }) => suma + bits, 0);
    };
    expect(lecturas.map(({ renglones }) => renglones.length)).toEqual([1, 1, 1, 1]);
    expect(lecturas.map(({ renglones: [mitades = []] }) => columna(mitades.flat(), 'rs1'))).toEqual([
      12, 12, 12, -1,
    ]);
    // El inmediato de `sd` está partido en dos, y las dos celdas son la misma pieza.
    const partido = lecturas[2]?.renglones.flat(2).filter(({ campo }) => campo.endsWith('/inmediato')) ?? [];
    expect(partido.map(({ primera }) => primera)).toEqual([true, false]);
  });
  it('los 32 bits de RISC-V se parten por el mismo sitio en los formatos con rs1', () => {
    const { configuracion } = mesaDelDecodificador.escenarios.find(({ id }) => id === 'campos-fijos') ?? {};
    if (configuracion === undefined) throw new Error('Falta la escena');
    expect(lecturasDe(tras(configuracion, 4)).flatMap(({ renglones }) => escritos(renglones))).toEqual([
      '0000000|01100|01101 / 000|01100|0110011',
      '000000000000|01010 / 011|01101|0000011',
      '0000000|01101|01010 / 011|00000|0100011',
      '00000000000000010000 / 01010|0110111',
    ]);
  });
  it('las instrucciones comprimidas, de 16 bits, no se parten', () => {
    const [primera] = lecturasDe(tras({ isa: 'riscv64', bytes: '48 03 04 cf', desde: 0 }, 1));
    expect(primera?.renglones.map((mitades) => mitades.length)).toEqual([1]);
  });
  it('se sabe cuántos renglones harán falta antes de leer', () => {
    // El texto y los tres renglones de la primera, o los textos de las dos y el renglón de `ret`.
    expect(renglonesQueHaranFalta(tras(UN_BYTE_TARDE, 0))).toMatchObject({ ancho: 4 });
    expect(renglonesQueHaranFalta(tras(UN_BYTE_TARDE, 2))).toMatchObject({ ancho: 3 });
  });
  it('en lo estrecho cuentan también las líneas del texto y las dos mitades', () => {
    // `addl (%rdi,%rcx,8), %eax` va en dos líneas, y un `add` de RISC-V, en una y dos mitades.
    expect(renglonesQueHaranFalta(tras(UN_BYTE_TARDE, 1)).estrecho).toBe(5);
    const suma = { isa: 'riscv64', bytes: '33 86 c6 00', desde: 0 } as const;
    expect(renglonesQueHaranFalta(tras(suma, 0))).toEqual({ ancho: 2, estrecho: 3 });
  });
});
