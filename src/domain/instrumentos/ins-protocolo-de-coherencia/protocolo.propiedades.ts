import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { PROTOCOLOS, atender, empezar, interpretar } from './protocolo.ts';
import type { Acceso, Protocolo, Sistema, Variable } from './protocolo.ts';

const NUCLEOS = 4;
const VARIABLES = 3;

const protocolo = fc.constantFrom(...PROTOCOLOS);
const acceso: fc.Arbitrary<Acceso> = fc.record({
  nucleo: fc.nat(NUCLEOS - 1),
  clase: fc.constantFrom('lee', 'escribe'),
  variable: fc.nat(VARIABLES - 1),
});
const partitura = fc.array(acceso, { maxLength: 40 });
/** Tres casillas distintas de 8 bytes repartidas en dos líneas. */
const variables: fc.Arbitrary<readonly Variable[]> = fc
  .uniqueArray(fc.nat(15), { minLength: VARIABLES, maxLength: VARIABLES })
  .map((casillas) => casillas.map((casilla, i) => ({ nombre: 'abc'.charAt(i), byte: casilla * 8 })));

function* recorrer(sistema: Sistema, accesos: readonly Acceso[]): Generator<Sistema> {
  let actual = sistema;
  for (const uno of accesos) {
    actual = atender(actual, uno).sistema;
    yield actual;
  }
}

describe('lo que la coherencia promete', () => {
  test.prop([protocolo, variables, partitura])(
    'o un solo núcleo puede escribir la línea, o varios pueden leerla',
    (cual, donde, accesos) => {
      for (const { lineas } of recorrer(empezar(cual, NUCLEOS, donde), accesos)) {
        for (const { copias } of lineas) {
          const validas = copias.filter(({ estado }) => estado !== 'I');
          const solas = copias.filter(({ estado }) => estado === 'M' || estado === 'E');
          expect(solas.length).toBeLessThanOrEqual(1);
          if (solas.length === 1) expect(validas).toHaveLength(1);
          expect(copias.filter(({ estado }) => estado === 'O').length).toBeLessThanOrEqual(1);
        }
      }
    },
  );

  test.prop([protocolo, variables, partitura])(
    'toda copia que se puede leer guarda lo último que se escribió',
    (cual, donde, accesos) => {
      const ultimo = donde.map(() => 0);
      let sistema = empezar(cual, NUCLEOS, donde);
      for (const uno of accesos) {
        if (uno.clase === 'escribe') ultimo[uno.variable] = (ultimo[uno.variable] ?? 0) + 1;
        sistema = atender(sistema, uno).sistema;
        for (const [numero, { copias }] of sistema.lineas.entries()) {
          for (const { estado, valores } of copias) {
            if (estado === 'I') continue;
            donde.forEach(({ byte }, i) => {
              if (Math.floor(byte / 64) === numero) expect(valores?.[i]).toBe(ultimo[i]);
            });
          }
        }
      }
    },
  );

  test.prop([protocolo, variables, partitura])(
    'si nadie tiene la línea modificada ni en propiedad, la memoria está al día',
    (cual, donde, accesos) => {
      for (const { lineas } of recorrer(empezar(cual, NUCLEOS, donde), accesos)) {
        for (const { copias, memoria } of lineas) {
          if (copias.some(({ estado }) => estado === 'M' || estado === 'O')) continue;
          for (const { estado, valores } of copias) {
            if (estado !== 'I') expect(valores).toEqual(memoria);
          }
        }
      }
    },
  );
});

describe('lo que cambia de un protocolo a otro', () => {
  const totales = (
    cual: Protocolo,
    donde: readonly Variable[],
    accesos: readonly Acceso[],
  ): Sistema['totales'] => interpretar(empezar(cual, NUCLEOS, donde), accesos).sistema.totales;

  test.prop([variables, partitura])('el estado E solo quita peticiones', (donde, accesos) => {
    const msi = totales('msi', donde, accesos);
    const mesi = totales('mesi', donde, accesos);
    expect(mesi.peticiones).toBeLessThanOrEqual(msi.peticiones);
    expect(mesi.escriturasEnMemoria).toBe(msi.escriturasEnMemoria);
  });

  test.prop([variables, partitura])(
    'el estado O quita las escrituras en memoria y no toca las peticiones',
    (donde, accesos) => {
      const mesi = totales('mesi', donde, accesos);
      const moesi = totales('moesi', donde, accesos);
      expect(moesi.peticiones).toBe(mesi.peticiones);
      expect(moesi.escriturasEnMemoria).toBe(0);
    },
  );
});

describe('la vecindad', () => {
  test.prop([protocolo, partitura])(
    'con una variable por línea no hay compartición falsa',
    (cual, accesos) => {
      const donde = [0, 64, 128].map((byte, i) => ({ nombre: 'abc'.charAt(i), byte }));
      expect(interpretar(empezar(cual, NUCLEOS, donde), accesos).sistema.totales.falsas).toBe(0);
    },
  );

  test.prop([protocolo, partitura])(
    'si cada núcleo toca solo su variable y cada una tiene su línea, nadie invalida a nadie',
    (cual, accesos) => {
      const donde = [0, 64, 128, 192].map((byte, i) => ({ nombre: 'abcd'.charAt(i), byte }));
      const propios = accesos.map((uno) => ({ ...uno, variable: uno.nucleo }));
      const { sistema } = interpretar(empezar(cual, NUCLEOS, donde), propios);
      expect(sistema.totales.invalidaciones).toBe(0);
    },
  );
});

test.prop([protocolo, variables, partitura])(
  'las cuentas son la suma de lo que ha ocurrido en cada acceso',
  (cual, donde, accesos) => {
    const { sistema, hechos } = interpretar(empezar(cual, NUCLEOS, donde), accesos);
    expect(sistema.totales).toEqual({
      peticiones: hechos.filter(({ peticion }) => peticion !== null).length,
      invalidaciones: hechos.reduce((suma, { invalidados }) => suma + invalidados.length, 0),
      entreCaches: hechos.filter(({ da }) => typeof da === 'number').length,
      escriturasEnMemoria: hechos.filter(({ escribeMemoria }) => escribeMemoria).length,
      falsas: hechos.filter(({ motivo }) => motivo === 'falsa').length,
      verdaderas: hechos.filter(({ motivo }) => motivo === 'verdadera').length,
    });
  },
);
