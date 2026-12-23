import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { unaVezPorTanda } from './una-vez.ts';

let carpeta = '';
let archivo = '';
let veces = 0;
beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'una-vez-'));
  archivo = join(carpeta, 'hecho.json');
  veces = 0;
});
afterEach(() => rm(carpeta, { recursive: true, force: true }));

const pedir = (pedido: unknown, tanda?: string) =>
  unaVezPorTanda({ archivo, pedido, ...(tanda === undefined ? {} : { tanda }) }, z.number(), () => {
    veces += 1;
    return Promise.resolve(veces);
  });

describe('una vez por tanda', () => {
  it('en la misma tanda, lo mismo se hace una sola vez, también si se pide a la vez', async () => {
    const pedido = { 'v1/uno.mdx': 'hola' };
    expect(await Promise.all([pedir(pedido, 'a'), pedir(pedido, 'a'), pedir(pedido, 'a')])).toEqual([
      1, 1, 1,
    ]);
    expect(await pedir({ ...pedido }, 'a')).toBe(1);
  });

  it('si cambia lo que se pide, o es otra tanda, se vuelve a hacer', async () => {
    expect(await pedir('uno', 'a')).toBe(1);
    expect(await pedir('dos', 'a')).toBe(2);
    expect(await pedir('dos', 'b')).toBe(3);
  });

  it('sin tanda se hace siempre', async () => {
    expect([await pedir('uno'), await pedir('uno')]).toEqual([1, 2]);
  });

  it('lo que quedó a medio escribir, o no es lo que se espera, no cuenta', async () => {
    await writeFile(archivo, '{"pedido":');
    expect(await pedir('uno', 'a')).toBe(1);
    await writeFile(
      archivo,
      JSON.stringify({ pedido: JSON.stringify(['a', 'uno']), resultado: 'no es un número' }),
    );
    expect(await pedir('uno', 'a')).toBe(2);
  });

  it('si la tarea falla, no se guarda y la siguiente lo vuelve a intentar', async () => {
    const mala = unaVezPorTanda({ archivo, pedido: 'uno', tanda: 'a' }, z.number(), () =>
      Promise.reject(new Error('no ha salido')),
    );
    await expect(mala).rejects.toThrow('no ha salido');
    expect(await pedir('uno', 'a')).toBe(1);
  });
});
