import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import { mesaDeLasEtiquetas } from '#dominio/instrumentos/ins-etiquetas-de-memoria/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-etiquetas-de-memoria/motor.ts';
import { bitsDe, granosDibujados, historialDe, sitiosDePunteros, usoDe, veredicto } from './geometria.ts';
import { escribirGuion, leerGuion } from './guion.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDeLasEtiquetas;

function escena(id: string): Configuracion {
  const suya = escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return suya.configuracion;
}

interface Momento {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function pasos(configuracion: Configuracion, cuantos: number): Momento {
  let momento: Momento = { estado: motor.iniciar(configuracion), sucesos: [] };
  for (let paso = 0; paso < cuantos; paso += 1) {
    const accion = motor.siguiente(momento.estado);
    if (accion === null) break;
    momento = motor.reducir(momento.estado, accion);
  }
  return momento;
}

const cuantosDe = (estado: Estado, como: string): readonly number[] =>
  granosDibujados(estado, null).map(({ bytes }) => bytes.filter((uno) => uno === como).length);

describe('la memoria', () => {
  it('24 bytes ocupan dos granos y sobran los ocho últimos', () => {
    const { estado } = pasos(escena('pasarse-por-poco'), 2);
    expect(cuantosDe(estado, 'suyo')).toEqual([16, 8, 16, 0, 0, 0, 0, 0]);
    expect(cuantosDe(estado, 'sobra')).toEqual([0, 8, 0, 0, 0, 0, 0, 0]);
  });

  it('marca el byte que se acaba de usar en el grano en el que cae', () => {
    const marcas = [3, 4, 5, 6].map((paso) => {
      const { estado, sucesos } = pasos(escena('pasarse-por-poco'), paso);
      const uso = usoDe(sucesos);
      const grano = granosDibujados(estado, uso).findIndex(({ usado }) => usado !== null);
      return [grano, granosDibujados(estado, uso)[grano]?.usado, uso === null ? null : veredicto(uso)];
    });
    expect(marcas).toEqual([
      [1, 7, 'bien'],
      [1, 8, 'calla'],
      [1, 15, 'calla'],
      [2, 0, 'avisa'],
    ]);
  });

  it('los agujeros de una etiqueta son sus cuatro bits', () => {
    const leer = (bits: readonly boolean[]) => bits.reduce((suma, uno) => suma * 2 + (uno ? 1 : 0), 0);
    for (let etiqueta = 0; etiqueta < 16; etiqueta += 1) expect(leer(bitsDe(etiqueta))).toBe(etiqueta);
  });
});

describe('los punteros y la cuenta', () => {
  it('guardan sitio para los que se van a pedir, y no más', () => {
    const libre = escena('libre');
    for (let paso = 0; paso <= 3; paso += 1)
      expect(sitiosDePunteros(pasos(libre, paso).estado)).toHaveLength(3);
    const { estado } = motor.reducir(pasos(libre, 3).estado, { tipo: 'pedir', bytes: 16 });
    expect(sitiosDePunteros(estado)).toHaveLength(4);
  });

  it('el historial tiene una marca por cada uso equivocado', () => {
    const viejo = escena('el-puntero-viejo');
    const { estado } = pasos(viejo, viejo.guion.length);
    expect(historialDe(estado)).toHaveLength(12);
  });
});

describe('lo que se mueve', () => {
  const recorrido = (paso: number) => {
    const { sucesos } = pasos(escena('pasarse-por-poco'), paso);
    return viajes({ sucesos }).map(({ desde, hacia }) => `${desde} → ${hacia}`);
  };

  it('al pedir, la etiqueta va de la memoria al puntero, y al usarlo vuelve', () => {
    expect(recorrido(1)).toEqual(['memoria/grano-1 → punteros/a']);
    expect(recorrido(3)).toEqual(['punteros/a → memoria/grano-2']);
  });

  it('un uso equivocado llega además a la cuenta', () => {
    expect(recorrido(4)).toEqual(['punteros/a → memoria/grano-2', 'memoria/grano-2 → cuenta']);
  });

  it('solo se ofrece reutilizar un sitio que esté libre', () => {
    const { estado } = pasos(escena('libre'), 3);
    const tipos = (suyo: Estado) => accionesDelLector(suyo).map(({ tipo }) => tipo);
    expect(tipos(estado)).toEqual(['liberar']);
    const liberado = motor.reducir(estado, { tipo: 'liberar', puntero: 'A' }).estado;
    expect(tipos(liberado)).toEqual(['reutilizar', 'usar', 'liberar']);
    const ocupado = motor.reducir(liberado, { tipo: 'pedir', bytes: 24 }).estado;
    expect(tipos(ocupado)).toEqual(['liberar']);
  });
});

describe('el guion escrito a mano', () => {
  it('lo que se escribe se vuelve a leer igual', () => {
    for (const { configuracion } of escenarios)
      expect(leerGuion(escribirGuion(configuracion.guion))).toEqual(configuracion.guion);
  });

  it('da igual escribirlo en mayúsculas o con renglones vacíos', () => {
    const esperado: readonly Accion[] = [
      { tipo: 'pedir', bytes: 24 },
      { tipo: 'usar', puntero: 'A', byte: -1 },
    ];
    expect(leerGuion('PIDE 24\n\n  usa a -1 ')).toEqual(esperado);
  });

  it.each([
    ['pide 0', 'del 1 al 128'],
    ['pide 129', 'del 1 al 128'],
    ['usa A', 'no se entiende'],
    ['libera A 3', 'no se entiende'],
    ['reutiliza Z', 'puntero Z'],
    ['usa A 128', 'hasta el 127'],
    ['pinta A', 'no se entiende'],
    [Array.from({ length: 41 }, () => 'pide 16').join('\n'), 'Caben 40'],
  ])('«%s» dice qué está mal', (escrito, dice) => {
    const leido = leerGuion(escrito);
    expect('error' in leido ? leido.error : '').toContain(dice);
  });
});
