/** Un programa entero, paso a paso, para las pruebas del dibujo. */
import type {
  ConfiguracionDeBytes,
  EstadoDeBytes,
  Linea,
  Orden,
  SucesoDeBytes,
} from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { motorDeBytes } from '#dominio/laboratorios/lab01/bytes/motor.ts';

/** Con la máquina ocupada, cien programas al azar pasan de los 20 segundos de costumbre. */
export const CON_CALMA = { numRuns: 40 };
export const PLAZO = 60_000;

export interface PasoDeHistoria {
  readonly estado: EstadoDeBytes;
  readonly sucesos: readonly SucesoDeBytes[];
}

export const configurar = (orden: Orden, ...lineas: readonly Linea[]): ConfiguracionDeBytes => ({
  direccion: 0x1000,
  orden,
  lineas,
  mirando: 0,
});

/** `uint32_t x = 0x01234567;` guardado en `p + en`. */
export const unNumero = (en: number): readonly [Linea, Linea] => [
  { clase: 'declara', nombre: 'x', tipo: 'uint32_t', texto: '0x01234567' },
  { clase: 'guarda', nombre: 'x', en, como: 'memcpy' },
];

export function historia(configuracion: ConfiguracionDeBytes): readonly PasoDeHistoria[] {
  let ahora = motorDeBytes.iniciar(configuracion);
  const pasos: PasoDeHistoria[] = [{ estado: ahora, sucesos: [] }];
  let accion = motorDeBytes.siguiente(ahora);
  while (accion !== null) {
    const paso = motorDeBytes.reducir(ahora, accion);
    pasos.push(paso);
    ahora = paso.estado;
    accion = motorDeBytes.siguiente(ahora);
  }
  return pasos;
}

export function final(configuracion: ConfiguracionDeBytes): EstadoDeBytes {
  const ultimo = historia(configuracion).at(-1);
  if (ultimo === undefined) throw new Error('El programa no tiene pasos');
  return ultimo.estado;
}
