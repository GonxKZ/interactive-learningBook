import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeProtocolos } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import { ACCESOS_COMO_MUCHO, escribirLista, leerLista } from './lista-escrita.ts';

const cinco = mesaDeProtocolos.escenarios.find(({ id }) => id === 'cinco-accesos')?.configuracion;
if (cinco === undefined) throw new Error('No está la escena de los cinco accesos.');

const leida = (escrita: string): Configuracion => {
  const nueva = leerLista(cinco, escrita);
  if ('error' in nueva) throw new Error(nueva.error);
  return nueva;
};
const error = (escrita: string): string => {
  const nueva = leerLista(cinco, escrita);
  return 'error' in nueva ? nueva.error : 'se ha leído bien';
};

describe('la lista escrita', () => {
  it('la de la escena se escribe y se vuelve a leer igual', () => {
    const escrita = escribirLista(cinco);
    expect(escrita).toBe('0 lee a; 1 lee a; 0 escribe a; 1 lee a; 1 escribe a');
    expect(leida(escrita)).toEqual(cinco);
  });

  it('crea las líneas y los núcleos que hacen falta', () => {
    expect(leida('2 escribe c\n0 lee a')).toEqual({
      nucleos: 3,
      variables: [
        { nombre: 'a', byte: 0 },
        { nombre: 'c', byte: 64 },
      ],
      lista: [
        { nucleo: 2, clase: 'escribe', variable: 1 },
        { nucleo: 0, clase: 'lee', variable: 0 },
      ],
    });
    expect(leida('0 lee c').variables).toEqual([{ nombre: 'c', byte: 0 }]);
  });

  it('dice qué hay que corregir', () => {
    expect(error(' ; ')).toBe('Hace falta algún acceso.');
    expect(error('0 mira a')).toContain('«0 mira a»');
    expect(error('00 lee a')).toContain('No se entiende');
    expect(error('0 lee ab')).toContain('No se entiende');
    expect(error('3 lee a')).toBe('No hay ningún núcleo 3. Van del 0 al 2.');
    expect(error('0 lee z')).toBe('No hay ninguna variable «z». Están a, b y c.');
    expect(error(Array.from({ length: 13 }, () => '0 lee a').join(';'))).toBe('Caben 12 accesos, y hay 13.');
  });

  const accesos = fc.array(
    fc
      .tuple(fc.nat(2), fc.constantFrom('lee', 'escribe'), fc.constantFrom('a', 'b', 'c'))
      .map((uno) => uno.join(' ')),
    { minLength: 1, maxLength: ACCESOS_COMO_MUCHO },
  );
  conPropiedades.prop([accesos])('se lee como se escribe', (unos) => {
    expect(escribirLista(leida(unos.join(';')))).toBe(unos.join('; '));
  });
});
