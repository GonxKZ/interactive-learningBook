/** La escalera por la que baja la clase, contra la ficha y contra lo que enseña el capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-carga-de-una-clase/lamina.ts';
import { estadoDelPaso, montaje, PUNTO, REPOSO } from '#contenido/laminas/lam-carga-de-una-clase/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-carga-de-una-clase/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay «${id}»`);
  return solido;
};
const textos = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));
const pasosDe = (recorrido: string): readonly { readonly pieza: string; readonly texto: string }[] =>
  lamina.recorridos?.find(({ id }) => id === recorrido)?.pasos ?? [];
const enElPaso = (recorrido: string, pieza: string): Estado =>
  estadoDelPaso(
    recorrido,
    pasosDe(recorrido).findIndex((paso) => paso.pieza === pieza),
  );
const camino = (pieza: string): Estado => enElPaso('el-camino-entero', pieza);
/** Un hilo que no se ha tendido mide casi nada. */
const largo = (id: string, estado: Estado): number => {
  const hilo = el(id, estado);
  if (hilo.forma !== 'hilo') throw new RangeError(`«${id}» no es un hilo`);
  return Math.hypot(...hilo.hasta.map((uno, i) => uno - (hilo.en[i] ?? 0)));
};

describe('los bytes', () => {
  it('son los 749 de `Punto.class`, y se dibuja uno de cada siete', () => {
    expect(PUNTO).toHaveLength(749);
    expect(
      PUNTO.slice(0, 8)
        .map((uno) => uno.toString(16).padStart(2, '0'))
        .join(''),
    ).toBe('cafebabe00000041');
    const fichas = montaje(REPOSO).solidos.filter(({ id }) => /^byte\/\d+$/u.test(id));
    expect(fichas.length * 7).toBe(749);
    expect(textos(REPOSO)).toContain('749 bytes');
    expect(pasosDe('el-camino-entero').find(({ pieza }) => pieza === 'bytes')?.texto).toContain('749 bytes');
  });

  it('la tabla lleva una por cada constante del archivo', () => {
    const cuantas = (PUNTO[8] ?? 0) * 256 + (PUNTO[9] ?? 0) - 1;
    expect(montaje(REPOSO).solidos.filter(({ id }) => id.startsWith('tabla/'))).toHaveLength(cuantas);
  });
});

describe('el camino entero', () => {
  it('la pregunta sube de un cargador a otro, y solo baja el de la aplicación', () => {
    expect(largo('pregunta/platform', camino('nombre'))).toBeLessThan(0.1);
    expect(largo('pregunta/app', camino('cargadores/aplicacion'))).toBeGreaterThan(0.5);
    expect(largo('pregunta/bootstrap', camino('cargadores/aplicacion'))).toBeLessThan(0.1);
    expect(largo('pregunta/bootstrap', camino('cargadores/arranque'))).toBeGreaterThan(0.5);
    expect(largo('entrega/bytes', camino('cargadores/arranque'))).toBeLessThan(0.1);
    expect(largo('entrega/bytes', camino('bytes'))).toBeGreaterThan(0.5);
  });

  it('la clase baja un escalón en cada etapa', () => {
    const sitios = ['clase', 'verificar', 'preparar', 'inicializar', 'lista'].map(
      (pieza): V3 => el('clase', camino(pieza)).en,
    );
    for (const [i, [, y, z]] of sitios.entries()) {
      const antes = sitios[i - 1];
      if (antes === undefined) continue;
      expect(y).toBeLessThan(antes[1]);
      expect(z).toBeGreaterThan(antes[2]);
    }
    expect(el('clase', REPOSO).en).toEqual(sitios.at(-1));
  });

  it('`creados` nace en la preparación con un 0, y el primer `new` lo pone a 1', () => {
    const creados = (estado: Estado): string | undefined =>
      textos(estado).find((texto) => texto.startsWith('creados'));
    expect(creados(camino('verificar'))).toBeUndefined();
    expect(creados(camino('preparar'))).toBe('creados 0');
    expect(creados(camino('inicializar'))).toBe('creados 0');
    expect(creados(camino('lista'))).toBe('creados 1');
    expect(readFileSync('ejemplos/jvm/cargadores/Punto.java', 'utf8')).toMatch(/static int creados;/u);
  });
});

describe('dónde puede fallar', () => {
  it('en cada sitio se lee el nombre del error del que habla el paso', () => {
    const pasos = pasosDe('donde-puede-fallar');
    expect(pasos).toHaveLength(6);
    for (const [i, { texto }] of pasos.entries()) {
      const dichos = [...texto.matchAll(/`(\w+(?:Error|Exception))`/gu)].map(([, nombre]) => nombre);
      const escritos = textos(estadoDelPaso('donde-puede-fallar', i)).filter((uno) =>
        /Error|Exception/u.test(uno),
      );
      expect(escritos).toHaveLength(1);
      expect(dichos).toContain(escritos[0]);
    }
    expect(textos(REPOSO).some((uno) => /Error|Exception/u.test(uno))).toBe(false);
  });

  it('sin el archivo no hay bytes, y con uno de otra versión los hay y no hay clase', () => {
    const fichas = (estado: Estado): number =>
      montaje(estado).solidos.filter(
        ({ id, ...solido }) => /^byte\/\d+$/u.test(id) && 'mide' in solido && solido.mide[0] > 0.2,
      ).length;
    const [sinArchivo, otraVersion] = ['bytes', 'clase'].map((pieza) =>
      enElPaso('donde-puede-fallar', pieza),
    );
    if (sinArchivo === undefined || otraVersion === undefined) throw new RangeError('Faltan pasos');
    expect(fichas(sinArchivo)).toBe(0);
    expect(fichas(otraVersion)).toBe(107);
    expect(textos(otraVersion)).toContain('clase');
    expect(el('clase', otraVersion)).toMatchObject({ mide: [0.4, 0.1, 0.4] });
  });

  it('la estropeada acaba en otro sitio, y solo queda su nombre', () => {
    const rota = enElPaso('donde-puede-fallar', 'estropeada');
    expect(el('clase', rota).en[0]).toBeGreaterThan(el('clase', REPOSO).en[0] + 5);
    expect(textos(rota).some((uno) => uno.startsWith('creados'))).toBe(false);
  });
});
