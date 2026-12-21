/**
 * Recuerda lo que ha dado una función pura, para no volver a calcularlo. Quien la usa no lo nota: con
 * recuerdo o sin él, la misma entrada da la misma salida. Guarda `maximo` resultados y, cuando se llena,
 * suelta el que entró primero.
 */
export function recordar<Entrada, Salida>(
  calcular: (entrada: Entrada) => Salida,
  claveDe: (entrada: Entrada) => string | number,
  maximo: number,
): (entrada: Entrada) => Salida {
  const recuerdos = new Map<string | number, { readonly salida: Salida }>();
  return (entrada) => {
    const clave = claveDe(entrada);
    const recuerdo = recuerdos.get(clave);
    if (recuerdo !== undefined) return recuerdo.salida;
    const salida = calcular(entrada);
    if (recuerdos.size >= maximo)
      for (const vieja of recuerdos.keys()) {
        recuerdos.delete(vieja);
        break;
      }
    recuerdos.set(clave, { salida });
    return salida;
  };
}
