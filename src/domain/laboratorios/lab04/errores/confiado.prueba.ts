import { describe, expect, it } from 'vitest';
import { leerEntero, ponerBytes, trocear } from './bytes.ts';
import { cabeEn, confiadoVacio, liberar, pedir, recorrerLista } from './confiado.ts';
import type { Confiado } from './confiado.ts';

/** Pide y libera: un número es un tamaño que se pide; `f8`, liberar lo que empieza en el byte 8. */
function seguir(
  inicial: Confiado,
  ...ordenes: readonly (number | `f${number}`)[]
): {
  readonly estado: Confiado;
  readonly dichos: readonly string[];
} {
  let estado = inicial;
  const dichos = ordenes.map((orden) => {
    const paso = typeof orden === 'number' ? pedir(estado, orden) : liberar(estado, Number(orden.slice(1)));
    if ('estado' in paso) ({ estado } = paso);
    return 'direccion' in paso ? `${paso.clase} ${paso.direccion}` : paso.clase;
  });
  return { estado, dichos };
}
const pisar = (estado: Confiado, desde: number, valor: number, bytes = 1): Confiado => ({
  ...estado,
  memoria: ponerBytes(estado.memoria, desde, trocear(valor, bytes)),
});

describe('el asignador que se fía', () => {
  it('corta los bloques seguidos, con la cabecera delante y de ocho en ocho', () => {
    const { estado, dichos } = seguir(confiadoVacio(), 16, 13, 1);
    expect(dichos).toEqual(['nuevo 8', 'nuevo 32', 'nuevo 56']);
    expect([0, 24, 48].map((desde) => leerEntero(estado.memoria, desde, 8))).toEqual([16, 16, 8]);
    expect(estado.cima).toBe(64);
    expect(estado.cortes).toEqual([
      { direccion: 8, mide: 16 },
      { direccion: 32, mide: 16 },
      { direccion: 56, mide: 8 },
    ]);
  });

  it('entrega primero el último liberado de ese tamaño, y no toca los de otros', () => {
    const { dichos } = seguir(confiadoVacio(), 16, 16, 8, 'f8', 'f32', 'f56', 15, 16, 16);
    expect(dichos.slice(6)).toEqual(['reutilizado 32', 'reutilizado 8', 'nuevo 72']);
  });

  it('dice que no cuando no queda sitio, y llena el terreno hasta el último byte', () => {
    const { dichos, estado } = seguir(confiadoVacio(), 96, 96, 41, 40, 1);
    expect(dichos).toEqual(['nuevo 8', 'nuevo 112', 'sin-sitio', 'nuevo 216', 'sin-sitio']);
    expect(estado.cima).toBe(256);
  });

  it('con una doble liberación, la lista entrega el mismo bloque una y otra vez', () => {
    const { estado, dichos } = seguir(confiadoVacio(), 16, 'f8', 'f8');
    expect(dichos.at(-1)).toBe('a-la-lista');
    expect(recorrerLista(estado, 16)).toEqual({ libres: [8], acaba: 'en-bucle' });
    expect(seguir(estado, 16, 16, 16).dichos).toEqual(['reutilizado 8', 'reutilizado 8', 'reutilizado 8']);
  });

  it('si alguien pisa el enlace, entrega lo que diga', () => {
    const { estado } = seguir(confiadoVacio(), 16, 16, 'f8', 'f32');
    expect(recorrerLista(estado, 16)).toEqual({ libres: [32, 8], acaba: 'bien' });
    const pisado = pisar(estado, 32, 40);
    expect(seguir(pisado, 16, 16).dichos).toEqual(['reutilizado 32', 'reutilizado 40']);
    const perdido = pisar(estado, 32, 249);
    expect(recorrerLista(perdido, 16)).toEqual({ libres: [32], acaba: 'fuera' });
    expect(seguir(perdido, 16, 16).dichos).toEqual(['reutilizado 32', 'fuera 249']);
  });

  it.each([
    ['cero', 0, 1],
    ['un número que no es múltiplo de ocho', 12, 1],
    ['más de lo que se puede pedir', 104, 1],
  ])('con la cabecera pisada con %s, el bloque se pierde', (_, valor, bytes) => {
    const { estado } = seguir(confiadoVacio(), 16);
    expect(liberar(pisar(estado, 0, valor, bytes), 8)).toEqual({ clase: 'perdido' });
  });

  it('con la cabecera pisada con otro tamaño válido, acaba en la lista que no es', () => {
    const { estado } = seguir(confiadoVacio(), 16);
    const pasado = seguir(pisar(estado, 0, 96), 'f8');
    expect(recorrerLista(pasado.estado, 96).libres).toEqual([8]);
    expect(recorrerLista(pasado.estado, 16).libres).toEqual([]);
  });

  it('una dirección sin sitio para la cabecera delante no existe', () => {
    expect(liberar(confiadoVacio(), 7)).toEqual({ clase: 'fuera', direccion: -1 });
    expect([cabeEn(0, 256), cabeEn(1, 256), cabeEn(-1, 1), cabeEn(255, 1)]).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });
});
