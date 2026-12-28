/** Un programa entero, paso a paso, para las pruebas del dibujo. */
import type {
  ConfiguracionDeTexto,
  EstadoDeTexto,
  SucesoDeTexto,
} from '#dominio/laboratorios/lab01/texto/estado.ts';
import { motorDeTexto } from '#dominio/laboratorios/lab01/texto/motor.ts';

export interface PasoDeHistoria {
  readonly estado: EstadoDeTexto;
  readonly sucesos: readonly SucesoDeTexto[];
}

export function historia(configuracion: ConfiguracionDeTexto): readonly PasoDeHistoria[] {
  let ahora = motorDeTexto.iniciar(configuracion);
  const pasos: PasoDeHistoria[] = [{ estado: ahora, sucesos: [] }];
  let accion = motorDeTexto.siguiente(ahora);
  while (accion !== null) {
    const paso = motorDeTexto.reducir(ahora, accion);
    pasos.push(paso);
    ahora = paso.estado;
    accion = motorDeTexto.siguiente(ahora);
  }
  return pasos;
}
