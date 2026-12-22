import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenarios } from './escenarios.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { motor } from './motor.ts';

function respuesta(id: string): { readonly opcion: string; readonly porque: string } {
  const escena = escenarios.find((una) => una.id === id);
  const respondida = escena === undefined ? null : responderEscena(motor, escena);
  if (respondida?.clase !== 'respondida') throw new Error(`La escena ${id} no tiene respuesta`);
  return {
    opcion: escena?.prediccion?.opciones[respondida.opcion] ?? '',
    porque: respondida.explicacion,
  };
}

describe('las escenas', () => {
  it('mil números en Java ocupan más de cuatro veces lo que en C++', () => {
    const { opcion, porque } = respuesta('mil-enteros');
    expect(opcion).toBe('Más de cuatro veces la de C++');
    expect(porque).toContain('C++ pide 4016 bytes y Rust, 4016');
    // El objeto de la lista, el arreglo y 873 cajas nuevas.
    expect(porque).toContain(`Java pide ${escribirNumero(24 + 4016 + 873 * 16)}`);
    expect(porque).toContain('Son 873 cajas');
    expect(porque).toContain('C es quien más pide, 40\u202F016 bytes');
  });

  it('sin cajas se ahorra memoria y también líneas', () => {
    expect(respuesta('cajas-o-numeros').opcion).toBe('Memoria, y también líneas que traer');
  });

  it('crear las cajas en otro orden solo cambia los saltos', () => {
    expect(respuesta('cajas-desordenadas').opcion).toBe('Las veces que hay que cambiar de línea');
  });

  it('en Java, solo los 127 son la misma caja', () => {
    const { opcion, porque } = respuesta('la-misma-caja');
    expect(opcion).toBe('Que solo son iguales los 127');
    expect(porque).toContain('a 16 bytes una de otra');
  });

  it('el `Option` de una referencia no ocupa nada', () => {
    const { opcion, porque } = respuesta('rust-option-nicho');
    expect(opcion).toBe('La de `u64`');
    expect(porque).toContain('`Option<&u8>` ocupa 8 bytes, los mismos 8 que `&u8`');
    expect(porque).toContain('16 bytes en total');
  });

  it('de cuatro `Option`, solo crece el de `u32`', () => {
    const { opcion, porque } = respuesta('como-se-escribe-none');
    expect(opcion).toBe('Solo el de `u32`');
    expect(porque).toContain('`Option<u32>`, 8 bytes');
    expect(porque).toContain('`Option<Option<bool>>`, 1 byte');
  });
});
