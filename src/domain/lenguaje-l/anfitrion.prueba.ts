import { describe, expect, it } from 'vitest';
import { cargar, moverParticulas, type Particula, type Resultado } from './anfitrion.ts';
import { comprobar } from './_pruebas/implementaciones.ts';

/** Más líneas de las que caben como argumentos de una sola llamada de JavaScript. */
const MUCHAS = 300_000;
const conMuchasLineas: Resultado = {
  salida: new Array<string>(MUCHAS).fill('a'),
  fallo: null,
  gastado: MUCHAS,
};
const PARTICULA: Particula = { id: 1n, x: 0, y: 0, vx: 0, vy: 0, edad: 0n };

describe('un programa que escribe cientos de miles de líneas', () => {
  it('las conserva todas al cargarse', () => {
    const { inicio } = cargar(comprobar('sea a = 1;\nsea b = 2;'), {
      declarar: () => conMuchasLineas,
      llamar: () => ({ ...conMuchasLineas, valor: null }),
    });
    expect(inicio.salida).toHaveLength(2 * MUCHAS);
    expect(inicio.gastado).toBe(2 * MUCHAS);
  });

  it('y al mover las partículas', () => {
    const regla = {
      nombre: 'habla',
      sitio: { linea: 1, columna: 1 },
      aplicar: (particula: Particula) => ({ ...conMuchasLineas, particula }),
    };
    const programa = { inicio: conMuchasLineas, principal: null, reglas: [regla] };
    const { salida, gastado } = moverParticulas(programa, [PARTICULA, PARTICULA], 0.1);
    expect(salida).toHaveLength(2 * MUCHAS);
    expect(gastado).toBe(2 * MUCHAS);
  });
});
