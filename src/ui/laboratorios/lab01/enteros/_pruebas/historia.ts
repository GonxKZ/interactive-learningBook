/** Una cuenta entera, paso a paso, para las pruebas del dibujo. */
import { fc } from '@fast-check/vitest';
import { mascara } from '#dominio/laboratorios/lab01/comun/bits.ts';
import { OPERACIONES_DE_ENTEROS } from '#dominio/laboratorios/lab01/enteros/cuenta.ts';
import type {
  ConfiguracionDeEnteros,
  EstadoDeEnteros,
  SucesoDeEnteros,
} from '#dominio/laboratorios/lab01/enteros/estado.ts';
import { motorDeEnteros } from '#dominio/laboratorios/lab01/enteros/motor.ts';

export interface PasoDeHistoria {
  readonly estado: EstadoDeEnteros;
  readonly sucesos: readonly SucesoDeEnteros[];
}

/** Con 8 bits y los dos operandos a cero, salvo lo que se diga. */
export function historia(cambios: Partial<ConfiguracionDeEnteros>): readonly PasoDeHistoria[] {
  const inicial = motorDeEnteros.iniciar({
    anchura: 8,
    operacion: 'add',
    a: 0n,
    b: 0n,
    signoA: 'con-signo',
    signoB: 'con-signo',
    ...cambios,
  });
  const pasos: PasoDeHistoria[] = [{ estado: inicial, sucesos: [] }];
  let accion = motorDeEnteros.siguiente(inicial);
  let ahora = inicial;
  while (accion !== null) {
    const paso = motorDeEnteros.reducir(ahora, accion);
    pasos.push(paso);
    ahora = paso.estado;
    accion = motorDeEnteros.siguiente(ahora);
  }
  return pasos;
}

/** Recorrer una cuenta de 64 bits cuesta ocho veces más que una de 8: salen menos, y con la máquina ocupada tardan. */
export const CON_CALMA = { numRuns: 40 };
export const PLAZO = 60_000;

/** Cualquier cuenta, con cualquier anchura. */
export const cuentas = fc
  .record({
    anchura: fc.constantFrom(8, 8, 8, 16, 16, 32, 64),
    operacion: fc.constantFrom(...OPERACIONES_DE_ENTEROS),
    a: fc.bigInt({ min: 0n, max: mascara(64) }),
    b: fc.bigInt({ min: 0n, max: mascara(64) }),
  })
  .map((una) => ({ ...una, a: una.a & mascara(una.anchura), b: una.b & mascara(una.anchura) }) as const);
