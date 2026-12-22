import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import { crearReproductor, instantes } from '#aplicacion/laboratorio/reproductor.ts';
import { repartir, SIN_ATENCION } from '../../laboratorio/atributos.ts';
import vista from './Vista.tsx';

/** El dibujo de una escena en un paso, después de elegir en sus lengüetas. */
const pintar = (escena: string, marca: number, elegido: Readonly<Record<string, string>> = {}): string =>
  vista.usar((mesa, { Vista, ajustes = [] }) => {
    const reproductor = crearReproductor(mesa, Infinity);
    const abierta = reproductor.abrir(escena, { apuesta: 'pasada' });
    const configuracion = ajustes.reduce((una, ajuste) => {
      const valor = elegido[ajuste.id];
      return valor === undefined || ajuste.clase !== 'elegir' ? una : ajuste.poner(una, valor);
    }, abierta.escena.configuracion);
    const [instante] = instantes(
      reproductor.ordenar(
        reproductor.ordenar(abierta, { tipo: 'configurar', configuraciones: [configuracion] }),
        {
          tipo: 'ir',
          marca,
        },
      ),
    );
    if (instante === undefined) throw new Error('No hay historia');
    return renderToStaticMarkup(
      <Vista
        {...instante}
        escena={escena}
        medio="papel"
        {...repartir(crearExaminador(mesa.motor), instante, SIN_ATENCION, 'papel')}
        actuar={null}
        irA={null}
      />,
    );
  });

describe('lo que imprime el programa', () => {
  /** Desde qué paso se ve cada línea impresa. */
  const seVenDesde = (marca: number): readonly string[] =>
    [...pintar('dos-llamadas', marca).matchAll(/data-pieza="salida\/\d+"[^>]*><b style="--en:(\d+)"/gu)].map(
      ([, paso = '']) => paso,
    );

  it('sale en su paso, y en los siguientes ya está escrito', () => {
    expect(seVenDesde(6)).toEqual([]);
    expect(seVenDesde(7)).toEqual(['7']);
    expect(seVenDesde(8)).toEqual(['0']);
    expect(seVenDesde(12)).toEqual(['0']);
    expect(seVenDesde(13)).toEqual(['0', '13']);
    expect(seVenDesde(14)).toEqual(['0', '0']);
  });
});

describe('un programa que no compila', () => {
  const dibujo = pintar('libre', 0, { lenguaje: 'c', como: 'static', empieza: 'consigo-misma' });

  it('lo dice en español antes de enseñar lo que contestan los compiladores', () => {
    const lugares = ['No compila.', 'tiene que empezar con una constante', 'GCC', 'Clang'].map((texto) =>
      dibujo.indexOf(texto),
    );
    expect(lugares).not.toContain(-1);
    expect(lugares).toEqual(lugares.toSorted((uno, otro) => uno - otro));
  });

  it('escribe los nombres del programa como código, sin las marcas', () => {
    expect(dibujo).toContain('<code>main</code>');
    expect(dibujo).not.toContain('`');
  });
});
