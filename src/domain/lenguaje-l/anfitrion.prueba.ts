import { describe, expect, it } from 'vitest';
import { cargar, moverParticulas, type Particula, type Resultado } from './anfitrion.ts';
import { IMPLEMENTACIONES, comprobar } from './_pruebas/implementaciones.ts';

/** Más líneas de las que caben como argumentos de una sola llamada de JavaScript. */
const MUCHAS = 300_000;
const conMuchasLineas: Resultado = {
  salida: new Array<string>(MUCHAS).fill('a'),
  fallo: null,
  gastado: MUCHAS,
};
const PARTICULA: Particula = { id: 1n, x: 0, y: 0, vx: 0, vy: 0, edad: 0n };

describe('las partículas al entrar', () => {
  it('ya están en 32 bits cuando la primera regla las lee', () => {
    const fuente = 'regla lee(p: Particula, dt: Num) -> Particula { escribe(texto(p.x)); devuelve p; }';
    for (const [, implementacion] of IMPLEMENTACIONES) {
      const { salida, particulas } = moverParticulas(
        implementacion(comprobar(fuente)),
        [{ ...PARTICULA, x: 0.1 }],
        0.1,
      );
      expect(salida).toEqual(['0.10000000149011612']);
      expect(particulas).toEqual([{ ...PARTICULA, x: Math.fround(0.1) }]);
    }
  });

  it('se quedan donde estaban si el programa ha fallado al cargarse, y el fallo está en el inicio', () => {
    const fuente =
      'sea a = 1 / 0;\nregla baja(p: Particula, dt: Num) -> Particula { devuelve p con { y: 0.0 }; }';
    const particula = { ...PARTICULA, y: 5 };
    for (const [, implementacion] of IMPLEMENTACIONES) {
      const programa = implementacion(comprobar(fuente));
      expect(programa.inicio.fallo?.clase).toBe('division-por-cero');
      expect(moverParticulas(programa, [particula], 0.1)).toMatchObject({
        particulas: [particula],
        fallos: [],
      });
    }
  });
});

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
