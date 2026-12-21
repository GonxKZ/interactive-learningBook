/**
 * Lo que hace `evidencia` al guardar una salida (`limpieza.ts` y `direcciones.ts`): el número de proceso
 * pasa a ser ‹pid›, el de hilo ‹tid› y cada dirección de memoria, una letra. Aquí se imita lo justo para
 * probar que los visores leen igual lo guardado; las salidas de `ejemplos/` se guardaron sin limpiar.
 */
export function comoSeGuarda(texto: string): string {
  const letras = new Map<string, string>();
  const letra = (direccion: string): string => {
    const conocida = letras.get(direccion);
    if (conocida !== undefined) return conocida;
    const vuelta = letras.size < 26 ? '' : String(Math.floor(letras.size / 26));
    const nueva = `‹${String.fromCodePoint(65 + (letras.size % 26))}${vuelta}›`;
    letras.set(direccion, nueva);
    return nueva;
  };
  return texto
    .replace(/^==\d+==/gmu, '==‹pid›==')
    .replace(/\b(pid|tid)=\d+/gu, '$1=‹$1›')
    .replace(/(thread '[^'\n]*' )\(\d+\)( panicked)/gu, '$1(‹tid›)$2')
    .replace(/(?<![+\-\w])0x[0-9a-fA-F]{5,}\b/gu, letra);
}
