/** Los dos mapas dibujan las relaciones de su lámina: ni una más ni una menos. */
import { describe, expect, it } from 'vitest';
import lenguajes from '#contenido/laminas/lam-mapa-no-lineal-de-lenguajes/lamina.ts';
import * as deLenguajes from '#contenido/laminas/lam-mapa-no-lineal-de-lenguajes/montaje.ts';
import oficios from '#contenido/laminas/lam-mapa-de-especialidades/lamina.ts';
import * as deOficios from '#contenido/laminas/lam-mapa-de-especialidades/montaje.ts';

const ultimo = (id: string): string => id.split('/').at(-1) ?? id;

describe('lam-mapa-no-lineal-de-lenguajes', () => {
  const { solidos } = deLenguajes.montaje(deLenguajes.REPOSO);

  it('hay un hilo por cada cosa que uno tomó de otro', () => {
    const dibujados = solidos.flatMap(({ id }) =>
      id.endsWith('/punta') ? [id.slice(0, -'/punta'.length)] : [],
    );
    const contados = lenguajes.relaciones.map(({ desde, hacia }) => `${ultimo(desde)}-${ultimo(hacia)}`);
    expect(dibujados.sort()).toEqual(contados.sort());
  });

  it('los hilos que enciende un paso existen, y los que llegan a Rust son todos los suyos', () => {
    const enCada = lenguajes.recorridos.flatMap(({ id, pasos }) =>
      pasos.map((_, i) => deLenguajes.estadoDelPaso(id, i).hilos),
    );
    const todos = new Set(solidos.map(({ id }) => id.split('/')[0]));
    expect(enCada.flat().filter((hilo) => !todos.has(hilo))).toEqual([]);
    const final = deLenguajes.estadoDelPaso('lo-que-tomo-rust', 6).hilos;
    const suyos = lenguajes.relaciones.filter(({ hacia }) => hacia === 'desde-2000/rust');
    expect([...final].sort()).toEqual(suyos.map(({ desde }) => `${ultimo(desde)}-rust`).sort());
  });
});

describe('lam-mapa-de-especialidades', () => {
  const { solidos } = deOficios.montaje(deOficios.REPOSO);

  it('en cada bandeja están los capítulos que le hacen falta', () => {
    const puestos = solidos.flatMap(({ id, pieza }) => {
      const [oficio = '', capitulo = '', parte] = id.split('/');
      return parte === undefined && pieza === `capitulos/${capitulo}` ? [`${capitulo} → ${oficio}`] : [];
    });
    const hacenFalta = oficios.relaciones
      .filter(({ desde }) => desde.startsWith('capitulos/'))
      .map(({ desde, hacia }) => `${ultimo(desde)} → ${hacia}`);
    expect(puestos.sort()).toEqual(hacenFalta.sort());
  });

  it('en el estante está el original de cada uno', () => {
    const originales = solidos.flatMap(({ id }) =>
      id.startsWith('original-') ? [id.slice('original-'.length)] : [],
    );
    const capitulos = oficios.piezas.filter(({ padre }) => padre === 'capitulos').map(({ id }) => ultimo(id));
    expect(originales.sort()).toEqual(capitulos.sort());
  });
});
