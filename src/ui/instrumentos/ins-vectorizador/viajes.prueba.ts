import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import { ajustes } from './ajustes.ts';
import { viajesDe } from './viajes.ts';

const TRES: Configuracion = { distancia: 3, carriles: 4, cuantos: 15 };

it('los números van del array al registro, y vuelven con 1 más', () => {
  const leido = motor.reducir(motor.iniciar(TRES), { tipo: 'lee' });
  expect(viajesDe(leido)[3]).toEqual({ desde: 'array/3', hacia: 'registro/3', que: '0' });
  const escrito = motor.reducir(leido.estado, { tipo: 'escribe' });
  expect(viajesDe(escrito)[3]).toEqual({ desde: 'registro/3', hacia: 'array/6', que: '1' });
  expect(viajesDe(motor.reducir(escrito.estado, { tipo: 'escribe' }))).toEqual([]);
});

describe('los ajustes', () => {
  const [distancia, carriles] = ajustes;

  it('la distancia se dice con palabras', () => {
    if (distancia?.clase !== 'numero') throw new Error('el primero es la distancia');
    expect([3, 0, -2].map((una) => distancia.escribir?.(una))).toEqual([
      '3 atrás',
      'el mismo sitio',
      '2 adelante',
    ]);
    expect(distancia.leer(distancia.poner(TRES, -8))).toBe(-8);
  });

  it('los carriles son una potencia de dos', () => {
    if (carriles?.clase !== 'elegir') throw new Error('el segundo son los carriles');
    for (const { valor } of carriles.opciones) expect(carriles.leer(carriles.poner(TRES, valor))).toBe(valor);
    expect(carriles.poner(TRES, '3')).toEqual(TRES);
  });
});
