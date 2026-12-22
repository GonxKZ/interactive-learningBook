/**
 * Recuerda lo que ha dado una función pura, para no volver a calcularlo. Quien la usa no lo nota: con
 * recuerdo o sin él, la misma entrada da la misma salida. Guarda `maximo` resultados y, cuando se llena,
 * los olvida todos y vuelve a empezar. Soltar solo el más antiguo parece mejor y sale carísimo: un `Map`
 * al que siempre se le quita la primera clave se va llenando de huecos que hay que saltar cada vez.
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
    if (recuerdos.size >= maximo) recuerdos.clear();
    recuerdos.set(clave, { salida });
    return salida;
  };
}

/**
 * Lo mismo para una función de un objeto que no cambia nunca, como un estado: el resultado se guarda junto
 * al objeto y desaparece con él.
 */
export function recordarJuntoA<Entrada extends object, Salida>(
  calcular: (entrada: Entrada) => Salida,
): (entrada: Entrada) => Salida {
  const recuerdos = new WeakMap<Entrada, { readonly salida: Salida }>();
  return (entrada) => {
    const recuerdo = recuerdos.get(entrada);
    if (recuerdo !== undefined) return recuerdo.salida;
    const salida = calcular(entrada);
    recuerdos.set(entrada, { salida });
    return salida;
  };
}
