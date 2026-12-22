import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-del-texto-al-programa/lamina.ts';
import {
  ARCHIVOS,
  estadoDelPaso,
  INICIAL,
  montaje,
} from '#contenido/laminas/lam-del-texto-al-programa/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const leer = (ruta: string): string =>
  readFileSync(new URL(`../../ejemplos/leer-un-programa/${ruta}`, import.meta.url), 'utf8');

/** Lo que escribió GCC al ejecutar el ejemplo, de donde salen los tamaños y los sitios del dibujo. */
const medido = leer('etapas/resultados.json');

describe('la lámina sale de lo que se ha medido', () => {
  it('con el mismo programa que enseña el capítulo', () => {
    expect(leer('etapas/particulas.c')).toBe(leer('particulas/particulas.c'));
  });

  it('el largo de cada hoja es el tamaño de su archivo', () => {
    for (const { nombre, bytes } of ARCHIVOS) expect(medido).toContain(`${String(bytes)} ${nombre}\\n`);
  });

  it('la tira encendida está donde está la llamada', () => {
    const enElTexto = ARCHIVOS.slice(0, 3).map(({ llamada }) => llamada.en);
    for (const byte of enElTexto) expect(medido).toMatch(new RegExp(`(?:^|\\\\n|")${String(byte)}:`, 'u'));
    expect(medido).toContain('e8 00 00 00 00');
    expect(medido).toContain('e8 64 fe ff ff');
  });

  it('las cifras de las fichas son las del dibujo', () => {
    for (const { pieza, bytes } of ARCHIVOS) {
      const cifra = lamina.piezas.find(({ id }) => id === pieza)?.cifras?.[0]?.valor;
      expect(cifra?.replace('\u202F', '')).toBe(`${String(bytes)} bytes`);
    }
  });
});

/** Dónde empieza y cuánto ocupa en el archivo una sección, según `readelf`. */
function seccion(nombre: string): readonly [number, number] {
  const [, desde = '', cuanto = ''] =
    new RegExp(`\\] ${nombre.replaceAll('.', '\\.')} +\\w+ +[0-9a-f]+ ([0-9a-f]+) ([0-9a-f]+)`, 'u').exec(
      medido,
    ) ?? [];
  return [parseInt(desde, 16), parseInt(cuanto, 16)];
}

describe('los trozos del ejecutable y del objeto', () => {
  const trozo = (id: string) => ARCHIVOS.flatMap(({ trozos }) => trozos).find((uno) => uno.id === id);

  it('el relleno es lo que hay entre un trozo cargado y el siguiente', () => {
    const cargados = [...medido.matchAll(/LOAD +0x([0-9a-f]+) 0x[0-9a-f]+ 0x[0-9a-f]+ 0x([0-9a-f]+)/gu)].map(
      ([, desde = '', cuanto = '']) => ({ desde: parseInt(desde, 16), cuanto: parseInt(cuanto, 16) }),
    );
    expect(cargados).toHaveLength(4);
    const huecos = cargados.slice(1).map(({ desde }, i) => {
      const anterior = cargados[i];
      return anterior === undefined ? Number.NaN : desde - anterior.desde - anterior.cuanto;
    });
    const relleno = huecos.reduce((suma, hueco) => suma + hueco, 0);
    const cifra = lamina.piezas
      .find(({ id }) => id === 'ejecutable')
      ?.cifras?.find(({ nombre }) => nombre === 'Relleno');
    expect(cifra?.valor).toBe(`${String(relleno)} bytes, casi la mitad`);
    expect(relleno / 16_104).toBeCloseTo(0.5, 1);
  });

  it('la lista de huecos está donde dice el objeto y tiene dieciocho líneas', () => {
    const [desde, cuanto] = seccion('.rela.text');
    expect([trozo('notas')?.desde, trozo('notas')?.hasta]).toEqual([desde, desde + cuanto]);
    expect(cuanto / 24).toBe(18);
  });

  it('la parada empieza en `.plt` y el arranque, en `.text`', () => {
    expect(trozo('parada')?.desde).toBe(seccion('.plt')[0]);
    expect([trozo('parada')?.hasta, trozo('arranque')?.desde]).toEqual([
      seccion('.text')[0],
      seccion('.text')[0],
    ]);
  });
});

const [ANCHO, ALTO, FONDO] = [0, 1, 2] as const;

/** Si un hilo recto pasa por dentro de una caja. */
function atraviesa(
  hilo: Extract<Solido, { readonly hasta: V3 }>,
  caja: Extract<Solido, { readonly mide: V3 }>,
): boolean {
  return Array.from({ length: 501 }, (_, i) => i / 500).some((t) => {
    const en = (eje: 0 | 1 | 2): number => hilo.en[eje] + (hilo.hasta[eje] - hilo.en[eje]) * t;
    return (
      Math.abs(en(ANCHO) - caja.en[ANCHO]) < caja.mide[ANCHO] / 2 + hilo.radio &&
      Math.abs(en(FONDO) - caja.en[FONDO]) < caja.mide[FONDO] / 2 + hilo.radio &&
      en(ALTO) < caja.en[ALTO] + caja.mide[ALTO]
    );
  });
}

describe('el montaje', () => {
  it('el camino de la llamada pasa por el hueco de cada arco', () => {
    const { solidos } = montaje(INICIAL);
    const hilos = solidos.flatMap((uno) =>
      uno.forma === 'hilo' && uno.id.startsWith('camino-') ? [uno] : [],
    );
    const patas = solidos.flatMap((uno) => (uno.forma === 'caja' && uno.id.includes('-pata-') ? [uno] : []));
    expect([hilos.length, patas.length]).toEqual([12, 8]);
    for (const hilo of hilos)
      for (const pata of patas) expect(atraviesa(hilo, pata), `${hilo.id} y ${pata.id}`).toBe(false);
  });

  it('la parada y el arranque no se tapan', () => {
    const caja = (id: string) =>
      montaje(INICIAL).solidos.flatMap((uno) => (uno.id === id && uno.forma === 'caja' ? [uno] : []))[0];
    const [parada, arranque] = [caja('trozo-parada'), caja('trozo-arranque')];
    const entre = (parada?.en[ANCHO] ?? 0) - (arranque?.en[ANCHO] ?? 0);
    expect(entre).toBeGreaterThan(((parada?.mide[ANCHO] ?? 0) + (arranque?.mide[ANCHO] ?? 0)) / 2);
  });

  it('cada paso de los recorridos habla de algo que está dibujado en ese momento', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const [paso, { pieza }] of pasos.entries())
        expect(montaje(estadoDelPaso(id, paso)).solidos.map((uno) => uno.pieza)).toContain(pieza);
  });

  it('el hueco aparece antes de que el enlazador lo rellene', () => {
    expect([4, 6].map((paso) => estadoDelPaso('una-llamada', paso).hechas)).toEqual([3, 4]);
  });

  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(INICIAL).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('cada etapa añade una hoja y no quita nada', () => {
    let antes: readonly string[] = [];
    for (const hechas of [0, 1, 2, 3, 4, 5] as const) {
      const nombres = montaje({ hechas }).solidos.map(({ id }) => id);
      expect(new Set(nombres).size).toBe(nombres.length);
      expect(nombres).toEqual(expect.arrayContaining([...antes]));
      expect(nombres.filter((id) => id.startsWith('hoja-'))).toHaveLength(Math.min(5, hechas + 1));
      antes = nombres;
    }
  });
});
