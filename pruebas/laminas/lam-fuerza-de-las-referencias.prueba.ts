/** Lo que contesta cada referencia, contra lo que imprime `Fuerzas.java`, y por qué se cae la foto cuando se cae. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-fuerza-de-las-referencias/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-fuerza-de-las-referencias/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-fuerza-de-las-referencias/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const PIEZAS = ['fuerte', 'blanda', 'debil', 'fantasma', 'cola', 'cleaner'] as const;
type Pieza = (typeof PIEZAS)[number];
const en = (pieza: Pieza): Estado => estadoDelPaso('de-mas-a-menos', PIEZAS.indexOf(pieza));
const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return solido;
};
const NOMBRES = ['fuerte', 'blanda', 'débil', 'fantasma'];
/** Lo que se lee en las cuatro fichas, como lo escribe el programa. */
const contestan = (estado: Estado): string =>
  ['fuerte', 'blanda', 'debil', 'fantasma']
    .map((cual, i) => {
      const [nombre, da] = (el(cual, estado).impresos ?? []).map(({ texto }) => texto);
      expect(nombre).toBe(NOMBRES[i]);
      return `${nombre ?? ''}: ${da ?? ''}`;
    })
    .join(', ');
const salida = readFileSync('ejemplos/limites-del-recolector/referencias/resultados.json', 'utf8');
const renglon = (empieza: string): string =>
  salida
    .split('\\n')
    .find((uno) => uno.includes(empieza))
    ?.replace(/^.*?(?=fuerte:)/u, '') ?? '';
const lejos = ([x, y, z]: V3, [a, b, c]: V3): number => Math.hypot(x - a, y - b, z - c);

describe('lo que contesta cada una', () => {
  it('con las cuatro puestas, lo mismo que en el programa recién empezado', () => {
    expect(renglon('recién creadas')).toContain(`${contestan(REPOSO)}, en la cola: no`);
    expect(contestan(en('fuerte'))).toBe(contestan(REPOSO));
  });

  it('cuando ha faltado memoria, las que no son fuertes dan `null`, como en el programa', () => {
    const sinLaFuerte = (texto: string): string => texto.slice(texto.indexOf('blanda:'));
    expect(renglon('tras llenar la memoria')).toContain(
      `${sinLaFuerte(contestan(en('debil')))}, en la cola: sí`,
    );
  });

  it('al soltar la fuerte, la blanda y la débil todavía la dan', () => {
    expect(contestan(en('blanda'))).toBe('fuerte: null, blanda: está, débil: está, fantasma: null');
  });
});

describe('lo que sujeta cada una', () => {
  const alto = (estado: Estado): number => el('foto', estado).en[1];

  it('la foto baja un poco al perder la fuerte, y se cae al perder la blanda', () => {
    expect(alto(en('fuerte'))).toBe(alto(REPOSO));
    expect(alto(en('blanda'))).toBeLessThan(alto(en('fuerte')));
    expect(alto(en('debil'))).toBeLessThan(alto(en('blanda')) - 2);
  });

  it('la fantasma apunta a la foto y no llega a tocarla', () => {
    for (const estado of [REPOSO, en('fuerte'), en('blanda')]) {
      const foto = el('foto', estado);
      const puntos = montaje(estado).solidos.filter(({ id }) => id.startsWith('fantasma/punto'));
      expect(puntos.length).toBeGreaterThan(2);
      const cerca = Math.min(...puntos.map((punto) => lejos(punto.en, foto.en)));
      expect(cerca).toBeGreaterThan('mide' in foto ? foto.mide[0] / 2 : NaN);
    }
  });

  it('la fantasma pasa a la cola, y de ahí al hilo que limpia', () => {
    const [arriba, enLaCola, alFinal] = [en('fantasma'), en('cola'), en('cleaner')].map(
      (estado) => el('fantasma', estado).en,
    );
    expect(enLaCola?.[1]).toBeLessThan((arriba?.[1] ?? 0) - 2);
    expect(alFinal?.[0]).toBeGreaterThan((enLaCola?.[0] ?? 0) + 1);
  });
});

it('en cada paso se enciende la pieza de la que se habla', () => {
  const encendidas = lamina.recorridos[0]?.pasos.map(({ pieza }) => {
    const suya = PIEZAS.find((una) => una === pieza) ?? 'fuerte';
    const suyas = montaje(en(suya)).solidos.filter(({ luz = 0 }) => luz > 0.6);
    return [...new Set(suyas.map((solido) => solido.pieza))];
  });
  expect(encendidas).toEqual(PIEZAS.map((pieza) => [pieza]));
});
