import { errors } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';
import { fotografiar } from './foto.ts';

const FOTO = Buffer.from('foto');
const colgada = () => Promise.reject(new errors.TimeoutError('Timeout 30000ms exceeded'));

describe('una foto', () => {
  it('se pide con su plazo, para que Chrome no se quede con ella hasta que caduque la prueba', async () => {
    const sacar = vi.fn(() => Promise.resolve(FOTO));
    await expect(fotografiar(sacar)).resolves.toBe(FOTO);
    expect(sacar.mock.calls).toEqual([[{ timeout: 30_000 }]]);
  });

  it('si Chrome no contesta, se vuelve a pedir', async () => {
    const sacar = vi.fn(() => Promise.resolve(FOTO)).mockImplementationOnce(colgada);
    await expect(fotografiar(sacar)).resolves.toBe(FOTO);
    expect(sacar).toHaveBeenCalledTimes(2);
  });

  it('a la tercera se da por perdida, y se dice', async () => {
    const sacar = vi.fn(colgada);
    await expect(fotografiar(sacar)).rejects.toThrow('Timeout 30000ms exceeded');
    expect(sacar).toHaveBeenCalledTimes(3);
  });

  it('un fallo que no es de tiempo no se tapa repitiendo', async () => {
    const sacar = vi.fn(() => Promise.reject(new Error('la pieza ya no está')));
    await expect(fotografiar(sacar)).rejects.toThrow('la pieza ya no está');
    expect(sacar).toHaveBeenCalledTimes(1);
  });
});
