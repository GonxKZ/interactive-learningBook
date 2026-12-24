import { describe, expect, it } from 'vitest';
import { mesaDeIntervalos } from '#dominio/instrumentos/ins-intervalos/instrumento.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { motor } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { anclaDe, pinzaDe } from './pinza.ts';

const primera = mesaDeIntervalos.escenarios[0];
if (primera === undefined) throw new Error('no hay escenas');
const alEmpezar = motor.iniciar(primera.configuracion);
const tras = (...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, alEmpezar);

describe('dónde está la pinza', () => {
  it('espera desde el principio en lo primero que se va a preguntar', () => {
    expect(pinzaDe(alEmpezar, null)).toEqual({ de: 2, hasta: 13, como: 'espera' });
  });
  it('sin nada que preguntar, coge la lista entera', () => {
    expect(pinzaDe({ ...alEmpezar, tareas: [] }, null)).toEqual({ de: 0, hasta: 16, como: 'espera' });
  });
  it('se queda en lo que se ha preguntado, en el que ha cambiado o en el que se ha marcado', () => {
    const pregunta: Accion = { tipo: 'preguntar', del: 5, al: 9 };
    const cambio: Accion = { tipo: 'cambiar', sitio: 3, pone: 7 };
    expect(pinzaDe(tras(pregunta), null)).toEqual({ de: 4, hasta: 9, como: 'preguntado' });
    expect(pinzaDe(tras(pregunta, cambio), null)).toEqual({ de: 2, hasta: 3, como: 'cambia' });
    expect(pinzaDe(tras(pregunta, { tipo: 'marcar', sitio: 12 }), null)).toEqual({
      de: 11,
      hasta: 12,
      como: 'elige',
    });
  });
  it('mientras se mueve, coge lo que se está eligiendo', () => {
    expect(pinzaDe(alEmpezar, { de: 0, hasta: 4 })).toEqual({ de: 0, hasta: 4, como: 'elige' });
  });
});

describe('la punta que se queda quieta al arrastrar', () => {
  const pinza = { de: 2, hasta: 13 };
  it('es la otra si se coge un tirador', () => {
    expect(anclaDe(pinza, 2.5, 32)).toBe(13);
    expect(anclaDe(pinza, 12.1, 32)).toBe(3);
  });
  it('es el sitio en el que baja el dedo si está lejos de los dos', () => {
    expect(anclaDe(pinza, 7.5, 32)).toBe(8);
    expect(anclaDe(pinza, 0, 32)).toBe(1);
    expect(anclaDe(pinza, 16, 32)).toBe(16);
  });
  it('con columnas de teléfono también vale la de al lado', () => {
    expect(anclaDe(pinza, 3.6, 15.75)).toBe(13);
    expect(anclaDe(pinza, 3.6, 32)).toBe(4);
  });
  it('con los dos tiradores en el mismo sitio, es ese', () => {
    expect(anclaDe({ de: 8, hasta: 9 }, 8.5, 32)).toBe(9);
  });
});
