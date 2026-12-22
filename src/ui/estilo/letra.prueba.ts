/**
 * La letra publicada coincide con lo que se pide: cada archivo de letra.css existe en public/fuentes,
 * ninguno sobra, la letra esencial cabe en su presupuesto y su licencia va al lado.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHIVOS_DE_LETRA, LETRA_ESENCIAL } from './letra.ts';

const PUBLICO = new URL('../../../public/', import.meta.url);
const CSS = readFileSync(new URL('./letra.css', import.meta.url), 'utf8');
const enCss = [...CSS.matchAll(/url\('([^']+)'\)/gu)].map(([, ruta]) => ruta);
const publicados = readdirSync(new URL('fuentes/', PUBLICO)).filter((nombre) => nombre.endsWith('.woff2'));
const bytes = (ruta: string): number => statSync(new URL(`.${ruta}`, PUBLICO)).size;

describe('letra publicada', () => {
  it('cada archivo que pide letra.css está en public/fuentes, y no sobra ninguno', () => {
    expect(new Set(enCss)).toEqual(new Set(publicados.map((nombre) => `/fuentes/${nombre}`)));
    expect(new Set(ARCHIVOS_DE_LETRA.map(({ ruta }) => ruta))).toEqual(new Set(enCss));
  });

  it('la letra esencial es el núcleo de cada cara que se precarga y pesa menos de 120 kB', () => {
    for (const ruta of LETRA_ESENCIAL) expect(ruta).toMatch(/-nucleo\.[0-9a-f]{10}\.woff2$/u);
    const total = LETRA_ESENCIAL.reduce((suma, ruta) => suma + bytes(ruta), 0);
    expect(total).toBeLessThan(120_000);
  });

  it('cada familia lleva su licencia y su respaldo ajustado', () => {
    for (const archivo of ['texto', 'interfaz', 'codigo']) {
      const licencia = readFileSync(new URL(`fuentes/LICENCIA-estratos-${archivo}.txt`, PUBLICO), 'utf8');
      expect(licencia).toMatch(/SIL Open Font License/iu);
    }
    for (const familia of ['Estratos Texto', 'Estratos Interfaz', 'Estratos Código']) {
      expect(CSS).toContain(`font-family: '${familia} respaldo'`);
    }
  });

  it('el «+» del texto sale de la letra de la interfaz, sin pedir otro archivo: en la otra, «C++» se abre', () => {
    const regla = CSS.split('@font-face').find((texto) => texto.includes("font-family: 'Estratos Signos'"));
    expect(regla).toMatch(/unicode-range: U\+2B;/u);
    const archivo = /url\('([^']+)'\)/u.exec(regla ?? '')?.[1];
    expect(LETRA_ESENCIAL).toContain(archivo);
    expect(archivo).toContain('interfaz');
  });

  describe('los exponentes y los subíndices de cada letra salen de una sola', () => {
    const TOKENS = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
    const CIFRAS = Array.from('⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉₊₋');
    const caras = CSS.split('@font-face')
      .slice(1)
      .filter((regla) => regla.includes('url('))
      .map((regla) => {
        const valor = (propiedad: string): string =>
          new RegExp(`${propiedad}:\\s*([^;]+);`, 'u').exec(regla)?.[1]?.replaceAll("'", '') ?? '';
        const [desde = 0, hasta = desde] = valor('font-weight').split(' ').map(Number);
        const tramos = valor('unicode-range')
          .split(',')
          .map((tramo) =>
            tramo
              .trim()
              .slice(2)
              .split('-')
              .map((codigo) => Number.parseInt(codigo, 16)),
          );
        return {
          familia: valor('font-family'),
          estilo: valor('font-style'),
          desde,
          hasta,
          // De «estratos-texto-600-signos.1b98….woff2», la letra y el peso: «estratos-texto-600».
          letra: /fuentes\/(.+)-[a-z]+\.[0-9a-f]+\.woff2/u.exec(regla)?.[1] ?? '',
          tiene: (codigo: number) => tramos.some(([de = 0, a = de]) => de <= codigo && codigo <= a),
        };
      });

    it.each([
      ['prosa', 400, 'normal'],
      ['prosa', 400, 'italic'],
      ['prosa', 600, 'normal'],
      ['prosa', 600, 'italic'],
      ['interfaz', 400, 'normal'],
      ['interfaz', 500, 'normal'],
      ['interfaz', 600, 'normal'],
      ['interfaz', 700, 'normal'],
      ['codigo', 400, 'normal'],
    ] as const)('%s, %i, %s', (cual, peso, estilo) => {
      const pila = new RegExp(`--letra-${cual}:\\s*([^;]+);`, 'u').exec(TOKENS)?.[1] ?? '';
      const familias = pila.split(',').map((familia) => familia.trim().replaceAll("'", ''));
      const suyas = familias.flatMap((familia) =>
        caras.filter(
          (cara) =>
            cara.familia === familia && cara.estilo === estilo && cara.desde <= peso && peso <= cara.hasta,
        ),
      );
      const deDonde = CIFRAS.map(
        (cifra) =>
          suyas.find(({ tiene }) => tiene(cifra.codePointAt(0) ?? 0))?.letra ?? `a «${cifra}» le falta`,
      );
      expect([...new Set(deDonde)]).toHaveLength(1);
      expect(deDonde[0]).toMatch(/^estratos-/u);
    });
  });

  it('el texto se lee desde el principio y toma la letra del libro en cuanto llega', () => {
    const reglas = CSS.split('@font-face').slice(1);
    expect(reglas.length).toBeGreaterThan(0);
    for (const regla of reglas.filter((texto) => texto.includes('url('))) {
      expect(regla).toContain('font-display: swap');
    }
  });
});
