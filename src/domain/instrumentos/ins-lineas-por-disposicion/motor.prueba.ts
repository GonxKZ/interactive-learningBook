import { describe, expect, it } from 'vitest';
import { contenidoDe, DISPOSICIONES, lugarDe, lugarDelFrio, lineaDe } from './disposicion.ts';
import type { Disposicion, Recorrido } from './disposicion.ts';
import { cuentaDe } from './estado.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';

const alFinal = (disposicion: Disposicion, recorrido: Recorrido): Estado => {
  let estado = motor.iniciar({ disposicion, recorrido });
  for (;;) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    estado = motor.reducir(estado, accion).estado;
  }
};

describe('las líneas que hacen falta', () => {
  // Las mismas cuentas que hace `ejemplos/datos-y-cache/recorrer-o-coger` con un millón de partículas.
  it.each([
    ['juntas', 32, 32, 1],
    ['calientes', 8, 8, 1],
    ['columnas', 8, 2, 4],
    ['bloques', 8, 2, 4],
  ] as const)('%s: %i al mover, %i para la x y %i para una suelta', (disposicion, mover, x, suelta) => {
    expect(cuentaDe(alFinal(disposicion, 'mover')).lineas).toBe(mover);
    expect(cuentaDe(alFinal(disposicion, 'solo-la-x')).lineas).toBe(x);
    expect(cuentaDe(alFinal(disposicion, 'una-suelta')).lineas).toBe(suelta);
  });

  it('al pintar gana guardarlas enteras', () => {
    expect(cuentaDe(alFinal('juntas', 'pintar')).lineas).toBe(32);
    expect(cuentaDe(alFinal('calientes', 'pintar')).lineas).toBe(32);
    expect(cuentaDe(alFinal('columnas', 'pintar')).lineas).toBe(28);
  });

  it('se usa la cuarta parte de cada línea si están enteras, y todo si no', () => {
    expect(cuentaDe(alFinal('juntas', 'mover'))).toEqual({ lineas: 32, traidos: 2048, usados: 512 });
    expect(cuentaDe(alFinal('columnas', 'mover'))).toEqual({ lineas: 8, traidos: 512, usados: 512 });
  });
});

describe('dónde cae cada campo', () => {
  it('la y de la 17', () => {
    expect(DISPOSICIONES.map((cual) => lugarDe(cual, 17, 'y'))).toEqual([17 * 64 + 4, 17 * 16 + 4, 196, 324]);
  });

  it('dice lo que hay en una línea', () => {
    expect(contenidoDe('juntas', 3)).toBe('x, y, vx y vy de la partícula 3 y lo de pintar de la partícula 3');
    expect(contenidoDe('columnas', 1)).toBe('x de las partículas 16 a 31');
    expect(contenidoDe('bloques', 1)).toBe('y de las partículas 0 a 15');
    expect(contenidoDe('calientes', 8)).toBe('lo de pintar de las partículas 0 a 1');
    expect(lineaDe(lugarDelFrio('calientes', 31, 11))).toBe(31);
  });
});

describe('lo que hace el lector', () => {
  it('cambiar de manera o de trabajo vacía la caché', () => {
    const { estado, sucesos } = motor.reducir(alFinal('juntas', 'mover'), {
      tipo: 'colocar',
      disposicion: 'columnas',
    });
    expect(estado).toEqual(motor.iniciar({ disposicion: 'columnas', recorrido: 'mover' }));
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')).toContain('un array por campo');
    const otro = motor.reducir(estado, { tipo: 'recorrer', recorrido: 'pintar' }).estado;
    expect(otro).toEqual(motor.iniciar({ disposicion: 'columnas', recorrido: 'pintar' }));
  });

  it('dice si hay que traer algo o ya estaba', () => {
    const contar = (disposicion: Disposicion, pasos: number): string => {
      let estado = motor.iniciar({ disposicion, recorrido: 'mover' });
      let texto = '';
      for (let i = 0; i < pasos; i += 1) {
        const paso = motor.reducir(estado, { tipo: 'seguir' });
        estado = paso.estado;
        texto = paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
      }
      return texto;
    };
    expect(contar('columnas', 1)).toBe('Se mueve la partícula 0. Hay que traer las líneas 0, 2, 4 y 6.');
    expect(contar('columnas', 2)).toContain('ya está, en las líneas 0, 2, 4 y 6');
    expect(contar('juntas', 2)).toBe('Se mueve la partícula 1. Hay que traer la línea 1.');
    expect(contar('juntas', 33)).toContain('Ya no quedan partículas');
  });
});
