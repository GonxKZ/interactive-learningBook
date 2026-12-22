import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-caras-de-euclides/lamina.ts';
import { igualesA, INICIAL, montaje } from '#contenido/laminas/lam-tres-caras-de-euclides/montaje.ts';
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
    correspondeALaLamina(montaje(INICIAL), lamina);
  });

  it('un hilo une cada pareja de iguales que está encendida, y en reposo no hay ninguno', () => {
    expect(['dibujo/vuelta/accion', 'palabras/divide', 'dibujo/burbuja', null].map(hilos)).toEqual([
      2, 1, 0, 0,
    ]);
  });

  it('cabe entero, y las letras en su papel', () => {
    cabeEnSuDibujo(montaje(INICIAL));
    losTextosCaben(montaje(INICIAL));
  });
});
