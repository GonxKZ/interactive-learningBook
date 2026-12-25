/** Cada subida del reloj, con lo que copió el registro y si la suma había acabado cuando llegó. */
import { correctoTras, PASOS_DE_ANTELACION } from './motor.ts';
import type { Estado } from './motor.ts';

export interface Flanco {
  readonly paso: number;
  /** El sumador llevaba quieto lo que necesita el registro para copiar. */
  readonly aTiempo: boolean;
  /** Lo que quedó guardado, `null` si no llegó a decidirse. Hasta el flanco siguiente no se sabe. */
  readonly guarda: number | null | undefined;
  readonly correcto: number;
}

export function flancosDe(estado: Estado): readonly Flanco[] {
  const { paso, periodo, historia, guardados } = estado;
  return Array.from({ length: Math.floor(paso / periodo) }, (_, i): Flanco => {
    const sube = (i + 1) * periodo;
    return {
      paso: sube,
      aTiempo: historia[sube - PASOS_DE_ANTELACION]?.sumando === false,
      guarda: guardados[i],
      correcto: correctoTras(estado, i + 1),
    };
  });
}
