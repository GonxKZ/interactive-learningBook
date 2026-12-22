/** Qué opciones de una predicción aciertan. */
import { cumple } from '#dominio/evidencia/evidencia.ts';

/** ¿Aparece este texto entero en la salida? «intentos 2» no aparece en «intentos 29». */
function aparece(texto: string, salida: string): boolean {
  // La regla es la de la evidencia: la misma que decide si un ejemplo hizo lo que se esperaba.
  const paso = { id: '', orden: '', codigoDeSalida: 0, senal: null, salida, errores: '' };
  return cumple({ clase: 'exito', salida: { contiene: texto } }, paso);
}

/**
 * Qué opciones aciertan. Las que llevan `correcta`, y las que llevan una `salida` que aparece entera en lo
 * que escribió el programa. Si alguna depende de la salida y no se tiene, `null`: no se sabe.
 */
export function aciertos(
  opciones: readonly { readonly correcta?: boolean | undefined; readonly salida?: string | undefined }[],
  salida: string | null,
): readonly boolean[] | null {
  if (salida === null && opciones.some((opcion) => opcion.salida !== undefined)) return null;
  return opciones.map(
    (opcion) =>
      opcion.correcta === true ||
      (opcion.salida !== undefined && salida !== null && aparece(opcion.salida, salida)),
  );
}
