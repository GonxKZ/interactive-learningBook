import { describe, expect, it } from 'vitest';
import { iguales, lasMasRepetidas, motor, sinContarEn } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { comoTexto, recorrer, vaDespues } from './programas.ts';

function historia(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

const sitios = (configuracion: Configuracion): readonly string[] =>
  recorrer(configuracion.programa, configuracion.personas).map(({ coordenadas }) => comoTexto(coordenadas));

describe('las coordenadas', () => {
  it('de una repetición llevan la vuelta delante de la línea', () => {
    expect(sitios({ programa: 'una-puerta', personas: 2 })).toEqual([
      'línea 1',
      'vuelta 1, línea 2',
      'vuelta 1, línea 3',
      'vuelta 1, línea 4',
      'vuelta 2, línea 2',
      'vuelta 2, línea 3',
      'vuelta 2, línea 4',
      'vuelta 3, línea 2',
      'línea 6',
    ]);
  });

  it('dentro de un procedimiento empiezan por la línea que lo llama', () => {
    expect(sitios({ programa: 'dos-autobuses', personas: 2 })).toEqual([
      'línea 6',
      'línea 7',
      'línea 7, vuelta 1, línea 2',
      'línea 7, vuelta 1, línea 3',
      'línea 7, vuelta 1, línea 4',
      'línea 7, vuelta 2, línea 2',
      'línea 8',
      'línea 8, vuelta 1, línea 2',
      'línea 8, vuelta 1, línea 3',
      'línea 8, vuelta 1, línea 4',
      'línea 8, vuelta 2, línea 2',
    ]);
  });

  it('se ordenan como las palabras', () => {
    const linea = (cual: number) => ({ tipo: 'linea', linea: cual }) as const;
    const vuelta = (cual: number) => ({ tipo: 'vuelta', linea: 2, cual }) as const;
    expect(vaDespues([vuelta(1), linea(4)], [vuelta(2), linea(2)])).toBe(true);
    expect(vaDespues([linea(7)], [linea(7), vuelta(1)])).toBe(true);
    expect(vaDespues([linea(5)], [linea(2)])).toBe(false);
    expect(vaDespues([linea(5)], [linea(5)])).toBe(false);
  });
});

describe('lo que pasa en cada programa', () => {
  it.each(['una-puerta', 'con-saltos', 'enredada', 'dos-autobuses'] as const)(
    'en %s se cuenta a todo el mundo',
    (programa) => {
      for (let personas = 1; personas <= 6; personas += 1)
        expect(historia({ programa, personas }).estado.vistos.at(-1)?.variables).toEqual({
          esperan: 0,
          dentro: personas,
          n: personas,
        });
    },
  );

  it.each([
    ['una-puerta', 3],
    ['con-saltos', 3],
    ['enredada', 3],
    // Los autobuses llegan después, cada uno en su línea.
    ['dos-autobuses', 0],
  ] as const)('en %s, antes de la primera línea esperan %i y `n` no vale nada', (programa, esperan) => {
    const estado = motor.iniciar({ programa, personas: 3 });
    expect(estado.vistos.map(({ variables }) => variables)).toEqual([{ esperan, dentro: 0, n: null }]);
    expect(motor.examinar(estado, 'variables')).toMatchObject({
      valor: `esperan ${esperan}, hay 0 dentro y \`n\` no vale nada`,
      explicacion: 'Nadie le ha dado un valor a `n` todavía.',
    });
    expect(sinContarEn(estado, programa === 'dos-autobuses' ? 6 : 1)).toEqual([0]);
  });

  it('la repetición y los saltos hacen lo mismo en el mismo orden', () => {
    const hechas = (programa: Configuracion['programa']) =>
      recorrer(programa, 4)
        .filter(({ linea }) => linea !== 5)
        .map(({ linea, variables }) => ({ linea, variables }));
    expect(hechas('con-saltos')).toEqual(hechas('una-puerta'));
  });

  it('con saltos se repiten las coordenadas', () => {
    expect(lasMasRepetidas(historia({ programa: 'una-puerta', personas: 4 }).estado)).toBe(1);
    expect(lasMasRepetidas(historia({ programa: 'con-saltos', personas: 4 }).estado)).toBe(5);
  });

  it('en el enredado, la línea 2 no dice cuántos faltan', () => {
    const { estado } = historia({ programa: 'enredada', personas: 5 });
    expect(sinContarEn(estado, 2)).toEqual([0, 1]);
    expect(sinContarEn(estado, 5)).toEqual([1, 2]);
    expect(iguales(estado)).toHaveLength(1);
  });

  it('se cuenta por dónde va y cómo acaba', () => {
    const { textos } = historia({ programa: 'con-saltos', personas: 1 });
    expect(textos).toEqual([
      'Ahora está en línea 2. No se había pasado por ahí.',
      'Ahora está en línea 3. No se había pasado por ahí.',
      'Ahora está en línea 4. No se había pasado por ahí.',
      'Ahora está en línea 5. No se había pasado por ahí.',
      'Ahora está en línea 2. Es la segunda vez que las coordenadas son esas.',
      'Ahora está en línea 6. No se había pasado por ahí.',
      'El programa acaba con 1 dentro y `n` igual a 1.',
    ]);
  });

  it('las personas se quedan entre una y seis', () => {
    const { estado } = historia({ programa: 'una-puerta', personas: 99 });
    expect(estado.personas).toBe(6);
    expect(motor.reducir(estado, { tipo: 'cambia-las-personas', personas: Number.NaN }).estado.personas).toBe(
      1,
    );
  });
});
