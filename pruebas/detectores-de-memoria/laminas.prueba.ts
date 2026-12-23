/** Las láminas y la disección del capítulo: sin cabos sueltos, con los datos de los programas y a escala. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import informe from '#contenido/disecciones/dis-informe-de-asan.ts';
import sombra from '#contenido/laminas/lam-memoria-sombra-de-asan/lamina.ts';
import {
  ACCESOS,
  BYTES,
  INICIAL as SIN_ACCESO,
  LECTURAS,
  POR_GRUPO,
  SOMBRA,
  TRAMOS,
  montaje as montajeDeLaSombra,
} from '#contenido/laminas/lam-memoria-sombra-de-asan/montaje.ts';
import detectores from '#contenido/laminas/lam-que-ve-cada-detector/lamina.ts';
import { DETECTORES, ERRORES, loVe } from '#contenido/laminas/lam-que-ve-cada-detector/matriz.ts';
import {
  INICIAL as TODOS,
  montaje as montajeDeLosDetectores,
  quienLoPara,
} from '#contenido/laminas/lam-que-ve-cada-detector/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { avisa, bloqueDe, valorDeSombra } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const salidaDe = (ejemplo: string, paso: string): string => {
  const direccion = new URL(
    `../../ejemplos/detectores-de-memoria/${ejemplo}/resultados.json`,
    import.meta.url,
  );
  const { pasos } = guardado.parse(JSON.parse(readFileSync(direccion, 'utf8')));
  return pasos.find(({ id }) => id === paso)?.salida ?? '';
};

const piezasDe = ({ solidos }: Montaje): ReadonlySet<string | undefined> =>
  new Set(solidos.map(({ pieza }) => pieza));
const idsDe = ({ solidos }: Montaje): readonly string[] => solidos.map(({ id }) => id);
const todasLas = ({ piezas }: Lamina): ReadonlySet<string> => new Set(piezas.map(({ id }) => id));

describe('las anatomías del capítulo', () => {
  it.each([
    ['dis-informe-de-asan', informe],
    ['lam-memoria-sombra-de-asan', sombra],
    ['lam-que-ve-cada-detector', detectores],
  ])('%s no deja cabos sueltos', (_, anatomia) => {
    expect(defectosDeAnatomia(anatomia)).toEqual([]);
  });

  it('las láminas no remiten a ninguna que no exista', () => {
    expect(defectosDeLaminas([sombra, detectores])).toEqual([]);
  });
});

describe('la memoria sombra', () => {
  const DOS_BLOQUES = { bytes: 13, bloques: 2, vida: 'vivo' } as const;
  /** El primer byte del bloque está en el 16, detrás de su zona roja. */
  const PRIMERO = 16;

  it('dibuja todas las piezas, y ninguna dos veces', () => {
    const entero = montajeDeLaSombra(SIN_ACCESO);
    expect(piezasDe(entero)).toEqual(todasLas(sombra));
    expect(new Set(idsDe(entero)).size).toBe(entero.solidos.length);
  });

  it('los tramos suman 64 bytes, y hay un byte de sombra por cada ocho', () => {
    expect(TRAMOS.reduce((suma, { bytes }) => suma + bytes, 0)).toBe(BYTES);
    expect(SOMBRA).toHaveLength(BYTES / POR_GRUPO);
  });

  it('los seis primeros bytes de sombra son los que escribió el programa', () => {
    const escritos = SOMBRA.slice(0, 6).map(({ valor }) => valor);
    expect(salidaDe('sombra', 'gcc')).toContain(`vivo: ${escritos.join(' ')}`);
  });

  it('el modelo del instrumento da los mismos valores, menos los del bloque liberado', () => {
    const delModelo = SOMBRA.slice(0, 6).map((_, grupo) =>
      valorDeSombra(DOS_BLOQUES, grupo * POR_GRUPO - PRIMERO)
        .toString(16)
        .padStart(2, '0'),
    );
    expect(delModelo).toEqual(SOMBRA.slice(0, 6).map(({ valor }) => valor));
    expect(bloqueDe(DOS_BLOQUES, 48 - PRIMERO)).toBe(1);
  });

  it('las lecturas del bloque vivo acaban como dice la lámina', () => {
    const acaba = (acceso: 'pasa' | 'avisa'): boolean => {
      const { desde, bytes } = LECTURAS[acceso];
      const enElBloque = { desde: desde - PRIMERO, tamano: bytes } as const;
      return avisa(valorDeSombra(DOS_BLOQUES, enElBloque.desde), enElBloque);
    };
    expect(acaba('pasa')).toBe(false);
    expect(acaba('avisa')).toBe(true);
  });

  it('el hilo de una lectura pasa por la cuenta antes de llegar a la sombra', () => {
    for (const acceso of ACCESOS) {
      const hilos = (avance: number): readonly string[] =>
        idsDe(montajeDeLaSombra({ acceso, avance })).filter((id) => id.startsWith('hilo-a-la-'));
      expect(hilos(0)).toEqual(['hilo-a-la-cola']);
      expect(hilos(0.4)).toEqual(['hilo-a-la-cola', 'hilo-a-la-cuenta']);
      expect(hilos(1)).toEqual(['hilo-a-la-cola', 'hilo-a-la-cuenta', 'hilo-a-la-sombra']);
    }
  });
});

describe('lo que ve cada detector', () => {
  it('es lo que escribió el programa', () => {
    const [titulos = '', ...filas] = salidaDe('matriz', 'probar').trimEnd().split('\n');
    expect(titulos.trim().split(/\s+/u).slice(1)).toEqual(DETECTORES.map(({ nombre }) => nombre));
    const medido = filas.map((fila) => {
      const [error = '', ...celdas] = fila.trim().split(/\s{2,}/u);
      return [error, celdas.map((celda) => celda === 'lo ve')];
    });
    expect(medido).toEqual(ERRORES.map(({ id }) => [id, DETECTORES.map((uno) => loVe(uno.id, id))]));
  });

  it('dibuja todas las piezas, y ninguna dos veces', () => {
    const entero = montajeDeLosDetectores(TODOS);
    expect(piezasDe(entero)).toEqual(todasLas(detectores));
    expect(new Set(idsDe(entero)).size).toBe(entero.solidos.length);
  });

  it('cada hoja tiene una ventana por cada error que no ve', () => {
    const { solidos } = montajeDeLosDetectores(TODOS);
    for (const { id } of DETECTORES) {
      const hoja = solidos.find((solido) => solido.id === `hoja-${id}`);
      expect(hoja?.forma === 'hoja' ? hoja.hoja.huecos?.length : null, id).toBe(
        ERRORES.filter((error) => !loVe(id, error.id)).length,
      );
    }
  });

  it('sin detectores pasan todos, y con todos pasan los que no ve ninguno', () => {
    expect(ERRORES.every(({ id }) => quienLoPara(id, []) === null)).toBe(true);
    expect(ERRORES.filter(({ id }) => quienLoPara(id, TODOS.puestos) === null)).toEqual(
      ERRORES.filter(({ id }) => DETECTORES.every((uno) => !loVe(uno.id, id))),
    );
  });
});
