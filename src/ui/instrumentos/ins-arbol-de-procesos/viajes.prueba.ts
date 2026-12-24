import { describe, expect, it } from 'vitest';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDelArbol;

/** Lo que se mueve en cada paso en el que se mueve algo, si siempre avanza el primero que puede. */
function mudanzas(configuracion: Configuracion, pasos: number): readonly string[] {
  const vistas: string[] = [];
  let anterior = motor.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(anterior);
    if (accion === null) break;
    const { estado, sucesos } = motor.reducir(anterior, accion);
    for (const { desde, hacia, que } of viajes({ sucesos, anterior, estado }))
      vistas.push(`${desde} → ${hacia}: ${que}`);
    anterior = estado;
  }
  return vistas;
}

describe('las líneas que se mueven', () => {
  const base = { archivos: [], olvidaCerrar: false, capacidad: 4 };

  it('de quien escribe a la tubería, y de la tubería a quien lee', () => {
    expect(mudanzas({ ...base, orden: 'echo hola | cat' }, 40)).toEqual([
      'proceso-101/descriptor-1 → tuberia-1: hola',
      'tuberia-1 → proceso-102/descriptor-0: hola',
      'proceso-102/descriptor-1 → terminal: hola',
    ]);
  });

  it('de un archivo abierto a quien lo lee, y al revés', () => {
    const archivos = [{ nombre: 'frutas.txt', lineas: ['pera', 'uva'] }];
    expect(mudanzas({ ...base, archivos, orden: 'sort < frutas.txt > orden.txt' }, 40)).toEqual([
      'abierto-1 → proceso-101/descriptor-0: 2 líneas',
      'proceso-101/descriptor-1 → abierto-2: 2 líneas',
    ]);
  });

  it('leer el final no trae nada, y una línea larga se cuenta', () => {
    expect(mudanzas({ ...base, orden: 'cat' }, 40)).toEqual([]);
    expect(mudanzas({ ...base, orden: 'echo una frase bastante larga' }, 40)).toEqual([
      'proceso-101/descriptor-1 → terminal: 1 línea',
    ]);
  });

  it('en todas las escenas salen de una pieza y llegan a otra que existe', () => {
    for (const { configuracion, horizonte } of escenarios) {
      let anterior = motor.iniciar(configuracion);
      for (let paso = 0; paso < horizonte; paso += 1) {
        const accion = motor.siguiente(anterior);
        if (accion === null) break;
        const { estado, sucesos } = motor.reducir(anterior, accion);
        for (const { desde, hacia } of viajes({ sucesos, anterior, estado })) {
          expect(motor.examinar(anterior, desde), desde).not.toBeNull();
          expect(motor.examinar(estado, hacia), hacia).not.toBeNull();
        }
        anterior = estado;
      }
    }
  });
});
