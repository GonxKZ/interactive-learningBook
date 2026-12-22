import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-caras-de-euclides/lamina.ts';
import {
  estadoDelPaso,
  igualesA,
  REPOSO,
  montaje,
} from '#contenido/laminas/lam-tres-caras-de-euclides/montaje.ts';
import { cabeEnSuDibujo, correspondeALaLamina, encendidas, losTextosCaben } from './montajes.ts';

const iguales = (pieza: string | null): readonly string[] => [...igualesA(pieza)].toSorted();

describe('las piezas que hacen lo mismo', () => {
  it.each([
    ['palabras/empieza', ['dibujo/inicio', 'palabras/empieza', 'programa/parametros']],
    ['palabras/divide', ['palabras/divide', 'programa/resto']],
    ['dibujo/vuelta/accion', ['dibujo/vuelta/accion', 'palabras/repite', 'programa/pasar']],
    ['programa/mientras', ['dibujo/vuelta/guarda', 'programa/mientras']],
    ['palabras/para', ['dibujo/salida', 'palabras/para']],
    ['programa/devolver', ['dibujo/final', 'palabras/respuesta', 'programa/devolver']],
  ])('con %s se encienden las suyas', (pieza, esperadas) => {
    expect(iguales(pieza)).toEqual(esperadas);
    expect(encendidas(montaje({ pieza }))).toEqual(esperadas);
  });

  it('al contar la misma vuelta en las tres versiones, sus piezas se encienden una a una', () => {
    const luces = [0, 1, 2, 3, 4].map((paso) =>
      encendidas(montaje(estadoDelPaso('del-papel-al-programa', paso))),
    );
    expect(luces).toEqual([
      ['palabras/divide'],
      ['palabras/divide', 'programa/resto'],
      ['palabras/repite'],
      ['dibujo/vuelta/accion', 'palabras/repite'],
      ['dibujo/vuelta/accion', 'palabras/repite', 'programa/pasar'],
    ]);
  });

  it('un paso que no existe es un error', () => {
    expect(() => estadoDelPaso('tres-vueltas', 99)).toThrow('no conoce el paso 100');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });

  it('en cada paso cambia algo de lo que se dibuja', () => {
    for (const { id, pasos } of lamina.recorridos) {
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso))));
      expect(new Set(dibujos).size).toBe(pasos.length);
    }
  });

  it('los números que se ven en la burbuja son los de la cuenta', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'tres-vueltas')?.pasos ?? [];
    const vistas = pasos.map((_, paso) => estadoDelPaso('tres-vueltas', paso).pareja);
    const distintas = vistas.filter((una, i) => String(una) !== String(vistas[i - 1]));
    for (const [i, una] of distintas.entries()) {
      const [a, b] = distintas[i - 1] ?? [una?.[1] ?? 0, una?.[0] ?? 0];
      expect(una).toEqual(i === 0 ? [1071, 462] : [b, a % b]);
    }
    expect(distintas.at(-1)).toEqual([21, 0]);
    for (const [i, { texto }] of pasos.entries()) {
      const [, a, b] = /a = (\d+) y b = (\d+)/u.exec(texto) ?? [];
      if (a !== undefined) expect(vistas[i]).toEqual([Number(a), Number(b)]);
    }
  });

  it('da igual cuál de ellas se toque', () => {
    for (const { id } of lamina.piezas) {
      for (const otra of igualesA(id)) expect(iguales(otra)).toEqual(iguales(id));
    }
  });

  it.each([null, 'programa', 'dibujo/burbuja'])('con %s no se enciende nada', (pieza) => {
    expect(iguales(pieza)).toEqual([]);
    expect(encendidas(montaje({ pieza }))).toEqual([]);
  });
});

describe('el dibujo', () => {
  const hilos = (pieza: string | null) =>
    montaje({ pieza }).solidos.filter(({ id }) => id.startsWith('igual-')).length;

  it('tiene todas las piezas de la lámina', () => {
    correspondeALaLamina(montaje(REPOSO), lamina);
  });

  it('un hilo une cada pareja de iguales que está encendida, y en reposo no hay ninguno', () => {
    expect(['dibujo/vuelta/accion', 'palabras/divide', 'dibujo/burbuja', null].map(hilos)).toEqual([
      2, 1, 0, 0,
    ]);
  });

  it('cabe entero, y las letras en su papel', () => {
    cabeEnSuDibujo(montaje(REPOSO));
    losTextosCaben(montaje(REPOSO));
  });
});
