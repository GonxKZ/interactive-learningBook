import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import { DIRECCION_MAXIMA, MAPA, regionDe, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import { cifrasDe, enLaFachada, PLANTAS, sitioDelBit, trozoDe, ventanasDe } from './edificio.ts';

const direccion = fc
  .oneof(
    fc.integer({ min: 0, max: DIRECCION_MAXIMA }),
    // Las que más enseñan están en los bordes de lo que hay.
    fc.constantFrom(
      ...[...MAPA, ...STM32F429].flatMap(({ desde, hasta }) => [desde, hasta, hasta + 1, desde - 1]),
    ),
  )
  .filter((numero) => numero >= 0 && numero <= DIRECCION_MAXIMA);

test('hay una planta por cada trozo del mapa, de la más alta a la más baja, y arriba viven dos', () => {
  expect(PLANTAS).toEqual([
    { regiones: ['bus-privado', 'fabricante'], pisos: 1 },
    { regiones: ['dispositivos-externos'], pisos: 2 },
    { regiones: ['ram-externa'], pisos: 2 },
    { regiones: ['perifericos'], pisos: 1 },
    { regiones: ['sram'], pisos: 1 },
    { regiones: ['codigo'], pisos: 1 },
  ]);
});

test('una planta se anuncia con las primeras cifras de sus direcciones', () => {
  expect(PLANTAS.map(cifrasDe)).toEqual(['0xE', '0xA', '0x6', '0x4', '0x2', '0x0']);
});

propiedad.prop([direccion, direccion])(
  'en la fachada, una dirección más alta nunca queda antes',
  (una, otra) => {
    const region = regionDe(una);
    fc.pre(regionDe(otra).id === region.id);
    const [antes, despues] = [Math.min(una, otra), Math.max(una, otra)].map((cual) =>
      enLaFachada(region, cual),
    );
    expect(antes).toBeLessThanOrEqual(despues ?? -1);
  },
);

propiedad.prop([direccion])('una dirección cae dentro de una ventana solo si es suya', (una) => {
  const region = regionDe(una);
  const x = enLaFachada(region, una);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x).toBeLessThanOrEqual(1);
  for (const { desde, hasta, sitio } of ventanasDe(region)) {
    const dentro = x > sitio[0] && x < sitio[1];
    expect(dentro).toBe(una >= desde && una <= hasta);
  }
});

test('la primera dirección que ya no es de la SRAM queda al otro lado de la ventana', () => {
  const [sram] = MAPA.filter(({ id }) => id === 'sram');
  if (sram === undefined) throw new Error('falta la región de la SRAM');
  const [ventana] = ventanasDe(sram);
  expect(enLaFachada(sram, 0x2002ffff)).toBeLessThan(ventana?.sitio[1] ?? 0);
  expect(enLaFachada(sram, 0x20030000)).toBeGreaterThan(ventana?.sitio[1] ?? 1);
});

test('las dos regiones de arriba se reparten su planta sin pisarse', () => {
  const [bus, fabricante] = ['bus-privado', 'fabricante'].map(trozoDe);
  expect(bus?.[0]).toBe(0);
  expect(fabricante?.[1]).toBe(1);
  expect(bus?.[1]).toBeLessThan(fabricante?.[0] ?? 0);
  expect(enLaFachada(regionDe(0xe00fffff), 0xe00fffff)).toBe(bus?.[1]);
  expect(enLaFachada(regionDe(0xe0100000), 0xe0100000)).toBe(fabricante?.[0]);
  expect(trozoDe('sram')).toEqual([0, 1]);
});

test('los bits se leen como un número, con el 31 arriba a la izquierda y el 0 abajo a la derecha', () => {
  expect(sitioDelBit(31)).toEqual({ fila: 0, columna: 0 });
  expect(sitioDelBit(24)).toEqual({ fila: 0, columna: 7 });
  expect(sitioDelBit(5)).toEqual({ fila: 3, columna: 2 });
  expect(sitioDelBit(0)).toEqual({ fila: 3, columna: 7 });
});
