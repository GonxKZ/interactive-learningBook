/**
 * Lo que dice el modelo es lo que pasa en un ext2 y en un ext3 de verdad: los ejemplos cortan las
 * escrituras en copias de una imagen y preguntan a e2fsck y a debugfs qué ha quedado.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import {
  dictaminar,
  encender,
  escriturasDe,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type {
  Configuracion,
  IdEscritura,
  Metodo,
  Nota,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const ruta = (ejemplo: string): string => `ejemplos/sobrevivir-a-un-apagon/${ejemplo}/resultados.json`;

function salida(ejemplo: string, paso: string): readonly string[] {
  const { pasos } = RESULTADOS.parse(JSON.parse(readFileSync(ruta(ejemplo), 'utf8')));
  return (pasos.find(({ id }) => id === paso)?.salida ?? '').trimEnd().split('\n');
}

const CONTENIDO: Readonly<Record<Nota, string>> = {
  antigua: 'antiguo',
  nueva: 'antiguo,moderno',
  'con-la-carta': 'antiguo,clave Ana: 4821',
  'con-ceros': 'antiguo,ceros',
  ilegible: '',
};

const con = (metodo: Metodo, conSuma = false): Configuracion => ({
  metodo,
  conSuma,
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
});

describe.skipIf(!existsSync(ruta('tres-escrituras')))('un ext2 sin diario', () => {
  test('en las ocho maneras de quedarse a medias', () => {
    const filas = salida('tres-escrituras', 'cortes').slice(1);
    expect(filas).toHaveLength(8);
    for (const fila of filas) {
      const [cuales = '', e2fsck, nota] = fila.split(/ {2,}|(?<=con errores) /u);
      const llegadas = escriturasDe(con('sin-diario'))
        .map(({ id }) => id)
        .filter((id) => cuales.split('+').includes(id));
      const dictamen = dictaminar(encender(con('sin-diario'), llegadas).disco);
      expect([
        cuales,
        dictamen.queja === 'ninguna' ? 'limpio' : 'con errores',
        CONTENIDO[dictamen.nota],
      ]).toEqual([cuales, e2fsck, nota]);
    }
  });
});

describe.skipIf(!existsSync(ruta('un-diario-de-verdad')))('un ext3 con su diario', () => {
  // El diario de verdad apunta también las cuentas de bloques libres, que en el modelo van con el mapa.
  const DE_VERDAD: Readonly<Record<string, IdEscritura>> = {
    'lista de lo que viene': 'lista',
    'copia del mapa': 'copia-mapa',
    'copia del inodo': 'copia-inodo',
    'copia de los datos': 'copia-datos',
    confirmación: 'confirmacion',
    'el mapa, en su sitio': 'mapa',
    'el inodo, en su sitio': 'inodo',
    'los datos, en su sitio': 'datos',
  };

  test('con un corte después de cada bloque', () => {
    const llegadas: IdEscritura[] = [];
    const filas = salida('un-diario-de-verdad', 'cortes');
    expect(filas).toHaveLength(12);
    for (const fila of filas) {
      const [contenido, corte = ''] = fila.split(/ +corte /u);
      const id = DE_VERDAD[corte.replace(/^tras el bloque \d+, /u, '')];
      if (id !== undefined) llegadas.push(id);
      const { disco } = encender(con('diario-completo'), llegadas);
      expect([corte, CONTENIDO[dictaminar(disco).nota]]).toEqual([corte, contenido]);
    }
    expect(llegadas).toHaveLength(8);
  });

  test('si la confirmación llega antes que la copia de los datos', () => {
    const llegadas: readonly IdEscritura[] = ['lista', 'copia-mapa', 'copia-inodo', 'confirmacion'];
    const [sinSuma, conSuma] = [false, true].map(
      (suma) => CONTENIDO[dictaminar(encender(con('diario-completo', suma), llegadas).disco).nota],
    );
    expect(salida('un-diario-de-verdad', 'desorden').slice(0, 2)).toEqual([
      `todo: ${sinSuma}`,
      `con-suma: ${conSuma}`,
    ]);
  });

  test('si el diario solo guarda metadatos', () => {
    const apuntado: readonly IdEscritura[] = ['lista', 'copia-mapa', 'copia-inodo', 'confirmacion'];
    const casos: readonly (readonly [Metodo, readonly IdEscritura[]])[] = [
      ['metadatos-sin-orden', apuntado],
      ['metadatos-ordenado', ['datos']],
      ['metadatos-ordenado', ['datos', ...apuntado]],
    ];
    const segunElModelo = casos.map(
      ([metodo, llegadas]) => CONTENIDO[dictaminar(encender(con(metodo), llegadas).disco).nota],
    );
    expect(
      salida('un-diario-de-verdad', 'metadatos').map((fila) => fila.replace(/^.*: +(?=antiguo)/u, '')),
    ).toEqual(segunElModelo);
  });
});
