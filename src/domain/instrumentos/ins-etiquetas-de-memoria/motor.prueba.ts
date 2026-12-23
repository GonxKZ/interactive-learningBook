import { describe, expect, it } from 'vitest';
import { avisos, callados, granoDelByte, sitioLibre } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const vacio = motor.iniciar({ semilla: 1, regla: 'distinta', guion: [] });
const hacer = (desde: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, desde);
const contar = (desde: Estado, accion: Accion): string =>
  motor
    .reducir(desde, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
const pedir = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const usar = (puntero: string, byte: number): Accion => ({ tipo: 'usar', puntero, byte });
const liberar: Accion = { tipo: 'liberar', puntero: 'A' };
const reutilizar: Accion = { tipo: 'reutilizar', puntero: 'A' };

describe('pedir', () => {
  it.each([
    [1, 1],
    [16, 1],
    [17, 2],
    [128, 8],
  ])('%i bytes ocupan %i granos', (bytes, cuantos) => {
    const { granos } = hacer(vacio, pedir(bytes));
    expect(granos.filter(({ dueno }) => dueno === 'A')).toHaveLength(cuantos);
  });

  it('coge el primer hueco en el que cabe', () => {
    const estado = hacer(vacio, pedir(16), pedir(16), liberar, pedir(32), pedir(16));
    expect(estado.punteros.map(({ grano }) => grano)).toEqual([0, 1, 2, 0]);
  });

  it('dice que no si no cabe o se acaban los nombres', () => {
    expect(contar(vacio, pedir(129))).toContain('No hay sitio');
    expect(contar(vacio, pedir(0))).toContain('No hay sitio');
    const lleno = hacer(vacio, ...Array.from({ length: 8 }, () => pedir(16)));
    expect(contar(lleno, pedir(16))).toContain('ocho punteros');
  });
});

describe('usar', () => {
  const dos = hacer(vacio, pedir(24), pedir(16));

  it('dentro del bloque no pasa nada', () => {
    expect(contar(dos, usar('A', 0))).toContain('El byte es suyo');
    expect(avisos(hacer(dos, usar('A', 23)))).toBe(0);
  });

  it('en lo que sobra del último grano nadie se entera', () => {
    expect(contar(dos, usar('A', 24))).toContain('está en su último grano');
    expect(callados(hacer(dos, usar('A', 24), usar('A', 31)))).toBe(2);
  });

  it('en el grano siguiente avisa, porque la vecina es distinta', () => {
    expect(contar(dos, usar('A', 32))).toContain('El procesador avisa');
    expect(contar(dos, usar('B', -1))).toContain('grano 2');
    expect(avisos(hacer(dos, usar('A', 32), usar('B', -1)))).toBe(2);
  });

  it('no cuenta lo que cae fuera de lo dibujado', () => {
    expect(contar(dos, usar('A', 128))).toContain('fuera de los 128');
    expect(contar(dos, usar('A', -1))).toContain('fuera de los 128');
    expect(contar(dos, usar('C', 0))).toContain('Todavía no hay ningún puntero C');
    expect(hacer(dos, usar('A', 128)).usos).toHaveLength(0);
  });

  it('sabe en qué grano cae cada byte', () => {
    const [, segundo] = dos.punteros;
    if (segundo === undefined) throw new Error('Falta el segundo puntero');
    expect(granoDelByte(segundo, 0)).toBe(2);
    expect(granoDelByte(segundo, -33)).toBeNull();
    expect(granoDelByte(segundo, 95)).toBe(7);
    expect(granoDelByte(segundo, 96)).toBeNull();
  });
});

describe('liberar y reutilizar', () => {
  const liberado = hacer(vacio, pedir(16), liberar);

  it('cambia la etiqueta de la memoria y no la del puntero', () => {
    const [puntero] = liberado.punteros;
    expect(puntero?.vivo).toBe(false);
    expect(liberado.granos[0]?.etiqueta).not.toBe(puntero?.etiqueta);
    expect(contar(liberado, usar('A', 0))).toContain('El bloque ya no es suyo');
    expect(avisos(hacer(liberado, usar('A', 0)))).toBe(1);
  });

  it('quien pide el sitio se queda con la etiqueta que dejó `free`', () => {
    expect(contar(liberado, pedir(16))).toContain('ya llevaba la etiqueta');
    expect(contar(vacio, pedir(16))).toContain('Sale la etiqueta');
    // Un hueco más grande que el que se liberó no la tiene entera, y se saca otra.
    expect(contar(liberado, pedir(32))).toContain('Sale la etiqueta');
  });

  it('si solo se pide una parte, la otra lleva la misma, y se saca una distinta', () => {
    const libre = hacer(vacio, pedir(32), liberar);
    expect(contar(libre, pedir(16))).toContain('Sale la etiqueta');
    const [primero, segundo] = hacer(libre, pedir(16)).granos;
    expect(primero?.etiqueta).not.toBe(segundo?.etiqueta);
  });

  it('no libera dos veces', () => {
    expect(contar(liberado, liberar)).toContain('ya estaba liberado');
  });

  it('solo reutiliza un sitio que esté libre', () => {
    expect(contar(hacer(vacio, pedir(16)), reutilizar)).toContain('lo tiene alguien');
    expect(contar(hacer(liberado, pedir(16)), reutilizar)).toContain('lo tiene alguien');
    expect(contar(liberado, reutilizar)).toContain('Alguien pide el sitio');
    expect(liberado.punteros.every((puntero) => sitioLibre(liberado, puntero))).toBe(true);
  });
});

describe('el guion', () => {
  it('sigue por donde iba aunque el lector haga otra cosa en medio', () => {
    const conGuion = motor.iniciar({ semilla: 1, regla: 'distinta', guion: [pedir(24), usar('A', 0)] });
    expect(motor.siguiente(conGuion)).toEqual(pedir(24));
    const despues = hacer(conGuion, pedir(8), pedir(24));
    expect(motor.siguiente(despues)).toEqual(usar('A', 0));
    expect(motor.siguiente(hacer(despues, usar('A', 0)))).toBeNull();
  });
});
