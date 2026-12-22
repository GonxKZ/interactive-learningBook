import { describe, expect, it } from 'vitest';
import { crearAlmacenEnMemoria } from './memoria.ts';
import type { Marca } from './progreso.ts';

const leido = (cuando: number): Marca => ({ clase: 'leido', elemento: 'seccion:pila#marcos', cuando });
const marcador: Marca = { clase: 'marcador', elemento: 'seccion:pila#marcos', cuando: 5 };

describe('almacén en memoria', () => {
  it('guarda una marca por clase y elemento: la nueva sustituye a la anterior', async () => {
    const almacen = crearAlmacenEnMemoria();
    await almacen.guardar(leido(1));
    await almacen.guardar(marcador);
    await almacen.guardar(leido(2));
    expect(await almacen.todas()).toEqual([leido(2), marcador]);
  });

  it('quita solo la clase pedida de ese elemento', async () => {
    const almacen = crearAlmacenEnMemoria([leido(1), marcador]);
    await almacen.quitar('leido', 'seccion:pila#marcos');
    await almacen.quitar('leido', 'seccion:otra#cosa');
    expect(await almacen.todas()).toEqual([marcador]);
  });

  it('se vacía entero', async () => {
    const almacen = crearAlmacenEnMemoria([leido(1), marcador]);
    await almacen.vaciar();
    expect(await almacen.todas()).toEqual([]);
  });

  it('entrega copias: cambiar la lista recibida no cambia lo guardado', async () => {
    const almacen = crearAlmacenEnMemoria([marcador]);
    const lista = await almacen.todas();
    expect(Array.isArray(lista)).toBe(true);
    if (Array.isArray(lista)) lista.length = 0;
    expect(await almacen.todas()).toEqual([marcador]);
  });
});
