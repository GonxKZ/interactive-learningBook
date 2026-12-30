/** Las reglas del anillo se cumplen en cada paso, y los números que se ven son los que daría `anillo.hpp`. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  hastaDonde,
  laOrden,
  loQueHay,
  MOMENTOS,
  SECUENCIAS,
  sitioDe,
  TAMANO,
} from '../../contenido/laminas/lam-anillo-del-disruptor/anillo.ts';
import type { Momento } from '../../contenido/laminas/lam-anillo-del-disruptor/anillo.ts';
import lamina from '../../contenido/laminas/lam-anillo-del-disruptor/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '../../contenido/laminas/lam-anillo-del-disruptor/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-anillo-del-disruptor/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const DONDE = 'ejemplos/colas-y-contrapresion/anillo';
const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
/** Lo que hay escrito en un sólido, también si es una hoja. */
const letrasDe = (estado: Estado, id: string): readonly string[] => {
  const uno = solidosDe(estado).find((solido) => solido.id === id);
  if (uno === undefined) return [];
  const suyos = uno.forma === 'hoja' ? (uno.hoja.impresos ?? []) : (uno.impresos ?? []);
  return suyos.map(({ texto }) => texto);
};
const todos: readonly (readonly [string, Momento])[] = Object.entries(MOMENTOS);

describe('lam-anillo-del-disruptor', () => {
  it('cada número va al sitio que dice el programa', () => {
    const salida = readFileSync(`${DONDE}/resultados.json`, 'utf8');
    const dichos = [...salida.matchAll(/la (\d+) va al (\d)\./gu)];
    expect(dichos.length).toBeGreaterThan(5);
    for (const [, numero = '', sitio = ''] of dichos) expect(sitioDe(Number(numero))).toBe(Number(sitio));
  });

  it.each(todos)('en «%s» nadie pasa de donde puede', (_, momento) => {
    const { rellena, cursor, diario, copia, cuentas } = momento;
    expect(diario).toBeLessThanOrEqual(cursor);
    expect(copia).toBeLessThanOrEqual(cursor);
    expect(cuentas).toBeLessThanOrEqual(Math.min(diario, copia));
    expect([cursor, cursor + 1]).toContain(rellena);
    expect(rellena).toBeLessThanOrEqual(hastaDonde(momento));
  });

  it.each(todos)('en «%s» no se ha pisado ninguna que falte por aplicar', (_, momento) => {
    const hay = loQueHay(momento);
    expect(hay.map(sitioDe)).toEqual(Array.from({ length: TAMANO }, (_, sitio) => sitio));
    for (let numero = momento.cuentas + 1; numero <= momento.rellena; numero += 1)
      expect(hay).toContain(numero);
  });

  it('los números de los pasos son los que dice su texto', () => {
    const [orden, lleno] = lamina.recorridos;
    const texto = (cual: number): string =>
      `${orden?.pasos[cual]?.texto ?? ''} ${lleno?.pasos[cual]?.texto ?? ''}`;
    expect(texto(0)).toContain(`Va por la ${String(MOMENTOS.mira.cuentas)}`);
    expect(texto(1)).toContain(`la ${String(MOMENTOS.sigue.cursor)}`);
    expect(texto(2)).toContain(
      `La ${String(hastaDonde(MOMENTOS.espera) + 1)} iría al sitio 2, donde está la 10`,
    );
    expect(loQueHay(MOMENTOS.espera)[2]).toBe(10);
  });

  it('en la memoria se lee lo mismo que en la espiral', () => {
    for (const cual of SECUENCIAS)
      expect(letrasDe(REPOSO, `linea/${cual}/0`)).toEqual([String(MOMENTOS.todo[cual])]);
    expect(letrasDe(REPOSO, 'productor/sigue')).toEqual(['ahora, la 14']);
    expect(letrasDe(REPOSO, 'sitio/5')).toEqual(['13', '5']);
    expect(letrasDe(REPOSO, 'centro')).toEqual(['13 & 7', '= 5']);
  });

  it('hasta que no pasa la copia, su campo guarda lo del mensaje anterior de ese sitio', () => {
    expect(laOrden(13, MOMENTOS.todo)).toEqual({ numero: 13, importe: 13, apuntada_en: 13, copiada_en: 5 });
    expect(laOrden(13, MOMENTOS.mira)).toEqual({ numero: 5, importe: 5, apuntada_en: 5, copiada_en: 5 });
    const orden = readFileSync(`${DONDE}/rombo.cpp`, 'utf8');
    expect(orden).toContain('o.numero = n; o.importe = n % 100;');
    expect(orden).toContain('o.copiada_en = n;');
    const enElPaso = (cual: number) => letrasDe(estadoDelPaso('una-orden', cual), 'linea/copiada_en/0');
    expect([3, 4].map(enElPaso)).toEqual([['5'], ['13']]);
  });

  it('cada secuencia es una línea de 64 bytes, y la orden, tres', () => {
    const ocho = solidosDe(REPOSO).filter(({ id }) => id.startsWith('linea/'));
    const deUna = (fila: string): number =>
      ocho
        .filter(({ id }) => id.startsWith(`linea/${fila}/`))
        .reduce((suma, { copias }) => suma + (copias?.cuantas[0] ?? 1), 0);
    for (const fila of [...SECUENCIAS, 'numero', 'apuntada_en', 'copiada_en'])
      expect(8 * deUna(fila)).toBe(64);
  });
});
