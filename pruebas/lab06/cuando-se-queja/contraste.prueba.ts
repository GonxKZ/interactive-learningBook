/**
 * La mesa frente a los seis lenguajes. `medir.ts` guarda lo que dijeron; aquí se calcula lo mismo con el
 * modelo y se compara, sin necesidad de tener los compiladores.
 */
import { describe, expect, it } from 'vitest';
import { LENGUAJES } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import { CASOS, CONFIGURACIONES } from './casos.ts';
import { leerMedidas } from './medidas.ts';
import { segunElModelo } from './modelo.ts';

const MEDIDAS = LENGUAJES.map((lenguaje) => ({ lenguaje, ...leerMedidas(lenguaje) }));

it('son 192 casos, y están todos medidos', () => {
  expect(CASOS).toHaveLength(192);
  expect(MEDIDAS.flatMap(({ casos }) => casos)).toHaveLength(CASOS.length);
});

describe.each(MEDIDAS)('todo lo que se puede preparar en $lenguaje', ({ lenguaje, casos, mensajes }) => {
  it('se queja en los mismos momentos, señala las mismas líneas, dice lo mismo y escribe lo mismo', () => {
    const medidos = casos.map(({ quejas, salida }) => ({
      quejas: quejas.map(({ entero: _, ...queja }) => queja),
      salida,
    }));
    expect(CONFIGURACIONES.map((configuracion) => segunElModelo({ lenguaje, configuracion }))).toEqual(
      medidos,
    );
  });

  it('lo que se enseña de cada error sale del mensaje entero', () => {
    for (const { mensaje, largo, entero: cual } of casos.flatMap(({ quejas }) => quejas)) {
      const entero = mensajes[cual] ?? '';
      expect(entero.split('\n')).toHaveLength(largo);
      for (const parte of mensaje.split(' … ')) expect(entero.replaceAll(/ {2,}/gu, ' ')).toContain(parte);
    }
  });
});

it('TypeScript es el único al que el compilador le pone pegas y se ejecuta', () => {
  const siguen = MEDIDAS.filter(({ casos }) =>
    casos.some(({ quejas: [primera], salida }) =>
      primera === undefined || primera.momento === 'ejecutar' ? false : salida !== '',
    ),
  );
  expect(siguen.map(({ lenguaje }) => lenguaje)).toEqual(['typescript']);
});
