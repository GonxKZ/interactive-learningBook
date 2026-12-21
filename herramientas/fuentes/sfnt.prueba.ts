/**
 * Los valores esperados salen de leer los mismos archivos con fontTools 4.65, no de este código.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import subsetFont from 'subset-font';
import {
  abrirSfnt,
  caracteres,
  conNombres,
  ejes,
  escribirSfnt,
  leerNombres,
  medir,
  sumaDeControl,
} from './sfnt.ts';
import type { Sfnt } from './sfnt.ts';

const leer = (ruta: string): Uint8Array =>
  new Uint8Array(readFileSync(new URL(`../../node_modules/${ruta}`, import.meta.url)));
const charis = (): Sfnt => abrirSfnt(leer('@fontsource/charis/files/charis-latin-400-normal.woff'));
const iosevka = (): Sfnt => abrirSfnt(leer('@fontsource/iosevka/files/iosevka-latin-400-normal.woff'));

/** Un SFNT bien formado suma 0xB1B0AFBA, y cada tabla suma lo que dice su registro. */
function comprobarSumas(bytes: Uint8Array): void {
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  expect(sumaDeControl(bytes)).toBe(0xb1b0afba);
  const cuantas = vista.getUint16(4);
  for (let i = 0; i < cuantas; i++) {
    const registro = 12 + i * 16;
    const etiqueta = String.fromCharCode(...bytes.subarray(registro, registro + 4));
    const desplazamiento = vista.getUint32(registro + 8);
    const longitud = vista.getUint32(registro + 12);
    expect(desplazamiento % 4, etiqueta).toBe(0);
    const tabla = bytes.slice(desplazamiento, desplazamiento + longitud);
    if (etiqueta === 'head') tabla.fill(0, 8, 12);
    expect(sumaDeControl(tabla), etiqueta).toBe(vista.getUint32(registro + 4));
  }
}

describe('abrir una fuente', () => {
  it('desempaqueta un WOFF con todas sus tablas y el tamaño que declara', () => {
    const fuente = charis();
    expect(fuente.tablas.size).toBe(18);
    expect([...fuente.tablas.keys()]).toContain('Silt');
    expect(escribirSfnt(fuente).length).toBe(878_076);
  });

  it('rechaza lo que no es una fuente y lo que viene cortado', () => {
    expect(() => abrirSfnt(new TextEncoder().encode('wOF2 y lo que sea'))).toThrow(/WOFF2/u);
    expect(() => abrirSfnt(new TextEncoder().encode('%PDF-1.7'))).toThrow(/no es una fuente/u);
    expect(() =>
      abrirSfnt(leer('@fontsource/charis/files/charis-latin-400-normal.woff').slice(0, 300)),
    ).toThrow(/cortad/u);
  });
});

describe('escribir una fuente', () => {
  it('deja las tablas en orden, alineadas y con sus sumas de control', () => {
    const bytes = escribirSfnt(charis());
    const vista = new DataView(bytes.buffer);
    expect(vista.getUint32(0)).toBe(0x00010000);
    expect([vista.getUint16(4), vista.getUint16(6), vista.getUint16(8), vista.getUint16(10)]).toEqual([
      18, 256, 4, 32,
    ]);
    const etiquetas = Array.from({ length: 18 }, (_, i) =>
      String.fromCharCode(...bytes.subarray(12 + i * 16, 16 + i * 16)),
    );
    expect(etiquetas).toEqual([...etiquetas].sort());
    comprobarSumas(bytes);
  });

  it('vuelve a leer exactamente lo que escribió', () => {
    const fuente = iosevka();
    const releida = abrirSfnt(escribirSfnt(fuente));
    expect([...releida.tablas.keys()]).toEqual([...fuente.tablas.keys()].sort());
    for (const [etiqueta, tabla] of fuente.tablas) {
      if (etiqueta !== 'head') expect(releida.tablas.get(etiqueta), etiqueta).toEqual(tabla);
    }
  });
});

describe('nombres', () => {
  it('lee los nombres en UTF-16 y en Mac Roman', () => {
    const nombres = leerNombres(iosevka());
    expect(nombres).toContainEqual({
      plataforma: 3,
      codificacion: 1,
      idioma: 0x409,
      id: 1,
      texto: 'Iosevka',
    });
    expect(nombres).toContainEqual({ plataforma: 1, codificacion: 0, idioma: 0, id: 4, texto: 'Iosevka' });
  });

  it('cambia la familia sin tocar el aviso de copyright ni la licencia', () => {
    const original = charis();
    const renombrada = conNombres(
      original,
      new Map([
        [1, 'Estratos Texto'],
        [4, 'Estratos Texto'],
        [6, 'EstratosTexto-Regular'],
      ]),
    );
    const nombres = leerNombres(renombrada);
    const de = (id: number): readonly string[] => nombres.filter((n) => n.id === id).map((n) => n.texto);
    expect(de(1)).toEqual(['Estratos Texto']);
    expect(de(4)).toEqual(['Estratos Texto']);
    expect(de(6)).toEqual(['EstratosTexto-Regular']);
    expect(de(0)).toEqual(['Copyright (c) 1997-2025 SIL Global']);
    expect(de(2)).toEqual(['Regular']);
    expect(de(13)[0]).toMatch(/^Copyright \(c\) 1997-2025 SIL Global/u);
    for (const [etiqueta, tabla] of original.tablas) {
      if (etiqueta !== 'name') expect(renombrada.tablas.get(etiqueta), etiqueta).toBe(tabla);
    }
    comprobarSumas(escribirSfnt(renombrada));
  });

  it('quita los identificadores que se le piden y deja los demás', () => {
    const original = leerNombres(charis());
    const sinMarca = leerNombres(conNombres(charis(), new Map([[7, null]])));
    expect(original.some((n) => n.id === 7)).toBe(true);
    expect(sinMarca).toEqual(original.filter((n) => n.id !== 7));
  });

  it('borra los registros antiguos de Mac de los nombres que cambia y añade los que falten', () => {
    const renombrada = conNombres(
      iosevka(),
      new Map([
        [1, 'Estratos Código'],
        [25, 'EstratosCodigo'],
      ]),
    );
    const nombres = leerNombres(renombrada);
    expect(nombres.filter((n) => n.id === 1)).toEqual([
      { plataforma: 3, codificacion: 1, idioma: 0x409, id: 1, texto: 'Estratos Código' },
    ]);
    expect(nombres.filter((n) => n.id === 25)).toEqual([
      { plataforma: 3, codificacion: 1, idioma: 0x409, id: 25, texto: 'EstratosCodigo' },
    ]);
    expect(nombres).toContainEqual({ plataforma: 1, codificacion: 0, idioma: 0, id: 2, texto: 'Regular' });
    const ordenados = nombres.map((n) => [n.plataforma, n.codificacion, n.idioma, n.id]);
    expect(ordenados).toEqual([...ordenados].sort((a, b) => a.reduce((d, x, i) => d || x - (b[i] ?? 0), 0)));
  });
});

describe('medidas', () => {
  it('lee las métricas verticales y los anchos de Charis', () => {
    const medidas = medir(charis());
    expect(medidas.unidadesPorEm).toBe(2048);
    expect([medidas.ascendente, medidas.descendente, medidas.separacion]).toEqual([2200, 500, 0]);
    expect([medidas.alturaX, medidas.alturaMayusculas]).toEqual([987, 1374]);
    expect(Array.from('ae Má0ñ€', (letra) => medidas.ancho(letra.codePointAt(0) ?? 0))).toEqual([
      1042, 1004, 600, 1794, 1042, 1153, 1161, 1153,
    ]);
    expect(medidas.ancho(0x1f600)).toBeUndefined();
  });

  it('usa las métricas tipográficas cuando la fuente lo pide', () => {
    const medidas = medir(iosevka());
    expect(medidas.unidadesPorEm).toBe(1000);
    expect([medidas.ascendente, medidas.descendente, medidas.separacion]).toEqual([965, 285, 0]);
    expect(medidas.ancho(0x61)).toBe(500);
  });
});

describe('cobertura y ejes', () => {
  it('lista los caracteres que la fuente tiene', () => {
    const cobertura = caracteres(charis());
    expect(cobertura.size).toBe(2660);
    expect(cobertura.has(0x3bb)).toBe(true);
    expect(cobertura.has(0x3b5)).toBe(false);
  });

  it('lee los ejes de una fuente variable y no ve ninguno en una estática', async () => {
    const archivo = abrirSfnt(
      await subsetFont(
        Buffer.from(leer('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')),
        'Hola',
        {
          targetFormat: 'sfnt',
        },
      ),
    );
    expect(ejes(archivo)).toEqual([
      { etiqueta: 'wght', minimo: 100, defecto: 600, maximo: 900 },
      { etiqueta: 'wdth', minimo: 62, defecto: 100, maximo: 125 },
    ]);
    expect(ejes(charis())).toEqual([]);
  });
});
