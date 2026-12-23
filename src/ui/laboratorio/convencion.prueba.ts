import { describe, expect, it } from 'vitest';
import { hojaDe } from './estilos.ts';
import { cargarVista } from './vistas.ts';

describe('la convención de carpetas', () => {
  it('encuentra el dibujo de una mesa y su hoja de estilos', async () => {
    const registrada = await cargarVista('ins-muestra');
    expect(registrada?.ficha.titulo).toBe('Dos hilos y una cuenta');
    expect(await hojaDe('ins-muestra')).toEqual(expect.any(String));
  });

  it('no inventa lo que todavía no está', async () => {
    expect(await cargarVista('ins-que-no-existe')).toBeNull();
    expect(await hojaDe('ins-que-no-existe')).toBeNull();
  });
});
