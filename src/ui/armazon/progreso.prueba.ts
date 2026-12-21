import { describe, expect, it } from 'vitest';
import { crearAlmacenEnMemoria } from '#aplicacion/progreso/memoria.ts';
import { conectarProgreso, progreso } from './progreso.ts';

describe('progreso de la página', () => {
  it('lo que se pide antes de conectar llega al almacén que conecta la composición', async () => {
    const real = crearAlmacenEnMemoria();
    const guardado = progreso.guardar({ clase: 'marcador', elemento: 'termino:pila', cuando: 1 });
    conectarProgreso(real);
    await guardado;
    expect(await real.todas()).toEqual([{ clase: 'marcador', elemento: 'termino:pila', cuando: 1 }]);
    expect(await progreso.todas()).toEqual(await real.todas());
  });
});
