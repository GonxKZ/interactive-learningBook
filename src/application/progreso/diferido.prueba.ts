import { describe, expect, it } from 'vitest';
import { crearAlmacenDiferido } from './diferido.ts';
import { crearAlmacenEnMemoria } from './memoria.ts';
import type { Marca } from './progreso.ts';

const marca: Marca = { clase: 'marcador', elemento: 'termino:pila', cuando: 1 };

describe('almacén diferido', () => {
  it('guarda lo que se le pide antes de conectarlo y lo entrega al almacén real al conectar', async () => {
    const { almacen, conectar, conectado } = crearAlmacenDiferido();
    const real = crearAlmacenEnMemoria();
    const guardado = almacen.guardar(marca);
    const leidas = almacen.todas();
    expect(conectado()).toBe(false);
    conectar(real);
    expect(conectado()).toBe(true);
    await guardado;
    expect(await leidas).toEqual([marca]);
    expect(await real.todas()).toEqual([marca]);
  });

  it('una vez conectado, quita y vacía en el almacén real', async () => {
    const { almacen, conectar } = crearAlmacenDiferido();
    const real = crearAlmacenEnMemoria([marca, { clase: 'leido', elemento: 'seccion:a#b', cuando: 2 }]);
    conectar(real);
    await almacen.quitar('marcador', 'termino:pila');
    expect(await real.todas()).toEqual([{ clase: 'leido', elemento: 'seccion:a#b', cuando: 2 }]);
    await almacen.vaciar();
    expect(await real.todas()).toEqual([]);
  });

  it('se queda con el primero que le conectan', async () => {
    const { almacen, conectar } = crearAlmacenDiferido();
    const primero = crearAlmacenEnMemoria();
    const segundo = crearAlmacenEnMemoria();
    conectar(primero);
    conectar(segundo);
    await almacen.guardar(marca);
    expect(await primero.todas()).toEqual([marca]);
    expect(await segundo.todas()).toEqual([]);
  });
});
