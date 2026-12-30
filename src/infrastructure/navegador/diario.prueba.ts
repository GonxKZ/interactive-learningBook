import { describe, expect, it } from 'vitest';
import type { Apunte } from '#aplicacion/progreso/diario.ts';
import { crearDiario } from './diario.ts';

/** Lo que hace falta de `localStorage`, en memoria. */
function cajaDePrueba(): Storage {
  const cosas = new Map<string, string>();
  return {
    get length() {
      return cosas.size;
    },
    key: (i) => [...cosas.keys()][i] ?? null,
    getItem: (clave) => cosas.get(clave) ?? null,
    setItem: (clave, valor) => {
      cosas.set(clave, valor);
    },
    removeItem: (clave) => {
      cosas.delete(clave);
    },
    clear: () => {
      cosas.clear();
    },
  };
}

const apuesta = (opcion: string): Apunte => ({
  clase: 'apuesta',
  elemento: 'mito:6',
  opcion,
  acierto: true,
  cuando: 1,
});
const QUITADA: Apunte = { clase: 'nota', elemento: 'ejercicio:pila', quitada: true };

describe('diario del navegador', () => {
  it('guarda el último apunte de cada marca', () => {
    const diario = crearDiario(cajaDePrueba);
    const caja = cajaDePrueba();
    const suyo = crearDiario(() => caja);
    expect(suyo.sirve()).toBe(true);
    expect(suyo.pendientes()).toEqual([]);
    expect(suyo.apuntar(apuesta('Sí'))).toBe(true);
    suyo.apuntar(apuesta('No'));
    suyo.apuntar(QUITADA);
    expect(suyo.pendientes()).toEqual([apuesta('No'), QUITADA]);
    expect(diario.pendientes()).toEqual([]);
  });

  it('tachar no borra lo que se haya apuntado después', () => {
    const caja = cajaDePrueba();
    const diario = crearDiario(() => caja);
    diario.apuntar(apuesta('Sí'));
    diario.apuntar(apuesta('No'));
    diario.tachar(apuesta('Sí'));
    expect(diario.pendientes()).toEqual([apuesta('No')]);
    diario.tachar(apuesta('No'));
    expect(diario.pendientes()).toEqual([]);
  });

  it('no toca lo que no es suyo, y lo que está roto no lo para', () => {
    const caja = cajaDePrueba();
    caja.setItem('estratos:tema', 'oscuro');
    caja.setItem('estratos:pendiente:nota:ejercicio:pila', '{a medias');
    const diario = crearDiario(() => caja);
    diario.apuntar(apuesta('Sí'));
    expect(diario.pendientes()).toEqual([null, apuesta('Sí')]);
    diario.vaciar();
    expect(diario.pendientes()).toEqual([]);
    expect(caja.getItem('estratos:tema')).toBe('oscuro');
  });

  it('si el navegador no deja, lo dice y sigue', () => {
    const diario = crearDiario(() => {
      throw new DOMException('Cerrado', 'SecurityError');
    });
    expect(diario.sirve()).toBe(false);
    expect(diario.apuntar(QUITADA)).toBe(false);
    diario.tachar(QUITADA);
    diario.vaciar();
    expect(diario.pendientes()).toEqual([]);
  });
});
