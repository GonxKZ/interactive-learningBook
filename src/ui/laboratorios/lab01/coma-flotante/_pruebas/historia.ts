/** Un programa entero, paso a paso, para las pruebas del dibujo. */
import type {
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  Linea,
  SucesoDeFlotante,
} from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { motorDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/motor.ts';

/** Con la máquina ocupada, cien cuentas al azar en `double` pasan de los 20 segundos de costumbre. */
export const CON_CALMA = { numRuns: 40 };
export const PLAZO = 60_000;

export interface PasoDeHistoria {
  readonly estado: EstadoDeFlotante;
  readonly sucesos: readonly SucesoDeFlotante[];
}

/** `s = a + b` y `s == c` en `float`, salvo lo que se diga. */
export function configurar(
  [a, b, c]: readonly [string, string, string],
  cambios: Partial<ConfiguracionDeFlotante> = {},
): ConfiguracionDeFlotante {
  const lineas: readonly Linea[] = [
    { clase: 'cuenta', en: 's', operacion: 'sumar', a: 'a', b: 'b' },
    { clase: 'compara', a: 's', b: 'c' },
  ];
  return {
    formato: 'binary32',
    modo: 'al-par',
    subnormales: true,
    porDentro: true,
    datos: [
      { nombre: 'a', texto: a },
      { nombre: 'b', texto: b },
      { nombre: 'c', texto: c },
    ],
    lineas,
    ...cambios,
  };
}

export function historia(configuracion: ConfiguracionDeFlotante): readonly PasoDeHistoria[] {
  let ahora = motorDeFlotante.iniciar(configuracion);
  const pasos: PasoDeHistoria[] = [{ estado: ahora, sucesos: [] }];
  let accion = motorDeFlotante.siguiente(ahora);
  while (accion !== null) {
    const paso = motorDeFlotante.reducir(ahora, accion);
    pasos.push(paso);
    ahora = paso.estado;
    accion = motorDeFlotante.siguiente(ahora);
  }
  return pasos;
}
