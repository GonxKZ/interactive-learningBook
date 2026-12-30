import { describe, expect, it } from 'vitest';
import {
  PASOS,
  PILA_DE_DIBUJAR,
  QUIETAS,
  REGION,
  SRAM,
  VARIABLES,
} from '#contenido/laminas/lam-con-y-sin-sistema/casos.ts';
import lamina from '#contenido/laminas/lam-con-y-sin-sistema/lamina.ts';
import { BYTES_DE_HOJA, HOJA, hojasDe, MONTONES } from '#contenido/laminas/lam-con-y-sin-sistema/mesas.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-con-y-sin-sistema/montaje.ts';
import { letrerosDe } from '#dominio/libro/legible.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const LOS_PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza, texto }, paso) => ({ id, paso, pieza, texto })),
);
const enElPaso = (recorrido: string, paso: number): readonly Solido[] =>
  montaje(estadoDelPaso(recorrido, paso)).solidos;

/** Una caja del dibujo, por su nombre: dónde empieza y dónde acaba, a lo ancho de la mesa. */
function deLadoALado(solidos: readonly Solido[], cual: string): readonly [desde: number, hasta: number] {
  const uno = solidos.find(({ id }) => id === cual);
  if (uno?.forma !== 'caja') throw new Error(`no hay ninguna caja «${cual}»`);
  return [uno.en[0] - uno.mide[0] / 2, uno.en[0] + uno.mide[0] / 2];
}
const anchoDe = (solidos: readonly Solido[], cual: string): number => {
  const [desde, hasta] = deLadoALado(solidos, cual);
  return hasta - desde;
};
/** Cuántos bytes son en el dibujo tantas unidades. */
const enBytes = (ancho: number): number => (ancho * BYTES_DE_HOJA) / HOJA.ancho;

describe('la escala de las hojas', () => {
  it('hay tantas como hacen falta para los bytes de cada memoria', () => {
    const { solidos } = montaje(REPOSO);
    const cuantas = (nombre: string) =>
      solidos
        .filter(({ id }) => id.startsWith(nombre))
        .reduce((suma, { copias }) => suma + (copias?.cuantas ?? [1]).reduce((a, b) => a * b, 1), 0);
    for (const { pieza, bytes } of Object.values(MONTONES))
      expect([pieza, cuantas(`${pieza}/hojas/`)]).toEqual([pieza, hojasDe(bytes)]);
    expect(Object.values(MONTONES).map(({ bytes }) => hojasDe(bytes))).toEqual([4, 535, 32]);
    expect(cuantas('sram/hojas')).toBe(SRAM / BYTES_DE_HOJA);
  });

  it('la caja y la pantalla ocupan lo mismo en las dos mesas', () => {
    const { solidos } = montaje(REPOSO);
    expect(enBytes(anchoDe(solidos, 'pagina/caja'))).toBeCloseTo(256 * 8);
    expect(enBytes(anchoDe(solidos, 'sram/variables'))).toBeCloseTo(VARIABLES);
    // En el ordenador va repartida entre dos páginas.
    const crecida = enElPaso('la-pila-crece', 3);
    const enElOrdenador = enBytes(anchoDe(crecida, 'pagina/pila/e') + anchoDe(crecida, 'pagina/pila'));
    const enElChip = enBytes(anchoDe(enElPaso('la-pila-no-cabe', 0), 'sram/pila'));
    expect(enElChip).toBeCloseTo(PILA_DE_DIBUJAR);
    // Lo que se guarda en la pila además de los 6144 puntos cambia un poco de un procesador a otro.
    expect(Math.abs(enElOrdenador - enElChip)).toBeLessThan(16);
  });

  it('la pila que admite Linux son 8 MiB', () => {
    const monton = enElPaso('la-pila-se-acaba', 1).find(({ id }) => id === 'pagina/e/monton');
    // Las del montón, y la primera, que está en su sitio.
    expect(((monton?.copias?.cuantas[1] ?? 0) + 1) * BYTES_DE_HOJA).toBe(8 * 1024 * 1024);
  });
});

describe('las direcciones', () => {
  it('en el ordenador cambia la primera cifra, que es la página, y en el chip ninguna', () => {
    const [pide, cambia, llega, pideEnElChip, llegaEnElChip] = PASOS['leer-una-variable'];
    expect([pide?.dice.programa, cambia?.dice.mmu, llega?.dice.memoria]).toEqual([
      '0x4840',
      '4 por 9',
      '0x9840',
    ]);
    expect(pideEnElChip?.dice.main).toBe('0x20000800');
    expect(llegaEnElChip?.dice.sram).toBe('0x20000800');
    const casillas = letrerosDe(montaje(REPOSO).solidos).map(({ texto }) => texto);
    expect(casillas).toEqual(expect.arrayContaining(['0→nada', '4→9', 'E→nada', 'F→3']));
  });

  it('`quietas` está justo detrás de la caja en las dos mesas', () => {
    const [enElOrdenador, enElChip] = [enElPaso('leer-una-variable', 2), enElPaso('leer-una-variable', 4)];
    expect(deLadoALado(enElOrdenador, 'pagina/quietas')[0]).toBeCloseTo(
      deLadoALado(enElOrdenador, 'pagina/caja')[1],
    );
    const [caja] = deLadoALado(enElChip, 'sram/variables');
    const [desde, hasta] = deLadoALado(enElChip, 'sram/quietas').map((x) => enBytes(x - caja));
    expect(desde).toBeLessThan(QUIETAS);
    expect(hasta).toBeGreaterThan(QUIETAS + 4);
  });

  it('a la pila de `dibujar` le faltan doce bytes, y se ven pisados', () => {
    expect(VARIABLES + PILA_DE_DIBUJAR - SRAM).toBe(12);
    const solidos = enElPaso('la-pila-no-cabe', 1);
    const [, acabanLasVariables] = deLadoALado(solidos, 'sram/variables');
    const [empiezaLaPila] = deLadoALado(solidos, 'sram/pila');
    expect(enBytes(acabanLasVariables - empiezaLaPila)).toBeCloseTo(12);
  });

  it('la región prohibida es la primera que cabe después de las variables', () => {
    expect(REGION % 32).toBe(0);
    expect(REGION).toBeGreaterThanOrEqual(VARIABLES);
    expect(REGION - 32).toBeLessThan(VARIABLES);
  });
});

describe('lo que se enciende', () => {
  it('sin empezar, nada', () => {
    expect(montaje(REPOSO).solidos.filter(({ luz = 0, material }) => luz > 0 || material === 'dato')).toEqual(
      [],
    );
  });

  it.each(LOS_PASOS)('en «$id» $paso, la pieza de la que se habla', ({ id, paso, pieza }) => {
    const encendidas = new Set(
      enElPaso(id, paso).flatMap(({ luz = 0, material, pieza: suya }) =>
        suya !== undefined && (luz > 0 || material === 'dato') ? [suya] : [],
      ),
    );
    expect([...encendidas]).toContain(pieza);
  });

  it('el procesador está en un solo sitio, y nunca en los dos a la vez', () => {
    for (const { id, paso } of LOS_PASOS) {
      const donde = enElPaso(id, paso).filter((uno) => uno.id === 'procesador');
      expect([id, paso, donde.length]).toEqual([id, paso, estadoDelPaso(id, paso).va === null ? 0 : 1]);
    }
  });
});
