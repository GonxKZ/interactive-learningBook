import { describe, expect, it } from 'vitest';
import type { HuellasDeFuentes, ManifiestoDeEjemplo } from './evidencia.ts';
import {
  cambiosEntre,
  jsonCanonico,
  materialDeHuella,
  queSeEjecuta,
  queSeMide,
  queSeObserva,
} from './huella.ts';

const manifiesto: ManifiestoDeEjemplo = {
  id: 'ambito-y-vida/colgante',
  titulo: 'Un mismo programa roto y cuatro desenlaces',
  archivos: ['colgante.c'],
  pasos: [
    {
      id: 'gcc',
      titulo: 'GCC sin optimizar',
      orden: 'gcc -O0 colgante.c -o c && ./c',
      espera: { clase: 'muere-por', senal: 'SIGSEGV' },
    },
  ],
  determinista: false,
};

describe('JSON canónico', () => {
  it('ordena las claves y no deja espacios', () => {
    expect(jsonCanonico({ b: 1, a: [true, null, 'x'], c: { z: 2, y: 'ñ' } })).toBe(
      '{"a":[true,null,"x"],"b":1,"c":{"y":"ñ","z":2}}',
    );
  });

  it('escapa las comillas y las barras de las claves, y las ordena como a las demás', () => {
    // Solo se mira el texto: `JSON.parse` confunde estas claves (lo cuenta huella.propiedades.ts).
    expect(jsonCanonico({ '\\': 2, '"': 1, a: { 'x\\"y': 3 } })).toBe(
      String.raw`{"\"":1,"\\":2,"a":{"x\\\"y":3}}`,
    );
  });

  it('una propiedad sin valor no aparece, como en JSON', () => {
    expect(jsonCanonico({ a: undefined, b: 1 })).toBe('{"b":1}');
  });

  it('el orden de una lista sí importa', () => {
    expect(jsonCanonico([1, 2])).not.toBe(jsonCanonico([2, 1]));
  });
});

describe('lo que decide qué ocurre al ejecutar', () => {
  const huellaDe = (cambio: Partial<ManifiestoDeEjemplo>): string =>
    jsonCanonico(queSeEjecuta({ ...manifiesto, ...cambio }));
  const original = huellaDe({});
  const [paso] = manifiesto.pasos;

  it('los títulos y lo que se espera no cambian lo que se ejecuta', () => {
    expect(huellaDe({ titulo: 'Otro título' })).toBe(original);
    expect(huellaDe({ pasos: [{ ...paso, titulo: 'Otro', espera: { clase: 'exito' } }] })).toBe(original);
  });

  it('cambian la orden, el identificador del paso, los límites, los archivos y si es determinista', () => {
    const cambios: readonly Partial<ManifiestoDeEjemplo>[] = [
      { pasos: [{ ...paso, orden: 'gcc -O1 colgante.c -o c && ./c' }] },
      { pasos: [{ ...paso, id: 'otro' }] },
      { pasos: [{ ...paso, limites: { segundos: 5 } }] },
      { archivos: ['colgante.c', 'otro.h'] },
      { determinista: true },
      { id: 'ambito-y-vida/otro' },
    ];
    for (const cambio of cambios) expect(huellaDe(cambio)).not.toBe(original);
  });

  it('la configuración de la ejecución y la de la medición no cambian el resultado de los pasos', () => {
    expect(huellaDe({ ejecucion: { lenguaje: 'c', programa: './c' } })).toBe(original);
    expect(
      huellaDe({
        medicion: {
          paso: 'gcc',
          pregunta: '¿?',
          magnitud: 'm',
          unidad: 'ns',
          variable: 'v',
          amenazas: ['a'],
        },
      }),
    ).toBe(original);
  });
});

describe('lo que decide qué ve el depurador', () => {
  const ejecucion = {
    lenguaje: 'c',
    preparar: 'gcc -g -O0 colgante.c -o c',
    programa: './c',
    comentarios: [{ en: 'return &x;', texto: 'Devuelve la dirección de una variable que muere' }],
  } as const;
  const conEjecucion: ManifiestoDeEjemplo = { ...manifiesto, ejecucion };
  const huellaDe = (cambio: Partial<ManifiestoDeEjemplo>): string =>
    jsonCanonico(queSeObserva({ ...conEjecucion, ...cambio }));
  const original = huellaDe({});

  it('cuentan la preparación, el programa y los archivos', () => {
    expect(huellaDe({ ejecucion: { ...ejecucion, programa: './d' } })).not.toBe(original);
    expect(huellaDe({ ejecucion: { ...ejecucion, preparar: 'gcc -g -O2 colgante.c -o c' } })).not.toBe(
      original,
    );
    expect(huellaDe({ ejecucion: { ...ejecucion, instantes: 10 } })).not.toBe(original);
    expect(huellaDe({ archivos: ['colgante.c', 'util.h'] })).not.toBe(original);
  });

  it('los comentarios del autor y los pasos del ejemplo no', () => {
    expect(huellaDe({ ejecucion: { ...ejecucion, comentarios: [] } })).toBe(original);
    expect(
      huellaDe({ pasos: [{ id: 'otro', titulo: 't', orden: 'true', espera: { clase: 'exito' } }] }),
    ).toBe(original);
  });

  it('un ejemplo sin ejecución no tiene nada que observar', () => {
    expect(queSeObserva(manifiesto)).toBeNull();
  });
});

describe('lo que decide qué se mide', () => {
  const medicion = {
    paso: 'gcc',
    pregunta: '¿Cuánto tarda?',
    magnitud: 'latencia',
    unidad: 'ns',
    variable: 'tamaño',
    amenazas: ['La frecuencia cambia'],
  } as const;
  const conMedicion: ManifiestoDeEjemplo = { ...manifiesto, medicion };
  const huellaDe = (cambio: Partial<ManifiestoDeEjemplo>): string =>
    jsonCanonico(queSeMide({ ...conMedicion, ...cambio }));
  const original = huellaDe({});
  const [paso] = manifiesto.pasos;

  it('cuentan el paso que mide y la orden que lo lanza', () => {
    expect(huellaDe({ medicion: { ...medicion, paso: 'otro' } })).not.toBe(original);
    expect(huellaDe({ pasos: [{ ...paso, orden: './c 100' }] })).not.toBe(original);
  });

  it('las palabras con que se explica la medición no', () => {
    expect(huellaDe({ medicion: { ...medicion, pregunta: 'Otra', unidad: 'µs', amenazas: ['Otra'] } })).toBe(
      original,
    );
    expect(huellaDe({ titulo: 'Otro' })).toBe(original);
  });

  it('un ejemplo que no mide no tiene medición', () => {
    expect(queSeMide(manifiesto)).toBeNull();
  });
});

describe('el texto del que sale la huella', () => {
  const base: HuellasDeFuentes = {
    manifiesto: 'a'.repeat(64),
    archivos: [
      { nombre: 'banco.c', huella: 'b'.repeat(64) },
      { nombre: 'cajero.c', huella: 'c'.repeat(64) },
    ],
  };

  it('cambia si cambia cualquier archivo, su nombre, su orden o el manifiesto', () => {
    const original = materialDeHuella(base);
    const [banco, cajero] = base.archivos;
    if (banco === undefined || cajero === undefined) throw new Error('faltan archivos de prueba');
    const variantes: readonly HuellasDeFuentes[] = [
      { ...base, manifiesto: 'd'.repeat(64) },
      { ...base, archivos: [{ ...banco, huella: 'e'.repeat(64) }, cajero] },
      { ...base, archivos: [{ ...banco, nombre: 'banca.c' }, cajero] },
      { ...base, archivos: [cajero, banco] },
      { ...base, archivos: [banco] },
    ];
    for (const variante of variantes) expect(materialDeHuella(variante)).not.toBe(original);
  });

  it('un nombre raro no puede hacerse pasar por dos archivos', () => {
    const uno: HuellasDeFuentes = {
      manifiesto: 'a',
      archivos: [{ nombre: 'x b\narchivo "y"', huella: 'c' }],
    };
    const dos: HuellasDeFuentes = {
      manifiesto: 'a',
      archivos: [
        { nombre: 'x', huella: 'b' },
        { nombre: 'y', huella: 'c' },
      ],
    };
    expect(materialDeHuella(uno)).not.toBe(materialDeHuella(dos));
  });
});

describe('qué ha cambiado desde que se guardó el resultado', () => {
  const guardadas: HuellasDeFuentes = {
    manifiesto: 'm1',
    archivos: [
      { nombre: 'banco.c', huella: 'b1' },
      { nombre: 'cajero.c', huella: 'c1' },
    ],
  };

  it('nombra cada archivo que ha cambiado, aparecido o desaparecido', () => {
    expect(
      cambiosEntre(guardadas, {
        manifiesto: 'm1',
        archivos: [
          { nombre: 'banco.c', huella: 'b2' },
          { nombre: 'copia.c', huella: 'x' },
        ],
      }),
    ).toEqual(['ha cambiado banco.c', 'se ha añadido copia.c', 'se ha quitado cajero.c']);
  });

  it('distingue el manifiesto y el orden de los archivos', () => {
    expect(cambiosEntre(guardadas, { ...guardadas, manifiesto: 'm2' })).toEqual([
      'ha cambiado el manifiesto en algo que afecta al resultado',
    ]);
    expect(cambiosEntre(guardadas, { ...guardadas, archivos: [...guardadas.archivos].reverse() })).toEqual([
      'ha cambiado el orden de los archivos',
    ]);
  });

  it('sin cambios no dice nada', () => {
    expect(cambiosEntre(guardadas, guardadas)).toEqual([]);
  });
});
