import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-regiones-de-la-mpu/estado.ts';
import { mesaDeLaMpu } from '#dominio/instrumentos/ins-regiones-de-la-mpu/instrumento.ts';
import {
  defectoDeSitio,
  FIN_DE_SRAM,
  principioDeLosPuntos,
  SRAM,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import { conSuPieza, grupoDe, guardadaEn, loEscrito, lupaDe, pasosDelPrograma } from './lupa.ts';

const { motor } = mesaDeLaMpu;
const DEL_CAPITULO: Configuracion = { caja: SRAM, quietas: 0x20000800, pila: 0x20002000, guardia: null };
const CON_REGION: Configuracion = {
  ...DEL_CAPITULO,
  guardia: { numero: 0, base: 0x20000820, tamano: 32, permiso: 'nada', ejecutable: false },
};

/** El estado al cabo de unos pasos, con lo que ha pasado en el último y cómo estaba antes. */
function tras(configuracion: Configuracion, pasos: number) {
  let estado = motor.iniciar(configuracion);
  let anterior: Estado = estado;
  let sucesos: ReturnType<typeof motor.reducir>['sucesos'] = [];
  for (let dados = 0; dados < pasos; dados++) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    anterior = estado;
    ({ estado, sucesos } = motor.reducir(estado, accion));
  }
  return { estado, anterior, sucesos };
}

const nombres = (configuracion: Configuracion, pasos = 0): readonly string[] =>
  lupaDe(tras(configuracion, pasos).estado).map(({ nombre }) => nombre);

test('la lupa va de la última partícula a la región, con lo más bajo abajo', () => {
  expect(nombres(CON_REGION)).toEqual([
    'región 0',
    '24 bytes libres',
    'quietas',
    'partícula 255',
    'partícula 254',
  ]);
  expect(nombres(DEL_CAPITULO)).toEqual(['56 bytes libres', 'quietas', 'partícula 255', 'partícula 254']);
});

test('cada renglón dice en qué columna de la primera fila de la pantalla empieza', () => {
  expect(lupaDe(tras(CON_REGION, 0).estado).map(({ columna }) => columna)).toEqual([40, 16, 8, 0, null]);
});

test('la partícula 255 se queda a cero, y luego en la casilla 1', () => {
  const bytes = (pasos: number) =>
    lupaDe(tras(DEL_CAPITULO, pasos).estado)
      .find(({ nombre }) => nombre === 'partícula 255')
      ?.bytes.join(' ');
  expect(bytes(0)).toBe('·· ·· ·· ·· ·· ·· ·· ··');
  expect(bytes(1)).toBe('3f 00 00 00 ff ff ff ff');
  expect(bytes(3)).toBe('00 00 00 00 00 00 00 00');
  expect(bytes(6)).toBe('01 00 00 00 00 00 00 00');
});

test('si la pantalla empieza por debajo de la SRAM, ahí no hay memoria', () => {
  const abajo: Configuracion = { caja: 0x20001800, quietas: 0x200017fc, pila: 0x200017f8, guardia: null };
  const lupa = lupaDe(tras(abajo, 0).estado);
  expect(lupa.map(({ nombre, columna }) => [nombre, columna])).toEqual([
    ['56 bytes libres', 16],
    ['no hay memoria', 0],
    ['no hay memoria', null],
  ]);
});

test('de varias partículas seguidas se ve la primera, y las demás van juntas', () => {
  const encima: Configuracion = { caja: 0x20000400, quietas: SRAM, pila: 0x20001c08, guardia: null };
  // La pantalla empieza en 0x20000400, justo donde la caja.
  expect(nombres(encima)).toEqual(['partícula 8', 'partículas 1 a 7', 'partícula 0', '8 bytes libres']);
});

const sitio = (minimo: number, maximo: number, salto: number) =>
  fc.integer({ min: minimo / salto, max: maximo / salto }).map((cual) => cual * salto);
const configuracion = fc
  .record({
    caja: sitio(SRAM, FIN_DE_SRAM - 2048, 4),
    quietas: sitio(SRAM, FIN_DE_SRAM - 4, 4),
    pila: sitio(SRAM + 8, FIN_DE_SRAM, 8),
    guardia: fc.constantFrom(CON_REGION.guardia, null),
  })
  .filter((una) => defectoDeSitio(una) === null);

propiedad.prop([configuracion])(
  'la lupa enseña 80 bytes seguidos, sin saltarse ninguno, en pocos renglones',
  (una) => {
    const lupa = lupaDe(motor.iniciar(una)).toReversed();
    let direccion = principioDeLosPuntos(una.pila) - 8;
    for (const { desde, bytes, duenos } of lupa) {
      expect(desde).toBe(direccion);
      expect(duenos).toHaveLength(bytes.length);
      direccion += bytes.length;
    }
    expect(direccion).toBe(principioDeLosPuntos(una.pila) + 72);
    expect(lupa.length).toBeLessThanOrEqual(8);
  },
);

test('las partículas se señalan de ocho en ocho', () => {
  const [, , , una, otra] = lupaDe(tras(CON_REGION, 0).estado);
  expect([una, otra].map((renglon) => (renglon === undefined ? null : grupoDe(CON_REGION, renglon)))).toEqual(
    [248, 248],
  );
  const [region] = lupaDe(tras(CON_REGION, 0).estado);
  expect(region === undefined ? 0 : grupoDe(CON_REGION, region)).toBeNull();
});

test('en cada paso se sabe qué bytes se han escrito', () => {
  const escritos = (pasos: number) => loEscrito(tras(DEL_CAPITULO, pasos));
  expect(escritos(0)).toEqual([]);
  expect(escritos(1)).toEqual([{ desde: SRAM, cuantos: 2048 }]);
  expect(escritos(2)).toEqual([{ desde: 0x20001ff8, cuantos: 8 }]);
  expect(escritos(3)).toEqual([{ desde: 0x200007f8, cuantos: 8 }]);
  expect(escritos(6)).toEqual([{ desde: 0x200007f8, cuantos: 1 }]);
});

test('el programa dice qué ha hecho, qué está a medias y dónde se ha parado', () => {
  const como = (una: Configuracion, pasos: number) =>
    pasosDelPrograma(tras(una, pasos).estado).map((paso) => paso.como);
  expect(como(CON_REGION, 0)).toEqual(['espera', 'espera', 'espera', 'espera', 'espera']);
  expect(como(CON_REGION, 2)).toEqual(['hecho', 'hecho', 'espera', 'espera', 'espera']);
  expect(como(CON_REGION, 3)).toEqual(['hecho', 'hecho', 'a medias', 'espera', 'espera']);
  expect(como(CON_REGION, 5)).toEqual(['hecho', 'hecho', 'falla', 'espera', 'espera']);
  expect(como(DEL_CAPITULO, 20)).toEqual(['hecho', 'hecho', 'hecho', 'hecho', 'hecho']);
});

test('cada renglón es de la pieza que está ahí, y ninguna sale dos veces', () => {
  const piezas = (una: Configuracion) => conSuPieza(tras(una, 0).estado).map(({ pieza }) => pieza);
  expect(piezas(CON_REGION)).toEqual(['region-0', null, 'quietas', 'particulas-248', 'particulas-248']);
  // La región cae en medio de las ocho primeras partículas, y se señalan con el trozo de abajo.
  const partida: Configuracion = {
    caja: 0x20000410,
    quietas: SRAM,
    pila: 0x20001c18,
    guardia: { numero: 0, base: 0x20000420, tamano: 32, permiso: 'nada', ejecutable: false },
  };
  expect(piezas(partida)).toEqual([
    'particulas-8',
    null,
    null,
    'region-0',
    'particulas-0',
    'particulas-0',
    null,
  ]);
});

test('lo que no se ve en la lupa se busca en la hoja o dentro de su pieza', () => {
  const { estado } = tras(CON_REGION, 0);
  expect(guardadaEn('particulas-248', estado)).toBeNull();
  expect(guardadaEn('particulas-0', estado)).toBe('caja');
  expect(guardadaEn('fila-0', estado)).toBeNull();
  expect(guardadaEn('fila-7', estado)).toBe('puntos');
  expect(guardadaEn('quietas', estado)).toBeNull();
});

test('solo se marca la partícula que ha cambiado', () => {
  const malas = (pasos: number) =>
    conSuPieza(tras(DEL_CAPITULO, pasos).estado)
      .filter(({ mal }) => mal)
      .map(({ nombre }) => nombre);
  expect(malas(2)).toEqual([]);
  expect(malas(3)).toEqual(['partícula 255']);
});
