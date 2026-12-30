import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { ManifiestoDeEjemplo, Medicion } from './evidencia.ts';
import { conPalabrasDeHoy, defectosDeMedicion, resumir } from './medicion.ts';
import type { CarpetaDeMedicion } from './medicion.ts';

const manifiesto: ManifiestoDeEjemplo = {
  id: 'prueba/mide',
  titulo: 'Mide',
  archivos: ['mide.c'],
  pasos: [{ id: 'medir', titulo: 'Medir', orden: './mide', espera: { clase: 'exito' } }],
  determinista: false,
  medicion: {
    paso: 'medir',
    pregunta: '¿Cuánto tarda?',
    magnitud: 'Tiempo',
    unidad: 'ns',
    variable: 'Datos',
    amenazas: ['La máquina hacía otras cosas.'],
  },
};
const medidas: Medicion = {
  id: 'prueba/mide',
  huella: 'la-de-hoy',
  pregunta: '¿Tarda?',
  magnitud: 'Tiempo',
  unidad: 'ns',
  variable: 'Datos',
  entorno: {
    procesador: 'Zen 4',
    sistema: 'Linux',
    compilador: 'gcc 15.2',
    opciones: '-O2',
    aislamiento: 'ninguno',
    cargaInicial: 1,
    fecha: '2026-12-22',
  },
  series: [
    {
      nombre: 'una',
      puntos: [
        { x: 1, repeticiones: [31, 30.5, 31] },
        { x: 2, repeticiones: [16.25] },
      ],
    },
  ],
  amenazas: ['Otra.'],
};
const carpeta = (cambios: Partial<CarpetaDeMedicion> = {}): CarpetaDeMedicion => ({
  id: 'prueba/mide',
  manifiesto,
  medidas: { estado: 'leido', valor: medidas },
  huella: { valor: 'la-de-hoy', fuentes: { manifiesto: 'm', archivos: [] } },
  nombresDeLaMaquina: ['ana'],
  resultado: {
    estado: 'leido',
    valor: {
      id: 'prueba/mide',
      huella: 'otra',
      ejecutado: '2026-12-22T00:00:00.000Z',
      herramientas: {},
      pasos: [
        {
          id: 'medir',
          orden: './mide',
          codigoDeSalida: 0,
          senal: null,
          salida: '1 31.0 30.5 31.0\n2 16.25\n',
          errores: '',
        },
      ],
    },
  },
  ...cambios,
});
const con = (cambios: Partial<Medicion>): CarpetaDeMedicion =>
  carpeta({ medidas: { estado: 'leido', valor: { ...medidas, ...cambios } } });

describe('lo guardado', () => {
  it('si es lo que escribió el programa de hoy, no tiene defectos', () => {
    expect(defectosDeMedicion(carpeta())).toEqual([]);
  });

  it('un número que el programa no escribió se descubre, aunque se parezca a otro que sí', () => {
    const repetida = con({ series: [{ nombre: 'una', puntos: [{ x: 1, repeticiones: [30.5, 30.5] }] }] });
    expect(defectosDeMedicion(repetida)).toEqual([
      'medidas.json tiene una repetición que el paso «medir» no escribió, como 30.5: vuelve a guardar las repeticiones que escribe el paso «medir»',
    ]);
  });

  it('si han cambiado las fuentes, ya no vale', () => {
    const [defecto] = defectosDeMedicion(con({ huella: 'la-de-ayer' }));
    expect(defecto).toContain('es de una versión anterior del ejemplo');
  });

  it.each([
    [con({ id: 'prueba/otra' }), 'es de «prueba/otra»'],
    [carpeta({ medidas: { estado: 'falta' } }), 'falta medidas.json'],
    [carpeta({ medidas: { estado: 'ilegible', motivo: 'no es JSON' } }), 'no es JSON'],
    [con({ entorno: { ...medidas.entorno, sistema: 'Linux de ana' } }), 'el nombre «ana»'],
    [
      con({
        series: [
          {
            nombre: 'una',
            puntos: [
              { x: 1, repeticiones: [31] },
              { x: 1, repeticiones: [30.5] },
            ],
          },
        ],
      }),
      'dos puntos en el mismo sitio',
    ],
  ])('dice qué está mal: %#', (una, dice) => {
    expect(defectosDeMedicion(una).join('\n')).toContain(dice);
  });

  it('unas medidas que nadie pide sobran, y no pedirlas no es un defecto', () => {
    const { medicion: _, ...sinMedir } = manifiesto;
    expect(defectosDeMedicion(carpeta({ manifiesto: sinMedir }))[0]).toContain('no mide nada');
    expect(defectosDeMedicion(carpeta({ manifiesto: sinMedir, medidas: { estado: 'falta' } }))).toEqual([]);
  });

  it('las palabras son las del manifiesto y los números, los medidos', () => {
    const { pregunta, series } = conPalabrasDeHoy(medidas, manifiesto);
    expect(pregunta).toBe('¿Cuánto tarda?');
    expect(series).toBe(medidas.series);
  });
});

describe('la mediana y su intervalo', () => {
  it('con once repeticiones va de la segunda a la décima, con un 98,8 % de confianza', () => {
    const { mediana, intervalo } = resumir([11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6]);
    expect(mediana).toBe(6);
    expect(intervalo).toEqual({ desde: 2, hasta: 10, confianza: 1 - 24 / 2048 });
  });

  it('con quince, de la cuarta a la duodécima', () => {
    const { intervalo } = resumir([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(intervalo).toMatchObject({ desde: 4, hasta: 12 });
    expect(intervalo?.confianza).toBeCloseTo(0.9648, 4);
  });

  it('con cinco no se puede decir nada con esa confianza; con seis, sí', () => {
    expect(resumir([1, 2, 3, 4, 5]).intervalo).toBeNull();
    expect(resumir([1, 2, 3, 4, 5, 6]).intervalo).toMatchObject({ desde: 1, hasta: 6 });
  });

  it('con un número par, la mediana es el medio de las dos de en medio', () => {
    expect(resumir([4, 1, 3, 2]).mediana).toBe(2.5);
  });

  const repeticiones = fc
    .array(fc.double({ min: 0, max: 1e6, noNaN: true }), { minLength: 1, maxLength: 60 })
    .map(([primera = 0, ...otras]): [number, ...number[]] => [primera, ...otras]);

  test.prop([repeticiones])('la mediana está dentro del intervalo, y este dentro de lo medido', (unas) => {
    const { mediana, menor, mayor, intervalo } = resumir(unas);
    expect(mediana).toBeGreaterThanOrEqual(intervalo?.desde ?? menor);
    expect(mediana).toBeLessThanOrEqual(intervalo?.hasta ?? mayor);
    expect(intervalo?.desde ?? menor).toBeGreaterThanOrEqual(menor);
    expect(intervalo?.hasta ?? mayor).toBeLessThanOrEqual(mayor);
    expect(intervalo === null).toBe(unas.length < 6);
    if (intervalo !== null) expect(intervalo.confianza).toBeGreaterThanOrEqual(0.95);
  });
});
