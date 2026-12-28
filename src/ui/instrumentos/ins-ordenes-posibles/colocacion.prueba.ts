import { describe, expect, it } from 'vitest';
import type { Configuracion, IdExpresion } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { EXPRESIONES } from '#dominio/instrumentos/ins-ordenes-posibles/expresiones.ts';
import { buscar, empezar, evaluar } from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';
import { argumentosDe, colocacionDe, comoEsta, flechasDe, segmentosDe } from './colocacion.ts';

const esExpresion = (id: string): id is IdExpresion => id in EXPRESIONES;
const TODAS = Object.keys(EXPRESIONES).filter(esExpresion);

const hacer = (configuracion: Configuracion, ...cuales: readonly string[]) =>
  cuales.reduce((estado, cual) => {
    const una = buscar(configuracion, cual);
    return una === undefined ? estado : evaluar(estado, una).estado;
  }, empezar(configuracion));

describe('dónde va cada tarjeta', () => {
  it.each(TODAS)('en %s están todas, dentro de la rejilla y sin pisarse', (expresion) => {
    const { columnas, filas, sitios } = colocacionDe(expresion);
    const ocupadas = new Set<string>();
    for (const { id } of EXPRESIONES[expresion].evaluaciones) {
      const sitio = sitios[id];
      expect(sitio, id).toBeDefined();
      if (sitio === undefined) continue;
      expect(sitio.fila).toBeLessThan(filas);
      expect(sitio.columna + sitio.ancho).toBeLessThanOrEqual(columnas);
      for (let columna = sitio.columna; columna < sitio.columna + sitio.ancho; columna++) {
        const casilla = `${columna} ${sitio.fila}`;
        expect(ocupadas.has(casilla), casilla).toBe(false);
        ocupadas.add(casilla);
      }
    }
  });
});

describe('las flechas', () => {
  it.each(TODAS)(
    'en %s salen de cada una hacia las que la esperan, y caen encima de ellas o a su lado',
    (expresion) => {
      const { sitios } = colocacionDe(expresion);
      for (const edicion of ['cpp14', 'cpp17'] as const) {
        const flechas = flechasDe({ expresion, edicion });
        const esperas = EXPRESIONES[expresion].evaluaciones.flatMap(({ id, tras, trasDesde17 = [] }) =>
          [...tras, ...(edicion === 'cpp17' ? trasDesde17 : [])].map((otra) => `${otra} ${id}`),
        );
        expect(flechas.map(({ desde, hacia }) => `${desde} ${hacia}`).toSorted()).toEqual(esperas.toSorted());
        for (const { desde, hacia, sentido, filas } of flechas) {
          const [sale, llega] = [sitios[desde], sitios[hacia]];
          if (sale === undefined || llega === undefined) throw new Error('una flecha sin sitio');
          if (sentido === 'abajo') {
            expect(llega.fila - sale.fila).toBe(filas);
            expect(filas).toBeGreaterThan(0);
            // La de abajo ocupa la columna de la que sale, así que la flecha puede bajar recta.
            const centro = sale.columna + sale.ancho / 2;
            expect(centro).toBeGreaterThan(llega.columna);
            expect(centro).toBeLessThan(llega.columna + llega.ancho);
          } else {
            expect(llega.fila).toBe(sale.fila);
            expect(llega.columna - sale.columna).toBe(sentido === 'derecha' ? 1 : -1);
          }
        }
      }
    },
  );

  it('desde C++17, contar va antes que crear la casilla, y está a su derecha', () => {
    const entreLasDos = (edicion: 'cpp14' | 'cpp17') =>
      flechasDe({ expresion: 'casilla', edicion }).filter(({ sentido }) => sentido !== 'abajo');
    expect(entreLasDos('cpp14')).toEqual([]);
    expect(entreLasDos('cpp17')).toEqual([
      { desde: 'contar', hacia: 'crear', sentido: 'izquierda', filas: 0 },
    ]);
  });
});

describe('cómo está cada una', () => {
  const DOS = { expresion: 'dos-recursos', edicion: 'cpp14' } as const;

  it('puede ir, espera, ya está o no llegará a hacerse', () => {
    expect(comoEsta(hacer(DOS), 'pedir')).toEqual({ como: 'puede', lugar: 0 });
    expect(comoEsta(hacer(DOS), 'entregar')).toEqual({ como: 'espera', lugar: 0 });
    expect(comoEsta(hacer(DOS, 'pedir', 'g'), 'g')).toEqual({ como: 'hecha', lugar: 2 });
    expect(comoEsta(hacer(DOS, 'pedir', 'g'), 'entregar')).toEqual({ como: 'nunca', lugar: 0 });
  });
});

describe('los argumentos', () => {
  const DOS = { expresion: 'dos-incrementos', edicion: 'cpp17' } as const;
  const como = (configuracion: Configuracion, ...cuales: readonly string[]) =>
    argumentosDe(hacer(configuracion, ...cuales)).map((uno) => uno.como);

  it('abarcan todas sus tarjetas', () => {
    expect(argumentosDe(hacer(DOS))).toEqual([
      { numero: 1, como: 'entero', columna: 0, ancho: 1, fila: 0, filas: 2 },
      { numero: 2, como: 'entero', columna: 1, ancho: 1, fila: 0, filas: 2 },
    ]);
    expect(argumentosDe(hacer({ expresion: 'puntos', edicion: 'cpp17' }))).toEqual([]);
  });

  it('desde C++17, el que se ha empezado se queda abierto hasta que se acaba', () => {
    expect(como(DOS, 'sube-2')).toEqual(['entero', 'abierto']);
    expect(como(DOS, 'sube-2', 'pasa-2')).toEqual(['entero', 'entero']);
    expect(como({ ...DOS, edicion: 'cpp14' }, 'sube-2')).toEqual(['suelto', 'suelto']);
  });
});

describe('los trozos de la línea', () => {
  it('son la línea entera, y cada uno sabe de quién es', () => {
    for (const expresion of TODAS) {
      const trozos = segmentosDe(expresion);
      expect(trozos.map(({ texto }) => texto).join('')).toBe(EXPRESIONES[expresion].linea);
    }
    expect(segmentosDe('dos-incrementos').map(({ texto, de }) => [texto, de])).toEqual([
      ['ver', ['ver']],
      ['(', []],
      ['++', ['sube-1']],
      ['i', ['sube-1', 'pasa-1']],
      [', ', []],
      ['++', ['sube-2']],
      ['i', ['sube-2', 'pasa-2']],
      [');', []],
    ]);
  });
});
