import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeTornasol } from '#dominio/instrumentos/ins-pruebas-de-tornasol/instrumento.ts';
import type {
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-pruebas-de-tornasol/instrumento.ts';
import { BARRERAS, MODELOS } from '#dominio/instrumentos/ins-pruebas-de-tornasol/tornasol.ts';
import type { IdPrueba } from '#dominio/instrumentos/ins-pruebas-de-tornasol/tornasol.ts';
import {
  arcoDe,
  atadurasDe,
  cableDe,
  centroDe,
  fuenteDe,
  muestrasDe,
  seAdelanta,
  tarjetasDe,
  textoDe,
  viajesDe,
} from './geometria.ts';

const { iniciar, reducir, examinar } = mesaDeTornasol.motor;
const alternativas = mesaDeTornasol.motor.alternativas ?? (() => []);

const SIN = [null, null, null, null] as const;
const tras = (
  configuracion: Configuracion,
  ids: readonly string[],
): { estado: Estado; sucesos: readonly Suceso[] } =>
  ids.reduce<{ estado: Estado; sucesos: readonly Suceso[] }>(({ estado }, pon) => reducir(estado, { pon }), {
    estado: iniciar(configuracion),
    sucesos: [],
  });
const tarjeta = (estado: Estado, id: string) => {
  const cual = tarjetasDe(estado.prueba).find((una) => una.id === id);
  if (cual === undefined) throw new Error(`No hay ningún acceso ${id}.`);
  return cual;
};

const DOS_CEROS: Configuracion = { prueba: 'dos-ceros', modelo: 'tso', barreras: SIN };
const CADA_UNO: Configuracion = { prueba: 'cada-uno-la-suya', modelo: 'tso', barreras: SIN };

describe('las tarjetas', () => {
  it('van seguidas, hilo por hilo, en el orden de su programa', () => {
    const { prueba } = iniciar({ ...DOS_CEROS, prueba: 'cuatro' });
    expect(
      tarjetasDe(prueba).map(({ pieza, acceso, columna }) => `${columna} ${pieza} ${textoDe(acceso)}`),
    ).toEqual([
      '0 hilo-0/acceso-0 x = 1',
      '1 hilo-1/acceso-0 y = 1',
      '2 hilo-2/acceso-0 r1 = x',
      '3 hilo-2/acceso-1 r2 = y',
      '4 hilo-3/acceso-0 r3 = y',
      '5 hilo-3/acceso-1 r4 = x',
    ]);
  });

  it('el cable va de su columna a su lugar en la fila, y el arco une dos columnas', () => {
    expect(centroDe(1, 4)).toBe(37.5);
    expect(cableDe(1, 0, 4)).toBe('M37.5 0C37.5 55 12.5 45 12.5 100');
    expect(arcoDe(1, 0, 2)).toBe('M75 100C75 45 25 45 25 100');
    expect(arcoDe(2, 0, 3)).toContain(' 5 ');
  });
});

describe('las ataduras', () => {
  const enCorto = (configuracion: Configuracion, ids: readonly string[] = []): readonly string[] =>
    atadurasDe(tras(configuracion, ids).estado).map(
      ({ antes, despues, suelta }) => `${antes.id} ${despues.id}${suelta ? ' suelta' : ''}`,
    );

  it('son las del modelo: en x86 la lectura se puede adelantar a la escritura', () => {
    expect(enCorto(DOS_CEROS)).toEqual([]);
    expect(enCorto({ ...DOS_CEROS, modelo: 'sc' })).toEqual(['0.0 0.1', '1.0 1.1']);
    expect(enCorto({ ...DOS_CEROS, barreras: ['completa', null] })).toEqual(['0.0 0.1']);
  });

  it('se sueltan cuando entra el de antes', () => {
    expect(enCorto({ ...DOS_CEROS, modelo: 'sc' }, ['0.0'])).toEqual(['0.0 0.1 suelta', '1.0 1.1']);
  });

  it('se ve quién ha pasado delante de otro de su hilo', () => {
    const quienes = (ids: readonly string[]): readonly string[] => {
      const { estado } = tras(DOS_CEROS, ids);
      return tarjetasDe(estado.prueba)
        .filter((una) => seAdelanta(estado, una))
        .map(({ id }) => id);
    };
    expect(quienes([])).toEqual([]);
    expect(quienes(['0.1'])).toEqual(['0.1']);
    expect(quienes(['0.1', '1.0', '1.1', '0.0'])).toEqual(['0.1']);
  });
});

describe('de dónde sale cada valor', () => {
  it('de la escritura que ya está en la fila, o de ninguna', () => {
    const { estado } = tras(DOS_CEROS, ['0.1', '1.0', '0.0', '1.1']);
    expect(fuenteDe(estado, tarjeta(estado, '0.1'))).toBeNull();
    expect(fuenteDe(estado, tarjeta(estado, '1.1'))?.id).toBe('0.0');
    expect(fuenteDe(estado, tarjeta(estado, '0.0'))).toBeNull();
    expect(muestrasDe(estado)).toEqual([
      { registro: 'r1', busca: 0, leido: 0 },
      { registro: 'r2', busca: 0, leido: 1 },
    ]);
  });

  it('un hilo ve su escritura aunque no haya salido', () => {
    const { estado, sucesos } = tras(CADA_UNO, ['0.1']);
    expect(fuenteDe(estado, tarjeta(estado, '0.1'))?.id).toBe('0.0');
    expect(viajesDe(sucesos, estado)).toMatchObject([
      { desde: 'hilo-0/acceso-0', hacia: 'resultado', que: 'r1 = 1' },
    ]);
  });

  it('el 0 del principio sale de la fila, y al escribir no viaja nada', () => {
    const lee = tras(DOS_CEROS, ['0.1']);
    expect(viajesDe(lee.sucesos, lee.estado)).toMatchObject([{ desde: 'fila', que: 'r1 = 0' }]);
    const escribe = tras(DOS_CEROS, ['0.0']);
    expect(viajesDe(escribe.sucesos, escribe.estado)).toEqual([]);
  });
});

describe('en cualquier fila', () => {
  const PRUEBAS: readonly IdPrueba[] = [
    'dos-ceros',
    'aviso',
    'del-futuro',
    'misma-direccion',
    'cada-uno-la-suya',
    'cuatro',
  ];
  const barrera = fc.option(fc.constantFrom(...BARRERAS), { nil: null });
  const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
    prueba: fc.constantFrom(...PRUEBAS),
    modelo: fc.constantFrom(...MODELOS),
    barreras: fc.array(barrera, { minLength: 4, maxLength: 4 }),
  });

  conPropiedades.prop([configuraciones, fc.infiniteStream(fc.nat(5))])(
    'el valor que se dibuja es el que da el modelo, y solo se adelanta quien no está atado',
    (configuracion, dados) => {
      let antes = iniciar(configuracion);
      for (let posibles = alternativas(antes); posibles.length > 0; posibles = alternativas(antes)) {
        const accion = posibles[Number(dados.next().value) % posibles.length];
        if (accion === undefined) return;
        const { estado: luego, sucesos } = reducir(antes, accion);
        const muestras = new Map(muestrasDe(luego).map(({ registro, leido }) => [registro, leido]));
        for (const una of tarjetasDe(luego.prueba)) {
          expect(examinar(luego, una.pieza)?.padre).toBe(
            luego.fila.includes(una.id) ? 'fila' : `hilo-${una.hilo}`,
          );
          if (una.acceso.clase === 'escribe') continue;
          const leido = luego.fila.includes(una.id) ? (fuenteDe(luego, una) === null ? 0 : 1) : null;
          expect(muestras.get(una.acceso.registro)).toBe(leido);
        }
        for (const { desde, hacia } of viajesDe(sucesos, luego)) {
          expect(examinar(antes, desde)).not.toBeNull();
          expect(examinar(luego, hacia)).not.toBeNull();
        }
        for (const { despues, suelta } of atadurasDe(luego)) {
          if (!suelta) expect(luego.fila).not.toContain(despues.id);
        }
        antes = luego;
      }
      expect(antes.fila).toHaveLength(tarjetasDe(antes.prueba).length);
      expect(
        tarjetasDe(antes.prueba).some((una) => seAdelanta(antes, una)) && configuracion.modelo === 'sc',
      ).toBe(false);
    },
  );
});
