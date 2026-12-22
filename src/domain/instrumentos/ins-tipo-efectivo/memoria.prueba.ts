import { describe, expect, it } from 'vitest';
import { acceder, enTexto, vacia } from './memoria.ts';
import type { Memoria, Operacion, Sitio } from './memoria.ts';

const PEDIDO: Sitio = { clase: 'pedido' };
const declarado = (tipo: 'int' | 'unsigned' | 'float' | 'unsigned-char'): Sitio => ({
  clase: 'declarado',
  tipo,
});

const tras = (sitio: Sitio, ...operaciones: readonly Operacion[]): Memoria =>
  operaciones.reduce<Memoria>((memoria, operacion) => acceder(memoria, operacion), vacia(sitio));
const ultimo = (memoria: Memoria) => memoria.accesos.at(-1);

const escribir = (como: 'int' | 'unsigned' | 'float' | 'unsigned-char', valor: number): Operacion => ({
  clase: 'escribir',
  como,
  valor,
});
const leer = (como: 'int' | 'unsigned' | 'float' | 'unsigned-char'): Operacion => ({ clase: 'leer', como });

describe('un objeto declarado', () => {
  it('nace con el tipo de su declaración y no lo cambia ninguna escritura', () => {
    const memoria = tras(declarado('int'), escribir('unsigned', 9));
    expect(memoria.efectivo).toBe('int');
  });

  it('se rompe al escribirlo como float, y el array de bytes al leerlo como int', () => {
    expect(ultimo(tras(declarado('int'), escribir('float', 0)))?.permiso.permitido).toBe(false);
    expect(
      ultimo(tras(declarado('unsigned-char'), escribir('unsigned-char', 7), leer('int')))?.permiso.permitido,
    ).toBe(false);
  });

  it('memcpy puede escribir en él sin cambiarle el tipo', () => {
    const memoria = tras(declarado('unsigned'), { clase: 'copiar', desde: 'float', valor: 1 });
    expect(ultimo(memoria)?.permiso.permitido).toBe(true);
    expect(memoria.efectivo).toBe('unsigned');
    expect(ultimo(acceder(memoria, leer('unsigned')))?.leido).toBe('0x3f800000');
  });
});

describe('la memoria pedida con malloc', () => {
  it('no tiene tipo hasta que alguien escribe', () => {
    expect(vacia(PEDIDO).efectivo).toBeNull();
  });

  it('toma el tipo de cada escritura, tantas veces como se escriba', () => {
    expect(tras(PEDIDO, escribir('int', 7)).efectivo).toBe('int');
    expect(tras(PEDIDO, escribir('int', 7), escribir('float', 2.5)).efectivo).toBe('float');
    expect(tras(PEDIDO, escribir('int', 7), escribir('float', 2.5)).primeraRota).toBeNull();
  });

  it('hereda el tipo de lo que se copia con memcpy', () => {
    const memoria = tras(PEDIDO, { clase: 'copiar', desde: 'float', valor: 1 });
    expect(memoria.efectivo).toBe('float');
    expect(ultimo(acceder(memoria, leer('unsigned')))?.permiso.permitido).toBe(false);
  });

  it('conserva su tipo si se escribe un byte suelto', () => {
    const memoria = tras(PEDIDO, escribir('int', 0x01020304), escribir('unsigned-char', 0xff));
    expect(memoria.efectivo).toBe('int');
    expect(ultimo(acceder(memoria, leer('unsigned')))?.leido).toBe('0x010203ff');
  });

  it('leer lo que nadie ha escrito no rompe la regla de los tipos, pero no hay valor', () => {
    const acceso = ultimo(tras(PEDIDO, leer('float')));
    expect(acceso?.permiso.permitido).toBe(true);
    expect(acceso?.leido).toBeNull();
  });
});

it('recuerda cuál fue el primer acceso prohibido', () => {
  const memoria = tras(PEDIDO, escribir('int', 1), leer('float'), leer('int'), leer('float'));
  expect(memoria.primeraRota).toBe(1);
  expect(memoria.accesos).toHaveLength(4);
});

it.each([
  ['int', [0xff, 0xff, 0xff, 0xff], '-1'],
  ['int', [0x00, 0x00, 0x80, 0x3f], '1065353216'],
  ['unsigned', [0x00, 0x00, 0x80, 0x3f], '0x3f800000'],
  ['float', [0x00, 0x00, 0x20, 0x40], '2,5'],
  ['float', [0x00, 0x00, 0x00, 0x80], '-0'],
  ['float', [0x04, 0x00, 0x00, 0x00], '5,60519e-45'],
  ['unsigned-char', [0x00, 0x00, 0x80, 0x3f], '00 00 80 3f'],
] as const)('los mismos bytes, leídos como %s, son otra cosa', (tipo, bytes, texto) => {
  expect(enTexto(tipo, bytes)).toBe(texto);
});
