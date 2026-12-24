import { describe, expect, it } from 'vitest';
import { mesaDelNucleo } from '#dominio/instrumentos/ins-nucleo-de-juguete/instrumento.ts';
import { dentro, motor } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import {
  aspectoDe,
  cuentasDe,
  empiezanEn,
  enlace,
  enlacesDe,
  hechoDe,
  registroDe,
  sitioDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

/** Los estados de una escena, del ciclo 0 al que se pide. */
function historia(escena: string, ciclos: number): readonly Estado[] {
  const una = mesaDelNucleo.escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  // La segunda historia de las cadenas es la que se queda corta de unidades.
  const estados = [motor.iniciar(una.comparar?.configuracion ?? una.configuracion)];
  while (estados.length <= ciclos) {
    const ultimo = estados.at(-1);
    if (ultimo === undefined) break;
    estados.push(motor.reducir(ultimo, { tipo: 'ciclo' }).estado);
  }
  return estados;
}

function enElCiclo(escena: string, ciclo: number): Estado {
  const estado = historia(escena, ciclo).at(-1);
  if (estado === undefined) throw new Error('La historia está vacía');
  return estado;
}

describe('la ventana', () => {
  it('nunca pone a dos en el mismo sitio, aunque el programa dé la vuelta', () => {
    for (const estado of historia('cuatro-cadenas', 25)) {
      const sitios = dentro(estado).map((lugar) => sitioDe(lugar, estado.ventana));
      expect(new Set(sitios).size).toBe(sitios.length);
    }
  });

  it('cuenta a todas las que están dentro, una vez a cada una', () => {
    for (const estado of historia('cuatro-cadenas', 25)) {
      const suma = cuentasDe(estado).reduce((total, { cuantas }) => total + cuantas, 0);
      expect(suma).toBe(dentro(estado).length);
    }
  });

  it('distingue a la que tiene sus datos y no tiene unidad', () => {
    const estado = enElCiclo('cuatro-cadenas', 2);
    expect([0, 1, 2, 3, 4].map((lugar) => aspectoDe(estado, lugar))).toEqual([
      'en-marcha',
      'en-marcha',
      'sin-unidad',
      'sin-unidad',
      'espera',
    ]);
    expect(empiezanEn(estado, 'suma')).toEqual([0, 1]);
  });

  it('una lectura lenta se va llenando ciclo a ciclo', () => {
    expect(hechoDe(enElCiclo('la-ventana-justa', 2), 0)).toBeCloseTo(1 / 40);
    expect(hechoDe(enElCiclo('la-ventana-justa', 21), 0)).toBeCloseTo(0.5);
    expect(hechoDe(enElCiclo('la-ventana-justa', 1), 0)).toBe(0);
  });
});

describe('las cadenas', () => {
  it('en la misma columna son eslabones, y si no, una raya de borde a borde', () => {
    expect(enlace(5, 1)).toBe('M114 136C101 136 101 64 114 64');
    expect(enlace(6, 5)).toBe('M214 136L200 164');
    expect(enlace(1, 2)).toBe('M200 36L214 64');
  });

  it('solo están enlazadas las que esperan un dato', () => {
    const estado = enElCiclo('cuatro-cadenas', 2);
    const [primero] = enlacesDe(estado);
    expect(primero).toMatchObject({ de: 'instruccion/5', a: 'instruccion/1' });
    expect(enlacesDe(enElCiclo('la-ventana-justa', 3))).toEqual([]);
  });

  it('cada cadena se reconoce por su registro', () => {
    expect(['add rax, rsi', 'mov rdi, [rdi]', 'lea r8, [r9 + 1]'].map(registroDe)).toEqual([
      'rax',
      'rdi',
      'r8',
    ]);
  });
});

describe('los viajes', () => {
  it('el resultado llega a la que lo espera, y esa se va a su unidad', () => {
    const antes = enElCiclo('cuatro-cadenas', 2);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'ciclo' });
    expect(viajes({ sucesos, estado }).map(({ desde, hacia, que }) => [desde, hacia, que])).toEqual([
      ['instruccion/1', 'instruccion/5', 'rax'],
      ['instruccion/2', 'instruccion/6', 'rcx'],
      ['instruccion/3', 'unidades/suma', '3'],
      ['instruccion/4', 'unidades/suma', '4'],
    ]);
  });
});
