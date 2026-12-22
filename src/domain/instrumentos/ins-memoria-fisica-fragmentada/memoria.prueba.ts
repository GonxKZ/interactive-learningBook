import { describe, expect, it } from 'vitest';
import {
  bloquesLibres,
  dibujarMarcos,
  leerMarcos,
  marcoParaUnaPequena,
  marcosLibres,
  primerBloqueLibre,
  siguienteMovimiento,
} from './memoria.ts';

describe('leer la memoria escrita con letras', () => {
  it('pone una página de otro proceso donde hay una m, una del sistema donde hay una f y nada donde hay un punto', () => {
    const marcos = leerMarcos('m.f.');
    expect(marcos).toEqual([{ de: 'otro', n: 1 }, null, { de: 'sistema', n: 1, nacio: 2 }, null]);
  });

  it('no cuenta los espacios, que solo separan los bloques', () => {
    expect(leerMarcos('m... ...m')).toHaveLength(8);
  });

  it('vuelve a dibujarla con las mismas letras', () => {
    const texto = `${'m.'.repeat(8)} ${'f'.padEnd(16, '.')}`;
    expect(dibujarMarcos(leerMarcos(texto))).toBe(texto);
  });

  it('dibuja con una t las páginas del proceso que miramos', () => {
    expect(dibujarMarcos([{ de: 'tuya', region: 0, pagina: 3 }, null])).toBe('t.');
  });
});

describe('contar huecos', () => {
  const sueltos = leerMarcos(`${'m.'.repeat(8)} ${'.m'.repeat(8)}`);

  it('cuenta los marcos libres estén donde estén', () => {
    expect(marcosLibres(sueltos)).toBe(16);
  });

  it('no encuentra ningún bloque aunque haya marcos libres de sobra', () => {
    expect(bloquesLibres(sueltos, [])).toEqual([]);
    expect(primerBloqueLibre(sueltos, [])).toBeNull();
  });

  it('no vale un tramo de 16 libres que empieza a mitad de un bloque', () => {
    const cruzado = leerMarcos(`${'m'.repeat(8)}${'.'.repeat(8)} ${'.'.repeat(8)}${'m'.repeat(8)}`);
    expect(bloquesLibres(cruzado, [])).toEqual([]);
  });

  it('da el primer bloque libre que nadie haya reservado', () => {
    const vacia = leerMarcos('.'.repeat(48));
    expect(bloquesLibres(vacia, [0])).toEqual([1, 2]);
    expect(primerBloqueLibre(vacia, [0])).toBe(1);
  });
});

describe('elegir el marco de una página pequeña', () => {
  const libre = '.'.repeat(16);
  const elegir = (texto: string, reservados: readonly number[] = []): number | null =>
    marcoParaUnaPequena(leerMarcos(texto), reservados);

  it('no rompe un bloque entero si hay otro empezado', () => {
    expect(elegir(`${libre} m${libre.slice(1)}`)).toBe(17);
  });

  it('sale del hueco más pequeño, aunque esté más lejos', () => {
    expect(elegir(`mm..${'....'.repeat(3)}`)).toBe(2);
    expect(elegir(`m...mmmm${'mmm.'.repeat(2)}`)).toBe(1);
    expect(elegir(`mm..mmmm${'mmm.'.repeat(2)}`)).toBe(11);
  });

  it('un hueco cuenta solo si empieza en un múltiplo de su tamaño', () => {
    // Los marcos 1 y 2 están seguidos y no son pareja. El 1 lo es del 0 y el 2, del 3.
    expect(elegir(`m..mmm..${'m'.repeat(8)}`)).toBe(1);
    expect(elegir(`${'m'.repeat(6)}..m..m${'m'.repeat(4)}`)).toBe(9);
  });

  it('entre huecos iguales da el primero, y en una memoria vacía, el marco 0', () => {
    expect(elegir(`${libre} ${libre}`)).toBe(0);
    expect(elegir(`m.m.${'m'.repeat(12)}`)).toBe(1);
  });

  it('no toca lo reservado ni inventa un marco si no queda ninguno', () => {
    expect(elegir(`${libre} ${libre}`, [0])).toBe(16);
    expect(elegir(libre, [0])).toBeNull();
    expect(elegir('m'.repeat(16))).toBeNull();
  });
});

describe('elegir qué página se mueve al compactar', () => {
  it('lleva la primera página que se puede mover al último marco libre', () => {
    expect(siguienteMovimiento(leerMarcos('.m.. ..m.'), [], [])).toEqual({ de: 1, a: 7 });
  });

  it('se salta las del sistema operativo', () => {
    expect(siguienteMovimiento(leerMarcos('f.m. ....'), [], [])).toEqual({ de: 2, a: 7 });
  });

  it('acaba cuando las dos búsquedas se cruzan', () => {
    expect(siguienteMovimiento(leerMarcos('.... ..mm'), [], [])).toBeNull();
  });

  it('no hay nada que hacer si no queda ningún hueco', () => {
    expect(siguienteMovimiento(leerMarcos('mmmm'), [], [])).toBeNull();
  });

  it('no usa los marcos de un bloque reservado ni saca nada de él', () => {
    const memoria = leerMarcos(`${'.'.repeat(15)}m ${'m'.repeat(15)}. ${'.'.repeat(16)}`);
    expect(siguienteMovimiento(memoria, [2], [])).toEqual({ de: 15, a: 31 });
    expect(siguienteMovimiento(memoria, [0, 2], [])).toEqual({ de: 16, a: 31 });
  });

  it('no mueve los trozos de una página enorme', () => {
    const memoria = leerMarcos(`${'m'.repeat(16)} m${'.'.repeat(15)}`);
    expect(siguienteMovimiento(memoria, [], [0])).toEqual({ de: 16, a: 31 });
  });
});
